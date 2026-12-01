/** The `tsdoc-coverage` rule: every function carries TSDoc with complete `@param` and `@returns`. */
import { type Diagnostic, defineRule, type File, vibator } from "vibator";
import { z } from "zod";
import { guideline } from "../../guideline.ts";
import { checkFunctions, type TsdocViolation } from "../functions.ts";
import { checkCommentRuns, checkMemberComments } from "../members.ts";

/** The rule id, as ignore markers name it. */
const RULE_ID = "tsdoc-coverage";

/** The shipped TypeScript source. Tests and declaration files carry no contract. */
const SOURCES = [
  "src/**/*.{ts,tsx,mts,cts}",
  "!**/*.test.*",
  "!**/*.spec.*",
  "!**/*.d.ts",
];

const options = z.object({
  files: z
    .array(z.string())
    .default(SOURCES)
    .describe("The globs of the TypeScript files the rule reads."),
  maxCommentLines: z
    .number()
    .int()
    .positive()
    .optional()
    .describe(
      "The longest run of consecutive own-line // comments allowed. Unset, the rule allows any run.",
    ),
});

/**
 * Finds every documentation violation of one file.
 *
 * @param file - The TypeScript file.
 * @param maxCommentLines - The cap on `//` runs, or `undefined` for no cap.
 * @returns The violations, in source order.
 */
function violationsOf(
  file: File,
  maxCommentLines: number | undefined,
): TsdocViolation[] {
  const source = vibator.ts.parse(file).source;
  const runs =
    maxCommentLines === undefined
      ? []
      : checkCommentRuns(source, maxCommentLines);
  return [
    ...checkFunctions(source),
    ...checkMemberComments(source),
    ...runs,
  ].sort((left, right) => left.line - right.line);
}

/**
 * Checks one file.
 *
 * @param file - The TypeScript file.
 * @param maxCommentLines - The cap on `//` runs, or `undefined` for no cap.
 * @returns Its diagnostics.
 */
function diagnosticsOf(
  file: File,
  maxCommentLines: number | undefined,
): Diagnostic[] {
  return violationsOf(file, maxCommentLines)
    .filter(({ line }) => !vibator.ignore.line(file, line, RULE_ID))
    .map(({ line, symbol, problem }) => ({
      file: file.path,
      line,
      message: `${symbol}: ${problem}`,
      expected:
        "A TSDoc block on every function, private ones included, with @param and @returns where due.",
      fix: "Write the TSDoc block. A `//` comment above a declaration does not count.",
    }));
}

export default defineRule({
  id: RULE_ID,
  title: "Every function carries a TSDoc block, with @param and @returns",
  docs: guideline(RULE_ID),
  options,
  check: ({ files, maxCommentLines }) =>
    vibator.project.files
      .match(files)
      .filter((file) => !vibator.ignore.file(file, RULE_ID))
      .flatMap((file) => diagnosticsOf(file, maxCommentLines)),
});
