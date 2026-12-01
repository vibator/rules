/** The `rules-documented` rule: every rule of the package is documented in three places. */
import { type Diagnostic, defineRule, type File, vibator } from "vibator";

/**
 * Reads a Markdown file of the repository.
 *
 * @param path - The root-relative path.
 * @returns The content, empty when the file does not exist.
 */
function contentOf(path: string): string {
  const absolute = `${vibator.project.root}/${path}`;
  if (!vibator.project.exists(absolute)) return "";
  return vibator.project.files.get(absolute).content;
}

/**
 * Finds what the documentation of one rule lacks.
 *
 * @param file - The module of the rule, at `src/<domain>/rules/<id>.ts`.
 * @returns One diagnostic per missing document, row, or section.
 */
function diagnosticsOf(file: File): Diagnostic[] {
  const id = file.name.replace(/\.ts$/, "");
  const domain = file.path.split("/").at(-3) ?? "";
  const expected = "A guideline, a README row, and a reference section.";
  const missing = [
    !file.content.includes(`const RULE_ID = "${id}";`) &&
      `Name the file by the id of the rule, declared as RULE_ID.`,
    !file.content.includes("docs: guideline(RULE_ID)") &&
      `Pass guideline(RULE_ID) as the docs of the rule.`,
    !vibator.project.exists(`${vibator.project.root}/docs/rules/${id}.md`) &&
      `Add the guideline docs/rules/${id}.md.`,
    !contentOf("README.md").includes(`[${id}](./docs/rules/${id}.md)`) &&
      `Add a row that links docs/rules/${id}.md to the rules table of README.md.`,
    !contentOf(`docs/design/${domain}.md`).includes(`\n## ${id}\n`) &&
      `Add a "## ${id}" section to docs/design/${domain}.md.`,
  ];
  return missing.flatMap((fix) =>
    fix === false
      ? []
      : [
          {
            file: file.path,
            message: `The rule "${id}" is not fully documented.`,
            expected,
            fix,
          },
        ],
  );
}

export default defineRule({
  id: "rules-documented",
  title:
    "Every rule has a guideline, a README row, and a section in the reference of its domain",
  docs: "./CLAUDE.md",
  check: () =>
    vibator.project.files
      .match(["src/*/rules/*.ts", "!**/*.test.ts"])
      .flatMap(diagnosticsOf),
});
