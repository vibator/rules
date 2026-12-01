# No unresolved merge conflict markers

A finding means a file keeps a line that git wrote during a merge: `<<<<<<<`,
`|||||||`, `=======`, or `>>>>>>>` at the start of a line. The rule reports the
first marker of each file.

## Resolving a finding

Open the file, keep the side of the conflict that is correct, and delete the
marker lines.

## Why it is a rule

A compiler stops on a marker in source code. Nothing stops on a marker in
Markdown, YAML, or JSON with comments, so it ships.

## Configuration

| Option | Default    | Description                            |
| ------ | ---------- | -------------------------------------- |
| files  | `["**/*"]` | The globs of the files the rule reads. |

The rule skips binary files.

## Silencing

- Above the line of the finding: `vibator-ignore no-conflict-markers: <reason>`,
  in a comment of the file's language.
- For the whole file: `vibator-ignore-file no-conflict-markers: <reason>`.
- A document that shows markers on purpose, such as a git tutorial, takes the
  file marker.
