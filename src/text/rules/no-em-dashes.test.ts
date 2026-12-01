import { runRule } from "vibator/testing";
import { describe, expect, it } from "vitest";
import rule from "./no-em-dashes.ts";

/** An em-dash, built from its code point so this file does not contain one. */
const DASH = String.fromCodePoint(0x2014);

describe("no-em-dashes", () => {
  it("reports an em-dash in a document and in a source string", async () => {
    const findings = await runRule(rule, {
      files: {
        "README.md": `# Readme\n\nFast ${DASH} and small.\n`,
        "src/a.ts": `export const text = "one ${DASH} two";\n`,
      },
    });
    const sorted = findings.sort((left, right) =>
      (left.file ?? "").localeCompare(right.file ?? ""),
    );
    expect(sorted).toEqual([
      {
        ruleId: "no-em-dashes",
        severity: "error",
        file: "README.md",
        line: 3,
        column: 6,
        message: "The text uses an em-dash.",
        expected: "Commas, colons, parentheses, or periods.",
        fix: "Rewrite the sentence with a comma, a colon, parentheses, or two sentences.",
      },
      expect.objectContaining({ file: "src/a.ts", line: 1, column: 26 }),
    ]);
  });

  it("passes plain punctuation, the changelog, and files that carry no prose", async () => {
    const findings = await runRule(rule, {
      files: {
        "README.md": "# Readme\n\nFast, and small.\n",
        "CHANGELOG.md": `# Changelog ${DASH} generated\n`,
        "packages/a/CHANGELOG.md": `# Changelog ${DASH} generated\n`,
        "data.csv": `one ${DASH} two\n`,
      },
    });
    expect(findings).toEqual([]);
  });

  it("skips a line under an ignore marker, and a file with a file marker", async () => {
    const files = {
      "line.ts": `// vibator-ignore no-em-dashes: a quoted title\nconst title = "A ${DASH} B";\n`,
      "file.md": `<!-- vibator-ignore-file no-em-dashes: a verbatim text -->\n\nA ${DASH} B\n`,
    };
    expect(await runRule(rule, { files })).toEqual([]);
  });

  it("reads only the files the globs match", async () => {
    const files = {
      "docs/a.md": `A ${DASH} B\n`,
      "docs/CODE_OF_CONDUCT.md": `A ${DASH} B\n`,
    };
    const options = { files: ["**/*.md", "!docs/CODE_OF_CONDUCT.md"] };
    const findings = await runRule(rule, { files, options });
    expect(findings.map(({ file }) => file)).toEqual(["docs/a.md"]);
  });
});
