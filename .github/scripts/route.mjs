// Decides which agent reviews a pull request. The reviewer is never an agent
// that wrote part of it; fixes go to the other agent, so that stays true.
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const MAX_FIX_ROUNDS = 3;
export const FIX_PREFIX = "agent-fix:";

const MARKERS = {
  claude: {
    trailer: /^co-authored-by:.*(claude|anthropic)/im,
    login: /^claude(\[bot\])?$/i,
    body: /generated with \[?claude code/i,
  },
  codex: {
    trailer: /^co-authored-by:.*(codex|openai)/im,
    login: /codex/i,
    body: /generated with \[?(openai )?codex/i,
  },
};

export function route(pr, commits, files) {
  const labels = pr.labels.map((label) => label.name);
  const logins = [pr.user, ...commits.map((c) => c.author)].map(
    (user) => user?.login ?? "",
  );
  const wrote = (agent) =>
    labels.includes(`by-${agent}`) ||
    pr.head.ref.startsWith(`${agent}/`) ||
    MARKERS[agent].body.test(pr.body ?? "") ||
    logins.some((login) => MARKERS[agent].login.test(login)) ||
    commits.some((c) => MARKERS[agent].trailer.test(c.commit.message));

  const claude = wrote("claude");
  const codex = wrote("codex");
  if (claude && codex) {
    throw new Error(
      "Claude and Codex both wrote part of this PR, so neither can review it. Review and merge it yourself.",
    );
  }
  if (!claude && !codex && !labels.includes("by-human")) {
    throw new Error(
      "Can't tell who wrote this PR. Add the label by-claude, by-codex or by-human, then re-run this job.",
    );
  }

  const reviewer = codex ? "claude" : "codex";
  return {
    reviewer,
    fixer: reviewer === "codex" ? "claude" : "codex",
    rounds: commits.filter((c) => c.commit.message.startsWith(FIX_PREFIX))
      .length,
    // An agent must not be able to merge a change to its own rules.
    can_merge: !files.some((f) =>
      [f.filename, f.previous_filename].some((p) => p?.startsWith(".github/")),
    ),
  };
}

function main() {
  const { GH_REPO, PR, EXPECTED_SHA, GITHUB_OUTPUT } = process.env;
  const api = (path, ...args) =>
    JSON.parse(
      execFileSync(
        "gh",
        ["api", `repos/${GH_REPO}/pulls/${PR}${path}`, ...args],
        {
          encoding: "utf8",
          maxBuffer: 64 * 1024 * 1024,
        },
      ),
    );
  const list = (path) =>
    api(`${path}?per_page=100`, "--paginate", "--slurp").flat();

  const pr = api("");
  if (pr.state !== "open" || pr.draft)
    throw new Error("The PR isn't open and ready.");
  if (pr.head.repo?.full_name !== GH_REPO)
    throw new Error("Fork PRs aren't handled.");
  if (pr.head.sha !== EXPECTED_SHA) {
    throw new Error("The branch has moved on; its newest run handles it.");
  }

  const outputs = {
    ...route(pr, list("/commits"), list("/files")),
    max_rounds: MAX_FIX_ROUNDS,
    sha: pr.head.sha,
    ref: pr.head.ref,
    base: pr.base.ref,
  };
  for (const [key, value] of Object.entries(outputs)) {
    appendFileSync(GITHUB_OUTPUT, `${key}=${value}\n`);
  }
  console.log(outputs);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    main();
  } catch (error) {
    console.log(`::error::${error.message}`);
    process.exitCode = 1;
  }
}
