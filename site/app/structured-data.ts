// 첫 화면·설치 안내(/get/runningbom/) 쪽의 검색 구조화 데이터.
// 결정 2(12/10): 새 앱이 나올 때까지 앱 받기를 내렸다 → 설치 안내는 "홈 화면에 두기" 쪽이라 앱(SoftwareApplication·MobileApplication)은 싣지 않는다.
import type { FamilyApp } from "./app-data";

const SITE_ORIGIN = "https://robom.kr";

export function installLandingStructuredData(app: FamilyApp) {
  const breadcrumb = {
    "@type": "BreadcrumbList", "@id": `${SITE_ORIGIN}${app.installPath}/#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "로봄", item: `${SITE_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: "홈 화면에 두기", item: `${SITE_ORIGIN}${app.installPath}/` },
    ],
  };
  return { "@context": "https://schema.org", "@graph": [breadcrumb] };
}

/** 첫 화면: 웹사이트 하나. Organization 은 layout 이 그린다. */
export function homeStructuredData(description: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${SITE_ORIGIN}/#website`, url: `${SITE_ORIGIN}/`, name: "로봄", alternateName: ["러닝봄", "ROBOM", "robom.kr"], inLanguage: "ko-KR", description, publisher: { "@id": `${SITE_ORIGIN}/#organization` } },
    ],
  };
}
