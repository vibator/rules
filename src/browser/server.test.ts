import { defineRule, vibator } from "vibator";
import { runRule } from "vibator/testing";
import { describe, expect, it } from "vitest";
import { serve } from "./server.ts";

/** The requests each test sends to the server, as paths from its origin. */
let requests: string[] = [];

const rule = defineRule({
  id: "probe-server",
  title: "Reports what the server answers",
  check: async () => {
    const served = await serve(`${vibator.project.root}/dist`);
    try {
      const answers = await Promise.all(
        requests.map(async (path) => {
          const response = await fetch(`${served.origin}${path}`);
          const type = response.headers.get("content-type") ?? "none";
          return `${response.status} ${type} ${await response.text()}`;
        }),
      );
      return answers.map((message) => ({ message }));
    } finally {
      await served.close();
    }
  },
});

/** The built folder the server serves in each test, beside a file outside it. */
const FILES = {
  "dist/index.html": "<h1>Home</h1>",
  "dist/docs/index.html": "<h1>Docs</h1>",
  "dist/assets/site.css": "body{}",
  "dist/assets/app.js": "let a;",
  "dist/data.bin": "bytes",
  "dist/empty/keep.txt": "kept",
  "secret.txt": "secret",
};

/**
 * Asks the server for some paths.
 *
 * @param paths - The request paths.
 * @returns The status, content type, and body of each answer.
 */
async function ask(...paths: string[]): Promise<string[]> {
  requests = paths;
  const findings = await runRule(rule, { files: FILES });
  return findings.map(({ message }) => message);
}

describe("serve", () => {
  it("serves a file with the content type of its extension", async () => {
    expect(await ask("/assets/site.css", "/assets/app.js")).toEqual([
      "200 text/css; charset=utf-8 body{}",
      "200 text/javascript; charset=utf-8 let a;",
    ]);
  });

  it("serves the index.html of a folder", async () => {
    expect(await ask("/", "/docs/", "/docs")).toEqual([
      "200 text/html; charset=utf-8 <h1>Home</h1>",
      "200 text/html; charset=utf-8 <h1>Docs</h1>",
      "200 text/html; charset=utf-8 <h1>Docs</h1>",
    ]);
  });

  it("ignores the query of a request", async () => {
    expect(await ask("/assets/site.css?v=2")).toEqual([
      "200 text/css; charset=utf-8 body{}",
    ]);
  });

  it("serves a file of an unknown type as bytes", async () => {
    expect(await ask("/data.bin")).toEqual([
      "200 application/octet-stream bytes",
    ]);
  });

  it("answers 404 for a missing file and for a folder without an index", async () => {
    expect(await ask("/missing.html", "/empty/")).toEqual([
      "404 text/plain; charset=utf-8 Not found",
      "404 text/plain; charset=utf-8 Not found",
    ]);
  });

  it("answers 404 for a path outside the folder and for a broken escape", async () => {
    expect(await ask("/..%2fsecret.txt", "/%E0%A4%A")).toEqual([
      "404 text/plain; charset=utf-8 Not found",
      "404 text/plain; charset=utf-8 Not found",
    ]);
  });

  it("stops answering once closed", async () => {
    let origin = "";
    const closing = defineRule({
      id: "probe-server-close",
      title: "Closes the server",
      check: async () => {
        const served = await serve(`${vibator.project.root}/dist`);
        origin = served.origin;
        await served.close();
        return [];
      },
    });
    await runRule(closing, { files: FILES });
    expect(origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    await expect(fetch(origin)).rejects.toThrow();
  });
});
