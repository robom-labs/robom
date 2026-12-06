// 로봄(robom.kr) 전역 문서 구조·글꼴·기본 메타데이터를 정한다.
import type { Metadata, Viewport } from "next";
import { SITE_NAME, SITE_ORIGIN, SITE_TAGLINE, SUPPORT_EMAIL } from "@/lib/site";
import { PwaCleanup } from "./PwaRegistration";
import "./globals.css";

const DESCRIPTION = "오늘 뛰기 좋은 시간, 내 목표에 맞춘 플랜, 전국 마라톤 대회와 달리기 좋은 장소까지. 휴대폰·태블릿·PC 어디서나 같은 기록으로 달려요.";

// 브라우저 UI 색을 사이트 바탕색과 맞추고, 아래 탭이 기기 안전 영역을 지키게 한다.
export const viewport: Viewport = {
  themeColor: "#fff9f5",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: `${SITE_NAME} | 달리는 모든 날의 러닝 코치`, template: `%s | ${SITE_NAME}` },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    title: SITE_TAGLINE,
    description: DESCRIPTION,
    siteName: SITE_NAME,
    url: "/",
    locale: "ko_KR",
    type: "website",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "로봄 · 러닝 코치" }],
  },
  twitter: { card: "summary_large_image", title: SITE_TAGLINE, description: DESCRIPTION, images: ["/og.png"] },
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
  alternateName: "ROBOM",
  url: `${SITE_ORIGIN}/`,
  email: SUPPORT_EMAIL,
  logo: { "@type": "ImageObject", url: `${SITE_ORIGIN}/icons/robom-512.png`, width: 512, height: 512 },
  description: SITE_TAGLINE,
};

const HASH_NAV_GUARD = `(function(){var k=function(){return location.pathname+location.search};var c=k();["pushState","replaceState"].forEach(function(m){var o=history[m];history[m]=function(){var r=o.apply(this,arguments);c=k();return r}});addEventListener("popstate",function(e){var n=k();if(n===c){e.stopImmediatePropagation();var id=decodeURIComponent(location.hash.slice(1));var el=id&&document.getElementById(id);if(el)el.scrollIntoView()}c=n},true)})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <head>
        {/* 글꼴은 같은 주소에서 직접 준다(외부 요청 없음). 숫자용 Barlow Condensed 는 첫 화면에 바로 쓰여 미리 받는다. */}
        {/* 아이콘은 같은 주소 기준 경로로 직접 적는다(메타데이터로 주면 robom.kr 절대 주소가 되어 미리보기 환경에서 바깥 요청이 생긴다). */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon-48.png" sizes="48x48" type="image/png" />
        <link rel="icon" href="/favicon-96.png" sizes="96x96" type="image/png" />
        <link rel="icon" href="/icons/robom.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/robom-180.png" sizes="180x180" />
        <link rel="preload" href="/fonts/barlow/barlow-condensed-700-italic.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-css-tags -- 글꼴 선언(76KB)은 빌드마다 이름이 바뀌지 않는 정적 파일로 두어 캐시를 오래 쓴다. */}
        <link rel="stylesheet" href="/fonts/fonts.css" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }} />
        {/* 같은 쪽 안에서 주소의 # 만 바뀌면(건너뛰기 링크·#장소 링크·뒤로) 앱 라우터가 <쪽>.rsc 를 다시 받으려다 정적 배포에서 404 를 되풀이한다.
            라우터보다 먼저(이 줄은 모듈 스크립트보다 앞서 돈다) popstate 를 잡아 # 만 바뀐 때는 라우터에 넘기지 않고 그 자리로 스크롤만 한다. */}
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
