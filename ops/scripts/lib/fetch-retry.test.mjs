import assert from "node:assert/strict";
import test from "node:test";
import { RETRY_WAITS, fetchText } from "./fetch-retry.mjs";

const run = async (answers) => {
  const slept = [];
  let asked = 0;
  const fetcher = async () => { const answer = answers[Math.min(asked, answers.length - 1)]; asked += 1; if (answer instanceof Error) throw answer; return new Response(answer[1] ?? "", { status: answer[0] }); };
  const result = await fetchText("https://example.test/", {}, { fetcher, sleep: async (ms) => { slept.push(ms); } }).catch((error) => error.message);
  return { result, asked, slept };
};

test("503 과 끊김은 쉬었다가 다시 묻고, 되면 그 값을 돌려줌", async () => {
  const { result, asked, slept } = await run([[503], new TypeError("fetch failed"), [200, '{"version":"1.2.3"}']]);
  assert.deepEqual([result.status, JSON.parse(result.text).version, asked, slept], [200, "1.2.3", 3, RETRY_WAITS.slice(0, 2)]);
});

test("네 번 다 안 되면 마지막 까닭으로 실패", async () => {
  assert.deepEqual(await run([[503]]), { result: "HTTP 503", asked: 4, slept: RETRY_WAITS });
});

test("404 와 받은 값은 다시 묻지 않음", async () => {
  const missing = await run([[404, "없음"]]);
  assert.deepEqual([missing.result.ok, missing.result.status, missing.asked], [false, 404, 1]);
  assert.equal((await run([[200, "다른 값"]])).asked, 1);
});
