// 지킴이가 오래 매달리지 않는지: 닿지 않는 사이트는 한 번만 두드리고, 정해진 시간이 되면 그때까지 읽은 것을 남긴다.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { fetchAll } from "../../race-factory/factory/watch.mjs";
import { readAll, visitor } from "../../race-factory/factory/lines.mjs";

async function open(answer) {
  const asked = [];
  const server = createServer((request, response) => { asked.push(request.url); answer(request, response); });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { asked, origin: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } };
}
const run = (urls) => fetchAll(urls, { urls: {} }, { today: "2026-12-27", skip: () => null, perHostDelayMs: 1 });

test("닿지 않는 사이트는 robots.txt 한 번만 묻고 남은 쪽은 두드리지 않는다", async () => {
  const site = await open((request, response) => response.destroy());
  try {
    const urls = [1, 2, 3, 4].map((n) => `${site.origin}/${n}`);
    const { results, down } = await run(urls);
    assert.deepEqual(site.asked, ["/robots.txt"]);
    assert.deepEqual([...down.keys()], ["127.0.0.1"]);
    for (const url of urls) assert.equal(typeof results.get(url).status, "string"); // 못 읽은 것으로 남는다(지난 글은 그대로)
  } finally { site.close(); }
});

test("robots.txt 가 403 이면 아무 쪽도 열지 않고, 404 면 규칙이 없는 것으로 보고 읽는다", async () => {
  let code = 403;
  const site = await open((request, response) => { response.writeHead(request.url === "/robots.txt" ? code : 200, { connection: "close" }); response.end("대회일시 2027년 3월 1일"); });
  try {
    assert.equal((await run([`${site.origin}/a`])).results.get(`${site.origin}/a`).status, "robots");
    assert.deepEqual(site.asked, ["/robots.txt"]);
    code = 404;
    assert.equal((await run([`${site.origin}/a`])).results.get(`${site.origin}/a`).ok, true);
  } finally { site.close(); }
});

test("줄 뽑기: 방금 닿지 않은 사이트는 다시 묻지 않는다", async () => {
  const site = await open((request, response) => response.end("<p>글</p>"));
  try {
    assert.equal((await visitor({ down: new Set(["127.0.0.1"]) })(`${site.origin}/a`, "가람마라톤")).why, "down");
    assert.deepEqual(site.asked, []);
  } finally { site.close(); }
});

const race = (id, host) => ({ id, name: id, year: 2027, date: "2027-03-01", official_url: `https://${host}/${id}`, sources: [] });
const page = { html: "", text: "", lines: [{ kind: "date", text: "2027년 3월 1일" }] };

test("줄 뽑기: 매달린 쪽이 있어도 정해진 시간에 끝나고 읽은 것은 남는다", async () => {
  const visit = (url) => (url.includes("stuck") ? new Promise(() => {}) : Promise.resolve({ ...page, text: url }));
  const started = Date.now();
  const out = await readAll([race("a", "a.kr"), race("stuck", "b.kr"), race("c", "c.kr")], visit, { workers: 2, until: started + 100, grace: 100 });
  assert.deepEqual(Object.keys(out).sort(), ["a", "c"]);
  assert.ok(Date.now() - started < 2_000);
});

test("줄 뽑기: 시간이 지나면 새로 열지 않고, 하나도 못 연 대회는 읽었다고 적지 않는다", async () => {
  const visit = async () => { await new Promise((resolve) => setTimeout(resolve, 80)); return page; };
  assert.deepEqual(await readAll([race("a", "a.kr")], visit, { until: Date.now() - 1 }), {});
  const out = await readAll([race("a", "a.kr"), race("b", "a.kr")], visit, { until: Date.now() + 40, grace: 500 });
  assert.deepEqual(Object.keys(out), ["a"]);
});

test("줄 뽑기: 같은 사이트의 대회는 함께 열지 않는다", async () => {
  const open = new Map();
  let most = 0;
  const visit = async (url) => {
    const { hostname } = new URL(url);
    open.set(hostname, (open.get(hostname) ?? 0) + 1);
    most = Math.max(most, open.get(hostname));
    await new Promise((resolve) => setTimeout(resolve, 10));
    open.set(hostname, open.get(hostname) - 1);
    return { ...page, text: url };
  };
  const out = await readAll([race("a", "a.kr"), race("b", "a.kr"), race("c", "www.a.kr"), race("d", "d.kr")], visit, { workers: 4 });
  assert.equal(Object.keys(out).length, 4);
  assert.equal(most, 1);
});
