import { runRule } from "vibator/testing";
import { describe, expect, it } from "vitest";
import rule from "./no-conflict-markers.ts";

/** The lines an unfinished merge leaves, joined so this file holds no marker at a line start. */
const MERGE = [
  "Text",
  "<<<<<<< HEAD",
  "mine",
  "=======",
  "theirs",
  ">>>>>>> main",
];

describe("no-conflict-markers", () => {
  it("reports the first marker of a file once", async () => {
    const findings = await runRule(rule, {
      files: { "docs/notes.md": `${MERGE.join("\n")}\n` },
    });
    expect(findings).toEqual([
      {
        ruleId: "no-conflict-markers",
        severity: "error",
        file: "docs/notes.md",
        line: 2,
        message: "Unresolved merge conflict marker: <<<<<<< HEAD",
        expected: "No conflict markers in committed files.",
        fix: "Finish the merge and delete the <<<<<<<, =======, and >>>>>>> lines.",
      },
    ]);
  });

  it("reports the base marker of the diff3 style", async () => {
    const findings = await runRule(rule, {
      files: { "a.txt": "one\n||||||| base\ntwo\n" },
    });
    expect(findings.map(({ line }) => line)).toEqual([2]);
  });

  it("passes prose that only looks like a marker", async () => {
    const findings = await runRule(rule, {
      files: { "docs/notes.md": "An arrow: <<<<<<<\n=====\n<<<<<<<\n" },
    });
    expect(findings).toEqual([]);
  });

  it("skips binary files", async () => {
    const findings = await runRule(rule, {
      files: { "image.bin": `\u0000\u0001\n${MERGE.join("\n")}\n` },
    });
    expect(findings).toEqual([]);
  });

  it("skips a marker under an ignore marker, and a file with a file marker", async () => {
    const files = {
      "line.md":
        "<!-- vibator-ignore no-conflict-markers: a sample -->\n=======\n",
      "file.md": `<!-- vibator-ignore-file no-conflict-markers: a sample -->\n${MERGE.join("\n")}\n`,
    };
    expect(await runRule(rule, { files })).toEqual([]);
  });

  it("reads only the files the globs match", async () => {
    const files = {
      "src/a.ts": `${MERGE.join("\n")}\n`,
      "fixtures/a.ts": `${MERGE.join("\n")}\n`,
    };
    const options = { files: ["**/*", "!fixtures/**"] };
    const findings = await runRule(rule, { files, options });
    expect(findings.map(({ file }) => file)).toEqual(["src/a.ts"]);
  });
});
