"use client";
// 설정 › 계정(R5 §4-4, §4-5): 로그인 방법, 이 브라우저에서 로그아웃, 모든 기기에서 로그아웃, 계정 지우기.
// 손님에게는 그리지 않는다. 계정 지우기는 서버 request_account_deletion(보통 15분 안에 지워짐) → 로그아웃.
import { useState } from "react";
import { IconTrash, IconUserOff } from "@/components/icons";
import { A, Button, Card } from "@/components/ui";
import { Button as DsButton } from "@/components/ui/ds";
import { getAuthBackend, providerInfo, requestDeletion } from "@/lib/auth";
import { forgetThisBrowser, signOut, useSession } from "@/lib/auth/session";
import { useLeaveAsk } from "./LeaveAsk";
import { PREMIUM_VISIBLE, mailto } from "@/lib/site";
import { useMemberView } from "./member";

export function AccountActions() {
  const view = useMemberView();
  const session = useSession();
  const [busy, setBusy] = useState<"local" | "global" | "delete" | null>(null);
  const [confirm, setConfirm] = useState<"global" | "delete" | null>(null);
  const [done, setDone] = useState(false), leave = useLeaveAsk();
  const [failed, setFailed] = useState(false);

  if (done) {
    return (
      <Card as="section" className="mb-account" aria-labelledby="mb-acc-h">
        <h2 className="ui-card-title" id="mb-acc-h">탈퇴를 요청했어요</h2>
        {/* ㉒ §65-3: open 단계에는 프리미엄 해지 안내 없음. */}
        <p className="mb-detail">{PREMIUM_VISIBLE ? "보통 15분 안 삭제 · 되살릴 수 없음 · 프리미엄은 Google Play에서 따로 해지" : "보통 15분 안 삭제 · 되살릴 수 없음"}</p>
        <Button href="/">첫 화면으로</Button>
      </Card>
    );
  }
  if (view.status !== "member") return null;
  const provider = providerInfo(session.user?.provider);

  async function out(scope: "local" | "global") {
    setBusy(scope);
    await signOut(scope);
    window.location.assign("/");
  }
  async function remove() {
    setBusy("delete");
    setFailed(false);
    const backend = await getAuthBackend();
    const error = backend ? await requestDeletion(backend) : { message: "no backend" };
    if (error) { setBusy(null); setFailed(true); return; }
    await signOut("local");
    forgetThisBrowser(true); // S9: 계정을 지우면 이 브라우저의 로봄 저장도 모두 지운다.
    setBusy(null);
    setDone(true);
  }

  return (
    <Card as="section" className="mb-account" aria-labelledby="mb-acc-h">
      <h2 className="ui-card-title" id="mb-acc-h">계정</h2>
      {leave.sheet}
      <dl className="ui-dl">
        <dt>닉네임</dt><dd>{view.data.nickname ?? "러너"}</dd>
        <dt>로그인 방법</dt><dd>{provider ? `${provider.name} 로그인` : "소셜 로그인"} · 휴대폰 앱과 같은 계정</dd>
      </dl>
      <div className="mb-acc-row">
        <Button onClick={() => leave.ask(() => void out("local"))} disabled={Boolean(busy)}>{busy === "local" ? "로그아웃 중" : "이 브라우저에서 로그아웃"}</Button>
        {confirm === "global" ? (
          <span className="mb-confirm" role="group" aria-label="모든 기기에서 로그아웃 확인">
            <small>휴대폰 앱도 로그아웃</small>
            <Button variant="dark" size="sm" onClick={() => leave.ask(() => void out("global"))} disabled={Boolean(busy)}>모두 로그아웃</Button>
            <Button variant="quiet" size="sm" onClick={() => setConfirm(null)}>취소</Button>
          </span>
        ) : (
          <Button variant="quiet" onClick={() => setConfirm("global")} disabled={Boolean(busy)}><IconUserOff size={16} />모든 기기에서 로그아웃</Button>
        )}
      </div>
      <div className="mb-acc-del">
        {confirm === "delete" ? (
          <div className="mb-confirm mb-confirm--del" role="group" aria-label="계정 지우기 확인">
            <p><b>정말 계정을 지울까요?</b> 프로필 · 플랜 · 기록 · 동의 기록 · 보통 15분 안 삭제 · 되살릴 수 없음</p>
            {/* 위험한 일은 빨강 + 확인(OVERHAUL_PLAN ④-3) */}
            <DsButton variant="danger" onClick={() => void remove()} disabled={Boolean(busy)}>{busy === "delete" ? "요청하는 중" : "계정 지우기"}</DsButton>
            <Button variant="quiet" onClick={() => setConfirm(null)}>취소</Button>
            {failed && <p className="wc-err" role="alert">요청 실패 · 다시 시도 또는 <a href={mailto("로봄 계정 지우기")}>메일</a></p>}
          </div>
        ) : (
          <button type="button" className="mb-del" onClick={() => setConfirm("delete")}><IconTrash size={15} />계정 지우기</button>
        )}
        <A className="mb-del-more" href="/account/delete/">계정 지우기 안내</A>
      </div>
    </Card>
  );
}
