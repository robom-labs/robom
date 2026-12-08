// 사이트의 공개 경로(scripts/site-routes.mjs)로 검색엔진 sitemap을 결정적으로 생성한다.
// 새 사이트 쪽·시·도별 장소·대회 상세·로봄 앱의 예전 설치/정책 주소를 담고, 미리 보기(회원 화면)·noindex 쪽·로그인 같은 쪽은 뺀다.
// lastmod 는 자료에서 정한다(scripts/sitemap-lastmod.mjs) — 같은 자료면 같은 파일이 나온다.
import { readFile, writeFile } from "node:fs/promises";
import { sitemapRoutes } from "./site-routes.mjs";
import { loadSitemapData, sitemapXml } from "./sitemap-lastmod.mjs";

const sitemapUrl = new URL("../public/sitemap.xml", import.meta.url);
const xml = sitemapXml(sitemapRoutes, await loadSitemapData());

if (process.argv.includes("--check")) {
  const current = await readFile(sitemapUrl, "utf8");
  if (current.replaceAll("\r\n", "\n") !== xml) {
    throw new Error("public/sitemap.xml이 사이트 경로 목록·자료 날짜와 다릅니다. npm run sitemap:generate를 실행하세요.");
  }
  console.log(`sitemap drift 0 · ${sitemapRoutes.length} URLs`);
} else {
  await writeFile(sitemapUrl, xml);
  console.log(`generated public/sitemap.xml · ${sitemapRoutes.length} URLs`);
}
