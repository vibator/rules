# @vibator/rules

[![Quality](https://github.com/vibator/rules/actions/workflows/quality.yml/badge.svg)](https://github.com/vibator/rules/actions/workflows/quality.yml)
[![npm version](https://img.shields.io/npm/v/@vibator/rules)](https://www.npmjs.com/package/@vibator/rules)
[![node](https://img.shields.io/node/v/@vibator/rules)](https://nodejs.org)
[![license: MIT](https://img.shields.io/npm/l/@vibator/rules)](./LICENSE)

Shared rules for [vibator](https://github.com/vibator/vibator).

vibator ships no rules. A project writes its own in `.vibator/`. Some of those
rules come out the same in every project: the Markdown format, alt text on
images, accessible pages, TSDoc on every function. This package holds them, so a
project loads them instead of copying them.

## Install

```sh
npm install --save-dev vibator @vibator/rules
```

## Load a domain

The package groups its rules in domains. Each domain is a vibator plugin. List
the domains the project uses in `.vibator.json`:

```json
{
  "plugins": [
    "@vibator/rules/markdown",
    "@vibator/rules/text",
    "@vibator/rules/tsdoc"
  ]
}
```

```text
$ npx vibator
docs/guide.md:12:1 error markdown-accessible  The image has no alt text.
src/load.ts:8 error tsdoc-coverage  load: missing @returns
```

| Domain   | Plugin                    | Needs                                                   |
| -------- | ------------------------- | ------------------------------------------------------- |
| Browser  | `@vibator/rules/browser`  | `playwright`, `axe-core`, and Playwright's Chromium.    |
| Markdown | `@vibator/rules/markdown` | The remark plugins the project's remark config imports. |
| Text     | `@vibator/rules/text`     | Nothing.                                                |
| TSDoc    | `@vibator/rules/tsdoc`    | `typescript` 5.4 or later, below 7.                     |

## Rules

Each rule links to its guideline, the document `npx vibator explain <rule>`
prints.

| Rule                                                       | Domain   | Enforces                                                                                | Fix |
| ---------------------------------------------------------- | -------- | --------------------------------------------------------------------------------------- | --- |
| [markdown-accessible](./docs/rules/markdown-accessible.md) | Markdown | Markdown images have alt text, headings keep their order, and links say where they go.  | No  |
| [markdown-formatted](./docs/rules/markdown-formatted.md)   | Markdown | Markdown files match the remark format.                                                 | Yes |
| [pages-accessible](./docs/rules/pages-accessible.md)       | Browser  | The built pages pass axe-core for WCAG 2.2 A and AA, in each color scheme and viewport. | No  |
| [no-conflict-markers](./docs/rules/no-conflict-markers.md) | Text     | No file keeps a marker from an unfinished merge.                                        | No  |
| [no-em-dashes](./docs/rules/no-em-dashes.md)               | Text     | No em-dashes in documentation, comments, or user-facing strings.                        | No  |
| [tsdoc-coverage](./docs/rules/tsdoc-coverage.md)           | TSDoc    | Every function carries a TSDoc block, with `@param` and `@returns`.                     | No  |

## Configure a rule

A loaded rule runs at `error` severity with its default options. Override
either by rule id in `.vibator.json`:

```json
{
  "plugins": ["@vibator/rules/text", "@vibator/rules/tsdoc"],
  "rules": {
    "no-em-dashes": "off",
    "tsdoc-coverage": {
      "severity": "warn",
      "options": {
        "files": ["src/**/*.ts", "scripts/**/*.ts", "!**/*.test.ts"],
        "maxCommentLines": 2
      }
    }
  }
}
```

Every rule takes a `files` option: the globs of the files it reads. A glob that
starts with `!` excludes. The guideline of each rule lists its other options.

## Silence a finding

A marker in a comment silences one rule. The reason is optional.

| Marker                                    | Place                       | Silences                |
| ----------------------------------------- | --------------------------- | ----------------------- |
| `vibator-ignore <rule-id>: <reason>`      | The line above the finding. | That finding.           |
| `vibator-ignore-file <rule-id>: <reason>` | Anywhere in the file.       | The rule for that file. |

## Markdown and remark

The Markdown rules read the remark setup the project already has:

- `.remarkrc.mjs` (or `.remarkrc.js`, `.remarkrc.cjs`) gives the format and the
  syntax: the `settings` and the `plugins` of the preset it exports.
- `.remarkignore` lists the files the rules skip.

`markdown-formatted` then agrees with `remark --output`, and
`npx vibator --write` formats the files it reports.

## Built pages and axe-core

`pages-accessible` reads the build, not the source. It serves the build folder
on a local port, opens each page in Chromium, and runs axe-core in light and
dark, at desktop and phone width.

```sh
npm install --save-dev playwright axe-core
npx playwright install chromium
```

```json
{
  "plugins": ["@vibator/rules/browser"],
  "rules": {
    "pages-accessible": {
      "options": {
        "folder": "dist",
        "states": [{ "name": "menu open", "click": "[data-menu-open]" }]
      }
    }
  }
}
```

Build the project before the run. A missing folder is a finding. The
[guideline](./docs/rules/pages-accessible.md) lists the options: the pages, the
views, the states a page opens, and the violations accepted after review.

## Write a rule against a namespace

The Markdown domain adds `vibator.markdown`. A rule in `.vibator/` reads it:

```ts
// .vibator/one-title.ts
import type {} from "@vibator/rules/markdown";
import { defineRule, vibator } from "vibator";

export default defineRule({
  id: "one-title",
  title: "Each Markdown file has one level 1 heading",
  check: async () => {
    const files = vibator.markdown.files("docs/**/*.md");
    const found = await Promise.all(
      files.map(async (file) => {
        const nodes = vibator.markdown.walk(await vibator.markdown.parse(file));
        const titles = nodes.filter(
          (node) => node.type === "heading" && node.depth === 1,
        );
        if (titles.length === 1) return [];
        return [
          {
            file: file.path,
            message: `The file has ${titles.length} level 1 headings.`,
            fix: "Keep one level 1 heading, the title.",
          },
        ];
      }),
    );
    return found.flat();
  },
});
```

The `import type` line loads the type of `vibator.markdown`. It adds no code at
run time.

The browser domain adds `vibator.browser`. A rule that walks an application
uses it to serve the build, drive the page with Playwright, and run axe-core
where it stops:

```ts
// .vibator/checkout-accessible.ts
import type {} from "@vibator/rules/browser";
import { defineRule, vibator } from "vibator";

export default defineRule({
  id: "checkout-accessible",
  title: "The checkout dialog passes axe-core",
  check: () =>
    vibator.browser.open("dist", async ({ browser, origin }) => {
      const page = await browser.newPage();
      await page.goto(`${origin}/cart/`);
      await page.getByRole("button", { name: "Check out" }).click();
      const violations = await vibator.browser.axe(page);
      return violations.map(({ rule, target, message }) => ({
        message: `${rule} on ${target}: ${message}`,
        fix: "Fix the component that renders the element, then build again.",
      }));
    }),
});
```

## Reference

- [Browser domain](./docs/design/browser.md): the `browser` namespace and the `pages-accessible` rule.
- [Markdown domain](./docs/design/markdown.md): the `markdown` namespace and its rules.
- [Text domain](./docs/design/text.md): the plain-text rules.
- [TSDoc domain](./docs/design/tsdoc.md): the `tsdoc-coverage` rule.

## Requirements

- vibator 3.
- Node 24 or later, or Bun 1.4.2 or later.
- The browser domain: `playwright` 1.50 or later, `axe-core` 4.10 or later.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). Participation is governed by the
[Code of Conduct](./CODE_OF_CONDUCT.md). Commits follow Conventional Commits.
[ACCESSIBILITY.md](./ACCESSIBILITY.md) says what the findings and the docs do for
accessibility, and how to report a barrier.

## License

[MIT](./LICENSE)
