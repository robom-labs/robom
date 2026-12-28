// 사이트의 모든 공개 경로를 한곳에서 만든다. 프리렌더·사이트맵·테스트·화면 캡처가 같은 목록을 쓴다.
import { searchRoutes } from "../lib/search-slugs.mjs";
import { readFile } from "node:fs/promises";

const siteRoot = new URL("..", import.meta.url);
const readJson = async (path) => JSON.parse(await readFile(new URL(path, siteRoot), "utf8"));

export const raceIds = (await readJson("data/races.json")).races.map((race) => race.id);
// 시·도 주소 이름은 data/regions.ts 의 slug 값을 그대로 읽는다(목록을 두 곳에 적지 않는다).
const regionsSource = await readFile(new URL("data/regions.ts", siteRoot), "utf8");
export const sidoSlugs = [...regionsSource.matchAll(/slug: "([a-z-]+)"/g)].map((match) => match[1]);
/** 행정구역이 바뀌기 전의 시·도 주소(SIDO_ALIASES). 정적 쪽은 만들되 canonical 은 새 주소, 사이트맵에는 넣지 않는다. */
export const movedSidoSlugs = [...(regionsSource.match(/SIDO_ALIASES[^{]*\{([^}]*)\}/)?.[1] ?? "").matchAll(/([a-z-]+):/g)].map((match) => match[1]);

// ── ㉒ 여는 단계(lib/site.ts 의 LAUNCH_PHASE · REVISION §65-3). 이 파일은 .ts 를 부르지 않으므로 같은 규칙을 글자로 읽는다. ──
const siteSource = await readFile(new URL("lib/site.ts", siteRoot), "utf8");
const LAUNCH_PHASES = ["open", "notice", "paid"];
/** site.ts 에 적힌 기본 단계(배포되는 값). */
export const defaultLaunchPhase = siteSource.match(/pickLaunchPhase\(process\.env\.NEXT_PUBLIC_LAUNCH_PHASE, "(\w+)"\)/)?.[1] ?? "open";
const envPhase = (process.env.NEXT_PUBLIC_LAUNCH_PHASE ?? "").trim().toLowerCase();
/** 이번 빌드의 단계(빌드 값 NEXT_PUBLIC_LAUNCH_PHASE 가 있으면 그것 · 없으면 기본). 시험 · e2e 가 빌드와 같은 갈래를 본다. */
export const launchPhase = LAUNCH_PHASES.includes(envPhase) ? envPhase : defaultLaunchPhase;
export const premiumVisible = launchPhase === "paid";
/** 새 화면(/m/)으로 넘기는 빌드인가(lib/site.ts 의 NEW_UI_ON 과 같은 규칙)와 넘기는 첫 화면들(lib/new-ui.ts). */
const envNewUi = process.env.NEXT_PUBLIC_NEW_UI;
export const newUiOn = envNewUi === "on" || (envNewUi !== "off" && /const NEW_UI_DEFAULT: boolean = true;/.test(siteSource));
/** PC 와 태블릿도 새 화면인가(lib/site.ts 의 NEW_UI_PC_ON). */
export const newUiPcOn = /const NEW_UI_PC_ON: boolean = true;/.test(siteSource);
const newUiSource = await readFile(new URL("lib/new-ui.ts", siteRoot), "utf8");
export const newUiRoutes = [...(newUiSource.match(/NEW_UI_ROUTES[^{]*\{([^}]*)\}/)?.[1] ?? "").matchAll(/"(\/[a-z/]*)":/g)].map((match) => match[1]);
/** PC 와 태블릿을 열었을 때만 더 넘기는 옛 주소(lib/new-ui NEW_UI_PC_TALK). 스크립트가 넓은 화면인지 보고 넘긴다. */
export const newUiPcRoutes = newUiPcOn ? [newUiSource.match(/NEW_UI_PC_TALK = "([^"]+)"/)?.[1]].filter(Boolean) : [];
/** open 단계에 noindex + 곧바로 넘기는 쪽(프리미엄 · 환불). 파일은 그대로 굽는다. */
export const premiumRoutes = ["/premium/", "/refund/"];
/** 사이트맵은 저장소에 든 파일(public/sitemap.xml)이라 기본 단계를 따른다 — 시험용 paid 빌드도 같은 파일로 빌드 앞 확인을 지난다. */
export const sitemapPremiumVisible = defaultLaunchPhase === "paid";

