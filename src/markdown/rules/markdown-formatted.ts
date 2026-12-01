/** The `markdown-formatted` rule: every Markdown file matches the remark format. */
import { type Diagnostic, defineRule, type File, vibator } from "vibator";
import { z } from "zod";
import { guideline } from "../../guideline.ts";
import "../namespace.ts";

/** The rule id, as ignore markers name it. */
const RULE_ID = "markdown-formatted";

/**
 * Finds the first line where a text differs from its formatted form.
 *
 * @param actual - The text as it is.
 * @param formatted - The text as it should be.
 * @returns The 1-based line number, the last line when only the ending differs.
 */
export function firstDifference(actual: string, formatted: string): number {
  const lines = actual.split("\n");
  const expected = formatted.split("\n");
  const index = lines.findIndex((line, i) => line !== expected[i]);
  return index === -1 ? lines.length : index + 1;
}

/**
 * Checks one Markdown file.
 *
 * @param file - The file.
 * @returns One diagnostic when the file is not formatted.
 */
async function diagnosticsOf(file: File): Promise<Diagnostic[]> {
  const formatted = await vibator.markdown.format(file);
  if (formatted === file.content) return [];
  return [
    {
      file: file.path,
      line: firstDifference(file.content, formatted),
      message: "The Markdown is not formatted.",
      expected:
        "The file matches the output of remark with the project's remark configuration.",
      fix: "Run vibator with --write.",
    },
  ];
}

export default defineRule({
  id: RULE_ID,
  title: "Markdown files match the remark format",
  docs: guideline(RULE_ID),
  options: z.object({
    files: z
      .array(z.string())
      .default(["**/*.md"])
      .describe("The globs of the Markdown files the rule reads."),
  }),
  check: async ({ files }) => {
    const checked = vibator.markdown
      .files(files)
      .filter((file) => !vibator.ignore.file(file, RULE_ID));
    return (await Promise.all(checked.map(diagnosticsOf))).flat();
  },
  fix: async (_options, report) => {
    const paths = report.diagnostics.flatMap(({ file }) => file ?? []);
    for (const path of paths) {
      const file = vibator.project.files.get(path);
      vibator.project.write(path, await vibator.markdown.format(file));
    }
  },
});
