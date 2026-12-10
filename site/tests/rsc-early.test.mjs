// 첫 쪽 RSC 자료 배열을 머리에서 먼저 만든다(웹킷 .rsc 404 경주 막기). 빌드 결과가 있으면 모든 쪽에서 모듈 스크립트보다 앞에 있는지 본다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, statSync } from "node:fs";

const EARLY = "self.__VINEXT_RSC_CHUNKS__=self.__VINEXT_RSC_CHUNKS__||[]";
const root = new URL("../", import.meta.url);

test("layout 머리에 RSC 배열을 먼저 만드는 줄이 있다", () => {
  const src = readFileSync(new URL("app/layout.tsx", root), "utf8");
  assert.ok(src.includes(`"${EARLY}"`), "RSC_CHUNKS_EARLY");
  assert.match(src, /__html: RSC_CHUNKS_EARLY \}\} \/>\s*\n\s*<script dangerouslySetInnerHTML=\{\{ __html: HASH_NAV_GUARD/);
});

const dist = new URL("dist/static/", root);
test("빌드된 쪽: 배열 만드는 줄이 앱 시작 import 보다 앞", { skip: !existsSync(dist) && "빌드 결과 없음" }, () => {
  const pages = ["index.html", "today/index.html", "welcome/terms/index.html", "races/index.html", "settings/index.html"];
  for (const p of pages) {
    const f = new URL(p, dist);
    if (!existsSync(f) || !statSync(f).isFile()) continue;
    const html = readFileSync(f, "utf8");
    // 자료 줄(…||[];…push(…))이 아니라 그 줄만 있는 <script> 가 앱 시작 import(…) 보다 앞에 있어야 한다.
    const at = html.indexOf(`<script>${EARLY}</script>`);
    const boot = html.search(/<script[^>]*>import\("\/assets\//);
    assert.ok(at >= 0, `${p}: 머리 줄 없음`);
    assert.ok(boot > at, `${p}: 앱 시작 import 보다 뒤이거나 import 없음`);
  }
});
