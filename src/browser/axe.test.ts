import type { AxeResults } from "axe-core";
import { describe, expect, it } from "vitest";
import { violationsOf, WCAG_TAGS } from "./axe.ts";

/**
 * Builds the part of an axe result the mapping reads.
 *
 * @param violations - The violations, each with the nodes it was found on.
 * @returns The result.
 */
function results(violations: object[]): AxeResults {
  return { violations } as unknown as AxeResults;
}

describe("violationsOf", () => {
  it("lists one violation per element, with the message of its first failed check", () => {
    const found = violationsOf(
      results([
        {
          id: "image-alt",
          help: "Images must have alternative text",
          nodes: [
            {
              target: ["img.logo"],
              html: '<img class="logo wide" src="a.png">',
              any: [{ message: "Element does not have an alt attribute" }],
              all: [],
            },
            {
              target: ["#hero > img"],
              html: '<img src="b.png">',
              any: [],
              all: [{ message: "Element has no title" }],
            },
          ],
        },
      ]),
    );
    expect(found).toEqual([
      {
        rule: "image-alt",
        target: "img.logo",
        classes: ["logo", "wide"],
        message: "Element does not have an alt attribute",
      },
      {
        rule: "image-alt",
        target: "#hero > img",
        classes: [],
        message: "Element has no title",
      },
    ]);
  });

  it("uses the help of the rule when no check carries a message", () => {
    const found = violationsOf(
      results([
        {
          id: "region",
          help: "All page content should be contained by landmarks",
          nodes: [{ target: ["p"], html: "<p>", any: [], all: [] }],
        },
      ]),
    );
    expect(found.map(({ message }) => message)).toEqual([
      "All page content should be contained by landmarks",
    ]);
  });

  it("joins the selectors of an element inside a frame or a shadow root", () => {
    const found = violationsOf(
      results([
        {
          id: "label",
          help: "Form elements must have labels",
          nodes: [
            {
              target: ["iframe", ["my-search", "input"]],
              html: '<input class="field">',
              any: [],
              all: [],
            },
          ],
        },
      ]),
    );
    expect(found.map(({ target }) => target)).toEqual([
      "iframe my-search input",
    ]);
  });

  it("returns nothing for a result without violations", () => {
    expect(violationsOf(results([]))).toEqual([]);
  });
});

describe("WCAG_TAGS", () => {
  it("names WCAG 2.0, 2.1, and 2.2 at levels A and AA", () => {
    expect(WCAG_TAGS).toEqual([
      "wcag2a",
      "wcag2aa",
      "wcag21a",
      "wcag21aa",
      "wcag22a",
      "wcag22aa",
    ]);
  });
});