/** 로봄 새 사이트의 쪽(끝에 / 를 붙인 주소가 실제 주소다). */
export const publicRoutes = ["/", "/start/", "/races/", "/places/", "/tools/", "/places/photo-credits/", "/premium/", "/help/", "/refund/", "/account/delete/", "/login/", "/terms/location/"];
/** 열리고 검색도 막지 않지만, 검색으로 찾아올 까닭이 없어 사이트맵에는 넣지 않는 쪽(SEO_PLAN 4-6: 로그인·계정 지우기·환불·위치 약관·사진 출처).
 *  ㉒: open 단계에는 /premium/ 도 뺀다(noindex · 곧바로 넘김). */
export const sitemapSkipRoutes = ["/places/photo-credits/", "/refund/", "/account/delete/", "/login/", "/terms/location/", ...(sitemapPremiumVisible ? [] : ["/premium/"])];
export const raceRoutes = raceIds.map((id) => `/races/${id}/`);
/** 다른 대회와 하나로 합쳐진 대회의 옛 주소(lib/race-moved.ts). 쪽은 굽되(canonical 새 주소 · noindex) 사이트맵에서 뺀다. */
export const movedRaceRoutes = Object.keys((await readJson("data/races-meta.json")).moved).map((id) => `/races/${id}/`);
export const placeRoutes = sidoSlugs.map((slug) => `/places/${slug}/`);

