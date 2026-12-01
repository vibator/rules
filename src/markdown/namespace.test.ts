import { defineRule, vibator } from "vibator";
import { runRule } from "vibator/testing";
import { describe, expect, it } from "vitest";
import "./namespace.ts";

/** A `.remarkrc.mjs` that loads remark-frontmatter and writes `*` bullets. */
const CONFIG = `import frontmatter from ${JSON.stringify(import.meta.resolve("remark-frontmatter"))};
export default { settings: { bullet: "*" }, plugins: [frontmatter] };
`;

/** A probe rule: each test sets what it reads from the namespace. */
let probe: () => Promise<string[]> = async () => [];

const rule = defineRule({
  id: "probe",
  title: "Reports what the namespace returns",
  check: async () => (await probe()).map((message) => ({ message })),
});

/**
 * Runs the probe in a project and returns what it read.
 *
 * @param files - The project files.
 * @param read - What the probe reads from the namespace.
 * @returns The values the probe read.
 */
async function read(
  files: Record<string, string>,
  read: () => Promise<string[]>,
): Promise<string[]> {
  probe = read;
  const findings = await runRule(rule, { files });
  return findings.map(({ message }) => message);
}

/**
 * The file of the project at a root-relative path.
 *
 * @param path - The root-relative path.
 * @returns The file.
 */
function fileAt(path: string) {
  return vibator.project.files.get(`${vibator.project.root}/${path}`);
}

describe("markdown.files", () => {
  const names = async () =>
    vibator.markdown
      .files()
      .map((file) => file.name)
      .sort();

  it("lists every Markdown file of a project without a .remarkignore", async () => {
    const files = { "README.md": "# A\n", "docs/a.md": "# A\n", "a.ts": "" };
    expect(await read(files, names)).toEqual(["README.md", "a.md"]);
  });

  it("skips the files and folders .remarkignore lists", async () => {
    const files = {
      ".remarkignore": "# generated\nCHANGELOG.md\ndocs/srd/\n",
      "README.md": "# A\n",
      "CHANGELOG.md": "# A\n",
      "docs/srd/rules.md": "# A\n",
    };
    expect(await read(files, names)).toEqual(["README.md"]);
  });

  it("narrows the files to the globs", async () => {
    const files = { "README.md": "# A\n", "docs/a.md": "# A\n" };
    const narrowed = async () =>
      vibator.markdown.files(["docs/**/*.md"]).map((file) => file.name);
    expect(await read(files, narrowed)).toEqual(["a.md"]);
  });
});

describe("markdown.parse", () => {
  const types = async () => {
    const root = await vibator.markdown.parse(fileAt("a.md"));
    return (root.children ?? []).map((node) => node.type);
  };
  const content = "---\nname: a\n---\n\n# A\n";

  it("parses with plain remark when the project has no config", async () => {
    expect(await read({ "a.md": content }, types)).toEqual([
      "thematicBreak",
      "heading",
      "heading",
    ]);
  });

  it("parses with the syntax the project's plugins add", async () => {
    const files = { ".remarkrc.mjs": CONFIG, "a.md": content };
    expect(await read(files, types)).toEqual(["yaml", "heading"]);
  });
});

describe("markdown.format", () => {
  const formatted = async () => [await vibator.markdown.format(fileAt("a.md"))];

  it("formats with the defaults of remark when the project has no config", async () => {
    expect(await read({ "a.md": "- one\n" }, formatted)).toEqual(["* one\n"]);
  });

  it("formats with the settings of the project's config", async () => {
    const config = 'export default { settings: { bullet: "-" } };\n';
    const files = { ".remarkrc.mjs": config, "a.md": "* one\n" };
    expect(await read(files, formatted)).toEqual(["- one\n"]);
  });

  it("reports a config that exports no preset", async () => {
    const files = { ".remarkrc.mjs": "export const a = 1;\n", "a.md": "" };
    expect((await read(files, formatted))[0]).toMatch(
      /^Rule crashed: .*\.remarkrc\.mjs has no default export/,
    );
  });

  it("reports a config that is not a module", async () => {
    const files = { ".remarkrc.json": "{}\n", "a.md": "" };
    expect(await read(files, formatted)).toEqual([
      "Rule crashed: The markdown namespace cannot load .remarkrc.json. Move the remark configuration to .remarkrc.mjs.",
    ]);
  });
});

describe("markdown.walk and markdown.plainText", () => {
  it("lists the nodes in document order and joins their text", async () => {
    const texts = async () => {
      const root = await vibator.markdown.parse(fileAt("a.md"));
      const nodes = vibator.markdown.walk(root);
      return [
        nodes.map((node) => node.type).join(" "),
        vibator.markdown.plainText(root),
      ];
    };
    expect(await read({ "a.md": "# The `run` *loop*\n" }, texts)).toEqual([
      "root heading text inlineCode text emphasis text",
      "The run loop",
    ]);
  });
});
