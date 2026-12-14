// ㉒ 22-W1: 약관 알림 한 줄 글(#271 data/legal.ts TERMS_22_NOTICE 하나만 읽음). null = 안 그림. 시험이 두 갈래(null · 날짜)를 본다.
import { koreanDateOf, type TermsNotice } from "@/data/legal";

export function termsNoticeLine(notice: TermsNotice | null): string | null {
  return notice ? `${notice.title} · ${koreanDateOf(notice.effective)}부터` : null;
}