// ── 자료로 만드는 모아 보기·코스 쪽(SEO_PLAN 5-8). 규칙은 lib/race-collections.ts 와 같다(시험이 둘이 같은지 본다). ──
// 어떤 주소가 있는지는 자료만으로 정한다(굽는 날과 무관) → 사이트맵이 자료가 바뀔 때만 바뀐다.
const racesData = (await readJson("data/races.json")).races;
const sidoSlugOf = Object.fromEntries([...regionsSource.matchAll(/\{ name: "([^"]+)", slug: "([a-z-]+)"/g)].map((match) => [match[1], match[2]]));
/** 러닝 코스 한 곳마다 쪽 하나(/places/<시·도>/<장소>/). */
export const placeDetailRoutes = (await readJson("data/places.json")).places.map((place) => `/places/${sidoSlugOf[place.sido]}/${place.id}/`);
const monthCounts = new Map();
for (const race of racesData) if (race.date) monthCounts.set(race.date.slice(0, 7), (monthCounts.get(race.date.slice(0, 7)) ?? 0) + 1);
/** 날짜가 나온 대회가 2개 이상인 달. */
export const raceMonthRoutes = [...monthCounts].filter(([, count]) => count >= 2).map(([key]) => key).sort().map((key) => `/races/month/${key}/`);
/** 대회가 하나라도 있는 시·도(행정 순서). */
export const raceRegionRoutes = Object.entries(sidoSlugOf).filter(([name]) => racesData.some((race) => race.sido === name)).map(([, slug]) => `/races/region/${slug}/`);
export const raceDistanceRoutes = ["full", "half", "10k", "5k", "trail"].map((key) => `/races/distance/${key}/`);
/** 이번 주말 대회 · 페이스 계산기 · 기온별 러닝 복장(주소 하나, 안은 굽는 날 기준). */
export const toolRoutes = ["/races/weekend/", "/tools/pace/", "/guide/what-to-wear/"];
/** 러닝 도구 쪽(대개편 11b): components/tools/tools.ts 목록의 /tools/<도구>/ 를 그대로 읽는다(도구를 더해도 이 파일은 그대로). */
const toolsSource = await readFile(new URL("components/tools/tools.ts", siteRoot), "utf8");
export const runningToolRoutes = [...toolsSource.matchAll(/href: "(\/tools\/[a-z-]+\/)"/g)].map((match) => match[1]).filter((path) => !toolRoutes.includes(path));
/** 러닝 도구 43칸(⑱-9) 가운데 쪽이 열린 것: components/tools/open-pages.ts 의 OPEN_TOOL_SLUGS(위 목록에 이미 있는 주소는 뺌). */
const openPagesSource = await readFile(new URL("components/tools/open-pages.ts", siteRoot), "utf8");
const openSlugs = [...(openPagesSource.match(/OPEN_TOOL_SLUGS[^=]*=\s*\[([^\]]*)\]/)?.[1] ?? "").matchAll(/"([a-z0-9-]+)"/g)].map((match) => match[1]);
export const engineToolRoutes = openSlugs.map((slug) => `/tools/${slug}/`).filter((path) => !toolRoutes.includes(path) && !runningToolRoutes.includes(path));
export const collectionRoutes = [...toolRoutes, ...runningToolRoutes, ...engineToolRoutes, ...raceDistanceRoutes, ...raceMonthRoutes, ...raceRegionRoutes, ...searchRoutes];
export const movedPlaceRoutes = movedSidoSlugs.map((slug) => `/places/${slug}/`);
/** 옛 도구 주소(⑥-4 주소로 옮김): open-pages.ts 의 MOVED_TOOL_PAGES. 쪽은 굽되(canonical 새 주소 · noindex) 사이트맵에서 뺀다(movedPlaceRoutes 와 같은 방식). */
export const movedToolRoutes = [...(openPagesSource.match(/MOVED_TOOL_PAGES[^=]*=\s*\{([^}]*)\}/)?.[1] ?? "").matchAll(/"(\/tools\/[a-z0-9-]+\/)":/g)].map((match) => match[1]);
/** 회원 화면 미리 보기(예시 자료). 검색에는 올리지 않는다. */
export const previewRoutes = ["/today/", "/log/", "/log/new/", "/plan/", "/plan/new/", "/train/", "/meet/", "/meet/chat/", "/me/", "/settings/"];
/** 그중 내 플랜 · 맞춤 플랜 만들기 · 훈련: 이 기기의 내 값만 그려 손님 · 회원 같은 화면 — 미리 보기 띠(예시 러너)가 없다. */
export const ownBoardRoutes = ["/plan/", "/plan/new/", "/train/"];
/** 톡방 방 창(§55, 공통 틀 없이 꽉 찬 대화 · 방은 ?room=). 검색·사이트맵에서 뺀다. */
export const chatRoomRoutes = ["/meet/chat/room/"];
// ⑲ 게시판(62-6): 목록 · 글(?id=) · 글쓰기. 스위치(board.enabled)가 꺼져 있으면 "준비 중"만 · 검색 노출 안 함(sitemap 에 없음).
export const boardRoutes = ["/board/", "/board/post/", "/board/write/"];
/** 기록 상세 미리 보기(예시 러너의 최근 기록). data/log.ts 의 detail 값을 그대로 읽는다. 검색에는 올리지 않는다. */
const logSource = await readFile(new URL("data/log.ts", siteRoot), "utf8");
export const logRoutes = [...logSource.matchAll(/detail: "([a-z0-9-]+)"/g)].map((match) => `/log/${match[1]}/`);
/** 로봄(러닝봄) 앱. 사이트가 설치 안내(/get/runningbom/)를 싣는 유일한 앱이다(ops/scripts/lib/registry.mjs 의 SITE_APP_IDS). */
export const ROBOM_APP_ID = "runningbom";
/** 예전 패밀리 앱(야외봄·청약봄·자격증봄). 12/8 피리님 결정으로 사이트에서 지웠다: 설치 안내(/get/<id>/)·QR·아이콘·/family/ 자료는 없다(404).
 *  남는 것은 개인정보 처리방침 쪽 하나씩뿐이다(아래 oldAppRoutes). */
