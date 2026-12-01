# Browser domain

This document is the reference of the browser domain: the `browser` namespace
and the rules written against it, as `@vibator/rules/browser` provides them. The
domain needs `playwright`, `axe-core`, and Playwright's Chromium.

## Reference

- [browser](#browser): Serve a built folder to Chromium and run axe-core on its pages.
- [pages-accessible](#pages-accessible): The accessibility rule for built pages.
- [Types](#types): The objects the namespace returns.

---

## browser

Serve a built folder to Chromium and run axe-core on its pages. Loading
`@vibator/rules/browser` adds the namespace as `vibator.browser`.

| Declaration                                                                                       | Description                                                                                                 |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| pages(folder: string, globs?: string \| string\[]): File\[]                                       | The HTML pages of a built folder, by path, without the pages that only redirect. Globs are from the folder. |
| open(folder: string, visit: (session: [Session](#session)) => Promise\<Result>): Promise\<Result> | Serves the folder on a local port, launches Chromium, runs the visit, and closes both.                      |
| axe(page: Page, tags?: readonly string\[]): Promise<[Violation](#violation)\[]>                   | Runs axe-core on a page as it stands. Defaults to the tags of WCAG 2.2 at levels A and AA.                  |

A `folder` is an absolute path or a path from the project root. `pages` reads
the folder itself, because discovery does not list a build folder git ignores.
A redirect page is a page with a `http-equiv="refresh"` tag.

The server answers on `127.0.0.1`, serves the `index.html` of a folder path, and
answers 404 for a path outside the folder.

A rule in `.vibator/` sees the type of `vibator.browser` once it imports the
types of the domain: `import type {} from "@vibator/rules/browser";`.

## pages-accessible

The built pages pass axe-core for WCAG 2.2 A and AA, in each color scheme and
viewport.

| Option    | Default                                                               | Description                                                          |
| --------- | --------------------------------------------------------------------- | -------------------------------------------------------------------- |
| folder    | `"dist"`                                                              | The folder of the built site, from the project root.                 |
| files     | `["**/*.html"]`                                                       | The globs of the pages the rule checks, from the folder.             |
| schemes   | `["light", "dark"]`                                                   | The color schemes each page is checked in.                           |
| viewports | `desktop` at 1280 by 900, `phone` at 390 by 844                       | The viewports each page is checked at, as `{ name, width, height }`. |
| tags      | `["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"]` | The axe tags of the rules to run.                                    |
| states    | `[]`                                                                  | What a page opens, checked after the page as it loads.               |
| accepted  | `[]`                                                                  | The violations accepted after review.                                |

A state is checked in each view that shows its control.

| State field | Default | Description                                                      |
| ----------- | ------- | ---------------------------------------------------------------- |
| name        |         | The name findings use for the state, such as `menu open`.        |
| click       |         | The selector of the control that opens the state.                |
| fill        | None    | A field to fill once the state is open, as `{ selector, text }`. |
| settle      | `0`     | How long to wait before the check, in ms.                        |

An accepted entry leaves out the violations it matches.

| Accepted field | Default | Description                                   |
| -------------- | ------- | --------------------------------------------- |
| rule           |         | The id of the axe rule.                       |
| target         | Any     | The selector of the element, as axe gives it. |
| class          | Any     | A class of the element.                       |

| Finding                                | Detection                                                                |
| -------------------------------------- | ------------------------------------------------------------------------ |
| R on T (V; V): M                       | axe rule R fails on element T in the views and states V, with message M. |
| The folder F does not exist.           | The `folder` option names no folder on disk.                             |
| No page in F matches the files option. | The folder holds no page that matches `files` and does not redirect.     |

The rule loads each page in each scheme and viewport, with reduced motion, and
waits until the network is idle. It checks the page, then opens each state in
order: it clicks the control, fills the field, waits, checks, and presses
Escape. It reports one diagnostic per page, element, and message, with every
view and state it was seen in. It honors ignore markers at file level. It has no
fix.

## Types

### Session

A built folder, served and open in a browser.

| Declaration               | Description                                                                             |
| ------------------------- | --------------------------------------------------------------------------------------- |
| browser: Browser          | Chromium, launched by Playwright.                                                       |
| origin: string            | The address of the server, such as `http://127.0.0.1:41873`.                            |
| url(path: string): string | The address a file of the folder is served at. An `index.html` gets its folder address. |

### Violation

One axe violation on one element.

| Declaration        | Description                                  |
| ------------------ | -------------------------------------------- |
| rule: string       | The id of the axe rule, such as `image-alt`. |
| target: string     | The selector of the element.                 |
| classes: string\[] | The classes of the element.                  |
| message: string    | What axe says is wrong.                      |

### External types

Types provided by other packages.

| Type    | Source                                                                                        |
| ------- | --------------------------------------------------------------------------------------------- |
| File    | [vibator](https://github.com/vibator/vibator/blob/main/docs/design/vibator-namespace.md#file) |
| Browser | [Playwright](https://playwright.dev/docs/api/class-browser)                                   |
| Page    | [Playwright](https://playwright.dev/docs/api/class-page)                                      |
