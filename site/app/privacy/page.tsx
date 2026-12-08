// 개인정보 처리방침 2판(웹·앱 공통). 글은 data/legal.ts — 변호사 검토 초안(legal-drafts)과 같은 자료.
// 주소는 예전 그대로 /privacy/ (정적 배포가 / 붙은 주소로 넘기므로 canonical 도 / 붙은 주소, scripts/site-routes.mjs legacyRoutes).
import type { Metadata } from "next";
import { LegalDoc } from "@/components/legal/LegalDoc";
import { PRIVACY } from "@/data/legal";

export const metadata: Metadata = {
  title: PRIVACY.title,
  description: PRIVACY.description,
  alternates: { canonical: "/privacy/" },
};

export default function PrivacyPage() {
  return <LegalDoc doc={PRIVACY} related={[{ href: "/terms/", label: "이용약관" }, { href: "/terms/location/", label: "위치기반서비스 이용약관" }, { href: "/account/delete/", label: "계정 지우기" }, { href: "/help/", label: "고객센터" }]} />;
}
