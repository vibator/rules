import { runRule } from "vibator/testing";
import { describe, expect, it } from "vitest";
import rule from "./tsdoc-coverage.ts";

/**
 * Runs the rule on one source file.
 *
 * @param content - The TypeScript text.
 * @param options - The rule options.
 * @returns The line and message of each finding.
 */
async function check(content: string, options?: object) {
  const findings = await runRule(rule, {
    files: { "src/a.ts": content },
    options,
  });
  return findings.map(({ line, message }) => `${line} ${message}`);
}

/** A complete TSDoc block for a function of one parameter `n`. */
const BLOCK =
  "/**\n * Doubles.\n *\n * @param n - A number.\n * @returns Twice n.\n */\n";

describe("tsdoc-coverage on functions", () => {
  it("reports a function without TSDoc", async () => {
    expect(await check("export function a() {}\n")).toEqual([
      "1 a: needs a TSDoc block",
    ]);
  });

  it("reports a default export without a name as default", async () => {
    expect(await check("export default function () {}\n")).toEqual([
      "1 default: needs a TSDoc block",
    ]);
  });

  it("reports a missing @param and a missing @returns", async () => {
    const source =
      "/** Adds. */\nexport const add = (a: number, b: number) => a + b;\n";
    expect(await check(source)).toEqual([
      '2 add: missing @param for "a"',
      '2 add: missing @param for "b"',
      "2 add: missing @returns",
    ]);
  });

  it("asks for TSDoc instead of a `//` comment on a declaration", async () => {
    const source = "// Whether it is on.\nexport const isOn = () => true;\n";
    expect(await check(source)).toEqual([
      "2 isOn: replace the `//` comment with a TSDoc block",
    ]);
  });

  it("passes a complete block", async () => {
    const source = `${BLOCK}export function double(n: number) {\n  return n * 2;\n}\n`;
    expect(await check(source)).toEqual([]);
  });

  it("checks a function expression and skips other constants", async () => {
    const source =
      "export const a = function () {};\nexport const b = 1;\nexport const [c] = [() => 1];\nlet d;\n";
    expect(await check(source)).toEqual(["1 a: needs a TSDoc block"]);
  });

  it("gives a finding the standard and the next action", async () => {
    const findings = await runRule(rule, {
      files: { "src/a.ts": "export function a() {}\n" },
    });
    expect(findings).toEqual([
      {
        ruleId: "tsdoc-coverage",
        severity: "error",
        file: "src/a.ts",
        line: 1,
        message: "a: needs a TSDoc block",
        expected:
          "A TSDoc block on every function, private ones included, with @param and @returns where due.",
        fix: "Write the TSDoc block. A `//` comment above a declaration does not count.",
      },
    ]);
  });
});

describe("tsdoc-coverage on @param", () => {
  it("lets a destructured parameter claim the next unclaimed tag", async () => {
    const documented =
      "/**\n * Runs.\n *\n * @param options - The options.\n */\nexport function run({ a }: { a: number }): void {}\n";
    const bare =
      "/** Runs. */\nexport function run({ a }: { a: number }): void {}\n";
    expect(await check(documented)).toEqual([]);
    expect(await check(bare)).toEqual([
      "2 run: missing @param for the destructured parameter",
    ]);
  });

  it("asks no @param for a this parameter", async () => {
    const source = "/** Runs. */\nexport function run(this: Window): void {}\n";
    expect(await check(source)).toEqual([]);
  });
});

describe("tsdoc-coverage on @returns", () => {
  it("asks no @returns of void, never, Promise<void>, assertions, and type predicates", async () => {
    const source = [
      "/** A. */\nexport function a(): void {}",
      "/** B. */\nexport function b(): never {\n  throw new Error();\n}",
      "/** C. */\nexport async function c(): Promise<void> {}",
      "/**\n * D.\n *\n * @param v - A value.\n */\nexport function d(v: unknown): asserts v {}",
      "/**\n * E.\n *\n * @param v - A value.\n */\nexport function e(v: unknown): v is string {\n  return true;\n}",
      "",
    ].join("\n");
    expect(await check(source)).toEqual([]);
  });

  it("reads the body of a function without a return type", async () => {
    const source = [
      "/** Returns in a branch. */\nexport function a() {\n  if (Math.random()) {\n    return 1;\n  }\n}",
      "/** Returns nothing. */\nexport function b() {\n  return;\n}",
      "/** Returns only in a nested function. */\nexport function c() {\n  [1].map(() => {\n    return 1;\n  });\n}",
      "/** An overload. */\nexport function d();",
      "",
    ].join("\n");
    expect(await check(source)).toEqual(["2 a: missing @returns"]);
  });

  it("accepts the @return spelling", async () => {
    const source =
      "/**\n * One.\n *\n * @return One.\n */\nexport const one = () => 1;\n";
    expect(await check(source)).toEqual([]);
  });
});

