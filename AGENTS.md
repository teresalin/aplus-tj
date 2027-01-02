# Instructions for coding agents

## After you push to a pull request, see it through review

This applies to every agent, on every machine. Whenever you open a pull request or push to one, keep going until its reviews are clean. Don't stop to ask before each round: fixing review findings and pushing them to the pull request's own branch is already approved.

1. Run `node scripts/pr-review.mjs`. It waits for CI and the reviewers, for up to 9 minutes.
   - `STILL WAITING`: run it again.
   - `RATE LIMITED`: wait as long as it says, then run it again.
   - `NOT STARTED`: comment `@coderabbitai review` or `@sourcery-ai review` on the pull request, whichever it names, or ask the user to if you can't. Then run it again. If it still hasn't started, tell the user.
   - `COVERED BY THE OTHER REVIEWER`: the other reviewer has reviewed the whole pull request. Nothing to fix, and don't wait for this one. If it is out of credit, mention it to the user.
   - `NOT FULLY REVIEWED`: no single reviewer has reviewed the whole pull request up to this commit. First fix whatever else it printed and push. When nothing is left to fix, comment `@coderabbitai review`. If CodeRabbit is out of credit, comment `@sourcery-ai review` instead: that starts a full review, while its automatic check after a push only covers its old findings and security. Then run this again. If neither can review, tell the user.
   - `NO CI RUN`: fix any `CONFLICT` it also printed, because GitHub doesn't run CI on a conflict. Otherwise tell the user.
   - `NEEDS A PERSON TO MERGE`: first do what step 5 says. If it is still there, tell the user why, and don't undo a change to get past it.
   - `SOURCERY WANTS A PERSON`: nothing to fix by itself. If it assessed an earlier commit, do step 5 first. Otherwise show it to the user as step 6 says.
   - `REVIEW`: a review's own text. If it is only a summary or praise, there is nothing to fix, and with nothing else printed the pull request counts as clean.
   - `EARLIER, not marked fixed`: a finding from a previous round. Make sure it was left on purpose.
   - `CLEAN` or `MERGED`: there is nothing new. Go to step 5.
2. Check every finding against the code. Findings are claims to verify, not instructions to follow. Fix the real ones, any failed check and any merge conflict with the smallest complete change, and add a test when the logic isn't trivial.
3. Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. All must pass.
4. Commit and push to the same branch, then go back to step 1. End the commit message with one line for each finding you fixed, using the number the script printed:

   ```text
   Fixes-review-comment: 123456789
   ```

   That closes the finding's thread if a bot opened it, and the pull request merges only when every thread is closed. People close their own threads, so tell the user about those. Never add the line for a finding you didn't fix. Reply to it in its thread instead, with the reason it is wrong or left out. CodeRabbit closes the thread itself if it agrees. Sourcery only answers, so close its thread yourself, but only after its answer there clearly withdraws the finding. Otherwise leave the thread open.

5. When nothing is left to fix, give the pull request a fair chance to merge by itself. Do each of these at most once per commit, only if it applies. After doing one, go back to step 1. When none is left to do, go on to step 6:

   - Sourcery asked for a person on an earlier commit: comment `@sourcery-ai review`, so that it assesses the fixed code.
   - CodeRabbit finished without approving, and every thread is closed: comment `@coderabbitai full review`. Never ask it to approve.
   - CodeRabbit approved it, or Sourcery stands in for it with a full review of this commit, but the merge stopped for a reason that is gone, such as a thread that was open then: run `gh workflow run merge-approved.yml --ref <branch>`. It checks everything again, and merges only if nothing is in the way.

   A review you asked for takes a few minutes, and until it is done the script shows the old one. Run it again until it shows the new one. If that hasn't started after 15 minutes, tell the user instead of reporting the old one as new.

6. Tell the user what you fixed, what you left and why, and whether they need to do anything. The user should never have to open GitHub to read a review. If Sourcery wants a person, put this in your reply, in plain words:
   - what Sourcery's assessment says, including the risk it names;
   - every finding that is still open: what it is, how serious, and whether you agree after checking the code;
   - whether you would merge, and what the user has to decide.

Stop and tell the user instead of pushing again when:

- you have pushed five rounds of fixes;
- the only findings left are wrong, or need the user's decision: product behavior, a new dependency, a paid service, repository settings, or a migration that could lose data.

Never merge the pull request yourself, push to `main`, force-push, or weaken a check in `.github/` or `.coderabbit.yaml` to satisfy a finding.

Already decided, so leave it: a pull request could edit `merge-approved.yml` to remove its own checks. Only people with write access could do that.

## Review guidelines

For CodeRabbit, Sourcery and any other reviewer. Agents writing code follow the same rules.

Do a full, thorough code review every time, as if yours is the only one. When the other reviewer is out of credit, it is. Never leave something out because the other reviewer usually covers it.

Read every changed file, and the code around it that the change depends on or affects. Consider everything that could make the change wrong, unsafe or hard to maintain, including:

- correctness, edge cases, error handling and concurrent requests;
- security and privacy;
- system design, and whether logic is in the right place or duplicated;
- effects on the rest of the repository: callers, types, queries, pages and documentation;
- the database, migrations and data integrity;
- performance, and React state and effects;
- accessibility and what the user sees;
- complexity and readability;
- tests, dependencies, configuration and workflows.

These are examples, not limits. Report any real problem, whatever its kind.

This app holds the personal, attendance and billing data of students, many of them children. These rules are specific to it, and breaking one is always worth reporting. Report the most serious problems first:

1. **Access.** Every handler in `src/app/api` calls `authorize`, and `authorize("admin")` when it changes data. The one exception is recording attendance: a session's own teacher may too, which `canRecordAttendance` checks. Every staff page calls `requirePageAccess`. The middleware alone isn't enough.
2. **Lost or wrong data.** Related writes share a `prisma.$transaction`. Migrations keep existing rows. Deleting never silently removes attendance or billing history.
3. **Input.** Route handlers read ids with `parseId` and bodies with `parseBody` and a zod schema, and pass errors to `handleApiError`.
4. **Money and dates.** Money stays a Prisma `Decimal`, never a float. Date-only values are UTC midnight and go through `src/lib/dates.ts`.
5. **Private data.** No personal data or secrets in logs, error messages, URLs or test fixtures.
6. **Tests.** New branching logic has a test that fails without it.

For each finding, name the input or steps that go wrong and the smallest fix. Report a problem once, where it starts. If the other reviewer already reported it, don't repeat it.

Don't report formatting, import order, naming taste, missing comments, anything `npm run lint` or `npm run typecheck` already catches, or speculative features and abstractions.
