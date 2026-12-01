/** A static file server for a built folder, on a free local port. */
import { createServer, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, resolve, sep } from "node:path";
import { type File, vibator } from "vibator";

/** A folder being served. */
export interface Served {
  /** The address of the server, such as `http://127.0.0.1:41873`. */
  origin: string;
  /**
   * Stops the server.
   *
   * @returns A promise that settles once the server no longer listens.
   */
  close(): Promise<void>;
}

/** The content types the server sends, by extension. */
const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".wasm": "application/wasm",
  ".ogg": "audio/ogg",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

/**
 * Finds the file a request names in the served folder.
 *
 * @param folder - The absolute path of the served folder.
 * @param url - The request target, such as `/docs/?page=2`.
 * @returns The file, or `undefined` for a path outside the folder.
 * @throws URIError When the path carries a broken percent escape.
 */
function fileFor(folder: string, url: string): File | undefined {
  const { pathname } = new URL(url, "http://localhost");
  const path = resolve(folder, `.${decodeURIComponent(pathname)}`);
  if (path !== folder && !path.startsWith(`${folder}${sep}`)) return undefined;
  const index = join(path, "index.html");
  return vibator.project.files.get(
    vibator.project.exists(index) ? index : path,
  );
}

/**
 * Reads the file a request names.
 *
 * @param folder - The absolute path of the served folder.
 * @param url - The request target.
 * @returns The content type and the bytes, or `undefined` when the request names no file of the folder.
 */
function read(
  folder: string,
  url: string,
): { type: string; bytes: Buffer } | undefined {
  try {
    const file = fileFor(folder, url);
    if (file === undefined) return undefined;
    const type =
      CONTENT_TYPES[extname(file.path)] ?? "application/octet-stream";
    return { type, bytes: file.bytes };
  } catch {
    return undefined;
  }
}

/**
 * Answers one request.
 *
 * @param folder - The absolute path of the served folder.
 * @param url - The request target.
 * @param response - The response to write.
 */
function answer(folder: string, url: string, response: ServerResponse): void {
  const found = read(folder, url);
  if (found === undefined) {
    response
      .writeHead(404, { "content-type": "text/plain; charset=utf-8" })
      .end("Not found");
    return;
  }
  response.writeHead(200, { "content-type": found.type }).end(found.bytes);
}

/**
 * Serves a folder on a free local port. A folder path serves its `index.html`.
 *
 * @param folder - The absolute path of the folder.
 * @returns The origin of the server and the function that stops it.
 */
export async function serve(folder: string): Promise<Served> {
  const root = resolve(folder);
  const server = createServer((request, response) =>
    answer(root, request.url ?? "/", response),
  );
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  return {
    origin: `http://127.0.0.1:${port}`,
    close: () =>
      new Promise<void>((done) => {
        server.close(() => done());
        server.closeAllConnections();
      }),
  };
}
