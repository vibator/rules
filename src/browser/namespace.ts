/** The `browser` namespace: a built folder served to Chromium, and axe-core on its pages. */
import { readdirSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { type Browser, chromium, type Page } from "playwright";
import { defineNamespace, type File, vibator } from "vibator";
import { runAxe, type Violation, WCAG_TAGS } from "./axe.ts";
import { serve } from "./server.ts";

/** A built folder, served and open in a browser. */
export interface Session {
  /** Chromium, launched by Playwright. */
  browser: Browser;
  /** The address of the server, such as `http://127.0.0.1:41873`. */
  origin: string;
  /**
   * The address a file of the folder is served at.
   *
   * @param path - The absolute path of the file.
   * @returns The address, with a folder address for an `index.html`.
   */
  url(path: string): string;
}

/** The tag of a page that only sends the reader to another page. */
const REDIRECT = /http-equiv\s*=\s*["']?refresh/i;

/**
 * Resolves a folder of the project.
 *
 * @param folder - The folder, absolute or from the project root.
 * @returns The absolute path.
 */
function absolute(folder: string): string {
  return resolve(vibator.project.root, folder);
}

/**
 * Lists the HTML files of a folder, at any depth.
 *
 * @param folder - The absolute path of the folder.
 * @returns The absolute paths in order, empty when the folder does not exist.
 */
function htmlFiles(folder: string): string[] {
  if (!vibator.project.exists(folder)) return [];
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
}

/**
 * The address path of a file of a served folder.
 *
 * @param folder - The absolute path of the folder.
 * @param path - The absolute path of the file.
 * @returns The path from the origin, such as `/docs/` for `docs/index.html`.
 */
function servedPath(folder: string, path: string): string {
  const inside = relative(folder, path).split(sep).join("/");
  return `/${inside.replace(/(^|\/)index\.html$/, "$1")}`;
}

/** Serve a built folder to Chromium and run axe-core on its pages. */
export const browser = defineNamespace("browser", {
  /**
   * The HTML pages of a built folder, by path. A page that only redirects is
   * left out. Discovery does not list a build folder git ignores, so the
   * namespace reads the folder itself.
   *
   * @param folder - The folder, absolute or from the project root.
   * @param globs - The globs to match, written from the folder. Defaults to every `.html` file.
   * @returns The pages, empty when the folder does not exist.
   */
  pages(folder: string, globs: string | string[] = "**/*.html"): File[] {
    const root = absolute(folder);
    return htmlFiles(root)
      .filter((path) => vibator.glob.matches(relative(root, path), globs))
      .map((path) => vibator.project.files.get(path))
      .filter((file) => !REDIRECT.test(file.content));
  },

  /**
   * Serves a folder on a local port, launches Chromium, and runs a visit. The
   * browser and the server are closed when the visit ends, also when it throws.
   *
   * @param folder - The folder, absolute or from the project root.
   * @param visit - What to do with the browser and the served folder.
   * @returns What the visit returns.
   */
  async open<Result>(
    folder: string,
    visit: (session: Session) => Promise<Result>,
  ): Promise<Result> {
    const root = absolute(folder);
    const served = await serve(root);
    try {
      const launched = await chromium.launch();
      const url = (path: string) => `${served.origin}${servedPath(root, path)}`;
      try {
        return await visit({ browser: launched, origin: served.origin, url });
      } finally {
        await launched.close();
      }
    } finally {
      await served.close();
    }
  },

  /**
   * Runs axe-core on a page as it stands.
   *
   * @param page - The open page.
   * @param tags - The axe tags of the rules to run. Defaults to WCAG 2.2 at levels A and AA.
   * @returns One violation per element.
   */
  axe(page: Page, tags: readonly string[] = WCAG_TAGS): Promise<Violation[]> {
    return runAxe(page, tags);
  },
});

declare module "vibator" {
  interface Vibator {
    /** Serve a built folder to Chromium and run axe-core on its pages. */
    browser: typeof browser;
  }
}
