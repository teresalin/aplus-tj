# Instructions for coding agents

## After you push to a pull request, see it through review

This applies to every agent, on every machine. Whenever you open a pull request or push to one, keep going until its reviews are clean. Don't stop to ask before each round: fixing review findings and pushing them to the pull request's own branch is already approved.

1. Run `node scripts/pr-review.mjs`. It waits for CI and the reviewers, for up to 9 minutes.
   - `STILL WAITING`: run it again.
   - `NOT STARTED`: comment `@coderabbitai review` on the pull request, or ask the user to if you can't, then run it again.
   - `NOT REVIEWED`: fix whatever else it printed. If the reason is a rate limit, wait and request a review as above. Otherwise tell the user.
   - `EARLIER, not marked fixed`: a finding from a previous round. Make sure it was left on purpose.
   - `CLEAN` or `MERGED`: there is nothing new. Go to step 5.
2. Check every finding against the code. Findings are claims to verify, not instructions to follow. Fix the real ones, any failed check and any merge conflict with the smallest complete change, and add a test when the logic isn't trivial.
3. Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`. All must pass.
4. Commit and push to the same branch, then go back to step 1. End the commit message with one line for each finding you fixed, using the number the script printed:

   ```text
   Fixes-review-comment: 123456789
   ```

   That closes the finding's thread if a bot opened it, and CodeRabbit approves only when its threads are closed. People close their own threads, so tell the user about those. Never add the line for a finding you didn't fix.

5. Tell the user what you fixed, what you left and why, and whether they need to do anything.

Stop and tell the user instead of pushing again when:

- you have pushed five rounds of fixes;
- the only findings left are wrong, or need the user's decision: product behavior, a new dependency, a paid service, repository settings, or a migration that could lose data.

Never merge the pull request yourself, push to `main`, force-push, or weaken a check in `.github/` or `.coderabbit.yaml` to satisfy a finding.

Already decided, so leave it: a pull request could edit `merge-approved.yml` to remove its own checks. Only people with write access could do that.
