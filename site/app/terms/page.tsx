// 이용약관 2판(웹·앱 공통). 글은 data/legal.ts — 변호사 검토 초안(legal-drafts)과 같은 자료.
// 주소는 예전 그대로 /terms/ (정적 배포가 / 붙은 주소로 넘기므로 canonical 도 / 붙은 주소, scripts/site-routes.mjs legacyRoutes).
import type { Metadata } from "next";
import { LegalDoc } from "@/components/legal/LegalDoc";
import { TERMS } from "@/data/legal";
import { PREMIUM_VISIBLE } from "@/lib/site";

export const metadata: Metadata = {
  title: TERMS.title,
  description: TERMS.description,
  alternates: { canonical: "/terms/" },
};

export default function TermsPage() {
  // ㉒ §65-3 나: open 단계에는 /refund/ 로 가는 링크를 두지 않는다(약관 글 자체는 data/legal.ts · 22-L1).
  const related = [{ href: "/privacy/", label: "개인정보 처리방침" }, { href: "/terms/location/", label: "위치기반서비스 이용약관" }, { href: "/refund/", label: "환불 안내" }, { href: "/help/", label: "고객센터" }].filter((link) => PREMIUM_VISIBLE || link.href !== "/refund/");
  return <LegalDoc doc={TERMS} related={related} />;
}
