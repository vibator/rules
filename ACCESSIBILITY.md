# Accessibility

`@vibator/rules` is a set of rules for vibator. Its interface is the findings
its rules report, the guidelines `vibator explain` prints, and its
documentation. All three aim to work with a screen reader, with a screen
magnifier, and without color.

vibator prints the findings. Its
[accessibility statement](https://github.com/vibator/vibator/blob/main/ACCESSIBILITY.md)
covers the report and the command line.

## What the findings do

- Each finding keeps what is wrong, the standard, and the next action in separate fields, in plain words.
- A finding of `pages-accessible` names the axe rule, the element, and each view in words, such as `dark phone`. Color is never the only signal.
- Each rule has a guideline in Markdown that says how to resolve a finding and how to silence one.

## What the documentation does

- Images carry alt text, or `alt=""` when they are decoration.
- Headings do not skip a level.
- Link text names where the link goes.

## What the rules check in a project

- `markdown-accessible` checks Markdown for alt text, heading levels, and link text.
- `pages-accessible` runs axe-core on the built pages for WCAG 2.2 at levels A and AA, in light and dark, at desktop and phone width.

## How it is checked

- `npm run verify` runs `markdown-accessible` and `markdown-formatted` on every Markdown file in this repository.
- The tests of `pages-accessible` open pages in Chromium and compare the violations axe-core reports.

## Known limitations

- axe-core finds some accessibility failures, not all. A project that passes `pages-accessible` still needs a check by hand.
- `pages-accessible` opens pages in Chromium only.
- `markdown-accessible` knows a fixed list of vague link texts, in English.
- The messages are English only. The text of a `pages-accessible` finding comes from axe-core.
- VoiceOver, NVDA, JAWS, and Orca have not been tested by hand.

## Report a barrier

[Open an accessibility issue](https://github.com/vibator/rules/issues/new?template=03_accessibility.yml)
and say what stopped you, with which rule, command, terminal, and assistive
technology. Every report is read. There is no fixed timeline for a fix.
