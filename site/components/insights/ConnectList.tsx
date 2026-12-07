"use client";
// 설정 › 기록·연결의 기기 줄(MASTER_PLAN §17-6·§17-8). 기기마다 연결 흐름 + "가져오는 항목"(있음·계산·이 기기는 안 줌).
// 가민: "가민 연결"(OAuth 2.0 PKCE, 빌드 값 NEXT_PUBLIC_GARMIN_CLIENT_ID 가 있을 때만) → 연결됨 · 새 달리기부터 자동 · 지금 가져오기 · 연결 끊기.
// 갤럭시·삼성: 웹은 "휴대폰 앱에서 1번 연결"(QR) → 연결되면 "연결됨 · 앱에서 자동". 애플: "아이폰 앱 준비 중".
import { useState, type ReactNode } from "react";
import { IconCheck } from "@/components/icons";
import { toast } from "@/components/ui";
import { DEVICE_ITEMS, DEVICE_NAMES, METRIC_ITEMS, NOT_GIVEN, type Availability } from "@/lib/insights/devices";
import { GARMIN_CLIENT_ID, disconnectGarmin, lastSyncText, startGarminConnect } from "@/lib/insights/connect";
import type { DeviceKind, DeviceLink } from "@/lib/insights/types";
import { PREMIUM_NOTIFY } from "@/lib/site";
import { useInsightsSource } from "./state";
import { syncAtText } from "@/lib/preview-clock";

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
  const now = new Date(`${src.today}T15:00:00+09:00`);
  const preview = src.mode === "preview";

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
      {(["galaxy", "garmin", "apple"] as const).map((kind) => {
        const l = link(kind);
        const on = l.state === "connected" || l.state === "backfilling";
        // 미리 보기는 기록 화면과 같은 글자("오늘 오후 2:00 가져옴", lib/preview-clock 하나의 시계).
        const sync = preview ? (l.lastSync ? syncAtText(l.lastSync, src.today) : null) : lastSyncText(l.lastSync, now);
        let status: string;
        let actions: ReactNode;
        if (kind === "galaxy") {
          status = on ? (l.state === "backfilling" ? "지난 30일 가져오는 중" : `앱에서 자동${sync ? ` · ${sync}` : ""}`) : "휴대폰 앱에서 1번 연결";
          actions = on
            ? <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => toast("미리 보기 · 지금 가져오기는 휴대폰 앱에서")}>지금 가져오기</button>
            : <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => onQr("갤럭시 워치 · 삼성 헬스 연결", "설정 › 기록·연결")}>앱에서 연결하기</button>;
        } else if (kind === "garmin") {
          if (on) {
            status = `${l.model ?? "Garmin"} · 새 달리기부터 자동${sync ? ` · ${sync}` : ""}`;
            actions = <><button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => toast("가민이 새 달리기를 보내 주면 자동으로 들어옴")}>지금 가져오기</button><button type="button" className="ui-btn ui-btn--quiet ui-btn--sm" onClick={stopGarmin}>연결 끊기</button></>;
          } else if (!GARMIN_CLIENT_ID) {
            status = "가민 승인 대기 · 오픈하면 알림";
            actions = <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => onQr("가민 연결 · 열리면 알림", "설정 › 기록·연결")}>{PREMIUM_NOTIFY}</button>;
          } else {
            status = "가민 로그인 · 새 달리기부터 자동";
            actions = <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={connectGarmin} disabled={garminBusy}>가민 연결</button>;
          }
        } else {
          status = "아이폰 앱 준비 중";
          actions = <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => toast("아이폰 앱 준비 중")}>아이폰 앱 나오면 알림 받기</button>;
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
            <div className="st-row-v">{actions}</div>
          </li>
        );
      })}
    </>
  );
}
