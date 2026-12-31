# Review focus for Sourcery

CodeRabbit also reviews every pull request and concentrates on how a change affects the rest of the repository. The rules you share with it are in [`AGENTS.md`](AGENTS.md).

Look hardest at the changed code itself:

- Security: injection, unsafe HTML, secrets, personal data in logs or error messages, and vulnerable or unnecessary dependencies.
- Logic: wrong conditions, missed `null` or empty cases, unhandled promise rejections, and stale React state or effect dependencies.
- Complexity: code that is hard to follow or repeats a helper that already exists. Suggest a simpler version only when it is clearly shorter or safer.
- Tests: new branching logic without a test, and tests that would still pass if the code were wrong.

Still report any serious bug you see, whatever its kind.
