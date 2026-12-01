/** The Markdown domain: the `markdown` namespace and the rules written against it. */
import "./rules/markdown-accessible.ts";
import "./rules/markdown-formatted.ts";

export { type MarkdownNode, markdown } from "./namespace.ts";
