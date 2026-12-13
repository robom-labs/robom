"use client";
// 설정 › 기록·연결의 기기 줄(MASTER_PLAN §17-6·§17-8). 기기마다 연결 흐름 + "가져오는 항목"(있음·계산·이 기기는 안 줌).
// 가민: "가민 연결"(OAuth 2.0 PKCE, 빌드 값 NEXT_PUBLIC_GARMIN_CLIENT_ID 가 있을 때만) → 연결됨 · 새 달리기부터 자동 · 지금 가져오기 · 연결 끊기.
// 갤럭시·삼성: 웹은 "휴대폰 앱에서 1번 연결"(QR) → 연결되면 "연결됨 · 앱을 열 때마다 자동".
// 로봄 앱 웹 화면(useRobomApp)에서는 QR 대신 앱 다리(lib/app/bridge): 연결 안 됨 → 헬스 커넥트 연결, 연결됨 → 지금 가져오기.
// 기록 화면 "기록 가져오기" 창과 설정 › 기록·연결이 이 한 부품을 같이 쓴다(§49). 받은 시각·애플워치 줄은 두지 않는다(§47·§48: 앱은 안드로이드뿐).
import { useState, type ReactNode } from "react";
import { HealthButton, useRobomApp } from "@/components/app/HealthButton";
import { IconCheck } from "@/components/icons";
import { toast } from "@/components/ui";
import { DEVICE_ITEMS, DEVICE_NAMES, METRIC_ITEMS, NOT_GIVEN, type Availability } from "@/lib/insights/devices";
import { GARMIN_CLIENT_ID, disconnectGarmin, startGarminConnect } from "@/lib/insights/connect";
import type { DeviceKind, DeviceLink } from "@/lib/insights/types";
import { PREMIUM_NOTIFY, PREMIUM_VISIBLE } from "@/lib/site";
import { useInsightsSource } from "./state";

const ICONS: Record<Exclude<DeviceKind, "robom">, string> = {
  galaxy: "M8 6.5h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM9 6.5l.8-3.5h4.4l.8 3.5M9 17.5l.8 3.5h4.4l.8-3.5M12 10v2.3l1.4 1",
  garmin: "M12 20a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM12 8.5V12.5l2.5 1.5M9.5 2.5h5",
  apple: "M8.5 7h7a2.5 2.5 0 0 1 2.5 2.5v5A2.5 2.5 0 0 1 15.5 17h-7A2.5 2.5 0 0 1 6 14.5v-5A2.5 2.5 0 0 1 8.5 7zM9.5 7l.6-3.5h3.8l.6 3.5M9.5 17l.6 3.5h3.8l.6-3.5",
};
const VIA: Record<Exclude<DeviceKind, "robom">, string> = { galaxy: "헬스 커넥트 · 휴대폰 앱", garmin: "가민 로그인 · 웹·앱", apple: "애플 건강 · 아이폰 앱" };
const MARK: Record<Availability, string> = { yes: "있음", calc: "로봄 계산", no: NOT_GIVEN };

function Items({ kind }: { kind: Exclude<DeviceKind, "robom"> }) {
  const row = DEVICE_ITEMS[kind];
  return (
    <div className="ins-its">
      <p className="ins-ith"><b>가져오는 항목</b><span className="ins-lgd"><i data-a="yes" aria-hidden="true" />있음<i data-a="no" aria-hidden="true" />없음</span></p>
      <p className="ins-ig">
        {METRIC_ITEMS.map((item) => (
          <span key={item.key} data-a={row[item.key]}><i role="img" aria-label={MARK[row[item.key]]} />{item.label}</span>
        ))}
      </p>
    </div>
  );
}

function Icon({ d }: { d: string }) {
  return <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={d} /></svg>;
}

