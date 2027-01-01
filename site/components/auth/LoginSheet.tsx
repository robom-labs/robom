"use client";
// 저장할 때만 로그인(대개편 0-B "로그인은 저장할 때 시트로"). 보는 건 손님도 그대로 하고, 저장·참석·알림처럼
// 내 것으로 남기는 순간에만 이 시트를 띄운다. 로그인 뒤에는 지금 쪽으로 돌아온다(?next=).
// 쓰는 법: const ask = useRequireLogin(); if (!ask("플랜을 저장하려면")) return;
import { useCallback, useState } from "react";
import { Sheet } from "@/components/ui/ds";
import { openOverlay } from "@/components/shell/overlay-bus";
import { PROVIDERS, type ProviderInfo } from "@/lib/auth";
import { signInWith } from "@/lib/auth/session";
import "./auth.css";
import { ProviderMark } from "./ProviderMark";
import { useAuthAvailable } from "./hooks";
import { useMemberView } from "./member";

let reason = "";

/** 로그인 시트를 연다(이유 한 줄). */
export function openLogin(why = "") {
  reason = why;
  openOverlay("login");
}

/** 회원이면 true. 손님이면 로그인 시트를 띄우고 false — 부른 쪽은 저장을 멈춘다. */
export function useRequireLogin() {
  const view = useMemberView();
  return useCallback((why = "") => {
    if (view.status === "member") return true;
    openLogin(why);
    return false;
  }, [view.status]);
}

/** 셸(ShellOverlays)이 "login" 신호에 연다. 열릴 때 이유 한 줄과 돌아올 주소(지금 쪽)를 읽는다. */
export function LoginSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const available = useAuthAvailable();
  const why = open ? reason : "";
  const next = open ? window.location.pathname + window.location.search + window.location.hash : "/today/";
  const [busy, setBusy] = useState("");
  // 한 번 더 누르게 하지 않는다(PLAN_543): 이 창에서 바로 카카오, Google 로. 못 열면 로그인 쪽이 까닭을 보여 준다.
  const start = async (provider: ProviderInfo) => {
    setBusy(provider.key);
    const outcome = await signInWith(provider, next).catch(() => ({ ok: false as const }));
    if (!outcome.ok) window.location.assign(`/login/?e=error&next=${encodeURIComponent(next)}`);
  };
  return (
    <Sheet open={open} onClose={onClose} title={why ? `${why} 로그인이 필요해요` : "출발할까요?"}>
      {available ? (
        <div className="au-sso" aria-busy={Boolean(busy)}>
          {PROVIDERS.map((item) => (
            <button key={item.key} type="button" className="au-btn" data-p={item.key} data-dim={(busy && busy !== item.key) || undefined} disabled={Boolean(busy)} onClick={() => void start(item)}>
              <span className="au-btn-mark"><ProviderMark provider={item.key} /></span>
              <span>{busy === item.key ? <><span className="au-spin" aria-hidden="true" />{item.name} 연결 중</> : item.label}</span>
              <span className="au-btn-end" />
            </button>
          ))}
        </div>
      ) : <p className="mb-login-sheet">지금은 로그인을 열 수 없어요</p>}
    </Sheet>
  );
}
