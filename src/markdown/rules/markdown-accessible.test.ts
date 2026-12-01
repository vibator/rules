import { runRule } from "vibator/testing";
import { describe, expect, it } from "vitest";
import rule from "./markdown-accessible.ts";

/**
 * Runs the rule on one Markdown file and returns each finding's line and message.
 *
 * @param content - The Markdown text.
 * @returns The line and message of each finding.
 */
async function check(content: string) {
  const findings = await runRule(rule, { files: { "doc.md": content } });
  return findings.map(({ line, message }) => ({ line, message }));
}

describe("markdown-accessible", () => {
  it("reports an image without alt text", async () => {
    expect(await check("# Doc\n\n![](logo.svg)\n")).toEqual([
      { line: 3, message: "The image has no alt text." },
    ]);
  });

  it("reports an HTML image without an alt attribute", async () => {
    expect(await check('# Doc\n\n<img src="b.svg">\n')).toEqual([
      { line: 3, message: "The image has no alt text." },
    ]);
  });

  it('accepts alt="" on an HTML image that is decoration', async () => {
    expect(await check('# Doc\n\n<img src="a.svg" alt="">\n')).toEqual([]);
  });

  it("reports a heading that skips a level", async () => {
    expect(await check("# Doc\n\n### Details\n")).toEqual([
      { line: 3, message: "The heading jumps from level 1 to level 3." },
    ]);
  });

  it("reports link text that says nothing out of context", async () => {
    expect(await check("# Doc\n\nRead the guide [here](guide.md).\n")).toEqual([
      { line: 3, message: 'The link text "here" does not say where it goes.' },
    ]);
  });

  it("reports the findings of a file in document order", async () => {
    const content = "# Doc\n\n[more](a.md)\n\n### Deep\n\n![](a.svg)\n";
    expect((await check(content)).map(({ line }) => line)).toEqual([3, 5, 7]);
  });

  it("passes alt text, ordered headings, and descriptive links", async () => {
    expect(
      await check(
        '# Doc\n\n![The vibator mark](logo.svg)\n\n<img src="a.svg" alt="A">\n\n## Part\n\n### Detail\n\n## Next\n\nRead [the guide](guide.md).\n',
      ),
    ).toEqual([]);
  });

  it("gives each finding its position, the standard, and the next action", async () => {
    const findings = await runRule(rule, {
      files: { "docs/a.md": "# Doc\n\nSee ![](a.svg)\n" },
    });
    expect(findings).toEqual([
      {
        ruleId: "markdown-accessible",
        severity: "error",
        file: "docs/a.md",
        line: 3,
        column: 5,
        message: "The image has no alt text.",
        expected:
          "A reader using a screen reader gets the same information as a sighted reader.",
        fix: 'Describe the image in its alt text, or use alt="" only on HTML images that are decoration.',
      },
    ]);
  });

  it("skips a finding under an ignore marker, and a file with a file marker", async () => {
    const line =
      "# Doc\n\n<!-- vibator-ignore markdown-accessible: a quoted example -->\n![](a.svg)\n";
    const file =
      "<!-- vibator-ignore-file markdown-accessible: fixtures -->\n\n![](a.svg)\n";
    expect(await check(line)).toEqual([]);
    expect(await check(file)).toEqual([]);
  });

  it("skips the files .remarkignore lists and the files outside the globs", async () => {
    const files = {
      ".remarkignore": "CHANGELOG.md\n",
      "CHANGELOG.md": "![](a.svg)\n",
      "docs/a.md": "![](a.svg)\n",
      "notes/a.md": "![](a.svg)\n",
    };
    const options = { files: ["**/*.md", "!notes/**"] };
    const findings = await runRule(rule, { files, options });
    expect(findings.map(({ file }) => file)).toEqual(["docs/a.md"]);
  });
});
