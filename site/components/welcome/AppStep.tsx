"use client";
// ④ 휴대폰에서도 같은 계정(보드 PcWelcome 마지막 단계, §39 로 4단계). 앱은 이미 나와 있다(§47): Google Play + 같은 계정으로 바로 로그인.
// PC = QR, 폰 = Play 버튼, 태블릿 = 둘 다. 이 단계는 본 것으로만 기록한다(mark_welcome_app_seen). 마지막 단계라 "나중에"는 없다.
// 가입 직후 한 번(대개편 10): "처음이면 이 낱말부터" 러닝 사전 초보 묶음을 권한다. 사전 화면이 열리기 전(DICT_READY = false)에는 숨긴다.
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import { useEffect } from "react";
import { IconArrowRight, IconCheck, IconPlay } from "@/components/icons";
import { DICT_READY } from "@/components/shell/nav";
import { Button, Chip } from "@/components/ui/ds";
import { findRegion } from "@/data/regions";
import { markAppSeen, providerInfo } from "@/lib/auth";
import { useRegion } from "@/lib/region-store";
import { INSTALL_QR_SRC, PLAY_URL } from "@/lib/site";
import { finishTarget, useWelcome } from "./context";

/** 초보 먼저 볼 낱말 몇 개(사전 data/dict/terms.ts 의 beginner 낱말 — tests/welcome-answers.test.mjs 가 있는지 지킨다). */
export const BEGINNER_WORDS = ["이지런", "LSD", "페이스"] as const;
/** 사전 초보 묶음으로 가는 주소(14 사전 화면이 같은 이름으로 받는다 — REQUESTS). */
export const BEGINNER_DICT_HREF = "/dict/#beginner";

export function AppStep() {
  const { backend, user, state, draft, go } = useWelcome();
  const siteRegion = useRegion();
  const region = findRegion(draft.regionKey) ?? siteRegion;
  const provider = providerInfo(user?.provider);
  const nickname = state?.nickname ?? draft.nickname ?? "러너";

  useEffect(() => { if (backend) void markAppSeen(backend); }, [backend]);

  return (
    <section className="wc-step wc-app" aria-labelledby="wc-h">
      <h1 id="wc-h">휴대폰 앱도 같은 계정</h1>
      <div className="wc-me">
        <span className="wc-ava">{nickname.slice(0, 1)}</span>
        <span><b>{nickname}</b><small>{provider ? `${provider.name} 계정 · ` : ""}{region.label}</small></span>
        <Chip tone="ok" icon={<IconCheck size={12} strokeWidth={3} />}>가입 완료</Chip>
      </div>

      {/* 로봄 앱 웹 화면에서는 이 QR·Play 칸을 숨긴다(styles/shell.css [data-app-off]). */}
      <div className="wc-phone" data-app-off="">
        <div className="wc-qr">
          <img src={INSTALL_QR_SRC} alt="로봄 앱 받는 곳 QR" width={132} height={132} />
          <small>휴대폰으로 찍기</small>
        </div>
        <div className="wc-phone-copy">
          <b>Google Play</b>
          <p>앱에서도 이 계정으로 바로 로그인<br />달릴 때는 앱 · 기록은 웹과 앱 어디서나</p>
          <ul>
            <li><IconCheck size={14} strokeWidth={2.6} />타이머로 달리기</li>
            <li><IconCheck size={14} strokeWidth={2.6} />목소리 코치</li>
            <li><IconCheck size={14} strokeWidth={2.6} />갤럭시 워치 · 삼성 헬스 · 가민</li>
          </ul>
          <Button variant="secondary" size="md" className="wc-play" href={PLAY_URL} icon={<IconPlay size={15} fill="currentColor" stroke="none" />}>Google Play에서 받기</Button>
          <p className="wc-fine">아이폰 앱은 없어요 · 아이폰은 웹으로 써요</p>
        </div>
      </div>

      {DICT_READY && (
        <div className="wc-dict">
          <div>
            <b>처음이면 이 낱말부터</b>
            <p>{BEGINNER_WORDS.join(" · ")} · 러닝 사전 초보 묶음</p>
          </div>
          <Button variant="secondary" size="md" href={BEGINNER_DICT_HREF}>용어 보기</Button>
        </div>
      )}

      <div className="wc-actions">
        <Button variant="primary" size="lg" className="wc-next" onClick={() => go(finishTarget())} iconEnd={<IconArrowRight size={18} />}>오늘 보기</Button>
      </div>
    </section>
  );
}
