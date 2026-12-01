/** The guideline path of a rule. */
import { fileURLToPath } from "node:url";

/**
 * Resolves the guideline of a rule, in the `docs/rules/` folder of the package.
 *
 * @param id - The rule id.
 * @returns The absolute path of the guideline.
 */
export function guideline(id: string): string {
  return fileURLToPath(new URL(`../docs/rules/${id}.md`, import.meta.url));
}
