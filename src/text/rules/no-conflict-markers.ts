/** The `no-conflict-markers` rule: no file keeps a marker from an unfinished merge. */
import { type Diagnostic, defineRule, type File, vibator } from "vibator";
import { z } from "zod";
import { guideline } from "../../guideline.ts";

/** The rule id, as ignore markers name it. */
const RULE_ID = "no-conflict-markers";

/**
 * The markers git writes, at the start of a line. The trailing spaces keep a row of
 * angle brackets in prose from matching. `|||||||` appears under the `diff3` style.
 */
const CONFLICT_MARKER = /^(?:<<<<<<< |\|\|\|\|\|\|\| |={7}$|>>>>>>> )/;

/**
 * Checks one file. One merge leaves several marker lines, so the first one stands for the file.
 *
 * @param file - The file.
 * @returns One diagnostic on the first marker, or none.
 */
function diagnosticsOf(file: File): Diagnostic[] {
  const marker = vibator.text
    .lines(file)
    .find(
      (line) =>
        CONFLICT_MARKER.test(line.text) &&
        !vibator.ignore.line(file, line.number, RULE_ID),
    );
  if (marker === undefined) return [];
  return [
    {
      file: file.path,
      line: marker.number,
      message: `Unresolved merge conflict marker: ${marker.text.slice(0, 24)}`,
      expected: "No conflict markers in committed files.",
      fix: "Finish the merge and delete the <<<<<<<, =======, and >>>>>>> lines.",
    },
  ];
}

export default defineRule({
  id: RULE_ID,
  title: "No unresolved merge conflict markers",
  docs: guideline(RULE_ID),
  options: z.object({
    files: z
      .array(z.string())
      .default(["**/*"])
      .describe("The globs of the files the rule reads."),
  }),
  check: ({ files }) =>
    vibator.project.files
      .match(files)
      .filter(
        (file) =>
          !vibator.text.binary(file) && !vibator.ignore.file(file, RULE_ID),
      )
      .flatMap(diagnosticsOf),
});
