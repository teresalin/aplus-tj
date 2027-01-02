// Waits for CI and the reviewers of the commit this branch just pushed to its
// pull request, then prints what they found. AGENTS.md says what to do with it.
// Usage: node scripts/pr-review.mjs
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const REPO = "teresalin/aplus-tj";
const REVIEWER_CHECKS = ["CodeRabbit", "Sourcery review"];
// merge-approved.yml reruns CI under the same name, usually as a skipped run.
const isCi = (check) =>
  check.name === "checks" && check.conclusion !== "skipped";
const POLL_MS = 60_000;
// Agents' commands are often cut off after 10 minutes.
const GIVE_UP_MS = 9 * 60_000;

// Review bots, and people with access to the repo. Anyone can comment on a
// public repo, so everyone else is left out.
const trusted = (item) =>
  item.user?.type === "Bot" ||
  ["OWNER", "MEMBER", "COLLABORATOR"].includes(item.author_association);

const clean = (body) =>
  (body ?? "")
    .replace(
      /<!-- ai-agent-prompt:start -->[\s\S]*?<!-- ai-agent-prompt:end -->/g,
      "",
    )
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(
      /<\/?(details|summary|dl|dd|ol|li|sub|h6|br|picture|source|img)\b[^>]*>/g,
      "",
    )
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();

// One reviewer is enough to report. The other may be out of credit.
export const canReport = (checks) =>
  REVIEWER_CHECKS.some((name) => checks.some((c) => c.name === name)) &&
  checks.every((c) => c.status === "completed");

// merge-approved.yml can run several times on a commit. Only the newest result
// counts. A skipped merge says nothing, but a skipped fallback wasn't needed.
export const withoutOldAttempts = (checks) => {
  const newest = (name) =>
    checks
      .filter(
        (c) =>
          c.name === name && (name !== "merge" || c.conclusion !== "skipped"),
      )
      .sort((a, b) => b.id - a.id)[0];
  return checks.filter(
    (c) => !["merge", "fallback"].includes(c.name) || c === newest(c.name),
  );
};

// The merge starts again by itself after this one.
const RETRY = "Not merging yet: ";

// CodeRabbit's last verdict. Replies to its findings are comments.
const verdictOf = (reviews) =>
  reviews.findLast(
    (r) => r.user?.login === "coderabbitai[bot]" && r.state !== "COMMENTED",
  );

// The same rule as merge-approved.yml: an approval still holds if only the
// target branch was merged in since, without adding anything to the merge.
export function approvalHolds(approved, sha, base, git) {
  for (let commit = sha; commit !== approved; ) {
    const [own, merged, ...extra] = git("log", "-1", "--format=%P", commit)
      .split(" ")
      .filter(Boolean);
    if (!merged || extra.length) return false;
    try {
      git("merge-base", "--is-ancestor", merged, `origin/${base}`);
      const tree = git("merge-tree", "--write-tree", own, merged);
      if (tree !== git("rev-parse", `${commit}^{tree}`)) return false;
    } catch {
      return false;
    }
    commit = own;
  }
  return true;
}

// The reasons merge-approved.yml gave for leaving the merge to a person. Its
// check is green then, and the reasons are in its annotations.
export async function stopReasons(checks, annotationsOf) {
  const annotations = await Promise.all(
    checks.filter((c) => c.name === "merge").map((c) => annotationsOf(c.id)),
  );
  return annotations
    .flat()
    .map(({ message }) => message.match(/^Not merging(?: yet)?: (.*)/))
    .map((found) => (found?.[0].startsWith(RETRY) ? found[0] : found?.[1]))
    .filter(Boolean);
}

