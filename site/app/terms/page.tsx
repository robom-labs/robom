// 이용약관(웹·앱 공통). 글은 data/legal.ts — 변호사 검토 초안(legal-drafts)과 같은 자료.
// 주소는 예전 그대로 /terms/ (정적 배포가 / 붙은 주소로 넘기므로 canonical 도 / 붙은 주소, scripts/site-routes.mjs legacyRoutes).
// ㉒ 22-L1: 고친 약관을 알린 날(TERMS_22_NOTICE_POSTED)부터 본문은 새 약관, 바뀌기 전 약관은 아래 접힘에. 알리기 전에는 지금 약관 그대로.
import type { Metadata } from "next";
import { Block, LegalDoc } from "@/components/legal/LegalDoc";
import { TERMS, TERMS_22_NOTICE, TERMS_PREV, koreanDateOf } from "@/data/legal";
import { PREMIUM_VISIBLE } from "@/lib/site";
import { kstToday, prevFoldWord } from "./fold-label";
import { TermsPrevFold } from "./TermsPrevFold";
import "./terms.css";

export const metadata: Metadata = {
  title: TERMS.title,
  description: TERMS.description,
  alternates: { canonical: "/terms/" },
};

export default function TermsPage() {
  // ㉒ §65-3 나: open 단계에는 /refund/ 로 가는 링크를 두지 않는다.
  const related = [{ href: "/privacy/", label: "개인정보 처리방침" }, { href: "/terms/location/", label: "위치기반서비스 이용약관" }, { href: "/refund/", label: "환불 안내" }, { href: "/help/", label: "고객센터" }].filter((link) => PREMIUM_VISIBLE || link.href !== "/refund/");
  const prev = TERMS_PREV && TERMS_22_NOTICE ? { doc: TERMS_PREV, notice: TERMS_22_NOTICE } : null;
  return (
    <LegalDoc doc={TERMS} related={related}>
      {prev && (
        <TermsPrevFold effective={prev.notice.effective} until={koreanDateOf(prev.notice.prevUntil)} builtWord={prevFoldWord(kstToday(), prev.notice.effective)}>
          <p className="doc-date">{`시행일 ${prev.doc.effective} · 판 ${prev.doc.version}`}</p>
          {prev.doc.sections.map((section) => (
            <section key={section.id}>
              <h3>{section.title}</h3>
              {section.blocks.map((block, i) => <Block key={i} block={block} />)}
            </section>
          ))}
        </TermsPrevFold>
      )}
    </LegalDoc>
  );
}
