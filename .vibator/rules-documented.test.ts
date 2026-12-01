import { runRule } from "vibator/testing";
import { describe, expect, it } from "vitest";
import rule from "./rules-documented.ts";

/** A rule module that declares its id and its guideline. */
const MODULE =
  'const RULE_ID = "no-foo";\nexport default { id: RULE_ID, docs: guideline(RULE_ID) };\n';

/** A project where the rule `no-foo` of the domain `text` is fully documented. */
const DOCUMENTED = {
  "src/text/rules/no-foo.ts": MODULE,
  "src/text/rules/no-foo.test.ts": "",
  "docs/rules/no-foo.md": "# No foo\n",
  "README.md": "| [no-foo](./docs/rules/no-foo.md) | Text |\n",
  "docs/design/text.md": "# Text domain\n\n## no-foo\n\nNo foo.\n",
};

/**
 * Runs the rule on a project and returns the next action of each finding.
 *
 * @param files - The project files.
 * @returns The `fix` of each finding.
 */
async function check(files: Record<string, string>) {
  const findings = await runRule(rule, { files });
  return findings.map(({ fix }) => fix);
}

describe("rules-documented", () => {
  it("passes a rule with a guideline, a README row, and a reference section", async () => {
    expect(await check(DOCUMENTED)).toEqual([]);
  });

  it("reports each missing piece of documentation", async () => {
    const files = { "src/text/rules/no-foo.ts": "export default {};\n" };
    expect(await check(files)).toEqual([
      "Name the file by the id of the rule, declared as RULE_ID.",
      "Pass guideline(RULE_ID) as the docs of the rule.",
      "Add the guideline docs/rules/no-foo.md.",
      "Add a row that links docs/rules/no-foo.md to the rules table of README.md.",
      'Add a "## no-foo" section to docs/design/text.md.',
    ]);
  });

  it("reports a rule whose file name is not its id", async () => {
    const files = {
      ...DOCUMENTED,
      "src/text/rules/no-foo.ts": MODULE.replace('"no-foo"', '"no-bar"'),
    };
    expect(await check(files)).toEqual([
      "Name the file by the id of the rule, declared as RULE_ID.",
    ]);
  });
});
