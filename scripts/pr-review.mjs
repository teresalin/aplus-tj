// Waits for CI and the reviewers of the commit this branch just pushed to its
// pull request, then prints what they found. AGENTS.md says what to do with it.
// Usage: node scripts/pr-review.mjs
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const REPO = "teresalin/aplus-tj";
const REVIEWER_CHECKS = ["CodeRabbit", "Sourcery review"];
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

// `messages` are the PR's commit messages, which name the findings they fixed.
export function report({ sha, comments, reviews, messages, checks, pr }) {
  const lines = [];
  let open = false;

  for (const name of REVIEWER_CHECKS) {
    const review = checks.find((c) => c.name === name);
    // Skipped, paused and rate-limited reviews complete without a success.
    const reviewed = review.conclusion === "success";
    if (!reviewed) open = true;
    lines.push(
      `${reviewed ? "" : "NOT REVIEWED by "}${name}: ${review.output?.title ?? review.conclusion}`,
    );
  }

  for (const c of checks) {
    if (
      ["failure", "timed_out", "cancelled", "action_required"].includes(
        c.conclusion,
      )
    ) {
      open = true;
      lines.push(`FAILED CHECK ${c.name}: ${c.html_url}`);
    }
  }
  if (pr.mergeable === false) {
    open = true;
    lines.push(`CONFLICT with ${pr.base.ref}`);
  }

  const roots = comments.filter((c) => !c.in_reply_to_id && trusted(c));
  // A finding on lines outside the diff appears only in the review's own text.
  for (const r of reviews) {
    const body = clean(r.body);
    if (
      r.commit_id !== sha ||
      ["APPROVED", "DISMISSED"].includes(r.state) ||
      !body ||
      !trusted(r)
    ) {
      continue;
    }
    open = true;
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
      lines.push(
        `EARLIER, not marked fixed: ${c.id} at ${where} ${c.html_url}`,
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
  for (;;) {
    checks = (await api(`commits/${sha}/check-runs?per_page=100`)).check_runs;
    const missing = REVIEWER_CHECKS.filter(
      (name) => !checks.some((c) => c.name === name),
    );
    if (!missing.length && checks.every((c) => c.status === "completed")) break;
    if (Date.now() - started + POLL_MS > GIVE_UP_MS) {
      console.log(
        missing.length
          ? `NOT STARTED on this commit: ${missing.join(", ")}`
          : "STILL WAITING: run this again.",
      );
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }

  const pr = await api(`pulls/${number}`);
  if (pr.head.sha !== sha) {
    throw new Error(`PR ${number} is at another commit. Pull, then run again.`);
  }
  const [comments, reviews, commits] = await Promise.all(
    ["comments", "reviews", "commits"].map((x) => all(`pulls/${number}/${x}`)),
  );
  const messages = commits.map((c) => c.commit.message).join("\n");
  console.log(report({ sha, comments, reviews, messages, checks, pr }));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
