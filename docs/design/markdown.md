# Markdown domain

This document is the reference of the Markdown domain: the `markdown` namespace
and the rules written against it, as `@vibator/rules/markdown` provides them.

## Reference

- [markdown](#markdown): Read and format Markdown with remark.
- [Configuration sources](#configuration-sources): The project files the namespace reads.
- [markdown-accessible](#markdown-accessible): The accessibility rule.
- [markdown-formatted](#markdown-formatted): The format rule.
- [Types](#types): The objects the namespace returns.

---

## markdown

Read and format Markdown with remark, configured as the project configures
remark-cli. Loading `@vibator/rules/markdown` adds the namespace as
`vibator.markdown`.

| Declaration                                                                 | Description                                                                                            |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| files(globs?: string \| string\[]): FileSet                                 | The files in scope that match the globs and that `.remarkignore` does not list. Defaults to `**/*.md`. |
| parse(file: File): Promise<[MarkdownNode](#markdownnode)>                   | Parses a Markdown file into its syntax tree, with the syntax the project's remark plugins add.         |
| format(file: File): Promise\<string>                                        | Formats a Markdown file the way `remark --output` writes it.                                           |
| walk(node: [MarkdownNode](#markdownnode)): [MarkdownNode](#markdownnode)\[] | Lists a node and every node below it, in document order.                                               |
| plainText(node: [MarkdownNode](#markdownnode)): string                      | Joins the text of a node and its descendants.                                                          |

A rule in `.vibator/` sees the type of `vibator.markdown` once it imports the
types of the domain: `import type {} from "@vibator/rules/markdown";`.

## Configuration sources

The project files the namespace reads. It reads them from the project root.

| File                                                             | Use                                                                                                     |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `.remarkrc.cjs`, `.remarkrc.mjs`, `.remarkrc.js`                 | The preset the file exports by default: its `settings` and its `plugins`. The first file found is used. |
| `.remarkignore`                                                  | The files `files` leaves out, in gitignore syntax.                                                      |
| `.remarkrc`, `.remarkrc.json`, `.remarkrc.yaml`, `.remarkrc.yml` | Not loaded. A project with one of these and no config module is an error.                               |

A project without a config file gets remark with its defaults. The `plugins` of
a preset are imported functions. The namespace does not resolve plugin names
written as strings, and it does not read `remarkConfig` from `package.json`.

## markdown-accessible

Markdown images have alt text, headings keep their order, and links say where
they go.

| Option | Default       | Description                                   |
| ------ | ------------- | --------------------------------------------- |
| files  | `["**/*.md"]` | The globs passed to `vibator.markdown.files`. |

| Finding                                       | Detection                                                                             |
| --------------------------------------------- | ------------------------------------------------------------------------------------- |
| The image has no alt text.                    | An image node with blank alt text, or an HTML `<img>` tag without an `alt` attribute. |
| The heading jumps from level N to level M.    | A heading more than one level deeper than the heading before it.                      |
| The link text "T" does not say where it goes. | A link whose text is `here`, `click here`, `this`, `link`, `more`, or `read more`.    |

The rule reports one diagnostic per finding, with its line and column, in
document order. It honors ignore markers at file and line level. It has no fix.

## markdown-formatted

Markdown files match the remark format.

| Option | Default       | Description                                   |
| ------ | ------------- | --------------------------------------------- |
| files  | `["**/*.md"]` | The globs passed to `vibator.markdown.files`. |

The rule compares each file with `vibator.markdown.format`. It reports one
diagnostic per file that differs, on the first line that differs. It honors
ignore markers at file level. Its fix writes the formatted text.

## Types

### MarkdownNode

A node of a Markdown syntax tree, with the fields the rules read.

| Declaration                                            | Description                                  |
| ------------------------------------------------------ | -------------------------------------------- |
| type: string                                           | The node type, such as `heading` or `image`. |
| children?: [MarkdownNode](#markdownnode)\[]            | The children of a parent node.               |
| value?: string                                         | The text of a text, code, or HTML node.      |
| alt?: string \| null                                   | The alt text of an image.                    |
| url?: string                                           | The destination of a link or an image.       |
| depth?: number                                         | The level of a heading, from 1 to 6.         |
| position?: { start: { line: number; column: number } } | Where the node starts in the file.           |

### External types

Types provided by other packages.

| Type    | Source                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------ |
| File    | [vibator](https://github.com/vibator/vibator/blob/main/docs/design/vibator-namespace.md#file)    |
| FileSet | [vibator](https://github.com/vibator/vibator/blob/main/docs/design/vibator-namespace.md#fileset) |
