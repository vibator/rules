/** The `pages-accessible` rule: the built pages pass axe-core in every view. */
import { resolve } from "node:path";
import { type Diagnostic, defineRule, type File, vibator } from "vibator";
import { z } from "zod";
import { guideline } from "../../guideline.ts";
import { auditView, type Sighting, type View } from "../audit.ts";
import { WCAG_TAGS } from "../axe.ts";
import type { Session } from "../namespace.ts";
import "../namespace.ts";

/** The rule id, as ignore markers name it. */
const RULE_ID = "pages-accessible";

/** The options of the rule. */
const OPTIONS = z.object({
  folder: z
    .string()
    .default("dist")
    .describe("The folder of the built site, from the project root."),
  files: z
    .array(z.string())
    .default(["**/*.html"])
    .describe("The globs of the pages the rule checks, from the folder."),
  schemes: z
    .array(z.enum(["light", "dark"]))
    .default(["light", "dark"])
    .describe("The color schemes each page is checked in."),
  viewports: z
    .array(
      z.object({
        name: z.string(),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
      }),
    )
    .default([
      { name: "desktop", width: 1280, height: 900 },
      { name: "phone", width: 390, height: 844 },
    ])
    .describe("The viewports each page is checked at."),
  tags: z
    .array(z.string())
    .default([...WCAG_TAGS])
    .describe("The axe tags of the rules to run."),
  states: z
    .array(
      z.object({
        name: z.string(),
        click: z.string(),
        fill: z.object({ selector: z.string(), text: z.string() }).optional(),
        settle: z.number().int().nonnegative().default(0),
      }),
    )
    .default([])
    .describe("What a page opens, checked after the page as it loads."),
  accepted: z
    .array(
      z.object({
        rule: z.string(),
        target: z.string().optional(),
        class: z.string().optional(),
      }),
    )
    .default([])
    .describe("The violations accepted after review."),
});

/** The options of the rule, with their defaults applied. */
type Options = z.output<typeof OPTIONS>;

/**
 * Tells whether a violation was accepted after review.
 *
 * @param seen - The violation.
 * @param accepted - The accepted violations of the options.
 * @returns True when an entry names its rule, and its target or one of its classes when the entry gives them.
 */
function isAccepted(seen: Sighting, accepted: Options["accepted"]): boolean {
  return accepted.some(
    (entry) =>
      entry.rule === seen.rule &&
      (entry.target === undefined || entry.target === seen.target) &&
      (entry.class === undefined || seen.classes.includes(entry.class)),
  );
}

/**
 * Turns the violations of a page into diagnostics, one per element and message.
 *
 * @param file - The page.
 * @param sightings - The violations of every view and state.
 * @returns The diagnostics, each with the views and states it was seen in.
 */
function diagnosticsOf(file: File, sightings: Sighting[]): Diagnostic[] {
  const states = new Map<string, string[]>();
  for (const { rule, target, message, state } of sightings) {
    const finding = `${rule} on ${target}\n${message}`;
    states.set(finding, [...(states.get(finding) ?? []), state]);
  }
  return [...states].map(([finding, seenIn]) => {
    const [element, message] = finding.split("\n");
    return {
      file: file.path,
      message: `${element} (${seenIn.join("; ")}): ${message}`,
      expected:
        "Every page passes axe-core in each color scheme, viewport, and state.",
      fix: "Fix the component or style that renders the element, then build again.",
    };
  });
}

/**
 * Checks pages in every view of the options.
 *
 * @param session - The served folder and the browser.
 * @param pages - The pages.
 * @param options - The options of the rule.
 * @returns The diagnostics, by page.
 */
async function audit(
  session: Session,
  pages: File[],
  options: Options,
): Promise<Diagnostic[]> {
  const views: View[] = options.schemes.flatMap((scheme) =>
    options.viewports.map((viewport) => ({ scheme, viewport })),
  );
  const found: Diagnostic[] = [];
  for (const file of pages) {
    const url = session.url(file.path);
    const seen = await Promise.all(
      views.map((view) =>
        auditView(session.browser, url, view, options.states, options.tags),
      ),
    );
    const kept = seen.flat().filter((s) => !isAccepted(s, options.accepted));
    found.push(...diagnosticsOf(file, kept));
  }
  return found;
}

/**
 * The diagnostic of a run that has no page to check.
 *
 * @param folder - The absolute path of the folder.
 * @param name - The folder as the options write it.
 * @returns The diagnostic, for a missing folder or for a folder without a matching page.
 */
function nothingToCheck(folder: string, name: string): Diagnostic {
  if (!vibator.project.exists(folder)) {
    return {
      file: folder,
      message: `The folder ${name} does not exist.`,
      expected: "The rule checks the pages of a built site.",
      fix: "Build the project, then run vibator again.",
    };
  }
  return {
    file: folder,
    message: `No page in ${name} matches the files option.`,
    expected: "The rule checks at least one page.",
    fix: "Set the folder and files options to the built pages.",
  };
}

export default defineRule({
  id: RULE_ID,
  title:
    "The built pages pass axe-core for WCAG 2.2 A and AA, in each color scheme and viewport",
  docs: guideline(RULE_ID),
  options: OPTIONS,
  check: async (options) => {
    const folder = resolve(vibator.project.root, options.folder);
    const pages = vibator.browser.pages(folder, options.files);
    if (pages.length === 0) return [nothingToCheck(folder, options.folder)];
    const checked = pages.filter((file) => !vibator.ignore.file(file, RULE_ID));
    if (checked.length === 0) return [];
    return vibator.browser.open(folder, (session) =>
      audit(session, checked, options),
    );
  },
});
