"use client";
// PC 왼쪽 메뉴 맨 아래 "나": 내 이름(손님은 로그인)을 누르면 위로 작은 메뉴 — 내 정보 · 설정 · 고객센터 · (결제 단계에만 프리미엄) · 앱 받기 · 로그아웃.
// 브라우저 popover 라 바깥 누르기·Esc 로 닫힌다. 서버 렌더는 손님 모습.
import { useState } from "react";
import { useAuthAvailable } from "@/components/auth/hooks";
import { useMemberView } from "@/components/auth/member";
import { PROVIDER_NAMES } from "@/lib/auth/providers";
import { signOut } from "@/lib/auth/session";
import { NavIcon, UtilIcon } from "../nav-icons";
import { A } from "../ui/A";
import { MenuIcon } from "./MenuIcon";
import { NAV_ME, type NavKey } from "./nav";
import { openOverlay } from "./overlay-bus";

export function MeMenu({ active }: { active?: NavKey }) {
  const view = useMemberView();
  const available = useAuthAvailable();
  const [busy, setBusy] = useState(false);
  const member = view.status === "member";
  const name = member ? view.data.nickname ?? "러너" : "로그인";
  const close = () => document.getElementById("sh-me-pop")?.hidePopover?.();
  return (
    <>
      <button type="button" className="sh-who" popoverTarget="sh-me-pop" aria-label={`나: ${name}`} data-member={member || undefined} aria-current={NAV_ME.some((entry) => entry.key === active) ? "true" : undefined}>
        {member
          ? <span className="sh-who-ava mb-ava" aria-hidden="true">{name.slice(0, 1)}</span>
          : <span className="sh-who-ava"><NavIcon name="me" size={22} /></span>}
        <span className="sh-who-t"><b>{name}</b><small>{member ? view.data.regionLabel ?? "내 정보" : available ? PROVIDER_NAMES : "로그인 준비 중"}</small></span>
      </button>
      <div className="sh-me-pop" id="sh-me-pop" popover="auto" role="group" aria-label="나">
        {!member && <A className="sh-me-login" href="/login/">로그인</A>}
        {NAV_ME.map((entry) => (
          <A key={entry.key} href={entry.href} aria-current={entry.key === active ? "page" : undefined}><MenuIcon item={entry} on={entry.key === active} size={20} />{entry.label}</A>
        ))}
        <button type="button" data-overlay="phone" onClick={() => { close(); openOverlay("phone"); }}><UtilIcon name="phone" size={20} />앱 받기</button>
        {member && (
          <button type="button" disabled={busy} onClick={() => { setBusy(true); void signOut("local").then(() => window.location.assign("/")); }}>
            <NavIcon name="settings" size={20} />{busy ? "로그아웃 중" : "로그아웃"}
          </button>
        )}
      </div>
    </>
  );
}
