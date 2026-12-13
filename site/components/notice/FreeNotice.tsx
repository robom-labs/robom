// ㉒ 22-W1(REVISION §65-4 · 시안 Free ① ②): 안내 글 두 줄. 내 정보 맨 아래(가운데 · 테두리 · 버튼 없음)와 설정 "이용 안내" 칸(왼쪽)에만 쓴다.
// 글은 lib/free-notice.ts 그대로. 스타일(free-notice.css)은 쓰는 쪽이 부른다(서버 · 클라이언트 양쪽 부품이라). 정해 둔 글이라 글 규칙 검사(check-copy)에서 data-copy="fixed" 로 뺀다(§65-10 ⑩).
import { FREE_NOTICE_LEAD, FREE_NOTICE_SUB, FREE_NOTICE_VISIBLE } from "@/lib/free-notice";

export function FreeNotice({ place }: { place: "me" | "settings" }) {
  if (!FREE_NOTICE_VISIBLE) return null;
  return (
    <div className="fn" data-place={place} data-copy="fixed">
      <b className="fn-lead">{FREE_NOTICE_LEAD}</b>
      <span className="fn-sub">{FREE_NOTICE_SUB}</span>
    </div>
  );
}
