// 안쪽 주소에 404 로 답하면서 글은 다 그려 주는 쪽(여수해양마라톤 등): 날짜나 접수 줄이 나올 때만 읽은 것으로 친다. 막힌 쪽(403)은 다시 두드리지 않는다.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { visitor } from "../../race-factory/factory/lines.mjs";

test("404 로 답하는 그려진 쪽: 줄이 있으면 읽고, 없으면 404 로 남긴다", async () => {
  const server = createServer((request, response) => { response.writeHead(request.url === "/shut" ? 403 : 404, { "content-type": "text/html", connection: "close" }); response.end("<html></html>"); });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const drawn = [];
  const browser = { async html(url) { drawn.push(url); return url.endsWith("/info") ? "<p>대회일시 2027년 1월 10일(일) 09:30</p><p>접수기간 2026. 11. 2. ~ 12. 18.</p>" : "<p>찾는 쪽이 없어요</p>"; } };
  try {
    const visit = visitor({ browser });
    const read = await visit(`${origin}/info`, "가람마라톤");
    assert.equal(read.drawn, true);
    assert.ok(read.lines.some((line) => line.kind === "date" && line.text.includes("2027년 1월 10일")));
    assert.equal((await visit(`${origin}/gone`, "가람마라톤")).why, "404");
    assert.equal((await visit(`${origin}/shut`, "가람마라톤")).why, "403");
    assert.deepEqual(drawn, [`${origin}/info`, `${origin}/gone`]);
    assert.equal((await visitor()(`${origin}/info`, "가람마라톤")).why, "404"); // 브라우저가 없으면 전과 같음
  } finally { server.close(); }
});
