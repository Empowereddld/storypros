// Loopback-only harness for the Nitro build. No deployment or live credentials required.
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { resolve, extname } from "node:path";
import { gzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";
const dir = resolve(".output/public");
const worker = (await import(pathToFileURL(resolve(".output/server/index.mjs")))).default;
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
};
const port = Number(process.env.PORT || 4170);
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    const file = resolve(dir, "." + url.pathname);
    if (req.method !== "GET" || url.pathname.startsWith("/__l5e/")) {
      res.writeHead(404);
      res.end();
      return;
    }
    if (file.startsWith(dir + "/") && types[extname(file)] && existsSync(file)) {
      const compress = /\.(js|css|svg)$/.test(file);
      const data = readFileSync(file);
      res.writeHead(200, {
        "content-type": types[extname(file)],
        "cache-control": "max-age=3600",
        ...(compress ? { "content-encoding": "gzip" } : {}),
      });
      res.end(compress ? gzipSync(data) : data);
      return;
    }
    const page = await worker.fetch(
      new Request(url, { headers: req.headers }),
      {},
      { waitUntil() {} },
    );
    res.writeHead(page.status, Object.fromEntries(page.headers));
    res.end(Buffer.from(await page.arrayBuffer()));
  } catch (err) {
    console.error(err);
    res.writeHead(500);
    res.end();
  }
}).listen(port, "127.0.0.1");
