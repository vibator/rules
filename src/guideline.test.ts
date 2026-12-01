import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { guideline } from "./guideline.ts";

describe("guideline", () => {
  it("resolves the guideline of a rule in docs/rules", () => {
    expect(guideline("no-conflict-markers")).toMatch(
      /\/docs\/rules\/no-conflict-markers\.md$/,
    );
    expect(existsSync(guideline("no-conflict-markers"))).toBe(true);
  });
});
