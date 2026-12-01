/** axe-core in a Playwright page: the run and the violations it returns. */
import axe, { type AxeResults } from "axe-core";
import type { Page } from "playwright";

/** One axe violation on one element. */
export interface Violation {
  /** The id of the axe rule, such as `image-alt`. */
  rule: string;
  /** The selector of the element. */
  target: string;
  /** The classes of the element. */
  classes: string[];
  /** What axe says is wrong. */
  message: string;
}

/** The axe tags of WCAG 2.0, 2.1, and 2.2 at levels A and AA. */
export const WCAG_TAGS: readonly string[] = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22a",
  "wcag22aa",
];

/** The `class` attribute of the opening tag axe quotes for an element. */
const CLASS_ATTRIBUTE = /^<[^>]*?\sclass="([^"]*)"/;

/**
 * Reads the classes of an element from its HTML.
 *
 * @param html - The HTML of the element, starting at its opening tag.
 * @returns The classes, empty for an element without a `class` attribute.
 */
function classesOf(html: string): string[] {
  const value = CLASS_ATTRIBUTE.exec(html)?.[1] ?? "";
  return value.split(/\s+/).filter((name) => name !== "");
}

/**
 * Lists the violations of an axe result, one per element.
 *
 * @param results - The result of an axe run.
 * @returns The violations, in the order axe reports them.
 */
export function violationsOf(results: AxeResults): Violation[] {
  return results.violations.flatMap((rule) =>
    rule.nodes.map((node) => ({
      rule: rule.id,
      target: node.target.flat().join(" "),
      classes: classesOf(node.html),
      message: [...node.any, ...node.all][0]?.message ?? rule.help,
    })),
  );
}

/**
 * Runs axe-core on a page as it stands.
 *
 * @param page - The open page.
 * @param tags - The axe tags of the rules to run.
 * @returns The violations.
 */
export async function runAxe(
  page: Page,
  tags: readonly string[],
): Promise<Violation[]> {
  if (!(await page.evaluate<boolean>("'axe' in window"))) {
    await page.addScriptTag({ content: axe.source });
  }
  const options = {
    runOnly: { type: "tag", values: tags },
    resultTypes: ["violations"],
  };
  const run = `axe.run(document, ${JSON.stringify(options)})`;
  return violationsOf(await page.evaluate<AxeResults>(run));
}
