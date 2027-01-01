// Decides what the unattended agent works on next, and remembers where it
// stopped. It changes only its own files in .git/agent-worker, never GitHub.
// Needs Node.js 22.13 for its built-in SQLite.
//
//   claim                             start or resume, prints JSON
//   save <token> <stage> <note...>    checkpoint, keeps the claim alive
//   release <token> [finished]        stop; "finished" forgets the issue
//
// Every claim that prints a token must be released, also an idle one.
// Otherwise the next claims answer "busy" until it expires.
//
// The repo is public, so only text from people with access to it is printed.
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { appendFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const REPO = "teresalin/aplus-tj";
// A worker that hasn't saved for this long has crashed or was cut off.
const LEASE_MS = 2 * 60 * 60_000;
const MAX_ATTEMPTS = 3;
// The agent comments from the owner's account, so its comments carry this.
export const AGENT_MARK = "<!-- agent -->";
const PRIORITIES = ["critical", "high", "medium", "low"];

const trusted = (item) =>
  ["OWNER", "MEMBER", "COLLABORATOR"].includes(item.author_association);
const has = (issue, label) => issue.labels.some((l) => l.name === label);

/** The issues named after "After" or "Blocked by" under "## Dependencies". */
export function dependencies(body) {
  const section =
    /^## Dependencies\s*$([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(
      (body ?? "").replace(/\r/g, ""),
    )?.[1] ?? "";
  return (
    // Up to the end of the sentence, list item or paragraph.
    (
      section.match(/\b(?:After|Blocked by)\b(?:(?!\n\s*(?:[-*]|\n))[^.])*/g) ??
      []
    ).flatMap((s) => Array.from(s.matchAll(/#(\d+)/g), (m) => Number(m[1])))
  );
}

/**
 * Sorts the open issues into what can start, in order, and what has become
 * unblocked. `pulls` are the open pull requests.
 */
export function plan(issues, pulls) {
  // One pull request can cover several issues, so any mention counts. At worst,
  // an issue waits until a pull request that only mentions its dependency is merged.
  const inPull = (number) =>
    pulls.some(
      (pr) =>
        pr.head.ref.startsWith(`claude/issue-${number}-`) ||
        new RegExp(`#${number}\\b`).test(`${pr.title} ${pr.body ?? ""}`),
    );
  const open = new Map(issues.map((i) => [i.number, i]));
  // Finished issues stay open for the owner, so a merged change counts as done.
  const met = (number) => {
    const issue = open.get(number);
    return !issue || (has(issue, "status:review") && !inPull(number));
  };
  const rank = (issue) => {
    const at = PRIORITIES.findIndex((p) => has(issue, `priority:${p}`));
    return at < 0 ? PRIORITIES.length : at;
  };
  const isMet = (issue) => dependencies(issue.body).every(met);
  // Outsiders can edit their own issue after it was marked ready.
  const ours = issues.filter(trusted);

  return {
    ready: ours
      .filter(
        (i) =>
          has(i, "status:ready") &&
          !["in-progress", "blocked", "needs-decision", "review"].some((s) =>
            has(i, `status:${s}`),
          ) &&
          isMet(i),
      )
      .sort(
        (a, b) =>
          rank(a) - rank(b) ||
          (a.milestone?.number ?? Infinity) -
            (b.milestone?.number ?? Infinity) ||
          a.number - b.number,
      ),
    unblocked: ours.filter(
      (i) =>
        has(i, "status:blocked") && dependencies(i.body).length > 0 && isMet(i),
    ),
  };
}

/** What the owner wrote since the agent's last comment. */
export function ownerReplies(comments) {
  const owner = comments.filter((c) => c.author_association === "OWNER");
  const last = owner.findLastIndex((c) => c.body.includes(AGENT_MARK));
  return owner.slice(last + 1).map((c) => c.body);
}

/**
 * Whether a journal can be continued. An interrupted claim may not have
 * reached GitHub, so its issue can still be marked ready.
 */
export const canResume = (journal, issue) =>
  has(issue, "status:in-progress") ||
  (journal.stage === "start" && has(issue, "status:ready"));

/** The claim and the journal. `now` is a parameter so that tests can move time. */
export function store(dir, now = Date.now) {
  mkdirSync(dir, { recursive: true });
  const { DatabaseSync } = process.getBuiltinModule("node:sqlite");

  // Every step is one transaction that no other process can interrupt.
  const transaction = (run) => {
    const db = new DatabaseSync(join(dir, "state.db"));
    try {
      db.exec("PRAGMA busy_timeout = 10000; BEGIN IMMEDIATE");
      db.exec(
        "CREATE TABLE IF NOT EXISTS worker (id INTEGER PRIMARY KEY CHECK (id = 1), token TEXT, expires INTEGER NOT NULL, journal TEXT)",
      );
      db.exec("INSERT OR IGNORE INTO worker (id, expires) VALUES (1, 0)");
      const row = db.prepare("SELECT * FROM worker").get();
      const state = { ...row, journal: JSON.parse(row.journal ?? "null") };
      const result = run(state);
      db.prepare("UPDATE worker SET token = ?, expires = ?, journal = ?").run(
        state.token,
        state.expires,
        state.journal && JSON.stringify(state.journal),
      );
      db.exec("COMMIT");
      return result;
    } finally {
      // Closing without a commit undoes everything.
      db.close();
    }
  };
  const owned = (token, run) =>
    transaction((state) => {
      if (state.token !== token || state.expires <= now()) {
        throw new Error(
          "Another worker took over. Stop without changing anything.",
        );
      }
      return run(state);
    });
  const log = (event) =>
    appendFileSync(
      join(dir, "log.jsonl"),
      `${JSON.stringify({ at: new Date(now()).toISOString(), ...event })}\n`,
    );

  return {
    journal: () => transaction((state) => state.journal),
    /** A token, or null while another worker is alive. */
    acquire: () =>
      transaction((state) => {
        if (state.expires > now()) return null;
        state.token = randomUUID();
        state.expires = now() + LEASE_MS;
        return state.token;
      }),
    start(token, issue) {
      owned(token, (state) => {
        state.journal = { issue, stage: "start", attempts: 1, notes: [] };
      });
      log({ issue, stage: "start" });
    },
    /** Counts runs that ended without reaching a new stage. */
    resume(token) {
      const journal = owned(token, (state) => {
        state.journal.attempts += 1;
        return state.journal;
      });
      const { issue, stage, attempts } = journal;
      log({ issue, resumed: stage, attempts });
      return journal;
    },
    save(token, stage, note) {
      const issue = owned(token, (state) => {
        const { journal } = state;
        if (!journal) throw new Error("No issue was claimed.");
        if (stage !== journal.stage) journal.attempts = 0;
        journal.stage = stage;
        journal.notes = [...journal.notes, { stage, note }].slice(-30);
        state.expires = now() + LEASE_MS;
        return journal.issue;
      });
      log({ issue, stage, note });
    },
    /** Gives up the issue, but not the claim. */
    forget: (token) =>
      owned(token, (state) => {
        state.journal = null;
      }),
    release(token, finished) {
      owned(token, (state) => {
        if (finished) state.journal = null;
        state.expires = 0;
      });
      log({ released: true, finished });
    },
  };
}

const api = (path) =>
  JSON.parse(
    execFileSync(
      "gh",
      ["api", "--paginate", "--slurp", `repos/${REPO}/${path}`],
      { encoding: "utf8", maxBuffer: 50 * 1024 * 1024, timeout: 60_000 },
    ),
  ).flat();

function claim(files) {
  const token = files.acquire();
  if (!token) return { status: "busy" };
  try {
    const issues = api("issues?state=open&per_page=100").filter(
      (i) => !i.pull_request,
    );
    const pulls = api("pulls?state=open&per_page=100");
    const commentsOf = (number) =>
      api(`issues/${number}/comments?per_page=100`).filter(trusted);
    const describe = (issue) => ({
      number: issue.number,
      title: issue.title,
      body: issue.body,
      comments: commentsOf(issue.number).map((c) => c.body),
    });

    const { ready, unblocked } = plan(issues, pulls);
    const common = {
      token,
      unblocked: unblocked.map((i) => i.number),
      answered: issues
        .filter((i) => trusted(i) && has(i, "status:needs-decision"))
        .map((i) => ({
          number: i.number,
          title: i.title,
          replies: ownerReplies(commentsOf(i.number)),
        }))
        .filter((i) => i.replies.length > 0),
    };

    const unfinished = files.journal();
    if (unfinished) {
      const issue = issues.find(
        (i) => i.number === unfinished.issue && trusted(i),
      );
      // The owner closed it or set it aside, so it isn't ours to continue.
      if (!issue || !canResume(unfinished, issue)) {
        files.forget(token);
        return { ...common, status: "withdrawn", journal: unfinished };
      }
      const journal = files.resume(token);
      return {
        ...common,
        status: journal.attempts > MAX_ATTEMPTS ? "stuck" : "resume",
        journal,
        issue: describe(issue),
      };
    }
    if (!ready.length) return { ...common, status: "idle" };
    const issue = describe(ready[0]);
    files.start(token, issue.number);
    return { ...common, status: "start", issue };
  } catch (error) {
    // Nobody received the token, so nobody else could release it.
    files.release(token, false);
    throw error;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  // Shared by all worktrees, and never committed.
  const git = execFileSync("git", ["rev-parse", "--git-common-dir"], {
    encoding: "utf8",
  }).trim();
  const files = store(join(resolve(git), "agent-worker"));
  const [command, token, ...rest] = process.argv.slice(2);
  if (command === "claim") console.log(JSON.stringify(claim(files), null, 2));
  else if (command === "save" && rest.length > 1)
    files.save(token, rest[0], rest.slice(1).join(" "));
  else if (command === "release") files.release(token, rest[0] === "finished");
  else {
    console.error(
      "Usage: claim | save <token> <stage> <note> | release <token> [finished]",
    );
    process.exitCode = 1;
  }
}
