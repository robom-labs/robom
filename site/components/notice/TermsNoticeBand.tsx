// ㉒ 22-W1(기획 방 부탁 · #271 22-L1 짝 · REVISION §65-5 "적용 7일 전부터 첫 화면에 알림"): 첫 화면 · 오늘 위 공용 알림 자리의 한 줄 → /terms/.
// 값은 data/legal.ts 의 지금 알릴 것 하나만 읽는다(null 이면 아무것도 안 그림). 지금은 로그인 알림(LOGIN_NOTICE). 시행일에 로그인 문을 켜는 커밋에서 이 줄도 내린다.
import { IconChevronRight } from "@/components/icons";
import { A } from "@/components/ui";
import { LOGIN_NOTICE, type TermsNotice } from "@/data/legal";
import { termsNoticeLine } from "./terms-notice";

export function TermsNoticeBand({ notice = LOGIN_NOTICE }: { notice?: TermsNotice | null }) {
  const line = termsNoticeLine(notice);
  if (!line) return null;
  return (
    <p className="tn-band" role="status" data-copy="legal">
      <A className="tn-link" href="/terms/">{line}<IconChevronRight size={16} /></A>
    </p>
  );
}
