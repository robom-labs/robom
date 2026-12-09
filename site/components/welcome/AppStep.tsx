"use client";
// ④ 휴대폰에서도 같은 계정(보드 PcWelcome 마지막 단계, §39 로 4단계). 앱은 이미 나와 있다(§47): Google Play + 같은 계정으로 바로 로그인.
// PC = QR, 폰 = Play 버튼, 태블릿 = 둘 다. 이 단계는 본 것으로만 기록한다(mark_welcome_app_seen).
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import { useEffect } from "react";
import { IconArrowRight, IconCheck, IconPlay } from "@/components/icons";
import { A, Button, Chip } from "@/components/ui";
import { findRegion } from "@/data/regions";
import { markAppSeen, providerInfo } from "@/lib/auth";
import { useRegion } from "@/lib/region-store";
import { INSTALL_QR_SRC, PLAY_URL } from "@/lib/site";
import { finishTarget, useWelcome } from "./context";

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
        <Chip tone="green"><IconCheck size={12} strokeWidth={3} />가입 완료</Chip>
      </div>

      <div className="wc-phone">
        <div className="wc-qr">
          <img src={INSTALL_QR_SRC} alt="로봄 앱 받는 곳 QR" width={132} height={132} />
          <small>휴대폰으로 찍기</small>
        </div>
        <div className="wc-phone-copy">
          <Chip tone="navy">Google Play</Chip>
          <p>앱에서도 이 계정으로 바로 로그인<br />달릴 때는 앱 · 기록은 웹과 앱 어디서나</p>
          <ul>
            <li><IconCheck size={14} strokeWidth={2.6} />타이머로 달리기</li>
            <li><IconCheck size={14} strokeWidth={2.6} />목소리 코치</li>
            <li><IconCheck size={14} strokeWidth={2.6} />갤럭시 워치 · 삼성 헬스 · 가민</li>
          </ul>
          <A className="ui-btn ui-btn--dark wc-play" href={PLAY_URL}><IconPlay size={15} fill="currentColor" stroke="none" />Google Play에서 받기</A>
          <p className="wc-fine">아이폰 앱 없음 · 아이폰은 웹으로</p>
        </div>
      </div>

      <div className="wc-actions">
        <Button variant="primary" size="lg" onClick={() => go(finishTarget())}>오늘 보기<IconArrowRight size={18} /></Button>
      </div>
    </section>
  );
}
