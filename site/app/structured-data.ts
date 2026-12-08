// registry 출시 상태에 맞춰 설치 페이지의 검색 구조화 데이터를 제공한다.
import type { FamilyApp } from "./app-data";

const SITE_ORIGIN = "https://robom.kr";

function softwareApplication(app: FamilyApp) {
  return {
    "@type": "SoftwareApplication",
    "@id": `${SITE_ORIGIN}${app.installPath}/#app`,
    name: app.name,
    alternateName: app.englishName,
    description: app.metadataDescription,
    url: `${SITE_ORIGIN}${app.installPath}/`,
    installUrl: app.googlePlayUrl,
    operatingSystem: "Android",
    applicationCategory: "LifestyleApplication",
    applicationVersion: app.version,
    inLanguage: "ko-KR",
    publisher: { "@id": `${SITE_ORIGIN}/#organization` },
  };
}

export function installLandingStructuredData(app: FamilyApp) {
  const breadcrumb = {
    "@type": "BreadcrumbList", "@id": `${SITE_ORIGIN}${app.installPath}/#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "로봄", item: `${SITE_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: `${app.name} 설치`, item: `${SITE_ORIGIN}${app.installPath}/` },
    ],
  };
  return { "@context": "https://schema.org", "@graph": app.status === "live" ? [breadcrumb, softwareApplication(app)] : [breadcrumb] };
}
