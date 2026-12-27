// dist/static 을 GitHub Pages 와 비슷하게 내주는 작은 서버(폴더 → index.html, 끝 / 없는 폴더는 301, 없는 주소는 404.html).
// 사용: node scripts/serve-static.mjs [port=4193]   또는  import { startStaticServer } from "./serve-static.mjs"
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json", ".woff2": "font/woff2",
};

/** 새 화면으로 넘기는 스크립트(lib/new-ui newUiScript). 옛 화면 시험은 옛 화면을 봐야 하므로 뺀다. 넘김 자체는 e2e-page-new-ui 가 newUi: true 로 본다. */
export const NEW_UI_HOP = /<script>try\{\(function\(\)\{(?:if\(!\(matchMedia\([\s\S]{0,160}?\)return;)?var l=location,p=l\.pathname,r=[\s\S]*?<\/script>/;

export function startStaticServer({ port = 4193, newUi = false, root = resolve(fileURLToPath(new URL("..", import.meta.url)), "dist", "static") } = {}) {
  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? "/", "http://local");
    const path = normalize(decodeURIComponent(url.pathname));
    let file = join(root, path);
    try {
      if (!file.startsWith(root)) throw new Error("outside root");
      if ((await stat(file)).isDirectory()) {
        if (!url.pathname.endsWith("/")) { response.writeHead(301, { location: `${url.pathname}/${url.search}` }); response.end(); return; }
        file = join(file, "index.html");
      }
      const raw = await readFile(file);
      const body = !newUi && extname(file) === ".html" ? raw.toString("utf8").replace(NEW_UI_HOP, "") : raw;
      response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
      response.end(body);
    } catch {
      const body = await readFile(join(root, "404.html")).catch(() => "Not found");
      response.writeHead(404, { "content-type": "text/html; charset=utf-8" });
      response.end(body);
    }
  });
  return new Promise((done) => server.listen(port, "127.0.0.1", () => done(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] ?? 4193);
  await startStaticServer({ port });
  console.log(`dist/static → http://127.0.0.1:${port}`);
}
