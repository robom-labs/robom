// 로봄(robom.kr) 전역 문서 구조·글꼴·기본 메타데이터를 정한다.
import { SKIN_SCRIPT } from "@/lib/skin";
import { newUiLinkScript } from "@/lib/new-ui";
import type { Metadata, Viewport } from "next";
import { APP_UA } from "@/lib/auth/app-handoff";
import { jsonLdSafe } from "@/lib/seo";
import { NEW_UI_ON, NEW_UI_PC_ON, OG_IMAGE, PLAY_URL, SITE_NAME, SITE_ORIGIN, SITE_TAGLINE, SUPPORT_EMAIL } from "@/lib/site";
import { PwaCleanup } from "./PwaRegistration";
import "./globals.css";

const DESCRIPTION = "전국 마라톤 대회 일정, 동네 러닝 코스, 오늘 뛰기 좋은 시간과 내게 맞는 훈련 플랜까지. 달리는 모든 날, 로봄 한곳에서.";

// 브라우저 UI 색을 사이트 바탕색과 맞추고, 아래 탭이 기기 안전 영역을 지키게 한다.
export const viewport: Viewport = {
  themeColor: "#1a0838",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: `${SITE_NAME} | 전국 마라톤 대회 일정, 러닝 코스, 러닝 플랜`, template: `%s | ${SITE_NAME}` },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    title: SITE_TAGLINE,
    description: DESCRIPTION,
    siteName: SITE_NAME,
    url: "/",
    locale: "ko_KR",
    type: "website",
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", title: SITE_TAGLINE, description: DESCRIPTION, images: [OG_IMAGE.url] },
  verification: {
    google: "vI5PGnioYNAnrbUh_jGdkKLstO-SAypw3ftvVMWW1T4",
    other: { "naver-site-verification": "b035d46dc4cc69df1255fa027ad8e939179f8150" },
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
  formatDetection: { telephone: false },
};

const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_ORIGIN}/#organization`,
  name: SITE_NAME,
  // "러닝봄"(Google Play 의 예전 앱 이름)으로 찾는 사람도 로봄으로 이어지게. sameAs = 같은 회사의 다른 채널(블로그·유튜브가 생기면 더함).
  alternateName: ["러닝봄", "ROBOM"],
  sameAs: [PLAY_URL],
  url: `${SITE_ORIGIN}/`,
  email: SUPPORT_EMAIL,
  logo: { "@type": "ImageObject", url: `${SITE_ORIGIN}/icons/robom-512.png`, width: 512, height: 512 },
  description: SITE_TAGLINE,
};

// 첫 쪽 RSC 자료는 쪽 안 <script> 로 __VINEXT_RSC_CHUNKS__ 에 들어온다. 웹킷에서 앱 시작 스크립트가 그 자료 줄보다 먼저 돌면
// 배열이 아직 없어 정적 배포에 없는 <쪽>.rsc 를 받으려다 404 → 한 번 새로 읽기가 된다(12/10 가입 e2e 웹킷 8번 중 2번, 사파리 사용자도 같음).
// 머리에서 빈 배열을 먼저 만들어 두면 vinext 가 "쪽 안 자료를 기다리는 길"(createProgressiveRscStream)로 간다.
const RSC_CHUNKS_EARLY = "self.__VINEXT_RSC_CHUNKS__=self.__VINEXT_RSC_CHUNKS__||[]";
// v2 틀: 창·시트 뒤로 = 닫기(lib/back-close)도 주소가 같은 칸을 쓴다. 여기서 막은 popstate 는 "robom:pop"(state 를 detail 로)으로 알려 주고,
// 주소가 해시까지 완전히 같으면(창 칸 사이를 오감) 스크롤하지 않는다. 해시만 바뀐 때는 전처럼 그 자리로 스크롤.
// 경로가 같고 ? 만 다르면(12/14) 라우터가 <경로>.rsc?… 를 받으러 가 정적 배포에서 404 → 새로 읽기가 된다. 그 칸은
//   capture 에서는 표시만 하고(화면 안에서 먼저 막는 capture 듣기 — 플랜 시작 ?step= — 가 먼저 가져가게) 보통 단계에서 막는다.
//   이 보통 단계 듣기는 머리에서 붙어 라우터 듣기보다 먼저 돈다. 그 경로를 다루는 화면이 있으면(lib/query-nav 의 표시
//   window.__robomQueryNav[경로]) "robom:pop" 다음 "robom:query-nav"({state, from, to})를 쏘고, 없으면 location.reload()(지금과 같은 새로 읽기, 404 없이).
const HASH_NAV_GUARD = `(function(){var k=function(){return location.pathname+location.search};var c=k(),p=location.pathname,h=location.hash,q=null;["pushState","replaceState"].forEach(function(m){var o=history[m];history[m]=function(){var r=o.apply(this,arguments);c=k();p=location.pathname;h=location.hash;return r}});addEventListener("hashchange",function(){h=location.hash});addEventListener("popstate",function(e){var n=k();q=null;if(n===c){e.stopImmediatePropagation();if(location.hash!==h){var id=decodeURIComponent(location.hash.slice(1));var el=id&&document.getElementById(id);if(el)el.scrollIntoView()}dispatchEvent(new CustomEvent("robom:pop",{detail:e.state}))}else if(location.pathname===p){q={e:e,f:c+h}}c=n;p=location.pathname;h=location.hash},true);addEventListener("popstate",function(e){if(!q||q.e!==e)return;var f=q.f;q=null;e.stopImmediatePropagation();var m=window.__robomQueryNav;if(!(m&&m[location.pathname]>0)){location.reload();return}dispatchEvent(new CustomEvent("robom:pop",{detail:e.state}));dispatchEvent(new CustomEvent("robom:query-nav",{detail:{state:e.state,from:f,to:k()+location.hash}}))});})();`;

