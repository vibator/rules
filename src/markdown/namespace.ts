/** The `markdown` namespace: remark with the project's own configuration. */
import { relative } from "node:path";
import { pathToFileURL } from "node:url";
import ignore, { type Ignore } from "ignore";
import { remark } from "remark";
import type { Preset } from "unified";
import { defineNamespace, type File, type FileSet, vibator } from "vibator";

/** A node of a Markdown syntax tree, with the fields the rules read. */
export interface MarkdownNode {
  /** The node type, such as `heading` or `image`. */
  type: string;
  /** The children of a parent node. */
  children?: MarkdownNode[];
  /** The text of a text, code, or HTML node. */
  value?: string;
  /** The alt text of an image. */
  alt?: string | null;
  /** The destination of a link or an image. */
  url?: string;
  /** The level of a heading, from 1 to 6. */
  depth?: number;
  /** Where the node starts in the file. */
  position?: { start: { line: number; column: number } };
}

/** A remark processor. */
type Processor = ReturnType<typeof remark>;

/** The config files that export a preset, in the order remark-cli reads them. */
const MODULE_CONFIGS = [".remarkrc.cjs", ".remarkrc.mjs", ".remarkrc.js"];

/** The config files that name plugins as strings. The namespace does not load them. */
const DATA_CONFIGS = [
  ".remarkrc",
  ".remarkrc.json",
  ".remarkrc.yaml",
  ".remarkrc.yml",
];

/** The processor of each project root, built once per process. */
const processors = new Map<string, Promise<Processor>>();

/**
 * Finds the remark config module of a project.
 *
 * @param root - The absolute project root.
 * @returns The absolute path of the config, or `undefined` when the project has none.
 * @throws Error When the project configures remark in a file that is not a module.
 */
function configPath(root: string): string | undefined {
  const present = (name: string) => vibator.project.exists(`${root}/${name}`);
  const found = MODULE_CONFIGS.find(present);
  const data = DATA_CONFIGS.find(present);
  if (found === undefined && data !== undefined) {
    throw new Error(
      `The markdown namespace cannot load ${data}. Move the remark configuration to .remarkrc.mjs.`,
    );
  }
  return found === undefined ? undefined : `${root}/${found}`;
}

/**
 * Builds the remark processor of a project from its config module.
 *
 * @param root - The absolute project root.
 * @returns remark with the preset the config exports, or plain remark without a config.
 * @throws Error When the config has no default export.
 */
async function load(root: string): Promise<Processor> {
  const path = configPath(root);
  if (path === undefined) return remark();
  const loaded: { default?: Preset } = await import(pathToFileURL(path).href);
  if (typeof loaded.default !== "object" || loaded.default === null) {
    throw new Error(`${path} has no default export with the remark preset.`);
  }
  return remark().use(loaded.default);
}

/**
 * The remark processor of the current project.
 *
 * @returns The processor, shared by every call in the process.
 */
function processor(): Promise<Processor> {
  const root = vibator.project.root;
  const cached = processors.get(root) ?? load(root);
  processors.set(root, cached);
  return cached;
}

/**
 * Reads the `.remarkignore` of a project.
 *
 * @param root - The absolute project root.
 * @returns The ignore patterns, empty when the project has no `.remarkignore`.
 */
function remarkIgnore(root: string): Ignore {
  const path = `${root}/.remarkignore`;
  const patterns = ignore();
  if (!vibator.project.exists(path)) return patterns;
  return patterns.add(vibator.project.files.get(path).content);
}

/**
 * Lists a node and every node below it, in document order.
 *
 * @param node - The node to start from.
 * @returns The node and its descendants.
 */
function walk(node: MarkdownNode): MarkdownNode[] {
  return [node, ...(node.children ?? []).flatMap(walk)];
}

/**
 * Joins the text of a node and its descendants.
 *
 * @param node - The node.
 * @returns The plain text.
 */
function plainText(node: MarkdownNode): string {
  if (node.type === "text" || node.type === "inlineCode")
    return node.value ?? "";
  return (node.children ?? []).map(plainText).join("");
}

/** Read and format Markdown with remark, configured as the project configures remark-cli. */
export const markdown = defineNamespace("markdown", {
  /**
   * The Markdown files remark-cli processes: the files in scope that match the
   * globs and that `.remarkignore` does not list.
   *
   * @param globs - The globs to match, defaulting to every `.md` file.
   * @returns The files.
   */
  files(globs: string | string[] = "**/*.md"): FileSet {
    const root = vibator.project.root;
    const ignored = remarkIgnore(root);
    return vibator.project.files
      .match(globs)
      .filter((file) => !ignored.ignores(relative(root, file.path)));
  },

  /**
   * Parses a Markdown file into its syntax tree, with the syntax the project's
   * remark plugins add.
   *
   * @param file - The Markdown file.
   * @returns The root node.
   */
  async parse(file: File): Promise<MarkdownNode> {
    return (await processor()).parse(file.content) as MarkdownNode;
  },

  /**
   * Formats a Markdown file the way `remark --output` writes it.
   *
   * @param file - The Markdown file.
   * @returns The formatted text.
   */
  async format(file: File): Promise<string> {
    const formatted = await (await processor()).process({
      path: file.path,
      value: file.content,
      cwd: vibator.project.root,
    });
    return String(formatted);
  },

  walk,
  plainText,
});

declare module "vibator" {
  interface Vibator {
    /** Read and format Markdown with remark, configured as the project configures remark-cli. */
    markdown: typeof markdown;
  }
}
