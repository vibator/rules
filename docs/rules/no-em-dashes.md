# No em-dashes in documentation, comments, or user-facing strings

A finding means a line holds an em-dash (U+2014).

## Resolving a finding

Rewrite the sentence with a comma, a colon, parentheses, or two sentences.

## Why it is a rule

A sentence joined by an em-dash usually holds two facts. Two sentences state
them more plainly. Generated prose overuses the character, so the rule also
keeps a human pass on text an agent wrote.

## Configuration

| Option | Default                                          | Description                            |
| ------ | ------------------------------------------------ | -------------------------------------- |
| files  | Markdown, source, YAML, shell, HTML, and CSS[^1] | The globs of the files the rule reads. |

[^1]: `**/*.{md,mdx,ts,tsx,js,jsx,mjs,cjs,json,yml,yaml,sh,html,css}`, without
    `**/CHANGELOG.md`.

## Silencing

- Above the line of the finding: `vibator-ignore no-em-dashes: <reason>`, in a
  comment of the file's language.
- For the whole file: `vibator-ignore-file no-em-dashes: <reason>`.
- A third-party text kept as published, such as a code of conduct, leaves the
  rule through a `!` glob in `files`.