// 로봄 앱 웹 화면(UA 에 RobomApp/)이면 첫 그림 전에 <html data-robom-app="1"> 을 단다. 앱은 자기 아래 탭이 있어
// 사이트 왼쪽 메뉴 줄과 휴대폰으로 보내기·앱 받기(QR)를 CSS(styles/shell.css 끝)로 숨긴다. 판별은 lib/auth/app-handoff 의 APP_UA 그대로.
export const APP_FLAG = `try{if(${APP_UA}.test(navigator.userAgent))document.documentElement.dataset.robomApp="1"}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        {/* 글꼴은 같은 주소에서 직접 준다(외부 요청 없음). 숫자용 Barlow Condensed 는 첫 화면에 바로 쓰여 미리 받는다. */}
        {/* 아이콘은 같은 주소 기준 경로로 직접 적는다(메타데이터로 주면 robom.kr 절대 주소가 되어 미리보기 환경에서 바깥 요청이 생긴다). */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png" />
        <link rel="icon" href="/favicon-96.png" sizes="96x96" type="image/png" />
        <link rel="apple-touch-icon" href="/icons/robom-180.png" sizes="180x180" />
        <link rel="preload" href="/fonts/barlow/barlow-condensed-700-italic.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-css-tags -- 글꼴 선언(76KB)은 빌드마다 이름이 바뀌지 않는 정적 파일로 두어 캐시를 오래 쓴다. */}
        <link rel="stylesheet" href="/fonts/fonts.css" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(organization) }} />
        {/* 같은 쪽 안에서 주소의 # 만 바뀌면(건너뛰기 링크·#장소 링크·뒤로) 앱 라우터가 <쪽>.rsc 를 다시 받으려다 정적 배포에서 404 를 되풀이한다.
            라우터보다 먼저(이 줄은 모듈 스크립트보다 앞서 돈다) popstate 를 잡아 # 만 바뀐 때는 라우터에 넘기지 않고 그 자리로 스크롤만 한다.
            ? 만 바뀐 뒤로·앞으로도 라우터에 넘기지 않는다 — 다루는 화면(lib/query-nav)에 알리거나, 없으면 새로 읽는다. */}
        <script dangerouslySetInnerHTML={{ __html: SKIN_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: APP_FLAG }} />
        {NEW_UI_ON && <script dangerouslySetInnerHTML={{ __html: newUiLinkScript(NEW_UI_PC_ON) }} />}
        <script dangerouslySetInnerHTML={{ __html: RSC_CHUNKS_EARLY }} />
        <script dangerouslySetInnerHTML={{ __html: HASH_NAV_GUARD }} />
      </head>
      <body>
        <a className="skip-link" href="#main">본문 바로가기</a>
        {children}
        <PwaCleanup />
      </body>
    </html>
  );
}
