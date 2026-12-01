import { defineRule, vibator } from "vibator";
import { runRule } from "vibator/testing";
import { describe, expect, it } from "vitest";
import "./namespace.ts";

/** A probe rule: each test sets what it reads from the namespace. */
let probe: () => Promise<string[]> = async () => [];

const rule = defineRule({
  id: "probe-browser",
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
 * A built page with a language, a title, and the given body.
 *
 * @param body - The contents of its main landmark.
 * @returns The HTML of the page.
 */
function html(body: string): string {
  return `<!doctype html><html lang="en"><head><title>Page</title></head><body><main>${body}</main></body></html>`;
}

/**
 * The root-relative paths of some files.
 *
 * @param files - The files.
 * @returns Their paths from the project root.
 */
function relativePaths(files: readonly { path: string }[]): string[] {
  return files.map(({ path }) => path.slice(vibator.project.root.length + 1));
}

describe("browser.pages", () => {
  const SITE = {
    "dist/index.html": html("<h1>Home</h1>"),
    "dist/docs/index.html": html("<h1>Docs</h1>"),
    "dist/docs/drafts/a.html": html("<h1>Draft</h1>"),
    "dist/old/index.html": '<meta http-equiv="refresh" content="0;url=/">',
    "dist/assets/site.css": "body{}",
    "site/index.html": html("<h1>Source</h1>"),
  };

  it("lists the HTML pages of a folder by path, without the redirect pages", async () => {
    const pages = async () => relativePaths(vibator.browser.pages("dist"));
    expect(await read(SITE, pages)).toEqual([
      "dist/docs/drafts/a.html",
      "dist/docs/index.html",
      "dist/index.html",
    ]);
  });

  it("keeps the pages that match globs written from the folder", async () => {
    const pages = async () =>
      relativePaths(
        vibator.browser.pages("dist", ["docs/**", "!**/drafts/**"]),
      );
    expect(await read(SITE, pages)).toEqual(["dist/docs/index.html"]);
  });

  it("takes an absolute folder", async () => {
    const pages = async () =>
      relativePaths(vibator.browser.pages(`${vibator.project.root}/site`));
    expect(await read(SITE, pages)).toEqual(["site/index.html"]);
  });

  it("lists nothing for a folder that does not exist", async () => {
    const pages = async () => relativePaths(vibator.browser.pages("build"));
    expect(await read(SITE, pages)).toEqual([]);
  });
});

describe("browser.open", () => {
  const SITE = {
    "dist/index.html": html("<h1>Home</h1>"),
    "dist/docs/index.html": html("<h1>Docs</h1>"),
    "dist/docs/a.html": html("<h1>A</h1>"),
  };

  it("serves the folder to Chromium and returns what the visit returns", async () => {
    const headings = () =>
      vibator.browser.open("dist", async ({ browser, origin }) => {
        const page = await browser.newPage();
        await page.goto(`${origin}/docs/`);
        return [(await page.locator("h1").textContent()) ?? ""];
      });
    expect(await read(SITE, headings)).toEqual(["Docs"]);
  }, 60_000);

  it("gives the address of each file of the folder", async () => {
    const addresses = () =>
      vibator.browser.open("dist", async ({ origin, url }) => {
        const root = `${vibator.project.root}/dist`;
        return ["index.html", "docs/index.html", "docs/a.html"].map((path) =>
          url(`${root}/${path}`).slice(origin.length),
        );
      });
    expect(await read(SITE, addresses)).toEqual([
      "/",
      "/docs/",
      "/docs/a.html",
    ]);
  }, 60_000);

  it("closes the browser and the server after the visit, and after a visit that throws", async () => {
    const left: { connected: () => boolean; origin: string }[] = [];
    const visits = async () => {
      await vibator.browser.open("dist", async ({ browser, origin }) => {
        left.push({ connected: () => browser.isConnected(), origin });
      });
      const failed = vibator.browser.open("dist", async (session) => {
        left.push({
          connected: () => session.browser.isConnected(),
          origin: session.origin,
        });
        throw new Error("The visit failed.");
      });
      return [await failed.then(() => "resolved").catch(String)];
    };
    expect(await read(SITE, visits)).toEqual(["Error: The visit failed."]);
    expect(left.map(({ connected }) => connected())).toEqual([false, false]);
    for (const { origin } of left) {
      await expect(fetch(origin)).rejects.toThrow();
    }
  }, 60_000);
});

describe("browser.axe", () => {
  const SITE = {
    "dist/index.html": html(
      '<h1>Home</h1><h3>Deep</h3><img class="logo wide" src="a.png">',
    ),
  };

  /**
   * Opens the home page and runs axe on it twice.
   *
   * @param tags - The axe tags, or nothing for the default.
   * @returns The violations of each run, as `rule on target [classes]`.
   */
  function audit(tags?: readonly string[]): Promise<string[]> {
    return vibator.browser.open("dist", async ({ browser, origin }) => {
      const page = await browser.newPage();
      await page.goto(origin);
      const runs = [
        await vibator.browser.axe(page, tags),
        await vibator.browser.axe(page, tags),
      ];
      return runs.flatMap((found) =>
        found.map(
          ({ rule, target, classes }) =>
            `${rule} on ${target} [${classes.join(" ")}]`,
        ),
      );
    });
  }

  it("reports the WCAG 2.2 A and AA violations of the page as it stands", async () => {
    expect(await read(SITE, () => audit())).toEqual([
      "image-alt on img [logo wide]",
      "image-alt on img [logo wide]",
    ]);
  }, 60_000);

  it("runs the rules of the tags it is given", async () => {
    expect(await read(SITE, () => audit(["best-practice"]))).toEqual([
      "heading-order on h3 []",
      "heading-order on h3 []",
    ]);
  }, 60_000);
});
