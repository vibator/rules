# Markdown files match the remark format

A finding means remark would rewrite the file. The finding sits on the first
line that differs.

## Resolving a finding

Run vibator with `--write`. The rule formats each file it reported.

```sh
npx vibator --only markdown-formatted --write
```

## Why it is a rule

One format keeps diffs to the words that changed. The rule formats with the
project's own remark configuration, so it agrees with `remark --output`.

## Configuration

| Option | Default       | Description                                     |
| ------ | ------------- | ----------------------------------------------- |
| files  | `["**/*.md"]` | The globs of the Markdown files the rule reads. |

The rule skips the files `.remarkignore` lists. It reads the format from
`.remarkrc.mjs`, `.remarkrc.js`, or `.remarkrc.cjs`: the settings and the
plugins of the preset the file exports. Without a config file it formats with
the defaults of remark.

## Silencing

- For the whole file: `<!-- vibator-ignore-file markdown-formatted: <reason> -->`.
- Generated or third-party Markdown belongs in `.remarkignore`, not under
  markers.
