// IndexNow(바뀐 주소를 검색엔진에 바로 알리기, 무료 · 네이버·Bing 등 지원, SEO_PLAN 4-6).
// 키 파일은 사이트 맨 위 public/<키>.txt 에 공개로 둔다(규약상 비밀이 아니다).
//   node scripts/indexnow.mjs changed <예전 sitemap.xml> <새 sitemap.xml>   → 새로 생기거나 lastmod 가 바뀐 주소만 한 줄씩
//   INDEXNOW_URLS="…" node scripts/indexnow.mjs ping                         → 그 주소들을 알림(실패해도 0 으로 끝남: 배포를 막지 않는다)
import { readdir, readFile } from "node:fs/promises";

const HOST = "robom.kr";
const ENDPOINTS = ["https://api.indexnow.org/indexnow", "https://searchadvisor.naver.com/indexnow"];
const MAX_URLS = 10_000;

/** sitemap 글에서 주소 → lastmod(없으면 "") */
export function sitemapEntries(xml) {
  return new Map([...String(xml).matchAll(/<loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map((match) => [match[1], match[2] ?? ""]));
}

/** 새로 생긴 주소와 lastmod 가 바뀐 주소(예전 sitemap 을 못 받았으면 빈 목록 — 모든 주소를 한꺼번에 보내지 않는다). */
export function changedUrls(oldXml, newXml) {
  const before = sitemapEntries(oldXml);
  if (!before.size) return [];
  return [...sitemapEntries(newXml)].filter(([url, lastmod]) => url.startsWith(`https://${HOST}/`) && (!before.has(url) || before.get(url) !== lastmod)).map(([url]) => url).slice(0, MAX_URLS);
}

export async function indexNowKey() {
  const files = await readdir(new URL("../public/", import.meta.url));
  const keyFile = files.find((name) => /^[0-9a-f]{32}\.txt$/.test(name));
  if (!keyFile) throw new Error("public/<키>.txt 없음");
  const key = (await readFile(new URL(`../public/${keyFile}`, import.meta.url), "utf8")).trim();
  if (`${key}.txt` !== keyFile) throw new Error("키 파일 이름과 내용이 다름");
  return key;
}

const [command, ...rest] = process.argv.slice(2);
if (command === "changed") {
  const [oldPath, newPath] = rest;
  const oldXml = await readFile(oldPath, "utf8").catch(() => "");
  process.stdout.write(changedUrls(oldXml, await readFile(newPath, "utf8")).map((url) => `${url}\n`).join(""));
} else if (command === "ping") {
  const urlList = (process.env.INDEXNOW_URLS ?? "").split(/\s+/).filter((url) => url.startsWith(`https://${HOST}/`)).slice(0, MAX_URLS);
  if (!urlList.length) {
    console.log("IndexNow: 바뀐 주소 없음 — 보내지 않음");
  } else {
    const key = await indexNowKey();
    const body = JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList });
    for (const endpoint of ENDPOINTS) {
      try {
        const response = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body, signal: AbortSignal.timeout(20_000) });
        console.log(`IndexNow ${new URL(endpoint).host}: ${response.status} · 주소 ${urlList.length}개`);
      } catch (error) {
        console.log(`::warning::IndexNow ${new URL(endpoint).host} 실패(배포는 그대로): ${error.message}`);
      }
    }
  }
}
