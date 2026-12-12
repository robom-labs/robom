"use client";
// 폰 머리줄 오른쪽 끝 프로필 동그라미(⑲ 62-2 · 62-14 ③). 회원 = 내 정보의 LevelFrame 작은 꼴(40px · 누르는 칸 48px)
// + 오른쪽 아래 레벨 숫자 딱지("12") + 안 읽은 알림이 있으면 코랄 점 → "나"(/me/). 손님 = 사람 동그라미 → 로그인.
// 태블릿·PC(768 이상)에서는 숨긴다(왼쪽 아래 계정 줄 · 윗줄 종 그대로).
import { useMemberView } from "@/components/auth/member";
import { LevelFrame } from "@/components/me/LevelFrame";
import { levelTabText, memberLevel } from "@/components/me/level";
import { NavIcon } from "@/components/nav-icons";
import { A } from "@/components/ui/A";
import { useNotifyDb, useUnreadCount } from "./NotifyBell";

export function ProfileButton({ current }: { current?: boolean }) {
  const view = useMemberView();
  const db = useNotifyDb();
  const [unread] = useUnreadCount(db);
  if (view.status !== "member") {
    // 손님(확인 중 포함): 남의 레벨·닉네임 예시 0. 글자 없는 사람 그림 + 접근성 이름 "로그인".
    return (
      <A className="sh-me" href="/login/" aria-label="로그인" data-guest>
        <span className="sh-me-ava"><NavIcon name="me" size={22} /></span>
      </A>
    );
  }
  const name = view.data.nickname?.trim() || "러너";
  const { level, pct } = memberLevel();
  const label = `나 · ${name} · Lv${level}${unread > 0 ? ` · 새 알림 ${unread}개` : ""}`;
  return (
    <A className="sh-me" href="/me/" aria-label={label} aria-current={current ? "page" : undefined} data-member>
      <span className="sh-me-ava">
        <LevelFrame level={level} initial={name.slice(0, 1)} size={40} pct={pct} ring={11} />
        <b className="sh-me-lv num" aria-hidden="true">{levelTabText(level, true)}</b>
        {unread > 0 && <i className="sh-me-dot" aria-hidden="true" />}
      </span>
    </A>
  );
}
