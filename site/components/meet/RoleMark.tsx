// 방장 금 왕관 · 부방장 은 왕관 · 정모 리더 깃발(⑱-20) — 톡 글 이름 앞 · 멤버 목록 맨 위 · 프로필 · 정모 참가자 줄 네 곳이 이 부품 하나.
// 얼굴 동그라미 위에 얹고, 이름 옆 꼬리표(방장 · 부방장 · 정모 리더)도 같은 이름을 쓴다. 역할은 방마다 다르다(이 방 방장 ≠ 저 방).
import { Avatar } from "./parts";
import "./role-mark.css";

export type RoomMark = "leader" | "co" | "meetLead";
export const ROLE_WORD: Record<RoomMark, string> = { leader: "방장", co: "부방장", meetLead: "정모 리더" };

/** 서버 역할(chat_members.role) → 표시. 멤버는 없음. */
export function markOfRole(role: string | null | undefined): RoomMark | null {
  return role === "leader" ? "leader" : role === "co_leader" ? "co" : null;
}
/** 화면 글(미리 보기의 "방장" · "부방장") → 표시. */
export function markOfWord(word: string | null | undefined): RoomMark | null {
  return word === "방장" ? "leader" : word === "부방장" ? "co" : word === "정모 리더" ? "meetLead" : null;
}

function Crown() {
  return (
    <svg viewBox="0 0 24 16" aria-hidden="true" focusable="false">
      <path className="rm-fill" d="M2.2 4.6 7 8.4 12 1.6l5 6.8 4.8-3.8-1.9 9.2H4.1z" />
      <path className="rm-band" d="M4.1 13.8h15.8" />
    </svg>
  );
}
function Flag() {
  return (
    <svg viewBox="0 0 16 20" aria-hidden="true" focusable="false">
      <path className="rm-pole" d="M3 19V2" />
      <path className="rm-fill" d="M3.6 2.4h10l-2.6 3.8 2.6 3.8h-10z" />
    </svg>
  );
}

/** 왕관 · 깃발 그림 하나(크기 = 얼굴 지름 기준). */
export function RoleMark({ mark, size = 32 }: { mark: RoomMark; size?: number }) {
  return (
    <span className="rm-mark" data-mark={mark} style={{ width: Math.round(size * (mark === "meetLead" ? 0.5 : 0.62)) }} aria-hidden="true">
      {mark === "meetLead" ? <Flag /> : <Crown />}
    </span>
  );
}

/** 얼굴 + 왕관/깃발. 옆에 역할 꼬리표(RoleTag)가 없는 곳은 say 로 화면 읽기 프로그램에 역할 이름을 한 번. */
export function RoleAvatar({ name, mark, size = 32, say = false }: { name: string; mark: RoomMark | null; size?: number; say?: boolean }) {
  return (
    <span className="rm-ava" data-role-mark={mark ?? undefined} style={{ width: size, height: size, marginTop: mark ? Math.round(size * 0.3) : undefined }}>
      <Avatar name={name} size={size} />
      {mark && <RoleMark mark={mark} size={size} />}
      {mark && say && <span className="rm-say">{ROLE_WORD[mark]}</span>}
    </span>
  );
}

/** 이름 옆 꼬리표(방장 · 부방장 · 정모 리더). */
export function RoleTag({ mark }: { mark: RoomMark | null }) {
  if (!mark) return null;
  return <span className="rm-tag" data-mark={mark}>{ROLE_WORD[mark]}</span>;
}
