// robom.kr 이 열리고 내용이 있는지 본다(.github/workflows/site-watch.yml 이 30분마다). 돌리기: node ops/scripts/site-watch.mjs
import { pathToFileURL } from "node:url";

const HOUR = 3_600_000;
const has = (body, ...words) => words.filter((word) => !body.includes(word)).map((word) => `「${word}」 없음`)[0] ?? null;

/** 볼 것 다섯. ok(글) 은 괜찮으면 null, 아니면 까닭. more(글) 은 이어서 받아 볼 주소. */
export const CHECKS = [
  { name: "첫 화면", path: "/", ok: (body) => has(body, "<title>로봄", "</html>") },
  { name: "새 화면", path: "/m/", ok: (body) => has(body, "<title>로봄", "</html>"), more: (body) => (body.includes('name="robom-new-ui" content="off"') ? null : [...body.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map((hit) => `/m/${hit[1]}`)) }, // 일부러 끈 동안은 옛 화면으로 넘기는 쪽뿐
  { name: "오늘 날씨 자료", path: "/weather-data/kma/60-127.json", ok: (body, now) => {
    let data; try { data = JSON.parse(body); } catch { return "읽을 수 없음"; }
    if (!(data?.hours?.length >= 24)) return "시간이 모자람";
    const old = Math.floor((now - data.fetchedAt) / HOUR);
    return old < 12 ? null : `${old}시간 전 것`; // 배포가 3시간마다 새로 받는다
  } },
  { name: "대회 자료", path: "/races/", ok: (body) => { const n = new Set(body.match(/href="\/races\/[a-z0-9-]+\/"/g)).size; return n >= 100 ? null : `대회 ${n}개뿐`; } },
  { name: "로그인", path: "/login/", ok: (body, _now, env) => has(body, "<title>로그인", ...(env.ROBOM_LOGIN_OFF === "1" ? [] : ["카카오"])) },
];

/** 한 곳을 두 번까지(20초 사이) 받아 본다. */
async function look(url, ok, { get, wait }) {
  let why = "";
  for (let turn = 0; turn < 2; turn += 1) {
    if (turn) await wait(20_000);
    try {
      const got = await get(url), body = await got.text();
      why = got.status !== 200 ? `${got.status}` : ok(body) ?? "";
      if (!why) return { why: "", body };
    } catch (error) { why = error?.name === "TimeoutError" ? "답이 없음" : "연결 안 됨"; }
  }
  return { why, body: "" };
}

/** 안 되는 것의 목록(없으면 빈 배열). */
export async function watch({ base = "https://robom.kr", now = Date.now(), env = {}, get = (url) => fetch(url, { signal: AbortSignal.timeout(25_000) }), wait = (ms) => new Promise((done) => setTimeout(done, ms)) } = {}) {
  const bad = [];
  for (const { name, path, ok, more } of CHECKS) {
    const { why, body } = await look(base + path, (text) => ok(text, now, env), { get, wait });
    if (why) { bad.push(`${name}(${path}): ${why}`); continue; }
    const files = more?.(body) ?? null;
    if (files && !files.length) bad.push(`${name}(${path}): 부르는 파일이 없음`);
    for (const file of files ?? []) {
      const part = await look(base + file, (text) => (text.length > 20 && !/^\s*<!doctype/i.test(text) ? null : "빈 파일"), { get, wait });
      if (part.why) bad.push(`${name}(${file}): ${part.why}`);
    }
  }
  return bad;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bad = await watch({ env: process.env });
  console.log(bad.length ? bad.join("\n") : "모두 열림");
  if (process.env.GITHUB_OUTPUT) {
    const { appendFileSync } = await import("node:fs");
    appendFileSync(process.env.GITHUB_OUTPUT, `bad=${bad.length ? 1 : 0}\nlist<<END_OF_LIST\n${bad.join("\n")}\nEND_OF_LIST\n`);
  } else if (bad.length) process.exit(1);
}
