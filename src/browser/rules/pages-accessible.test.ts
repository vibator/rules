import { runRule } from "vibator/testing";
import { describe, expect, it } from "vitest";
import rule from "./pages-accessible.ts";

/** The options of a run in one view, for the tests that do not compare views. */
const ONE_VIEW = {
  schemes: ["light"],
  viewports: [{ name: "desktop", width: 1280, height: 900 }],
};

/** How long a test may take, in ms. Each test launches Chromium. */
const TIMEOUT = 60_000;

/**
 * A built page with a language, a title, and the given body.
 *
 * @param body - The contents of its main landmark.
 * @returns The HTML of the page.
 */
function page(body: string): string {
  return `<!doctype html><html lang="en"><head><title>Page</title></head><body><main>${body}</main></body></html>`;
}

/**
 * Runs the rule and returns each finding's file and the part of its message
 * before the text axe gives.
 *
 * @param files - The project files.
 * @param options - The options of the rule.
 * @returns The file and the start of the message of each finding.
 */
async function check(files: Record<string, string>, options: object = {}) {
  const findings = await runRule(rule, { files, options });
  return findings.map(
    ({ file, message }) => `${file}: ${message.split("): ")[0]})`,
  );
}

describe("pages-accessible", () => {
  it(
    "reports a violation once, with every view it was seen in",
    async () => {
      const files = {
        "dist/index.html": page('<h1>Home</h1><img src="a.png">'),
      };
      expect(await runRule(rule, { files })).toEqual([
        {
          ruleId: "pages-accessible",
          severity: "error",
          file: "dist/index.html",
          message:
            "image-alt on img (light desktop; light phone; dark desktop; dark phone): Element does not have an alt attribute",
          expected:
            "Every page passes axe-core in each color scheme, viewport, and state.",
          fix: "Fix the component or style that renders the element, then build again.",
        },
      ]);
    },
    TIMEOUT,
  );

  it(
    "passes accessible pages and skips redirect pages",
    async () => {
      const files = {
        "dist/index.html": page("<h1>Home</h1><p>Text.</p>"),
        "dist/old/index.html":
          '<!doctype html><meta http-equiv="refresh" content="0;url=/"><img src="a.png">',
      };
      expect(await check(files)).toEqual([]);
    },
    TIMEOUT,
  );

  it(
    "reports each page with a violation, by path",
    async () => {
      const files = {
        "dist/index.html": page('<h1>Home</h1><img src="a.png">'),
        "dist/docs/index.html": page('<h1>Docs</h1><img id="b" src="b.png">'),
        "dist/docs/fine.html": page("<h1>Fine</h1>"),
      };
      expect(await check(files, ONE_VIEW)).toEqual([
        "dist/docs/index.html: image-alt on #b (light desktop)",
        "dist/index.html: image-alt on img (light desktop)",
      ]);
    },
    TIMEOUT,
  );

  it(
    "names the views a violation is limited to",
    async () => {
      const style =
        "<style>@media (prefers-color-scheme: dark) { p { color: #777; background: #888 } }</style>";
      const files = {
        "dist/index.html": page(`${style}<h1>Home</h1><p>Text.</p>`),
      };
      expect(await check(files)).toEqual([
        "dist/index.html: color-contrast on p (dark desktop; dark phone)",
      ]);
    },
    TIMEOUT,
  );

  it(
    "checks the schemes and the viewports of its options",
    async () => {
      const files = {
        "dist/index.html": page('<h1>Home</h1><img src="a.png">'),
      };
      const options = {
        schemes: ["dark"],
        viewports: [
          { name: "tablet", width: 820, height: 1180 },
          { name: "wide", width: 1920, height: 1080 },
        ],
      };
      expect(await check(files, options)).toEqual([
        "dist/index.html: image-alt on img (dark tablet; dark wide)",
      ]);
    },
    TIMEOUT,
  );

  it(
    "serves the folder and checks the files of its options",
    async () => {
      const files = {
        "build/index.html": page('<h1>Home</h1><img src="a.png">'),
        "build/drafts/a.html": page('<h1>Draft</h1><img src="a.png">'),
        "dist/index.html": page('<h1>Other</h1><img src="a.png">'),
      };
      const options = {
        ...ONE_VIEW,
        folder: "build",
        files: ["**/*.html", "!drafts/**"],
      };
      expect(await check(files, options)).toEqual([
        "build/index.html: image-alt on img (light desktop)",
      ]);
    },
    TIMEOUT,
  );

  it(
    "runs the axe rules of the tags of its options",
    async () => {
      const files = { "dist/index.html": page("<h1>Home</h1><h3>Deep</h3>") };
      expect(await check(files, ONE_VIEW)).toEqual([]);
      expect(
        await check(files, { ...ONE_VIEW, tags: ["best-practice"] }),
      ).toEqual(["dist/index.html: heading-order on h3 (light desktop)"]);
    },
    TIMEOUT,
  );

  it(
    "checks a state in the views that show its control",
    async () => {
      const style =
        "<style>.menu { display: none } @media (max-width: 600px) { .menu { display: inline } }</style>";
      const menu =
        '<button class="menu" onclick="document.getElementById(\'nav\').hidden = false">Menu</button>';
      const nav = '<div id="nav" hidden><img src="a.png"></div>';
      const files = {
        "dist/index.html": page(`${style}<h1>Home</h1>${menu}${nav}`),
      };
      const options = {
        schemes: ["light"],
        states: [{ name: "menu open", click: ".menu" }],
      };
      expect(await check(files, options)).toEqual([
        "dist/index.html: image-alt on img (light phone, menu open)",
      ]);
    },
    TIMEOUT,
  );

  it(
    "fills a field of a state, waits, and closes the state with Escape",
    async () => {
      const search =
        '<button class="search" onclick="document.getElementById(\'box\').showModal()">Search</button>';
      const field =
        "<label>Query <input id=\"q\" oninput=\"setTimeout(() => { document.getElementById('out').innerHTML = '<img src=' + this.value + '>' }, 20)\"></label>";
      const box = `<dialog id="box" aria-label="Search">${field}<div id="out"></div></dialog>`;
      const help =
        '<button class="help" onclick="document.getElementById(\'tip\').hidden = false">Help</button>';
      const tip = '<div id="tip" hidden><img id="t" src="t.png"></div>';
      const files = {
        "dist/index.html": page(`<h1>Home</h1>${search}${box}${help}${tip}`),
      };
      const options = {
        ...ONE_VIEW,
        states: [
          {
            name: "search open",
            click: ".search",
            fill: { selector: "#q", text: "a.png" },
            settle: 200,
          },
          { name: "help open", click: ".help" },
          { name: "absent", click: ".absent" },
        ],
      };
      expect(await check(files, options)).toEqual([
        'dist/index.html: image-alt on img[src="a.png"] (light desktop, search open)',
        "dist/index.html: image-alt on #t (light desktop, help open)",
      ]);
    },
    TIMEOUT,
  );

  it(
    "leaves out the violations accepted by rule, by target, or by class",
    async () => {
      const files = {
        "dist/index.html": page(
          '<h1>Home</h1><img class="deco wide" src="a.png"><img id="b" src="b.png">',
        ),
      };
      const accepting = (accepted: object[]) =>
        check(files, { ...ONE_VIEW, accepted });
      expect(await accepting([{ rule: "image-alt", class: "deco" }])).toEqual([
        "dist/index.html: image-alt on #b (light desktop)",
      ]);
      expect(await accepting([{ rule: "image-alt", target: "#b" }])).toEqual([
        "dist/index.html: image-alt on .deco (light desktop)",
      ]);
      expect(await accepting([{ rule: "image-alt" }])).toEqual([]);
      expect(
        await accepting([{ rule: "color-contrast", target: "#b" }]),
      ).toEqual([
        "dist/index.html: image-alt on .deco (light desktop)",
        "dist/index.html: image-alt on #b (light desktop)",
      ]);
    },
    TIMEOUT,
  );

  it(
    "skips a page with a file marker",
    async () => {
      const files = {
        "dist/index.html": page("<h1>Home</h1>"),
        "dist/vendor.html": page(
          '<!-- vibator-ignore-file pages-accessible: a third-party page --><img src="a.png">',
        ),
      };
      expect(await check(files, ONE_VIEW)).toEqual([]);
    },
    TIMEOUT,
  );

  it("passes a folder where every page has a file marker", async () => {
    const files = {
      "dist/index.html": page(
        '<!-- vibator-ignore-file pages-accessible: a third-party page --><img src="a.png">',
      ),
    };
    expect(await check(files)).toEqual([]);
  });

  it("reports a folder that does not exist", async () => {
    expect(await runRule(rule, { files: { "package.json": "{}" } })).toEqual([
      {
        ruleId: "pages-accessible",
        severity: "error",
        file: "dist",
        message: "The folder dist does not exist.",
        expected: "The rule checks the pages of a built site.",
        fix: "Build the project, then run vibator again.",
      },
    ]);
  });

  it("reports a folder where no page matches", async () => {
    const files = { "dist/assets/site.css": "body{}" };
    expect(await runRule(rule, { files })).toEqual([
      {
        ruleId: "pages-accessible",
        severity: "error",
        file: "dist",
        message: "No page in dist matches the files option.",
        expected: "The rule checks at least one page.",
        fix: "Set the folder and files options to the built pages.",
      },
    ]);
  });
});
