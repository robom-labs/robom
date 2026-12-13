// ㉒ 22-W1(기획 방 부탁 · #271 22-L1 짝 · REVISION §65-5 "적용 7일 전부터 첫 화면에 알림"): 첫 화면 · 오늘 위 공용 알림 자리의 한 줄 → /terms/.
// 값은 data/legal.ts TERMS_22_NOTICE 하나만 읽는다(TERMS_22_NOTICE_POSTED 가 null 이면 null → 아무것도 안 그림). 날짜는 서버 방이 알리는 날 넣는다.
import { IconChevronRight } from "@/components/icons";
import { A } from "@/components/ui";
import { TERMS_22_NOTICE, type TermsNotice } from "@/data/legal";
import { termsNoticeLine } from "./terms-notice";
import "./free-notice.css";

export function TermsNoticeBand({ notice = TERMS_22_NOTICE }: { notice?: TermsNotice | null }) {
  const line = termsNoticeLine(notice);
  if (!line) return null;
  return (
    <p className="tn-band" role="status" data-copy="legal">
      <A className="tn-link" href="/terms/">{line}<IconChevronRight size={16} /></A>
    </p>
  );
}
