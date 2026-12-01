/** The `markdown-accessible` rule: Markdown reads the same with a screen reader. */
import { type Diagnostic, defineRule, type File, vibator } from "vibator";
import { z } from "zod";
import { guideline } from "../../guideline.ts";
import type { MarkdownNode } from "../namespace.ts";
import "../namespace.ts";

/** The rule id, as ignore markers name it. */
const RULE_ID = "markdown-accessible";

/** One problem in a file, before it becomes a diagnostic. */
interface Problem {
  /** The node the problem is on. */
  node: MarkdownNode;
  /** What is wrong. */
  message: string;
  /** The next action. */
  fix: string;
}

/** Link texts that say nothing about where the link goes. */
const VAGUE_LINK_TEXT = new Set([
  "here",
  "click here",
  "this",
  "link",
  "more",
  "read more",
]);

/** An HTML `<img>` tag without an `alt` attribute. `alt=""` marks decoration. */
const IMG_WITHOUT_ALT = /<img\b(?![^>]*\balt=)[^>]*>/i;

/**
 * Finds the images without alt text, in Markdown and in HTML.
 *
 * @param nodes - Every node of a file.
 * @returns A problem for each image.
 */
function missingAlt(nodes: MarkdownNode[]): Problem[] {
  return nodes
    .filter(
      (node) =>
        (node.type === "image" && !node.alt?.trim()) ||
        (node.type === "html" && IMG_WITHOUT_ALT.test(node.value ?? "")),
    )
    .map((node) => ({
      node,
      message: "The image has no alt text.",
      fix: 'Describe the image in its alt text, or use alt="" only on HTML images that are decoration.',
    }));
}

/**
 * Finds the headings that go more than one level deeper than the one before.
 *
 * @param nodes - Every node of a file.
 * @returns A problem for each skipped level.
 */
function skippedLevels(nodes: MarkdownNode[]): Problem[] {
  const headings = nodes.filter((node) => node.type === "heading");
  return headings.flatMap((node, index) => {
    const previous = headings[index - 1]?.depth ?? 0;
    const depth = node.depth ?? 1;
    if (index === 0 || depth <= previous + 1) return [];
    return [
      {
        node,
        message: `The heading jumps from level ${previous} to level ${depth}.`,
        fix: `Make it a level ${previous + 1} heading, or add the missing level.`,
      },
    ];
  });
}

/**
 * Finds the links whose text does not say where they go.
 *
 * @param nodes - Every node of a file.
 * @returns A problem for each vague link.
 */
function vagueLinks(nodes: MarkdownNode[]): Problem[] {
  return nodes
    .filter((node) => node.type === "link")
    .map((node) => ({ node, text: vibator.markdown.plainText(node).trim() }))
    .filter(({ text }) => VAGUE_LINK_TEXT.has(text.toLowerCase()))
    .map(({ node, text }) => ({
      node,
      message: `The link text "${text}" does not say where it goes.`,
      fix: "Name the destination in the link text, such as the page title.",
    }));
}

/**
 * The 1-based line a node starts on.
 *
 * @param node - The node.
 * @returns The line, or 0 for a node without a position.
 */
function lineOf(node: MarkdownNode): number {
  return node.position?.start.line ?? 0;
}

/**
 * Checks one Markdown file.
 *
 * @param file - The file.
 * @returns Its diagnostics, in document order.
 */
async function diagnosticsOf(file: File): Promise<Diagnostic[]> {
  const nodes = vibator.markdown.walk(await vibator.markdown.parse(file));
  return [...missingAlt(nodes), ...skippedLevels(nodes), ...vagueLinks(nodes)]
    .filter(({ node }) => !vibator.ignore.line(file, lineOf(node), RULE_ID))
    .sort((left, right) => lineOf(left.node) - lineOf(right.node))
    .map(({ node, message, fix }) => ({
      file: file.path,
      line: node.position?.start.line,
      column: node.position?.start.column,
      message,
      expected:
        "A reader using a screen reader gets the same information as a sighted reader.",
      fix,
    }));
}

export default defineRule({
  id: RULE_ID,
  title:
    "Markdown images have alt text, headings keep their order, and links say where they go",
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
});
