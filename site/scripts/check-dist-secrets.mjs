// 배포 직전 검사(OPS C7): 정적 배포물(dist/static)에 비밀 값·법률 문서 빈칸이 없고, 운영 빌드가 제대로 구워졌는지 본다.
// 사용: node scripts/check-dist-secrets.mjs dist/static   (환경 값 DATA_GO_KR_SERVICE_KEY 가 있으면 그 값도 찾는다)
// 찾은 값은 절대 찍지 않는다 — 파일 이름과 종류만 찍는다.
import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";

const root = resolve(process.argv[2] ?? "dist/static");
const TEXT = new Set([".html", ".js", ".mjs", ".css", ".json", ".txt", ".xml", ".svg", ".webmanifest", ".map"]);
const failures = [];
const fail = (kind, file) => failures.push(`${kind}: ${file ? relative(root, file) : "-"}`);

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (TEXT.has(extname(entry.name).toLowerCase())) yield path;
  }
}

const dataKey = (process.env.DATA_GO_KR_SERVICE_KEY ?? "").trim();
const keyForms = dataKey.length >= 16 ? [dataKey, encodeURIComponent(dataKey)] : [];
const JWT = /eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g;

function jwtRole(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(Buffer.from(payload, "base64").toString("utf8")).role ?? null;
  } catch {
    return null;
  }
}

let files = 0;
for await (const file of walk(root)) {
  files += 1;
  const text = await readFile(file, "utf8");
  // supabase-js 안에 "sb_secret_" 접두어 글자는 원래 있다 → 접두어 뒤에 진짜 열쇠 모양이 붙은 것만 잡는다.
  if (/sb_secret_[A-Za-z0-9_-]{20,}/.test(text)) fail("Supabase 비밀 열쇠(sb_secret_)", file);
  for (const token of text.match(JWT) ?? []) if (jwtRole(token) === "service_role") fail("service_role JWT", file);
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)) fail("개인 키", file);
  if (/serviceKey=(?!\*)[^&"'\s]{10,}/.test(text) || /apis\.data\.go\.kr[^"'\s]*serviceKey/.test(text)) fail("공공데이터 serviceKey 주소", file);
  if (keyForms.some((form) => text.includes(form))) fail("DATA_GO_KR_SERVICE_KEY 값", file);
  if (extname(file) === ".html" && text.includes("【")) fail("법률 문서 빈칸 【 】(data/legal.ts 를 채울 것)", file);
}
if (files === 0) fail("배포물이 비어 있음", null);

// 운영 빌드: 로그인 값이 들어갔나(공개 값 없는 빌드는 "로그인 준비 중"을 굽는다). 비상 스위치 ROBOM_LOGIN_OFF=1 이면 건너뜀.
if (process.env.ROBOM_LOGIN_OFF !== "1") try {
  const login = await readFile(join(root, "login", "index.html"), "utf8");
  if (login.includes("로그인 준비 중")) fail("로그인 공개 값이 빌드에 없음", join(root, "login", "index.html"));
} catch {
  fail("login/index.html 없음", null);
}
else console.log("check-dist-secrets: ROBOM_LOGIN_OFF=1 — 로그인 꺼진 빌드(미리 보기)");

// 기상청 예보 파일(빌드 때 받음).
try {
  const index = JSON.parse(await readFile(join(root, "weather-data", "kma", "index.json"), "utf8"));
  if (!(index.grids > 0)) fail("기상청 예보 격자 0개", null);
  const age = Date.now() - Number(index.generatedAt ?? 0);
  if (!(age >= 0 && age < 3 * 3_600_000)) fail("기상청 예보 index.json 이 이번 빌드 것이 아님", null);
  if ((await stat(join(root, "weather-data", "kma"))).isDirectory() === false) fail("weather-data/kma 없음", null);
} catch {
  fail("weather-data/kma/index.json 없음", null);
}
// 중기예보(4~10일 비 확률)는 경고만 — 없으면 대회 상세가 "대회 3일 전부터"로 물러난다(사이트는 정상).
try {
  const mid = (await readdir(join(root, "weather-data", "kma-mid"))).filter((name) => name.endsWith(".json"));
  if (mid.length < 10) console.log(`::warning::기상청 중기예보 파일 ${mid.length}/10개`);
} catch {
  console.log("::warning::weather-data/kma-mid 없음 — 4~10일 비 확률이 안 보임");
}

// 검색 파일과 숨길 쪽: robots.txt·sitemap.xml 이 robom.kr 을 가리키고, 운영자·가민 돌아오는 쪽은 noindex.
async function readText(...parts) {
  try {
    return await readFile(join(root, ...parts), "utf8");
  } catch {
    return null;
  }
}
const robots = await readText("robots.txt");
if (!robots || !robots.includes("Sitemap: https://robom.kr/sitemap.xml")) fail("robots.txt 없음·사이트맵 줄 없음", null);
const sitemap = await readText("sitemap.xml");
if (!sitemap || !sitemap.includes("<loc>https://robom.kr/</loc>")) fail("sitemap.xml 없음·robom.kr 주소 아님", null);
else if (/<loc>https:\/\/robom\.kr\/(?:admin|connect)\//.test(sitemap)) fail("sitemap.xml 에 숨길 쪽(admin·connect)", null);
for (const hidden of [["admin"], ["connect", "garmin", "callback"]]) {
  const html = await readText(...hidden, "index.html");
  if (!html) fail(`${hidden.join("/")}/index.html 없음`, null);
  else if (!/<meta name="robots" content="noindex, ?nofollow"/.test(html)) fail(`${hidden.join("/")}/ 에 noindex 없음`, null);
}
if (!(await readText("404.html"))) fail("404.html 없음", null);

if (failures.length) {
  console.error(`check-dist-secrets: ${files}개 파일 · 문제 ${failures.length}개`);
  for (const line of failures) console.error(`  ${line}`);
  process.exit(1);
}
console.log(`check-dist-secrets: ${files}개 파일 · 비밀 글자 0 · 법률 빈칸 0 · 기상청 예보 있음${process.env.ROBOM_LOGIN_OFF === "1" ? "" : " · 로그인 켜짐"}`);
