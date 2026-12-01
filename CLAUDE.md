# @vibator/rules

Shared rules for [vibator](https://github.com/vibator/vibator): the rules that
come out the same in every project, published once.

Read `docs/design/` before changing behavior. Those files are the contract, one
per domain: `browser.md`, `markdown.md`, `text.md`, `tsdoc.md`. Update the design doc in the
same change as the code.

`docs/rules/` holds the guideline of each rule, the document
`vibator explain <rule>` prints. Update a guideline in the same change when the
findings or the options of its rule change.

## Layout

```
src/
  browser/        the `browser` namespace (a built folder served to Chromium,
                  axe-core on its pages) and the rule pages-accessible.
  markdown/       the `markdown` namespace (remark with the project's config)
                  and the rules markdown-accessible, markdown-formatted.
  text/           the rules no-conflict-markers, no-em-dashes. No namespace.
  tsdoc/          the TSDoc analyses and the rule tsdoc-coverage.
  guideline.ts    the path of a rule's guideline.
.vibator/         the rules this repository runs on itself, beside its own
                  domains loaded from the build.
docs/design/      the reference docs, one per domain.
docs/rules/       the guidelines, one per rule.
```

Each domain folder follows the same shape:

```
src/<domain>/
  index.ts        the plugin entry. Imports the namespace and every rule.
  namespace.ts    the namespace, when the domain adds one.
  rules/<id>.ts   one rule per file, named by its id, with its test beside it.
```

The public surface is the `exports` map of `package.json`: one entry per
domain. The package has no root entry.

## Working on it

```sh
npx vitest run                        # the tests
npx tsc --noEmit -p tsconfig.json     # the types
npm run build                         # the published output
npm run self                          # run the rules on this repo (after build)
npm run docs:format                   # format the Markdown with remark
npm run package                       # publint and attw on the packed package
npm run verify                        # the whole gate
npx playwright install chromium       # the browser the browser tests launch
```

Work test-first, one module at a time: write the test, run it red, write the
code, run it green. Every function gets a test unless it is a trivial re-export.
Test a rule through `runRule` from `vibator/testing`.

## Invariants

Do not undo these.

- A domain is one folder under `src/` and one entry in `exports`. Importing the
  entry registers its namespace and its rules.
- Domains do not import each other.
- Only `src/tsdoc/` imports `typescript`. It is an optional peer, so a project
  that loads another domain does not install it.
- Only `src/browser/` imports `playwright` and `axe-core`. They are optional
  peers, for the same reason.
- A browser rule reads a build. It does not build the project.
- The text domain imports no package beyond vibator and zod.
- A rule reads the project through `vibator` and the namespace of its domain. A
  rule never touches `fs`, `git`, or the shell directly.
- Every rule takes a `files` option. Its default suits a common project with no
  configuration.
- Every rule honors `vibator.ignore` at file level, and at line level when its
  findings carry a line.
- Every rule passes its guideline as `docs`, and has a row in `README.md` and a
  section in the reference of its domain. The `rules-documented` rule checks
  this.
- A rule id carries no prefix. The file of a rule is named by its id.
- The three diagnostic fields stay separate: `message`, `expected`, `fix`.
- The source stays erasable TypeScript. The package publishes compiled
  JavaScript from `dist/`, because Node does not strip types under
  `node_modules`.
- Tests run a rule in a throwaway project through `runRule`. No test depends on
  files at the repository root.

## Writing

Documentation, comments, commit messages, and user-facing strings use direct
language.

- Write plain declarative sentences. State the fact, then at most one sentence of
  why.
- No em-dashes. Use commas, colons, parentheses, periods.
- No rambling, aphorisms, or clever turns. No "X is what makes Y"; write the fact
  or "Y because X".
- No idioms or unusual verbs. Name things for what they are. No cute jargon.
- One fact per bullet. Paragraphs of one to three short sentences.
- Reference docs carry no essays. A one-line table entry is the documentation;
  add a section only when asked.
- TSDoc every function, private ones included, with complete `@param` and
  `@returns`. Module headers are one line; no explanatory paragraphs.
