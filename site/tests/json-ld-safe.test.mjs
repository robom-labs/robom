// 검색용 글(JSON-LD) 막음(code-map S3): 자료에 </script> 같은 글이 섞여도 <script> 밖으로 못 나가게 한다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("검색용 글(JSON-LD): 첫 화면·대회 상세·설치 쪽 모두 < > & 를 막아 넣는다(S3)", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `kit-${process.pid}`);
  const { default: worker } = await import(workerUrl.href);
  const races = JSON.parse(await readFile(new URL("../data/races.json", import.meta.url), "utf8"));
  const slug = races.races[0].id; // 대회 상세 주소는 /races/<id>/
  for (const path of ["/", `/races/${slug}`, "/get/runningbom"]) {
    const res = await worker.fetch(new Request(`https://robom.kr${path}`, { headers: { accept: "text/html" } }), { ASSETS: { fetch: async () => new Response("", { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
    assert.equal(res.status, 200, path);
    const html = await res.text();
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    assert.ok(blocks.length > 0, `${path} 에 JSON-LD 가 있다`);
    for (const block of blocks) {
      assert.ok(!/[<>]/.test(block), `${path} JSON-LD 안에 날 < > 가 없다`);
      assert.doesNotThrow(() => JSON.parse(block), path);
    }
  }
});
