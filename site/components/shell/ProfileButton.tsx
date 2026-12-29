"use client";
// 위 메뉴 오른쪽 끝(378, 새 화면과 같음): 손님 = 「로그인」 알약, 회원 = 내 사진 → 내 정보와 설정. 안 읽은 알림이 있으면 점.
import { useMemberView } from "@/components/auth/member";
import { MyPhoto } from "./MyPhoto";
import { A } from "@/components/ui/A";
import { useNotifyDb, useUnreadCount } from "./NotifyBell";

export function ProfileButton({ current }: { current?: boolean }) {
  const view = useMemberView();
  const db = useNotifyDb();
  const [unread] = useUnreadCount(db);
  if (view.status !== "member") {
    return <A className="sh-login" href="/login/">로그인</A>; // 확인 중에도 이 모양(남의 이름이나 사진 예시 0)
  }
  const name = view.data.nickname?.trim() || "러너";
  const label = `${name}, 내 정보와 설정${unread > 0 ? `, 새 알림 ${unread}개` : ""}`;
  return (
    <A className="sh-me" href="/settings/" aria-label={label} aria-current={current ? "page" : undefined} data-member>
      <span className="sh-me-ava">
        <MyPhoto size={40} />
        {unread > 0 && <i className="sh-me-dot" aria-hidden="true" />}
      </span>
    </A>
  );
}
