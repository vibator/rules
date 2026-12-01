# Text domain

This document is the reference of the text domain: the rules that read files as
plain text, as `@vibator/rules/text` provides them. The domain adds no
namespace and needs no package beyond vibator.

## Reference

- [no-conflict-markers](#no-conflict-markers): The merge marker rule.
- [no-em-dashes](#no-em-dashes): The em-dash rule.

---

## no-conflict-markers

No unresolved merge conflict markers.

| Option | Default    | Description                            |
| ------ | ---------- | -------------------------------------- |
| files  | `["**/*"]` | The globs of the files the rule reads. |

A marker is one of these at the start of a line:

| Marker            | Written by git                                     |
| ----------------- | -------------------------------------------------- |
| `<<<<<<< `        | Before the current side, followed by its name.     |
| `\|\|\|\|\|\|\| ` | Before the base, under the `diff3` conflict style. |
| `=======`         | Between the sides, alone on the line.              |
| `>>>>>>> `        | After the incoming side, followed by its name.     |

The rule skips binary files. It reports one diagnostic per file, on the first
marker that no ignore marker covers. It honors ignore markers at file and line
level. It has no fix.

## no-em-dashes

No em-dashes in documentation, comments, or user-facing strings.

| Option | Default                                                                                 | Description                            |
| ------ | --------------------------------------------------------------------------------------- | -------------------------------------- |
| files  | `["**/*.{md,mdx,ts,tsx,js,jsx,mjs,cjs,json,yml,yaml,sh,html,css}", "!**/CHANGELOG.md"]` | The globs of the files the rule reads. |

The rule reports one diagnostic per em-dash (U+2014), with its line and column.
It honors ignore markers at file and line level. It has no fix.
