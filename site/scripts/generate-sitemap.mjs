// 사이트의 공개 경로(scripts/site-routes.mjs)로 검색엔진 sitemap을 결정적으로 생성한다.
// 새 사이트 쪽·시·도별 장소·대회 상세·예전 설치/정책 주소를 담고, 미리 보기(회원 화면)와 noindex 쪽은 뺀다.
import { readFile, writeFile } from "node:fs/promises";
import { sitemapRoutes } from "./site-routes.mjs";

const sitemapUrl = new URL("../public/sitemap.xml", import.meta.url);
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemapRoutes.map((path) => `  <url><loc>https://robom.kr${path}</loc></url>`),
  "</urlset>",
  "",
].join("\n");

if (process.argv.includes("--check")) {
  const current = await readFile(sitemapUrl, "utf8");
  if (current.replaceAll("\r\n", "\n") !== xml) {
    throw new Error("public/sitemap.xml이 사이트 경로 목록과 다릅니다. npm run sitemap:generate를 실행하세요.");
  }
  console.log(`sitemap drift 0 · ${sitemapRoutes.length} URLs`);
} else {
  await writeFile(sitemapUrl, xml);
  console.log(`generated public/sitemap.xml · ${sitemapRoutes.length} URLs`);
}
