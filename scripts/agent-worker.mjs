// Decides what the unattended agent works on next, and remembers where it
// stopped. It changes only its own files in .git/agent-worker, never GitHub.
//
//   claim                             start or resume, prints JSON
//   save <token> <stage> <note...>    checkpoint, keeps the claim alive
//   release <token> [finished]        stop; "finished" forgets the issue
//
// The repo is public, so only text from people with access to it is printed.
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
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
  return (section.match(/\b(?:After|Blocked by)\b[^.]*/g) ?? []).flatMap((s) =>
    Array.from(s.matchAll(/#(\d+)/g), (m) => Number(m[1])),
  );
}

/**
 * Sorts the open issues into what can start, in order, and what has become
 * unblocked. `openBranches` are the branches of open pull requests.
 */
export function plan(issues, openBranches) {
  const open = new Map(issues.map((i) => [i.number, i]));
  // Finished issues stay open for the owner, so a merged change counts as done.
  const met = (number) => {
    const issue = open.get(number);
    return (
      !issue ||
      (has(issue, "status:review") &&
        !openBranches.some((b) => b.startsWith(`claude/issue-${number}-`)))
    );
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
  const last = comments.findLastIndex(
    (c) => trusted(c) && c.body.includes(AGENT_MARK),
  );
  return comments
    .slice(last + 1)
    .filter(trusted)
    .map((c) => c.body);
}

/** The worker's files. `now` is a parameter so that tests can move time. */
export function store(dir, now = Date.now) {
  mkdirSync(dir, { recursive: true });
  const journalFile = join(dir, "journal.json");
  const read = (file) => JSON.parse(readFileSync(file, "utf8"));
  const write = (file, value) => {
    const temporary = `${file}.${randomUUID()}.tmp`;
    writeFileSync(temporary, JSON.stringify(value, null, 2));
    renameSync(temporary, file);
  };
  const leaseFile = (n) => join(dir, `lease-${n}.json`);
  const newest = () =>
    Math.max(
      0,
      ...readdirSync(dir).map((f) =>
        Number(/^lease-(\d+)\.json$/.exec(f)?.[1] ?? 0),
      ),
    );
  // A file that was just created may not have its content yet.
  const lease = (n) => {
    try {
      return read(leaseFile(n));
    } catch {
      return { expires: now() + LEASE_MS };
    }
  };
  const log = (event) =>
    appendFileSync(
      join(dir, "log.jsonl"),
      `${JSON.stringify({ at: new Date(now()).toISOString(), ...event })}\n`,
    );
  const own = (token) => {
    const n = newest();
    if (!n || lease(n).token !== token || lease(n).expires <= now()) {
      throw new Error(
        "Another worker took over. Stop without changing anything.",
      );
    }
    return n;
  };
  const journal = () => (existsSync(journalFile) ? read(journalFile) : null);

  return {
    journal,
    log,
    /** A token, or null while another worker is alive. */
    acquire() {
      const n = newest();
      if (n && lease(n).expires > now()) return null;
      const token = randomUUID();
      try {
        // Only one process can create the next file, so only one gets it.
        writeFileSync(
          leaseFile(n + 1),
          JSON.stringify({ token, expires: now() + LEASE_MS }),
          { flag: "wx" },
        );
      } catch (error) {
        if (error.code === "EEXIST") return null;
        throw error;
      }
      if (n) rmSync(leaseFile(n), { force: true });
      return token;
    },
    start(token, issue) {
      own(token);
      write(journalFile, { issue, stage: "start", attempts: 1, notes: [] });
      log({ issue, stage: "start" });
    },
    /** Counts runs that ended without reaching a new stage. */
    resume(token) {
      own(token);
      const current = journal();
      const next = { ...current, attempts: current.attempts + 1 };
      write(journalFile, next);
      log({ issue: next.issue, resumed: next.stage, attempts: next.attempts });
      return next;
    },
    save(token, stage, note) {
      const n = own(token);
      const current = journal();
      if (!current) throw new Error("No issue was claimed.");
      write(journalFile, {
        ...current,
        stage,
        attempts: stage === current.stage ? current.attempts : 0,
        notes: [...current.notes, { stage, note }].slice(-30),
      });
      write(leaseFile(n), { token, expires: now() + LEASE_MS });
      log({ issue: current.issue, stage, note });
    },
    release(token, finished) {
      const n = own(token);
      if (finished) rmSync(journalFile, { force: true });
      log({ released: true, finished });
      // Kept but expired, so that the numbers never repeat.
      write(leaseFile(n), { token, expires: 0 });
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
    const branches = api("pulls?state=open&per_page=100").map(
      (pr) => pr.head.ref,
    );
    const commentsOf = (number) =>
      api(`issues/${number}/comments?per_page=100`).filter(trusted);
    const describe = (issue) => ({
      number: issue.number,
      title: issue.title,
      body: issue.body,
      comments: commentsOf(issue.number).map((c) => c.body),
    });

    const { ready, unblocked } = plan(issues, branches);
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
      if (!issue || !has(issue, "status:in-progress")) {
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
