// Waits for CI and the reviewers of a pull request's newest commit, then prints
// what they found. AGENTS.md says what to do with it.
// Usage: node scripts/pr-review.mjs [PR number]   (default: this branch's PR)
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const REPO = "teresalin/aplus-tj";
const REVIEWER_CHECK = "CodeRabbit";
const POLL_MS = 60_000;
// Agents' commands are often cut off after 10 minutes.
const GIVE_UP_MS = 9 * 60_000;

const TRUSTED = ["OWNER", "MEMBER", "COLLABORATOR"];

// Findings on this commit from review bots and people with access to the repo.
// Anyone can comment on a public repo, so everyone else is left out.
export function findingsFor(sha, comments) {
  return comments
    .filter(
      (c) =>
        c.original_commit_id === sha &&
        !c.in_reply_to_id &&
        (c.user?.type === "Bot" || TRUSTED.includes(c.author_association)),
    )
    .map((c) => ({
      id: c.id,
      by: c.user.login,
      where: `${c.path}:${c.line ?? c.original_line ?? "file"}`,
      text: c.body.replace(/<!--[\s\S]*?-->/g, "").trim(),
    }));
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
    if (!response.ok) {
      throw new Error(`GitHub answered ${response.status} for ${path}`);
    }
    return response.json();
  };

  let number = process.argv[2];
  if (!number) {
    const branch = run("git", "branch", "--show-current");
    const owner = REPO.split("/")[0];
    const [pr] = await api(
      `pulls?head=${owner}:${encodeURIComponent(branch)}&state=open`,
    );
    if (!pr) throw new Error(`No open pull request for ${branch}.`);
    number = pr.number;
  }

  const started = Date.now();
  const sha = (await api(`pulls/${number}`)).head.sha;
  console.log(`PR ${number}, commit ${sha.slice(0, 7)}`);

  let checks;
  for (;;) {
    checks = (await api(`commits/${sha}/check-runs?per_page=100`)).check_runs;
    const reviewing = checks.some((c) => c.name === REVIEWER_CHECK);
    if (reviewing && checks.every((c) => c.status === "completed")) break;
    if (Date.now() - started + POLL_MS > GIVE_UP_MS) {
      console.log(
        reviewing
          ? "STILL WAITING: run this again."
          : `NOT STARTED: ${REVIEWER_CHECK} hasn't picked up this commit.`,
      );
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }

  const comments = [];
  for (let page = 1; ; page++) {
    const batch = await api(
      `pulls/${number}/comments?per_page=100&page=${page}`,
    );
    comments.push(...batch);
    if (batch.length < 100) break;
  }
  const findings = findingsFor(sha, comments);
  const failed = checks.filter((c) =>
    ["failure", "timed_out", "cancelled", "action_required"].includes(
      c.conclusion,
    ),
  );
  const review = checks.find((c) => c.name === REVIEWER_CHECK);
  const pr = await api(`pulls/${number}`);

  console.log(
    `${REVIEWER_CHECK}: ${review.output?.title ?? review.conclusion}`,
  );
  for (const c of failed)
    console.log(`\nFAILED CHECK ${c.name}: ${c.html_url}`);
  for (const f of findings) {
    console.log(`\nFINDING ${f.id} by ${f.by} at ${f.where}\n${f.text}`);
  }
  if (pr.mergeable === false) console.log(`\nCONFLICT with ${pr.base.ref}`);
  if (!failed.length && !findings.length && pr.mergeable !== false) {
    console.log(pr.merged ? "\nMERGED" : "\nCLEAN: nothing to fix.");
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
