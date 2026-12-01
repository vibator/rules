/** The `no-em-dashes` rule: prose uses commas, colons, parentheses, or periods. */
import { defineRule, vibator } from "vibator";
import { z } from "zod";
import { guideline } from "../../guideline.ts";

/** The rule id, as ignore markers name it. */
const RULE_ID = "no-em-dashes";

/** U+2014, built from its code point so this file does not contain one. */
const EM_DASH = new RegExp(String.fromCodePoint(0x2014));

/** The files that carry prose: docs, code comments, and user-facing strings. */
const PROSE = [
  "**/*.{md,mdx,ts,tsx,js,jsx,mjs,cjs,json,yml,yaml,sh,html,css}",
  "!**/CHANGELOG.md",
];

export default defineRule({
  id: RULE_ID,
  title: "No em-dashes in documentation, comments, or user-facing strings",
  docs: guideline(RULE_ID),
  options: z.object({
    files: z
      .array(z.string())
      .default(PROSE)
      .describe("The globs of the files the rule reads."),
  }),
  check: ({ files }) => {
    const prose = vibator.project.files
      .match(files)
      .filter((file) => !vibator.ignore.file(file, RULE_ID));
    return vibator.text
      .search(prose, EM_DASH)
      .filter(
        (hit) => !vibator.ignore.line(prose.get(hit.file), hit.line, RULE_ID),
      )
      .map((hit) => ({
        ...hit,
        message: "The text uses an em-dash.",
        expected: "Commas, colons, parentheses, or periods.",
        fix: "Rewrite the sentence with a comma, a colon, parentheses, or two sentences.",
      }));
  },
});
