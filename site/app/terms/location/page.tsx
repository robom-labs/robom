// 위치기반서비스 이용약관 1판. 웹 가입에서는 받지 않고 새 로봄 앱이 처음 기록할 때 따로 받는다(lib/auth/consents.ts LBS).
// 가입 화면(components/welcome/TermsStep)의 "위치기반서비스 이용약관" 링크가 이 쪽을 연다. 글은 data/legal.ts.
import type { Metadata } from "next";
import { LegalDoc } from "@/components/legal/LegalDoc";
import { LOCATION_TERMS } from "@/data/legal";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: LOCATION_TERMS.title,
  description: LOCATION_TERMS.description,
  path: "/terms/location/",
});

export default function LocationTermsPage() {
  return <LegalDoc doc={LOCATION_TERMS} related={[{ href: "/terms/", label: "이용약관" }, { href: "/privacy/", label: "개인정보 처리방침" }]} />;
}