describe("tsdoc-coverage on classes", () => {
  it("checks methods, the constructor, and accessors under the class name", async () => {
    const source = [
      "export class A {",
      "  size = 1;",
      "  constructor() {}",
      "  run(): void {}",
      "  set name(value: string) {}",
      '  ["computed"](): void {}',
      "}",
      "",
    ].join("\n");
    expect(await check(source)).toEqual([
      "3 A.constructor: needs a TSDoc block",
      "4 A.run: needs a TSDoc block",
      "5 A.name: needs a TSDoc block",
      '6 A.["computed"]: needs a TSDoc block',
    ]);
  });

  it("takes the summary of a getter as its documentation", async () => {
    const source =
      'export class A {\n  /** The size. */\n  get size(): number {\n    return 1;\n  }\n  get name(): string {\n    return "a";\n  }\n}\n';
    expect(await check(source)).toEqual(["6 A.name: needs a TSDoc block"]);
  });

  it("names a class without a name", async () => {
    const source = "export default class {\n  run(): void {}\n}\n";
    expect(await check(source)).toEqual([
      "2 (anonymous class).run: needs a TSDoc block",
    ]);
  });
});

describe("tsdoc-coverage on members", () => {
  it("reports a member documented with a `//` comment", async () => {
    const source = [
      "export interface A {",
      "  // The size.",
      "  size: number;",
      "  /** The name. */",
      "  name: string;",
      "  bare: string;",
      "  // Runs.",
      "  run(): void;",
      "}",
      "export enum B {",
      "  // The first.",
      "  One,",
      "}",
      "",
    ].join("\n");
    expect(await check(source)).toEqual([
      "3 size: document the member with TSDoc, not a `//` comment",
      "8 run: document the member with TSDoc, not a `//` comment",
      "12 One: document the member with TSDoc, not a `//` comment",
    ]);
  });
});

describe("tsdoc-coverage on `//` runs", () => {
  const source = [
    "// one",
    "// two",
    "// three",
    "export const a = 1; // trailing",
    "// one",
    "// two",
    'export const b = "// not a comment";',
    "",
  ].join("\n");

  it("allows any run when maxCommentLines is unset", async () => {
    expect(await check(source)).toEqual([]);
  });

  it("reports a run of own-line comments longer than maxCommentLines", async () => {
    expect(await check(source, { maxCommentLines: 2 })).toEqual([
      "1 (inline comment): 3-line `//` block exceeds 2; move it into the enclosing TSDoc",
    ]);
  });
});

describe("tsdoc-coverage scope", () => {
  it("reads the shipped source and skips tests and declaration files", async () => {
    const findings = await runRule(rule, {
      files: {
        "src/a.test.ts": "function a() {}\n",
        "src/a.spec.ts": "function a() {}\n",
        "src/a.d.ts": "export function a(): void;\n",
        "scripts/a.ts": "function a() {}\n",
        "src/a.tsx": "function a() {}\n",
      },
    });
    expect(findings.map(({ file }) => file)).toEqual(["src/a.tsx"]);
  });

  it("reads the files the globs match", async () => {
    const findings = await runRule(rule, {
      files: { "scripts/a.ts": "function a() {}\n", "src/a.ts": "" },
      options: { files: ["scripts/**/*.ts"] },
    });
    expect(findings.map(({ file }) => file)).toEqual(["scripts/a.ts"]);
  });

  it("skips a declaration under an ignore marker, and a file with a file marker", async () => {
    const line =
      "// vibator-ignore tsdoc-coverage: generated\nexport function a() {}\n";
    const file =
      "// vibator-ignore-file tsdoc-coverage: generated\n\nexport function a() {}\n";
    expect(await check(line)).toEqual([]);
    expect(await check(file)).toEqual([]);
  });
});
