# Markdown images have alt text, headings keep their order, and links say where they go

A finding means a reader using a screen reader gets less from the file than a
sighted reader does.

## Resolving a finding

- "The image has no alt text": describe the image in its alt text, such as
  `![The build pipeline, from commit to release](pipeline.svg)`. On an HTML
  image that is decoration, write `alt=""`.
- "The heading jumps from level 2 to level 4": make it a level 3 heading, or add
  the missing level above it.
- "The link text "here" does not say where it goes": name the destination in the
  link text, such as `[the configuration reference](configuration.md)`.

## Why it is a rule

A screen reader lists the headings and the links of a page out of context. A
skipped level reads as a missing section. A link named "here" reads as nothing.

## Configuration

| Option | Default       | Description                                     |
| ------ | ------------- | ----------------------------------------------- |
| files  | `["**/*.md"]` | The globs of the Markdown files the rule reads. |

The rule skips the files `.remarkignore` lists.

## Silencing

- Above the line of the finding: `<!-- vibator-ignore markdown-accessible: <reason> -->`.
- For the whole file: `<!-- vibator-ignore-file markdown-accessible: <reason> -->`.
- Generated or third-party Markdown belongs in `.remarkignore`, not under
  markers.
