import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { run } from "vibator";
import { runRule } from "vibator/testing";
import { describe, expect, it } from "vitest";
import rule, { firstDifference } from "./markdown-formatted.ts";

/** A `.remarkrc.mjs` that writes `-` bullets and `_` emphasis. */
const CONFIG = 'export default { settings: { bullet: "-", emphasis: "_" } };\n';

describe("markdown-formatted", () => {
  it("reports the first line that differs from the remark format", async () => {
    const findings = await runRule(rule, {
      files: {
        ".remarkrc.mjs": CONFIG,
        "docs/guide.md": "# Guide\n\nText.\n\n* one\n* two\n",
      },
    });
    expect(findings).toEqual([
      {
        ruleId: "markdown-formatted",
        severity: "error",
        file: "docs/guide.md",
        line: 5,
        message: "The Markdown is not formatted.",
        expected:
          "The file matches the output of remark with the project's remark configuration.",
        fix: "Run vibator with --write.",
      },
    ]);
  });

  it("passes a formatted file", async () => {
    const findings = await runRule(rule, {
      files: {
        ".remarkrc.mjs": CONFIG,
        "README.md": "# Example\n\n- one\n- _two_\n",
      },
    });
    expect(findings).toEqual([]);
  });

  it("skips the files .remarkignore lists and the files outside the globs", async () => {
    const files = {
      ".remarkignore": "CHANGELOG.md\n",
      "CHANGELOG.md": "# Changelog\n\n+ entry\n",
      "docs/a.md": "+ entry\n",
      "notes/a.md": "+ entry\n",
    };
    const options = { files: ["docs/**/*.md"] };
    const findings = await runRule(rule, { files, options });
    expect(findings.map(({ file }) => file)).toEqual(["docs/a.md"]);
  });

  it("skips a file with a file marker", async () => {
    const content =
      "<!-- vibator-ignore-file markdown-formatted: kept as published -->\n\n+ entry\n";
    expect(await runRule(rule, { files: { "a.md": content } })).toEqual([]);
  });

  it("formats the files it reported under --write", async () => {
    const root = mkdtempSync(join(tmpdir(), "vibator-rules-"));
    try {
      writeFileSync(join(root, ".remarkrc.mjs"), CONFIG);
      writeFileSync(join(root, "a.md"), "# A\n\n* one\n");
      const { findings } = await run({ root, only: [rule.id], write: true });
      expect(findings).toEqual([]);
      expect(readFileSync(join(root, "a.md"), "utf8")).toBe("# A\n\n- one\n");
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("firstDifference", () => {
  it("returns the first line that differs", () => {
    expect(firstDifference("a\nb\nc\n", "a\nB\nc\n")).toBe(2);
  });

  it("returns the last line when only the ending differs", () => {
    expect(firstDifference("a\nb", "a\nb\n")).toBe(2);
  });
});
