# Review focus for Sourcery

CodeRabbit also reviews pull requests, but it may be out of credit, and then yours is the only review. So always cover both lists below. The rules you share with it are in [`AGENTS.md`](AGENTS.md).

Look hardest at the changed code itself:

- Security: injection, unsafe HTML, secrets, personal data in logs or error messages, and vulnerable or unnecessary dependencies.
- Logic: wrong conditions, missed `null` or empty cases, unhandled promise rejections, and stale React state or effect dependencies.
- Complexity: code that is hard to follow or repeats a helper that already exists. Suggest a simpler version only when it is clearly shorter or safer.
- Tests: new branching logic without a test, and tests that would still pass if the code were wrong.

CodeRabbit's areas, which need the rest of the repository:

- System design: responsibilities in the wrong module, two sources of truth, and duplicated business rules.
- Impact: callers, types, queries and pages that the change breaks or leaves behind, and behavior that no longer matches the README or the code's own comments.
- API routes: the role, the validation and the status codes, from the middleware to the database, and whether the client code still matches.
- Services: related writes outside a transaction, checks that a concurrent request can invalidate before the write, queries inside loops, and personal data selected but not needed.
- Database: `schema.prisma` and the migrations disagree, a migration fails on or loses existing rows, or edits one that is already on `main`.
- Workflows: untrusted input in shell commands, permissions wider than needed, and ways to merge without CI and at least one review.

Still report any serious bug you see, whatever its kind.
