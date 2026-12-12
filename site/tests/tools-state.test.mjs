// 러닝 도구 값 기억·공유 주소(대개편 11b). 몸무게·나이·심박은 주소에 안 들어가고, 이상한 글은 버린다.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { decodeShare, encodeShare, readStored, startValues, toolStorageKey } from "../lib/tools/state.ts";

test("공유 주소: 고른 칸만, 빈 칸 빼고 쌍점은 그대로", () => {
  assert.equal(encodeShare({ d: "half", t: "1:45:00", kg: "60" }, ["d", "t"]), "?d=half&t=1:45:00");
  assert.equal(encodeShare({ d: "", t: "50:00" }, ["d", "t"]), "?t=50:00");
  assert.equal(encodeShare({}, ["d"]), "");
});

test("주소 읽기: 아는 이름만, 이상한 글(스크립트·긴 글)은 버림", () => {
  assert.deepEqual(decodeShare("?d=half&t=1:45:00&x=1", ["d", "t"]), { d: "half", t: "1:45:00" });
  assert.deepEqual(decodeShare("?d=<script>&t=1:45:00", ["d", "t"]), { t: "1:45:00" });
  assert.deepEqual(decodeShare("?t=123456789012345", ["t"]), {});
});

test("기억 읽기: 깨진 글은 {} · 모르는 칸은 버림", () => {
  assert.deepEqual(readStored('{"d":"10k","t":"50:00","zz":"1"}', ["d", "t"]), { d: "10k", t: "50:00" });
  assert.deepEqual(readStored("{깨짐", ["d"]), {});
  assert.deepEqual(readStored(null, ["d"]), {});
  assert.deepEqual(readStored('{"d":42}', ["d"]), {});
  assert.equal(toolStorageKey("pace"), "robom:tool:pace:v1");
});

test("여는 순서: 기본 < 기억 < 끼운 화면 값 < 주소", () => {
  const defaults = { d: "full", t: "4:00:00" };
  assert.deepEqual(startValues(defaults, { t: "3:30:00" }), { d: "full", t: "3:30:00" });
  assert.deepEqual(startValues(defaults, { t: "3:30:00" }, { d: "half" }, { t: "1:45:00", kg: "70" }), { d: "half", t: "1:45:00" });
});

test("몸무게·나이·심박은 공유 주소에 넣지 않는다(도구 부품의 SHARE 목록)", () => {
  const read = (name) => readFileSync(new URL(`../components/tools/${name}.tsx`, import.meta.url), "utf8");
  assert.match(read("CaloriesTool"), /const SHARE = \["d", "t"\] as const/);
  assert.match(read("HeartRateTool"), /const SHARE = \[\] as const/);
  assert.match(read("HeartRateTool"), /sync: false/);
});

test("도구 목록: 쪽 파일이 다 있고, 주소 목록(site-routes)이 /tools/* 를 모두 굽는다", async () => {
  const source = readFileSync(new URL("../components/tools/tools.ts", import.meta.url), "utf8");
  const hrefs = [...source.matchAll(/href: "(\/tools\/[a-z-]+\/)"/g)].map((match) => match[1]);
  assert.ok(hrefs.length >= 11, `도구 ${hrefs.length}개`);
  for (const href of hrefs) readFileSync(new URL(`../app${href}page.tsx`, import.meta.url));
  const { prerenderRoutes, sitemapRoutes } = await import("../scripts/site-routes.mjs");
  for (const href of hrefs) {
    assert.ok(prerenderRoutes.includes(href), `굽기: ${href}`);
    assert.ok(sitemapRoutes.includes(href), `사이트맵: ${href}`);
  }
});
