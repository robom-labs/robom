"use client";
// 가민 허락 뒤 돌아오는 곳(/connect/garmin/callback/). 주소의 code·state 를 이 탭의 PKCE 기록과 맞춰 본 뒤
// 서버 함수(exchangeGarminCode — 아직 자리만)에 넘긴다. code 는 화면에 보이지 않고, 읽은 뒤 주소에서 지운다.
import { useEffect, useState } from "react";
import { A } from "@/components/ui";
import { GARMIN_CALLBACK_PATH, exchangeGarminCode, readGarminCallback } from "@/lib/insights/connect";

type View = "checking" | "done" | "denied" | "expired" | "pending";
const TEXT: Record<View, [string, string]> = {
  checking: ["가민 연결 확인 중", "잠시만"],
  done: ["가민 연결됨", "새 달리기부터 자동"],
  denied: ["가민 연결 취소됨", "다시 연결은 설정 › 기록·연결"],
  expired: ["연결 시간이 지남", "설정에서 다시 시작"],
  pending: ["가민 연결 준비 중", "서버 연결 뒤 열림 · 가져온 값은 저장하지 않음"],
};

export function GarminCallback() {
  const [view, setView] = useState<View>("checking");
  useEffect(() => {
    let storage: Storage | null = null;
    try { storage = window.sessionStorage; } catch { storage = null; }
    const read = readGarminCallback(window.location.search, storage);
    window.history.replaceState(null, "", GARMIN_CALLBACK_PATH);
    let alive = true;
    const finish = (next: View) => { if (alive) setView(next); };
    if (!read.ok) { queueMicrotask(() => finish(read.reason === "denied" ? "denied" : "expired")); return () => { alive = false; }; }
    exchangeGarminCode({ code: read.code, codeVerifier: read.verifier, redirectUri: `${window.location.origin}${GARMIN_CALLBACK_PATH}` })
      .then((result) => finish(result.ok ? "done" : "pending"))
      .catch(() => finish("pending"));
    return () => { alive = false; };
  }, []);
  const [title, sub] = TEXT[view];
  return (
    <section className="ui-card" aria-live="polite" style={{ display: "grid", justifyItems: "start", gap: 12, maxWidth: 560, margin: "40px auto", padding: 32 }}>
      <h1 id="page-title" style={{ fontSize: 26, fontWeight: 900 }}>{title}</h1>
      <p className="ui-meta" style={{ fontSize: 15 }}>{sub}</p>
      <A className="ui-btn ui-btn--secondary" href="/settings/#connect">기록·연결 설정</A>
    </section>
  );
}