// `messages` are the PR's commit messages, which name the findings they fixed.
// `stops` are the reasons merge-approved.yml gave for leaving the merge.
export function report({
  sha,
  comments,
  reviews,
  conversation,
  messages,
  holds = false,
  checks,
  stops,
  pr,
}) {
  const lines = [];
  let open = false;

  // The same rule as merge-approved.yml: one reviewer has to have reviewed all
  // of it. CodeRabbit's check also passes when it is out of credit, and
  // Sourcery's after a push only covers its old findings and security.
  const reviewed = (name) =>
    checks.some((c) => c.name === name && c.conclusion === "success") &&
    (name === "CodeRabbit"
      ? checks.some((c) => c.name === name && c.output?.title === "Finished")
      : reviews.some(
          (r) =>
            r.user?.login === "sourcery-ai[bot]" &&
            r.commit_id === sha &&
            r.body?.includes("Sourcery assessment"),
        ));
  const covered = REVIEWER_CHECKS.some(reviewed);
  if (!covered) open = true;
  for (const name of REVIEWER_CHECKS) {
    const review = checks.find((c) => c.name === name);
    const label = reviewed(name)
      ? ""
      : covered
        ? "COVERED BY THE OTHER REVIEWER, not fully reviewed by "
        : "NOT FULLY REVIEWED by ";
    lines.push(
      `${label}${name}: ${review?.output?.title ?? review?.conclusion ?? "not started"}`,
    );
  }

  if (checks.some((c) => c.status !== "completed")) {
    open = true;
    lines.push("STILL WAITING: run this again.");
  }
  if (!checks.some(isCi)) {
    open = true;
    lines.push("NO CI RUN on this commit.");
  }
  for (const c of checks) {
    if (c.name === "merge" && stops.length) continue;
    const failures = ["failure", "action_required"];
    // A reviewer that didn't finish is listed above as not having reviewed.
    if (!REVIEWER_CHECKS.includes(c.name)) {
      failures.push("timed_out", "cancelled");
    }
    if (failures.includes(c.conclusion)) {
      open = true;
      lines.push(`FAILED CHECK ${c.name}: ${c.html_url}`);
    }
  }
  if (pr.mergeable === false) {
    open = true;
    lines.push(`CONFLICT with ${pr.base.ref}`);
  }
  // GitHub says this only where the target branch insists on being up to date.
  if (pr.mergeable_state === "behind" && !pr.merged) {
    open = true;
    lines.push(
      `BEHIND ${pr.base.ref}: merge it into this branch, run the checks and push. GitHub refuses the pull request until then.`,
    );
  }
  if (pr.mergeable === null && !pr.merged) {
    open = true;
    lines.push("STILL WAITING for GitHub to check for conflicts.");
  }

  // merge-approved.yml won't merge after an outside comment. Its text isn't
  // shown, because anyone could have written it.
  const outside = [...comments, ...reviews, ...conversation].some(
    (item) => !trusted(item),
  );
  // Nor when CodeRabbit reviewed it but had doubts, or its approval is gone.
  const verdict = verdictOf(reviews);
  const unapproved =
    reviewed("CodeRabbit") &&
    !(verdict?.state === "APPROVED" && (verdict.commit_id === sha || holds));
  const waiting = pr.merged ? [] : stops.filter((s) => s.startsWith(RETRY));
  for (const reason of waiting) {
    open = true;
    lines.push(`STILL WAITING: ${reason} Pull, then run this again.`);
  }
  for (const reason of [
    // NOT FULLY REVIEWED already says this, and a person isn't needed for it.
    ...stops.filter(
      (s) => !s.startsWith("no reviewer has reviewed") && !s.startsWith(RETRY),
    ),
    ...(unapproved
      ? ["CodeRabbit finished without approving this commit."]
      : []),
    ...(outside ? ["someone without access to the repo commented."] : []),
  ]) {
    lines.push(`NEEDS A PERSON TO MERGE: ${reason}`);
  }
  // The same rule as merge-approved.yml: the latest one counts, on any commit.
  const assessed = reviews.findLast(
    (r) =>
      r.user?.login === "sourcery-ai[bot]" &&
      r.body?.includes("Sourcery assessment"),
  );
  if (/needs a human reviewer/i.test(assessed?.body)) {
    const text = clean(assessed.body)
      .split("Sourcery assessment")[1]
      .split("\n***")[0]
      .trim();
    lines.push(
      `SOURCERY WANTS A PERSON (assessed ${assessed.commit_id.slice(0, 7)})\n${text}`,
    );
  }

  const roots = comments.filter((c) => !c.in_reply_to_id && trusted(c));
  // A finding on lines outside the diff appears only in the review's own text.
  for (const r of reviews) {
    const body = clean(r.body);
    if (
      r.commit_id !== sha ||
      r.state === "DISMISSED" ||
      !body ||
      !trusted(r)
    ) {
      continue;
    }
    if (r.state !== "APPROVED") open = true;
    lines.push(`REVIEW by ${r.user.login} (${r.state})\n${body}`);
  }

  const fixed = new Set(
    [...messages.matchAll(/^Fixes-review-comment: *(\d+)\s*$/gm)].map((m) =>
      Number(m[1]),
    ),
  );
  for (const c of roots) {
    const where = `${c.path}:${c.line ?? c.original_line ?? "file"}`;
    if (c.original_commit_id === sha) {
      open = true;
      lines.push(
        `FINDING ${c.id} by ${c.user.login} at ${where}\n${clean(c.body)}`,
      );
    } else if (!fixed.has(c.id)) {
      const title = clean(c.body).match(/^\*\*([^*]+)\*\*$/m)?.[1] ?? "";
      lines.push(
        `EARLIER, not marked fixed: ${c.id} at ${where} ${c.html_url}\n${title}`.trim(),
      );
    }
  }
  if (!open) lines.push(pr.merged ? "MERGED" : "CLEAN: nothing new to fix.");
  return lines.join("\n\n");
}

