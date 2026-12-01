# The built pages pass axe-core for WCAG 2.2 A and AA, in each color scheme and viewport

A finding means a page of the built site fails an accessibility check in a
browser. The rule serves the build folder, opens each page in Chromium, and runs
[axe-core](https://github.com/dequelabs/axe-core) on it.

## Resolving a finding

A finding reads
`color-contrast on .hint (dark desktop; dark phone): Element has insufficient color contrast of 3.1`.

- `color-contrast` is the axe rule. Its page at
  `https://dequeuniversity.com/rules/axe/latest/color-contrast` explains it.
- `.hint` is the selector of the element.
- The parentheses list each view the violation was seen in: the color scheme,
  the viewport, and the open state when there is one.

Fix the component or the style that renders the element. Build the project
again, then run vibator again. The rule reads the built pages, not the source.

- "The folder dist does not exist": build the project before the run, or set
  the `folder` option to the folder the build writes.
- "No page in dist matches the files option": set the `files` option to globs
  that match the built pages. The globs are written from the folder.

## Why it is a rule

Contrast, the names of controls, and the roles of elements depend on the
rendered page. A
check on the source cannot see them. The dark scheme, the phone width, and an
open menu each show elements the default view does not.

## Requirements

- `playwright` and `axe-core` installed in the project.
- Playwright's Chromium: `npx playwright install chromium`.
- A build before the run. The rule does not build the project.

## Configuration

| Option    | Default                                         | Description                                              |
| --------- | ----------------------------------------------- | -------------------------------------------------------- |
| folder    | `"dist"`                                        | The folder of the built site, from the project root.     |
| files     | `["**/*.html"]`                                 | The globs of the pages the rule checks, from the folder. |
| schemes   | `["light", "dark"]`                             | The color schemes each page is checked in.               |
| viewports | `desktop` at 1280 by 900, `phone` at 390 by 844 | The viewports each page is checked at.                   |
| tags      | The tags of WCAG 2.0, 2.1, and 2.2, A and AA    | The axe tags of the rules to run.                        |
| states    | `[]`                                            | What a page opens, checked after the page as it loads.   |
| accepted  | `[]`                                            | The violations accepted after review.                    |

The rule skips a page that only redirects.

A state names a control to click. The rule checks the page again with the state
open, in each view that shows the control, then presses Escape.

```json
{
  "rules": {
    "pages-accessible": {
      "options": {
        "files": ["**/*.html", "!pagefind/**"],
        "states": [
          { "name": "menu open", "click": "[data-menu-open]" },
          {
            "name": "search open",
            "click": "button.search",
            "fill": { "selector": "dialog input", "text": "rule" },
            "settle": 500
          }
        ]
      }
    }
  }
}
```

## Silencing

An entry in `accepted` leaves out a violation that was reviewed and is not a
barrier. It names the axe rule, and the element by its selector or by one of its
classes. An entry with the rule alone accepts it on every element.

```json
{
  "rules": {
    "pages-accessible": {
      "options": {
        "accepted": [
          { "rule": "label-content-name-mismatch", "target": ".search-button" },
          { "rule": "label-content-name-mismatch", "class": "card" }
        ]
      }
    }
  }
}
```

- Write the reason beside the entry, in the commit or in the accessibility
  notes of the project. JSON holds no comments.
- For a whole page: `<!-- vibator-ignore-file pages-accessible: <reason> -->`
  in the page.
- A third-party folder belongs in `files` as an exclusion, such as
  `"!vendor/**"`.