/** 설정 칸 안 &lt;ul&gt; 에 들어가는 기기 줄들. onQr: 휴대폰 앱으로 넘기는 QR 창 열기(설정 화면이 가진 창). */
export function ConnectList({ onQr }: { onQr: (title: string, where: string) => void }) {
  const src = useInsightsSource();
  const [garminBusy, setGarminBusy] = useState(false);
  const link = (kind: Exclude<DeviceKind, "robom">): DeviceLink => src.devices.find((d) => d.kind === kind) ?? { kind, state: "off", lastSync: null, model: null };
  const preview = src.mode === "preview";
  const app = useRobomApp();

  const connectGarmin = async () => {
    if (preview) { toast("미리 보기 · 로그인 뒤 가민 연결"); return; }
    setGarminBusy(true);
    const url = await startGarminConnect(window.location.origin);
    if (url) window.location.assign(url);
    else setGarminBusy(false);
  };
  const stopGarmin = async () => { const done = await disconnectGarmin(); toast(done.ok ? "가민 연결 끊음 · 가져온 기록은 남음" : "연결 끊기는 서버 준비 뒤"); };

  return (
    <>
      {(["galaxy", "garmin"] as const).map((kind) => {
        const l = link(kind);
        const on = l.state === "connected" || l.state === "backfilling";
        let status: string;
        let actions: ReactNode;
        if (kind === "galaxy") {
          status = on ? (l.state === "backfilling" ? "지난 30일 가져오는 중" : "앱을 열 때마다 자동으로 들어와요") : app ? "헬스 커넥트로 한 번 연결하면 지난 30일도 같이 들어와요" : "휴대폰 로봄 앱에서 한 번 연결하면 지난 30일도 같이 들어와요";
          if (app) actions = on
            ? <HealthButton action="import" className="ui-btn ui-btn--quiet ui-btn--sm">지금 가져오기</HealthButton>
            : <HealthButton action="connect" className="ui-btn ui-btn--secondary ui-btn--sm">헬스 커넥트 연결</HealthButton>;
          else actions = on ? null : <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => onQr("갤럭시 워치 · 삼성 헬스 연결", "설정 › 기록·연결")}>앱에서 연결하기</button>;
        } else {
          if (on) {
            status = `${l.model ?? "Garmin"} · 새 달리기부터 자동으로 들어와요`;
            actions = <button type="button" className="ui-btn ui-btn--quiet ui-btn--sm" onClick={stopGarmin}>연결 끊기</button>;
          } else if (!GARMIN_CLIENT_ID) {
            // ㉒ 22-W1(총괄 결정): open 단계 웹은 "앱에서 연결"(갤럭시 줄과 같은 꼴 · QR). paid 는 옛 "준비 중 · 오픈하면 알림 받기" 그대로.
            status = PREMIUM_VISIBLE ? "준비 중 · 열리면 알림" : "앱에서 연결";
            actions = PREMIUM_VISIBLE ? <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => onQr("가민 연결 · 열리면 알림", "설정 › 기록·연결")}>{PREMIUM_NOTIFY}</button> : null;
            if (app) actions = null;
            // open: 갤럭시 줄과 같은 꼴 — 앱 안에서는 QR 로 넘기는 버튼을 두지 않는다(앱으로 가라는 버튼 0).
            if (!PREMIUM_VISIBLE) {
              actions = app ? null : <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => onQr("가민 연결", "설정 › 기록·연결")}>앱에서 연결하기</button>;
            }
          } else {
            status = "가민 계정으로 연결하면 새 달리기부터 자동으로 들어와요";
            actions = <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={connectGarmin} disabled={garminBusy}>가민 연결</button>;
          }
        }
        return (
          <li key={kind} className="st-conn" data-ins="conn" data-on={on || undefined}>
            <span className="st-conn-ic"><Icon d={ICONS[kind]} /></span>
            <div className="st-row-t">
              <b>{DEVICE_NAMES[kind]}</b>
              <small><span className={on ? "ui-chip ui-chip--green" : "ui-chip"}>{on ? <><IconCheck size={14} />연결됨</> : "연결 안 됨"}</span><span>{status}</span></small>
              <small className="ins-conn-via">{VIA[kind]}</small>
              <Items kind={kind} />
            </div>
            {/* 앱 안에서 버튼이 빠진 줄은 빈 칸을 두지 않는다(보통 브라우저는 전과 같이 늘 둔다). */}
            {(actions || !app) && <div className="st-row-v">{actions}</div>}
          </li>
        );
      })}
    </>
  );
}
