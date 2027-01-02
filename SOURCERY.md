# Review instructions for Sourcery

Do the full, thorough code review described under "Review guidelines" in [`AGENTS.md`](AGENTS.md), as if yours is the only review. CodeRabbit may be out of credit, and then it is.

Say that a pull request needs a human reviewer only when a person has to decide something that a review can't settle:

- it can lose or wrongly change stored data, or can't be undone after a deploy;
- it changes sign-in, roles, secrets or security settings, or shows personal data to people who can't already see that kind of data in the app;
- it changes tuition, billing or payments;
- the code contradicts what the pull request or its issue says it should do;
- you found something that has to be fixed but can't post it as a review thread, for example on a line outside the diff.

Findings that the author can fix aren't a reason by themselves: post them as review threads, and every open thread blocks the merge. Neither are the size of a change, or personal data shown to staff who already see the same kind elsewhere. This is only about who merges. Review everything just as thoroughly either way, and when in doubt ask for a person.

These are easy to miss, so check them as well. They don't limit the review:

- Security: injection, unsafe HTML, secrets, personal data in logs or error messages, and vulnerable or unnecessary dependencies.
- Logic: wrong conditions, missed `null` or empty cases, unhandled promise rejections, and stale React state or effect dependencies.
- Complexity: code that is hard to follow or repeats a helper that already exists. Suggest a simpler version only when it is clearly shorter or safer.
- Tests: new branching logic without a test, and tests that would still pass if the code were wrong.
- System design: responsibilities in the wrong module, two sources of truth, and duplicated business rules.
- Impact: callers, types, queries and pages that the change breaks or leaves behind, and behavior that no longer matches the README or the code's own comments.
- API routes: the role, the validation and the status codes, from the middleware to the database, and whether the client code still matches.
- Services: related writes outside a transaction, checks that a concurrent request can invalidate before the write, queries inside loops, and personal data selected but not needed.
- Database: `schema.prisma` and the migrations disagree, a migration fails on or loses existing rows, or edits one that is already on `main`.
- Workflows: untrusted input in shell commands, permissions wider than needed, and ways to merge without CI and at least one review.
