/** The browser domain: the `browser` namespace and the rules written against it. */
import "./rules/pages-accessible.ts";

export type { Violation } from "./axe.ts";
export { browser, type Session } from "./namespace.ts";
