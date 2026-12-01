/** The TSDoc checks over type members, and the cap on `//` comment runs. */
import ts from "typescript";
import {
  hasLeadingComment,
  jsDocsOf,
  lineOf,
  type TsdocViolation,
} from "./functions.ts";

/**
 * Whether a node is a member documented in place: a property, a method signature, or an enum member.
 *
 * @param node - The node to test.
 * @returns True for the member forms.
 */
function isDocumentedMember(node: ts.Node): node is ts.NamedDeclaration {
  return (
    ts.isPropertySignature(node) ||
    ts.isMethodSignature(node) ||
    ts.isPropertyDeclaration(node) ||
    ts.isEnumMember(node)
  );
}

/**
 * Reports every member documented with a `//` comment instead of TSDoc.
 *
 * @param source - The file to scan.
 * @returns The violations found.
 */
export function checkMemberComments(source: ts.SourceFile): TsdocViolation[] {
  const violations: TsdocViolation[] = [];
  const visit = (node: ts.Node): void => {
    if (
      isDocumentedMember(node) &&
      jsDocsOf(node).length === 0 &&
      hasLeadingComment(source, node)
    ) {
      violations.push({
        line: lineOf(source, node.getStart()),
        symbol: node.name?.getText(source) ?? "(member)",
        problem: "document the member with TSDoc, not a `//` comment",
      });
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(source, visit);
  return violations;
}

/**
 * The offsets of the `//` comments around one node.
 *
 * @param source - The file being scanned.
 * @param node - The node.
 * @returns The start offset of each `//` comment.
 */
function lineCommentStarts(source: ts.SourceFile, node: ts.Node): number[] {
  const position = node.getFullStart();
  return [
    ...(ts.getLeadingCommentRanges(source.text, position) ?? []),
    ...(ts.getTrailingCommentRanges(source.text, position) ?? []),
  ]
    .filter((range) => range.kind === ts.SyntaxKind.SingleLineCommentTrivia)
    .map((range) => range.pos);
}

/**
 * The lines holding a `//` comment that opens its own line. The ranges come from
 * the trivia of the parsed tree, so a `//` inside a string or a TSDoc block is not counted.
 *
 * @param source - The file to scan.
 * @returns The 1-based line numbers, in source order.
 */
function ownLineComments(source: ts.SourceFile): number[] {
  const starts = new Set<number>();
  const visit = (node: ts.Node): void => {
    for (const start of lineCommentStarts(source, node)) starts.add(start);
    node.getChildren(source).forEach(visit);
  };
  visit(source);
  const lineStarts = source.getLineStarts();
  return [...starts]
    .sort((left, right) => left - right)
    .filter((start) => {
      const lineStart = lineStarts[lineOf(source, start) - 1] ?? 0;
      return source.text.slice(lineStart, start).trim() === "";
    })
    .map((start) => lineOf(source, start));
}

/**
 * Groups consecutive comment lines into runs.
 *
 * @param lines - The own-line comment lines, in source order.
 * @returns The length of each run, keyed by its first line.
 */
function runLengths(lines: number[]): Map<number, number> {
  const runs = new Map<number, number>();
  let start = -1;
  let previous = -2;
  for (const line of lines) {
    if (line !== previous + 1) start = line;
    runs.set(start, (runs.get(start) ?? 0) + 1);
    previous = line;
  }
  return runs;
}

/**
 * Reports every run of `//` lines longer than the cap. Past the cap, the run is
 * an explanation that belongs in the enclosing TSDoc.
 *
 * @param source - The file to scan.
 * @param cap - The longest run allowed.
 * @returns The violations found.
 */
export function checkCommentRuns(
  source: ts.SourceFile,
  cap: number,
): TsdocViolation[] {
  return [...runLengths(ownLineComments(source))]
    .filter(([, length]) => length > cap)
    .map(([line, length]) => ({
      line,
      symbol: "(inline comment)",
      problem: `${length}-line \`//\` block exceeds ${cap}; move it into the enclosing TSDoc`,
    }));
}
