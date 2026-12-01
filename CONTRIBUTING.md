# Contributing to @vibator/rules

Thanks for contributing. This document is for humans. Agents working in this
repository also follow [CLAUDE.md](./CLAUDE.md), and the invariants listed there
bind all contributions. Participation is governed by the
[Code of Conduct](./CODE_OF_CONDUCT.md).

## Setup

```sh
npm install
npm run verify
```

`verify` runs the whole gate:

| Step                 | Tool                         | Checks                                                       |
| -------------------- | ---------------------------- | ------------------------------------------------------------ |
| `npm run lint`       | Biome (strict, `biome.json`) | Formatting, lint rules, complexity limits                    |
| `npm run docs:check` | remark (`.remarkrc.mjs`)     | Markdown links and headings                                  |
| `npm run arch`       | dependency-cruiser           | Domain boundaries, cycles, where optional peers are imported |
| `npm run knip`       | knip                         | Dead code, unused exports and dependencies                   |
| `npm run typecheck`  | tsc                          | Type errors, in the source and in `.vibator/`                |
| `npm run build`      | tsc                          | The published output in `dist/`                              |
| `npm run package`    | publint + attw               | The packed package and its type entry points                 |
| `npm run self`       | vibator                      | Every rule of this package, on this repository               |
| `npm run test`       | vitest                       | Unit tests, with coverage thresholds                         |

Requirements: Node 24 or later. `.nvmrc` names Node 26, the version CI and the
release run on. CI and the lockfile use npm. Node runs the TypeScript source
directly through type stripping, so the tests need no build. `npm run self`
loads the domains from `dist/`, so it needs one.

The tests of the browser domain launch Chromium. Install it once with
`npx playwright install chromium`.

## Git hooks

`npm install` installs the hooks (husky):

- **pre-commit**: Biome on the staged files.
- **commit-msg**: commitlint. The commit type sets the release bump.
- **pre-push**: the full `npm run verify`.

## Commits

Conventional Commits, enforced locally and in CI. semantic-release cuts releases
from the commit history, so the type you choose is the version bump you cause:

- `fix:` patch, `feat:` minor, `feat!:` or `BREAKING CHANGE:` major.
- `docs:`, `chore:`, `test:`, `refactor:` produce no release.

A change that makes a rule report more is a `feat:` at least. A project that
passed before can fail after it.

## Adding a rule

1. Write `src/<domain>/rules/<id>.test.ts` against `runRule`, and run it red.
2. Write `src/<domain>/rules/<id>.ts`. The rule takes a `files` option, honors
   `vibator.ignore`, and passes `guideline("<id>")` as `docs`.
3. Import the rule in `src/<domain>/index.ts`.
4. Write the guideline in `docs/rules/<id>.md`.
5. Add the rule to the table in `README.md` and to `docs/design/<domain>.md`.
6. Run `npm run verify`.

A new domain adds a folder under `src/`, an entry in the `exports` and
`typesVersions` maps of `package.json`, a plugin in `.vibator.json`, and a
reference in `docs/design/`.