export const oldAppIds = ["outbom", "homebom", "certbom"];
/** 예전부터 있던 주소 중 로봄 것(스토어 등록 정보·검색엔진이 가리킨다). 사이트맵에 넣는다.
 *  정적 배포(GitHub Pages)는 끝에 / 없는 주소를 / 붙은 주소로 넘기므로(301) 대표 주소·사이트맵도 / 붙은 주소다(SEO_PLAN 2-2 B). */
/** 주소는 열려 있지만 검색에서는 뺀 쪽(PLAN_354): 네이버가 이런 안내 쪽을 로봄 대신 보여 주었다. 사이트맵에 없고 noindex. */
export const legacyUnlistedRoutes = [`/get/${ROBOM_APP_ID}/`, "/licenses/"];
export const legacyRoutes = [
  "/support/",
  "/privacy/",
  `/privacy/${ROBOM_APP_ID}/`,
  "/terms/",
];
/** 예전 패밀리 앱의 개인정보 처리방침 주소. Google Play 정책상 등록 정보(registry privacy_url)가 가리키는 방침은 열려 있어야 하므로
 *  주소는 살려 두되(200), 검색에서는 빼고(noindex) 사이트맵에도 넣지 않으며, 사이트 어디에서도 링크하지 않는다. */
export const oldAppRoutes = oldAppIds.map((id) => `/privacy/${id}/`);
/** 가입 단계(로그인 뒤 처음 한 번). 검색에 올리지 않고 사이트맵에도 넣지 않는다(R5 §4-1). */
export const welcomeRoutes = ["/welcome/terms/", "/welcome/profile/", "/welcome/quiz/", "/welcome/app/"];
/** 운영 화면(숨은 주소 · 운영자만 · 사이트맵 없음). */
export const adminRoutes = ["/admin/"];
/** 검색에 올리지 않는 예전 주소. */
export const legacyHiddenRoutes = ["/open-source", "/auth/callback"];
/** 기기 연결에서 돌아오는 곳(가민 OAuth). 검색·사이트맵에서 뺀다. */
export const connectRoutes = ["/connect/garmin/callback/"];
/** 러닝 사전(대개편 14): 모음 쪽과 낱말 쪽 하나씩. data/dict/terms.ts 의 id 를 그대로 읽는다(낱말을 더해도 이 파일은 그대로). */
const dictSource = await readFile(new URL("data/dict/terms.ts", siteRoot), "utf8");
export const dictTermRoutes = [...dictSource.matchAll(/^\s+id: "([a-z0-9-]+)", word:/gm)].map((match) => `/dict/${match[1]}/`);
/** 사전 동작 쪽(⑱-17): data/moves/moves.json 의 id 를 그대로 읽는다(동작 목록은 /dict/#moves 칸). */
export const dictMoveRoutes = (await readJson("data/moves/moves.json")).moves.map((move) => `/dict/moves/${move.id}/`);
export const dictRoutes = ["/dict/", ...dictTermRoutes, ...dictMoveRoutes];

/** 검색엔진에 알리는 주소(순서 고정). */
export const sitemapRoutes = [...publicRoutes.filter((path) => !sitemapSkipRoutes.includes(path)), ...collectionRoutes, ...placeRoutes, ...placeDetailRoutes, ...raceRoutes, ...dictRoutes, ...legacyRoutes];
/** 정적 파일로 만드는 모든 주소. */
export const prerenderRoutes = [...publicRoutes, ...collectionRoutes, ...placeRoutes, ...placeDetailRoutes, ...movedPlaceRoutes, ...movedToolRoutes, ...raceRoutes, ...movedRaceRoutes, ...previewRoutes, ...chatRoomRoutes, ...boardRoutes, ...logRoutes, ...welcomeRoutes, ...connectRoutes, ...legacyRoutes, ...legacyUnlistedRoutes, ...oldAppRoutes, ...legacyHiddenRoutes, ...adminRoutes, ...dictRoutes];