const run = (command, ...args) =>
  execFileSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();

// Works signed out, but GitHub then allows only 60 requests an hour.
function token() {
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;
  try {
    return run("gh", "auth", "token");
  } catch {
    return "";
  }
}

async function main() {
  const auth = token();
  const api = async (path) => {
    const response = await fetch(
      `https://api.github.com/repos/${REPO}/${path}`,
      { headers: auth ? { Authorization: `Bearer ${auth}` } : {} },
    );
    if (response.headers.get("x-ratelimit-remaining") === "0" && !response.ok) {
      const reset = response.headers.get("x-ratelimit-reset") * 1000;
      const minutes = Math.ceil((reset - Date.now()) / 60_000);
      throw new Error(
        `RATE LIMITED: run this again in ${minutes} minutes.${auth ? "" : " Signing in with `gh auth login` raises the limit."}`,
      );
    }
    if (!response.ok) {
      throw new Error(`GitHub answered ${response.status} for ${path}`);
    }
    return response.json();
  };
  const all = async (path) => {
    const items = [];
    for (let page = 1; ; page++) {
      const batch = await api(`${path}?per_page=100&page=${page}`);
      items.push(...batch);
      if (batch.length < 100) return items;
    }
  };

  // Not the PR's head from the API: that can lag behind a push.
  const branch = run("git", "branch", "--show-current");
  const sha = run("git", "rev-parse", "HEAD");
  if (sha !== run("git", "rev-parse", `origin/${branch}`)) {
    throw new Error("Push this branch first.");
  }
  const owner = REPO.split("/")[0];
  const matches = await api(
    `pulls?head=${owner}:${encodeURIComponent(branch)}&state=all`,
  );
  const found = matches.find((p) => p.state === "open") ?? matches[0];
  if (!found) {
    throw new Error(`No pull request for ${branch}. Forks aren't supported.`);
  }
  const number = found.number;
  const started = Date.now();
  console.log(`PR ${number}, commit ${sha.slice(0, 7)}`);

  let checks;
  let pr;
  for (;;) {
    pr = undefined;
    checks = (await api(`commits/${sha}/check-runs?per_page=100`)).check_runs;
    const missing = REVIEWER_CHECKS.filter(
      (name) => !checks.some((c) => c.name === name),
    );
    if (canReport(checks)) {
      pr = await api(`pulls/${number}`);
      // GitHub doesn't run CI on a conflict, and works out conflicts late.
      if (pr.merged) break;
      // A reviewer that hasn't started gets until the deadline.
      if (!missing.length && pr.mergeable === false) break;
      if (!missing.length && pr.mergeable && checks.some(isCi)) break;
    }
    if (Date.now() - started + POLL_MS > GIVE_UP_MS) {
      if (pr) break;
      console.log(
        missing.length
          ? `NOT STARTED on this commit: ${missing.join(", ")}`
          : "STILL WAITING: run this again.",
      );
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }

  if (pr.head.sha !== sha) {
    throw new Error(`PR ${number} is at another commit. Pull, then run again.`);
  }
  const [comments, reviews, commits, conversation] = await Promise.all(
    [
      `pulls/${number}/comments`,
      `pulls/${number}/reviews`,
      `pulls/${number}/commits`,
      `issues/${number}/comments`,
    ].map(all),
  );
  checks = withoutOldAttempts(checks);
  const stops = await stopReasons(checks, (id) =>
    api(`check-runs/${id}/annotations`),
  );
  const verdict = verdictOf(reviews);
  const base = pr.base.ref;
  if (verdict) {
    const tracked = `+refs/heads/${base}:refs/remotes/origin/${base}`;
    run("git", "fetch", "-q", "origin", tracked);
  }
  const holds =
    verdict?.state === "APPROVED" &&
    approvalHolds(verdict.commit_id, sha, base, (...args) =>
      run("git", ...args),
    );
  const messages = commits.map((c) => c.commit.message).join("\n");
  console.log(
    report({
      sha,
      comments,
      reviews,
      conversation,
      messages,
      holds,
      checks,
      stops,
      pr,
    }),
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
