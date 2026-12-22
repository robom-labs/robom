"use client";
// 설정(24판 PcSettings·Settings·DeviceConnect, LAYOUT_MAP §13). 틀 D: 왼쪽 목차(자주 쓰는 순, 처음은 알림) + 오른쪽 내용.
// 태블릿은 목차가 위 가로 탭, 휴대폰은 목차 화면 → 누르면 내용 화면. 주소 끝(#connect 등)으로 칸을 바로 열 수 있다.
// 웹에서 진짜로 바뀌는 것은 "표시"(이 브라우저에 저장)와 날씨 동네뿐이다. 나머지는 예시 러너의 상태를 보여 주고, 바꾸기는 앱(QR)으로 넘긴다.
// 대개편 9(1단계): 회원에게는 모르는 값을 지어내지 않는다 — 알림·가져오기·공개 범위 "켜짐"·"친구" 같은 예시 값 대신 "앱에서",
// 메일은 로그인한 방법 이름으로. 차단 목록은 서버에 읽기·풀기 창구가 없어 버튼을 만들지 않았다(work/9/PROGRESS.md).
// 표시는 화면이 실제로 따르는 것(거리 단위·페이스·주 시작)만 보인다. 위치는 0-B 한 창구(LocateChip → findMyRegion).
import { PhotoPick } from "./PhotoPick";
import { StoryDate } from "@/components/ui/StoryDate";
import { lazy, Suspense, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { SITE_VERSION } from "@/app/app-data";
import { OverlayButton } from "@/components/shell/OverlayButton";
import { A, Modal, toast } from "@/components/ui";
import { IconCheck, IconChevronLeft, IconChevronRight, IconExternal } from "@/components/icons";
import { exampleOf, useRunner } from "@/lib/runner";
import { AccountActions } from "@/components/auth/AccountActions";
import { providerInfo } from "@/lib/auth";
import { useSession } from "@/lib/auth/session";
import { usePhone } from "@/lib/use-phone";
import { useLocation } from "@/lib/region-store";
import { fullName, useWhere } from "@/lib/here";
import { LocateChip } from "@/components/region/LocateChip";
import { WEB_LOCATE_ENABLED } from "@/lib/site";
import { PREMIUM_EVENT_CHIP, PREMIUM_STATUS, PREMIUM_VISIBLE, REFUND_PROMISE, SUPPORT_EMAIL, mailto } from "@/lib/site";
import { FREE_NOTICE_VISIBLE } from "@/lib/free-notice";
import { FreeNotice } from "@/components/notice/FreeNotice";
import type { DataNoteGroup } from "@/data/data-notes";
import { AppQrModal, type QrTarget } from "./AppQrModal";
import { NicknameChange } from "./NicknameChange";
import { ConnectList } from "@/components/insights/ConnectList";
import { useRobomApp } from "@/components/app/HealthButton";
import { DEFAULT_DISPLAY, DISPLAY_OPTIONS, samePrefs, saveDisplayPrefs, useDisplayPrefs, type DisplayPrefs } from "./display-prefs";

// 설정 › 근력 그림 4칸(사전 동작 그림)은 그 칸을 열 때만 받아요.
const ThemePicker = lazy(() => import("@/components/sequence/ThemePicker").then((mod) => ({ default: mod.ThemePicker })));
const SetupTiles = lazy(() => import("@/components/kit/SetupTiles").then((mod) => ({ default: mod.SetupTiles })));

// 시안 2판 SetA(12/21): 묶음 넷 — 프로필 | 훈련 · 근력 · 알림 | 연결 · 공개 범위 · 이용 안내 · 내보내기 · 도움말 | 로그아웃(맨 아래 글자).
const ALL_SECTIONS = [
  { key: "account", label: "프로필", group: 1, icon: "M12 12.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6" },
  { key: "display", label: "훈련", group: 2, icon: "M4 6.5h10M18 6.5h2M4 12h3M11 12h9M4 17.5h8M16 17.5h4M16 4.5v4M9 10v4M14 15.5v4" },
  { key: "strength", label: "근력", group: 2, icon: "M8 12h8M5 8.5v7M8 7v10M16 7v10M19 8.5v7M3 12h2M19 12h2" },
  { key: "notify", label: "알림", group: 2, icon: "M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0" },
  { key: "connect", label: "연결", group: 3, icon: "M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM9.5 6.5l.7-4h3.6l.7 4M9.5 17.5l.7 4h3.6l.7-4M12 9.5V12l1.7 1.2" },
  { key: "privacy", label: "공개 범위", group: 3, icon: "M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6zM9 12l2 2 4-4" },
  { key: "premium", label: "프리미엄 결제", group: 3, icon: "M12 3.2l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.5l6-.8z" },
  { key: "usage", label: "이용 안내", group: 3, icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5.5M12 7.6v.1" },
  { key: "export", label: "내보내기", group: 3, icon: "M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14" },
  { key: "help", label: "도움말", group: 3, icon: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.4 9.3a2.7 2.7 0 1 1 3.9 2.4c-.8.5-1.3 1-1.3 2M12 17.2v.1" },
  { key: "leave", label: "로그아웃", group: 4, icon: "M14 4.5h4.5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H14M10 8l-4 4 4 4M6 12h9.5" },
] as const;
export type SectionKey = (typeof ALL_SECTIONS)[number]["key"];
/** ㉒ §65-3: open 단계에는 "프리미엄·결제" 칸을 목차 · 주소(#premium)에서 뺀다(칸은 PREMIUM_VISIBLE 이 참일 때만).
 *  22-W1 §65-4: 그 자리에 "이용 안내" 칸(안내 글 + [약관 보기]) — 프리미엄이 보이는 단계(paid)에는 없음. */
export const SECTIONS = ALL_SECTIONS.filter((section) => (section.key === "premium" ? PREMIUM_VISIBLE : section.key === "usage" ? FREE_NOTICE_VISIBLE : true));
/** 목차 목록에는 없고 목차 맨 아래 작은 글자로만 여는 칸: 자료 안내(§56). */
const EXTRA_KEYS = ["data"] as const;
type PanelKey = SectionKey | (typeof EXTRA_KEYS)[number];
const KEYS = [...SECTIONS.map((section) => section.key), ...EXTRA_KEYS] as readonly string[];
const HASH_EVENT = "robom:settings-hash";

// ── 주소 끝(#notify)이 지금 칸. 비어 있으면 넓은 화면은 알림, 휴대폰은 목차 화면. ──
function readHash() {
  const key = decodeURIComponent(window.location.hash.slice(1));
  return KEYS.includes(key) ? key : "";
}
function subscribeHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("popstate", onChange);
  window.addEventListener(HASH_EVENT, onChange);
  return () => { window.removeEventListener("hashchange", onChange); window.removeEventListener("popstate", onChange); window.removeEventListener(HASH_EVENT, onChange); };
}
function goSection(key: PanelKey | "") {
  const url = key ? `#${key}` : window.location.pathname + window.location.search;
  window.history.pushState(null, "", url);
  window.dispatchEvent(new Event(HASH_EVENT));
  if (!window.matchMedia("(min-width: 768px)").matches) window.scrollTo({ top: 0 });
  window.requestAnimationFrame(() => document.getElementById(key ? `st-${key}-title` : "st-toc-title")?.focus({ preventScroll: true }));
}

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={d} /></svg>;
}

/** 켜짐·꺼짐 상태(누르는 스위치가 아니라 글자 — 12/9: 초록 알약이 스위치처럼 보여 눌러 봄). */
function State({ on, children }: { on: boolean; children?: ReactNode }) {
  return <span className="st-val st-state" data-on={on || undefined}>{on && <IconCheck size={16} />}{children ?? (on ? "켜짐" : "꺼짐")}</span>;
}
/** 회원의 모르는 값: 앱에서 정하고 앱에서 보인다(웹은 지어내지 않는다). */
const AppValue = () => <span className="st-val st-app">앱에서</span>;

function Row({ title, sub, children, tone }: { title: ReactNode; sub?: ReactNode; children?: ReactNode; tone?: "danger" }) {
  return (
    <li className="st-row" data-tone={tone}>
      <div className="st-row-t"><b>{title}</b>{sub && <small>{sub}</small>}</div>
      {children && <div className="st-row-v">{children}</div>}
    </li>
  );
}

function Panel({ k, active, title, head, children }: { k: PanelKey; active: PanelKey; title: string; head?: ReactNode; children: ReactNode }) {
  return (
    <section className="ui-card st-panel" id={`st-${k}`} aria-labelledby={`st-${k}-title`} hidden={k !== active}>
      <button type="button" className="st-back" onClick={() => goSection("")}><IconChevronLeft size={18} />설정</button>
      <div className="st-panel-hd">
        <h2 className="ui-h2" id={`st-${k}-title`} tabIndex={-1}>{title}</h2>
        {head && <div className="st-panel-acts">{head}</div>}
      </div>
      {children}
    </section>
  );
}

function Group({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="st-group">
      <div className="st-group-hd"><h3>{title}</h3>{aside}</div>
      <ul className="st-rows">{children}</ul>
    </div>
  );
}

/** 자료 기준일은 실제 날(미리 보기 시계로 밀지 않음): "2026. 12. 8" */
const dotDay = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return `${y}. ${m}. ${d}`; };

const InApp = () => <span className="ui-chip st-inapp">앱에서 변경</span>;
/** 설정 › 표시에서 보이는 줄 — 지금 화면이 실제로 따르는 것만(시간 표시·옷차림은 읽는 화면이 생기면 다시 넣는다 · REQUESTS). */
const SHOWN_DISPLAY: readonly (keyof DisplayPrefs)[] = ["unit", "pace", "weekStart"];

// ── 기록·연결: 연결 3줄(24판 §6)은 components/insights/ConnectList(기기마다 연결 흐름·가져오는 항목). 코랄 없음. ──

/** 최대 심박: 사이트 한 식 — 타나카 208 − 0.7 × 나이(피리 1994년생 → 186, lib/insights/zones tanakaMaxHr). 앱에서 직접 바꿀 수 있음. */
const HR_MAX = 186;
const ZONES = [["1구간", 0.5, 0.6, "#9fb0c8"], ["2구간", 0.6, 0.7, "#5b8dff"], ["3구간", 0.7, 0.8, "#1fbf75"], ["4구간", 0.8, 0.9, "#ffb21a"], ["5구간", 0.9, 1, "#f35f46"]] as const;

function DisplayPreview({ prefs }: { prefs: DisplayPrefs }) {
  const mile = prefs.unit === "mile";
  const speed = prefs.pace === "speed";
  const dist = mile ? "6.21" : "10.00";
  const pace = speed ? (mile ? "7.1" : "11.5") : mile ? "8:24" : "5:13";
  const paceUnit = speed ? (mile ? "mph" : "km/h") : mile ? "/mi" : "/km";
  const days = prefs.weekStart === "mon" ? ["월", "화", "수", "목", "금", "토", "일"] : ["일", "월", "화", "수", "목", "금", "토"];
  return (
    <figure className="st-pv" aria-label="표시 미리 보기">
      <figcaption><span className="ui-chip">미리 보기</span><StoryDate iso="2026-11-20" format="mdw" /> · 10K 기록 측정</figcaption>
      <div className="st-pv-nums">
        <span><b className="num">{dist}</b>{mile ? "mi" : "km"}</span>
        <span><b className="num">52:10</b>시간</span>
        <span><b className="num">{pace}</b>{paceUnit}</span>
      </div>
      <ol className="st-pv-week" aria-label="한 주">{days.map((day) => <li key={day} data-today={day === "토" || undefined}>{day}</li>)}</ol>
    </figure>
  );
}

export function SettingsScreen({ dataNotes = [] }: { dataNotes?: readonly DataNoteGroup[] }) {
  // 로봄 앱 웹 화면: 알림 [앱에서 알림 정하기] QR 은 빼고, 내보내기는 맞는 앱 다리가 없어 목차·칸을 통째로 빼고(#export 로 와도 목차로), 계정 고치기는 /account/(앱이 자기 창을 띄움).
  const app = useRobomApp();
  const rawHash = useSyncExternalStore(subscribeHash, readHash, () => "");
  const hash = app && rawHash === "export" ? "" : rawHash;
  const sections = app ? SECTIONS.filter((section) => section.key !== "export") : SECTIONS;
  const active = (hash || "account") as PanelKey;
  const [qr, setQr] = useState<QrTarget>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const where = useWhere();
  // 날씨 동네 글: 내 동네(동까지) · 지금 위치로 보는 중이면 그 동네 · 전국.
  const region = { label: fullName(where.shown) ?? (where.view === "nation" ? "전국" : "선택 전") };
  const loc = useLocation();

  // 표시: 저장된 값 + 고치는 중인 값. 바꾼 것이 있을 때만 코랄 "저장"이 보인다.
  const saved = useDisplayPrefs();
  const [draft, setDraft] = useState<DisplayPrefs | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const current = draft ?? saved;
  const phone = usePhone();
  const dirty = draft !== null && !samePrefs(draft, saved);
  const pick = <K extends keyof DisplayPrefs>(key: K, value: DisplayPrefs[K]) => { setDraft({ ...current, [key]: value }); setSaveFailed(false); };
  const save = () => {
    const ok = saveDisplayPrefs(current);
    setDraft(null);
    setSaveFailed(!ok);
    toast(ok ? "저장 완료" : "저장 막힘 · 이번 화면만 적용");
  };
  const zones = useMemo(() => ZONES.map(([name, lo, hi, color], index) => ({ name, color, range: index === 0 ? `~${Math.round(HR_MAX * hi)}` : index === 4 ? `${Math.round(HR_MAX * lo)}~` : `${Math.round(HR_MAX * lo)}~${Math.round(HR_MAX * hi)}` })), []);

  const openQr = (title: string, where: string) => setQr({ title, where });
  // 내 자료 한 창구(lib/runner): 회원은 내 값(닉네임·동네·로그인 방법), 모르는 값은 "앱에서". 예시 러너(피리) 값은 손님 미리 보기에서만(12/9 급한 것 4).
  const runner = useRunner();
  const member = runner.status === "member" ? runner.me : null;
  const ex = exampleOf(runner);
  const provider = providerInfo(useSession().user?.provider)?.name ?? "소셜";
  return (
    <div className="st" data-view={hash ? "content" : "list"} data-runner={runner.status}>
      <header className="ui-head st-head">
        <div><h1 id="page-title">설정</h1></div>
      </header>

      <div className="st-layout">
        <nav className="ui-card st-toc" aria-labelledby="st-toc-title">
          <h2 className="sr-only" id="st-toc-title" tabIndex={-1}>설정 목차</h2>
          {[1, 2, 3].map((group) => (
            <ul key={group} className="st-toc-g">
              {sections.filter((section) => section.group === group).map((section) => (
                <li key={section.key}>
                  <a
                    href={`#${section.key}`}
                    aria-current={section.key === active ? "true" : undefined}
                    onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey) return; event.preventDefault(); goSection(section.key); }}
                  >
                    <Icon d={section.icon} />
                    <span>{section.label}</span>
                    <IconChevronRight size={16} className="st-toc-go" />
                  </a>
                </li>
              ))}
            </ul>
          ))}
          <ul className="st-toc-out">
            <li data-tone="danger">
              <a
                href="#leave"
                aria-current={active === "leave" ? "true" : undefined}
                onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey) return; event.preventDefault(); goSection("leave"); }}
              ><span>로그아웃</span></a>
            </li>
          </ul>
          <p className="st-toc-foot"><span>{member ? `${member.nickname ?? "러너"} · 로그인` : (ex ? `미리 보기 · 예시 러너 ${ex.nickname}` : "불러오는 중")}</span><span>로봄 웹 v{SITE_VERSION}</span></p>
          {/* §56: 화면마다 아래에 있던 출처·기준일은 여기 한 곳(맨 아래 구석 작은 글자). */}
          <p className="st-toc-data">
            <a
              href="#data"
              aria-current={active === "data" ? "true" : undefined}
              onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey) return; event.preventDefault(); goSection("data"); }}
            >자료 안내</a>
          </p>
        </nav>

        <div className="st-content">
          {/* 1 알림 */}
          <Panel k="notify" active={active} title="알림" head={<><InApp />{!app && <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => openQr("앱에서 알림 정하기", "설정 › 알림")}>앱에서 알림 정하기</button>}</>}>
            <Group title="달리기">
              <Row title="달리기 전 비 알림" sub="정한 시각 2시간 전 · 비 가능성 '보통' 이상">{ex ? <State on /> : <AppValue />}</Row>
              <Row title="오늘 훈련 알림" sub="훈련 날 아침">{ex ? <State on /> : <AppValue />}</Row>
              <Row title="대회 접수 알림" sub={member ? "하루 전 · 10분 전 · 대회는 앱에서 고르기" : (ex ? `하루 전 · 10분 전 · ${ex.raceAlerts.length} / ${ex.limits.raceAlerts}개 사용 중` : "하루 전 · 10분 전")}>{ex ? <State on /> : <AppValue />}</Row>
            </Group>
            <Group title="모임">
              <Row title="톡방·정모" sub={member ? "새 톡 · 정모 하루 전" : (ex ? `참여 중인 톡방 ${ex.chatRooms.length} / ${ex.limits.chatRooms}개 · 정모 하루 전` : "새 톡 · 정모 하루 전")}>{ex ? <State on /> : <AppValue />}</Row>
            </Group>
            <Group title="로봄 소식">
              {PREMIUM_VISIBLE && <Row title="프리미엄 오픈 알림" sub="오픈 날이 정해지면 2주 전 · 3일 전">{ex ? <State on /> : <AppValue />}</Row>}
              {/* ㉒ §65-3 · 22-W1: open 단계에는 "할인" 낱말 없이 "소식 · 새 기능"(시안 Free ②). */}
              <Row title={PREMIUM_VISIBLE ? "소식·혜택" : "소식 · 새 기능"} sub={PREMIUM_VISIBLE ? "선택 · 새 기능과 할인" : "선택"}>{ex ? <State on={false} /> : <AppValue />}</Row>
              <Row title="방해 금지 시간" sub="소리 없이 모아 두기">{ex ? <span className="st-val">밤 10시 ~ 아침 7시</span> : <AppValue />}</Row>
            </Group>
          </Panel>

          {/* 2 기록·연결 */}
          <Panel k="connect" active={active} title="연결">
            <Group title="워치·건강 앱" aside={ex ? <span className="ui-meta">1곳 연결됨</span> : <InApp />}>
              {/* 기기마다 연결 흐름 + 가져오는 항목(components/insights, MASTER_PLAN §17-6) */}
              <ConnectList onQr={openQr} />
            </Group>
            {ex && <div className="st-group">
              <div className="st-group-hd"><h3>오늘 들어온 기록</h3><span className="ui-meta">갤럭시 워치 + 로봄 합침</span></div>
              <div className="st-merged">
                <svg className="st-merged-map" viewBox="0 0 160 96" aria-hidden="true" focusable="false">
                  <rect width="160" height="96" rx="14" fill="#eef3f6" />
                  <path d="M0 62 C40 54 70 70 160 50" stroke="#cfe0ec" strokeWidth="14" fill="none" />
                  <path d="M0 30h160M52 0v96M118 0v96" stroke="#fff" strokeWidth="5" />
                  <path d="M22 64 C46 58 70 70 98 62 S136 50 140 58 C132 70 96 74 70 72 S34 70 22 64z" fill="none" stroke="#f35f46" strokeWidth="3.5" strokeLinejoin="round" />
                  <circle cx="22" cy="64" r="4.5" fill="#1fbf75" stroke="#fff" strokeWidth="2" />
                </svg>
                <div className="st-merged-t">
                  <b>템포런 35분</b>
                  <small><StoryDate iso="2026-12-03" /> 오후 7:12 · 망원한강공원</small>
                  <p className="st-merged-n"><span><b className="num">6.21</b>km</span><span><b className="num">35:02</b></span><span><b className="num">5:39</b>/km</span><span><b className="num">156</b>심박</span></p>
                  <p className="st-merged-src"><span><i style={{ background: "var(--blue)" }} />갤럭시 워치 · 거리·심박·시간</span><span><i style={{ background: "var(--coral)" }} />로봄 · 달린 길·구간·목표 페이스</span></p>
                  <A className="st-link" href="/log/">기록 보기<IconChevronRight size={15} /></A>
                </div>
              </div>
            </div>}
            <Group title="가져오기" aside={<InApp />}>
              <Row title="자동으로 가져오기">{ex ? <State on /> : <AppValue />}</Row>
              <Row title="겹치는 기록 하나로 합치기" sub={ex ? "갤럭시 워치 + 로봄" : "워치 + 로봄"}>{ex ? <State on /> : <AppValue />}</Row>
            </Group>
            <Group title="내 몸" aside={<InApp />}>
              <Row title="키">{ex ? <span className="st-val"><b className="num">162</b>cm</span> : <span className="st-val">앱에서</span>}</Row>
              <Row title="몸무게">{ex ? <span className="st-val"><b className="num">52</b>kg</span> : <span className="st-val">앱에서</span>}</Row>
              <li className="st-row st-row--col">
                <div className="st-row-t"><b>심박 구간</b><small>{ex ? `최대 ${HR_MAX} · 나이로 자동` : "나이로 자동 · 앱에서 확인"}</small></div>
                {ex && <ol className="st-zones">{zones.map((zone) => <li key={zone.name}><i style={{ background: zone.color }} /><b>{zone.name}</b><span className="num">{zone.range}</span></li>)}</ol>}
              </li>
            </Group>
          </Panel>

          {/* 3 계정 */}
          <Panel k="account" active={active} title="프로필" head={app
            ? <a className="ui-btn ui-btn--secondary ui-btn--sm" href="/account/">내 계정에서 고치기</a>
            : <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => openQr("앱에서 프로필 고치기", "내 정보 › 프로필 고치기")}>앱에서 고치기</button>}>
            <PhotoPick />
            <Group title="로그인">
              <Row title="로그인 방법" sub={ex ? "2024년 9월 7일 가입" : "휴대폰 앱과 같은 계정"}><span className="st-val">{ex ? "카카오" : member ? provider : ""}</span></Row>
              <Row title="회원 번호"><span className="st-val">앱에서 확인</span></Row>
            </Group>
            {/* 닉네임은 웹에서도 바꿈(§15-24): 중복 확인 · 30일에 한 번 */}
            <Group title="웹에서 바꾸기">
              <NicknameChange key={member ? `m:${member.nickname ?? ""}` : "preview"} current={member ? member.nickname ?? "" : ex?.nickname ?? ""} member={Boolean(member)} />
            </Group>
            <Group title="프로필" aside={<InApp />}>
              <Row title="알림 받는 메일"><span className="st-val">{ex ? "카카오 계정 메일" : member ? `${provider} 계정 메일` : ""}</span></Row>
              <Row title="내 동네"><span className="st-val">{member ? member.regionLabel ?? "선택 전" : ex?.region ?? ""}</span></Row>
              <Row title="출생연도"><span className="st-val">{ex ? "1994년" : "가입 때 입력 · 변경 불가"}</span></Row>
            </Group>
            <Group title="로그인한 기기">
              {ex && <Row title={`${ex.phone} · 로봄 앱`} sub="오늘 오전 8:12"><span className="ui-chip">앱</span></Row>}
              <Row title="이 브라우저" sub={ex ? "미리 보기 · 로그인 전" : "로그인됨"}><span className="ui-chip">지금 보는 중</span></Row>
            </Group>
          </Panel>

          {/* 4 개인정보·공개 범위 */}
          <Panel k="privacy" active={active} title="공개 범위" head={<InApp />}>
            <Group title="공개 범위">
              <Row title="기록 공개 범위" sub="전체 · 친구 · 나만">{ex ? <span className="st-val">친구</span> : <AppValue />}</Row>
              <Row title="1:1 톡 받기">{ex ? <span className="st-val">친구만</span> : <AppValue />}</Row>
              <Row title="집 주변 가리기" sub="출발·도착 둘레 300m">{ex ? <State on /> : <AppValue />}</Row>
            </Group>
            <Group title="프로필에 보이는 것">
              <Row title="레벨·러닝 온도">{ex ? <State on /> : <AppValue />}</Row>
              <Row title="배지">{ex ? <State on /> : <AppValue />}</Row>
              <Row title="달린 길 지도">{ex ? <State on /> : <AppValue />}</Row>
            </Group>
            <Group title="모임">
              {/* 차단한 사람 보기·풀기: 서버에 내 차단 목록을 이름과 함께 읽는 창구·풀기 창구가 아직 없어(work/9 · REQUESTS 13·8) 버튼을 만들지 않는다. */}
              <Row title="차단한 러너" sub={ex ? undefined : "톡방에서 말 옆 신고 › 차단 · 목록 보기·풀기는 준비 중"}>{ex ? <span className="st-val">없음</span> : null}</Row>
              {ex && <Row title="이용 제한"><span className="st-val">없음</span></Row>}
            </Group>
            <p className="st-links"><A className="st-link" href="/privacy/">개인정보 처리방침<IconChevronRight size={15} /></A></p>
          </Panel>

          {/* 5 표시 — 이 브라우저에 진짜로 저장 */}
          <Panel
            k="display"
            active={active}
            title="훈련"
            head={dirty
              ? <><button type="button" className="ui-btn ui-btn--quiet ui-btn--sm" onClick={() => { setDraft(null); setSaveFailed(false); }}>되돌리기</button><button type="button" className="ui-btn ui-btn--primary st-save" onClick={save}>저장</button></>
              : <span className="ui-chip ui-chip--green st-saved"><IconCheck size={14} />이 브라우저에 저장됨</span>}
          >
            {saveFailed && <p className="st-err" role="alert">저장하지 못했어요 <button type="button" className="st-link" onClick={save}>다시</button></p>}
            <DisplayPreview prefs={current} />
            <ul className="st-rows">
              {SHOWN_DISPLAY.map((key) => {
                const field = DISPLAY_OPTIONS[key];
                return (
                  <li key={key} className="st-row">
                    <div className="st-row-t"><b id={`st-d-${key}`}>{field.label}</b></div>
                    <div className="st-row-v">
                      <div className="ui-seg" role="group" aria-labelledby={`st-d-${key}`}>
                        {field.options.map((option) => (
                          <button key={option.value} type="button" aria-pressed={current[key] === option.value} onClick={() => pick(key, option.value as never)}>{option.label}</button>
                        ))}
                      </div>
                    </div>
                  </li>
                );
              })}
              {/* 타이머는 휴대폰에서만 나와서 테마도 휴대폰에서만 골라요(누르면 바로 저장). */}
              {phone && <li className="st-row st-row--col"><div className="st-row-t"><b>달리기 화면 테마</b></div>{active === "display" && <Suspense fallback={null}><ThemePicker /></Suspense>}</li>}
              <Row title="날씨 동네" sub="러닝 점수·대회 순서·장소"><span className="st-val">{region.label}</span><OverlayButton overlay="region" className="ui-btn ui-btn--secondary ui-btn--sm">바꾸기</OverlayButton></Row>
              {WEB_LOCATE_ENABLED && loc.status !== "unsupported" && (
                // 0-B 위치 한 창구: 누를 때만 묻고, 좌표는 이 기기에서만 · 서버엔 시·군·구만. 막혔으면 "허락하는 법".
                <li className="st-row st-row--col st-loc">
                  <div className="st-row-t"><b>현재 위치로 동네 찾기</b><small>좌표는 이 기기에서만 · 서버엔 시·군·구만</small></div>
                  <LocateChip variant="full" />
                </li>
              )}
            </ul>
            {!samePrefs(current, DEFAULT_DISPLAY) && !dirty && <p className="st-links"><button type="button" className="st-link" onClick={() => setDraft({ ...DEFAULT_DISPLAY })}>처음 값으로</button></p>}
          </Panel>

          {/* 5-2 근력(21-W1 · Kit ⑩) — 자리 · 도구 기본값, 이 브라우저에 바로 저장 */}
          <Panel k="strength" active={active} title="근력">
            <Group title="자리 · 도구">
              <li className="st-row st-row--col">{active === "strength" && <Suspense fallback={null}><SetupTiles /></Suspense>}</li>
            </Group>
          </Panel>

          {/* 6 프리미엄·결제 — ㉒ §65-3: open 단계에는 칸 전체를 그리지 않는다(값 · 7일 환불 칩 · [값·혜택 보기] 포함). */}
          {PREMIUM_VISIBLE && <Panel k="premium" active={active} title="프리미엄·결제" head={<span className="ui-chip ui-chip--coral">{REFUND_PROMISE}</span>}>
            <div className="st-prem">
              <div>
                <p className="row"><b className="st-prem-name">무료 회원</b><span className="ui-pchip">{PREMIUM_EVENT_CHIP}</span></p>
                <p className="ui-meta">{PREMIUM_STATUS}</p>
              </div>
              <A className="ui-btn ui-btn--secondary" href="/premium/">값·혜택 보기</A>
            </div>
            <Group title="결제">
              <Row title="구독"><span className="st-val">없음</span></Row>
              <Row title="구독 관리" sub="결제·해지는 구글 플레이에서"><a className="st-link" href="https://play.google.com/store/account/subscriptions" target="_blank" rel="noopener noreferrer">구글 플레이 열기<IconExternal size={14} /></a></Row>
              <Row title="결제 내역"><span className="st-val">없음</span></Row>
            </Group>
            <p className="st-links"><A className="st-link" href="/refund/">환불 안내<IconChevronRight size={15} /></A></p>
          </Panel>}

          {/* 6 이용 안내 — ㉒ 22-W1 §65-4: 옛 "프리미엄·결제" 칸 자리. 안내 글 + 다른 칸과 같은 [약관 보기]. 알림 줄 없음(§65-3 다). */}
          {FREE_NOTICE_VISIBLE && <Panel k="usage" active={active} title="이용 안내">
            <FreeNotice place="settings" />
            <p className="st-links"><a className="st-link" href="/terms/">약관 보기<IconChevronRight size={15} /></a></p>
          </Panel>}

          {/* 7 데이터 내보내기(앱 안에서는 뺌) */}
          {!app && <Panel k="export" active={active} title="데이터 내보내기" head={<button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick={() => openQr("앱에서 내 기록 내려받기", "설정 › 데이터 내보내기")}>앱에서 내보내기</button>}>
            <Group title="담을 것">
              <Row title="달리기 기록" sub="달린 길·시간·심박 · GPX 묶음 또는 CSV"><span className="st-val">{ex ? "352개" : "앱에서 확인"}</span></Row>
              <Row title="헬스 기록" sub="CSV"><span className="st-val">{ex ? "119개" : "앱에서 확인"}</span></Row>
              <Row title="프로필·배지" sub="JSON"><span className="st-val">1개</span></Row>
            </Group>
            <Group title="받는 법">
              <Row title="메일 링크" sub="링크 7일 유지"><span className="st-val">{ex ? "카카오 계정 메일" : member ? `${provider} 계정 메일` : ""}</span></Row>
            </Group>
            <p className="st-links"><A className="st-link" href="/account/delete/">계정 지우기 안내<IconChevronRight size={15} /></A></p>
          </Panel>}

          {/* 8 고객센터·약관 */}
          <Panel k="help" active={active} title="도움말">
            <Group title="고객센터" aside={<span className="ui-meta">평일 2일 안 답변</span>}>
              <Row title="자주 묻는 질문" sub={PREMIUM_VISIBLE ? "기록·연결·결제" : "기록·연결"}><A className="st-link" href="/help/">보기<IconChevronRight size={15} /></A></Row>
              <Row title="문의하기" sub={SUPPORT_EMAIL}><a className="st-link" href={mailto(`설정 문의 · 웹 v${SITE_VERSION}`)}>메일 쓰기<IconChevronRight size={15} /></a></Row>
              {/* ㉒ §65-3: open 단계에는 결제가 없어 환불 줄도 없음(/refund/ 로 들어오는 링크 0). */}
              {PREMIUM_VISIBLE && <Row title="환불 안내와 요청" sub={REFUND_PROMISE}><A className="st-link" href="/refund/">보기<IconChevronRight size={15} /></A></Row>}
            </Group>
            <Group title="약관·정책">
              <Row title="이용약관"><A className="st-link" href="/terms/">보기<IconChevronRight size={15} /></A></Row>
              <Row title="개인정보 처리방침"><A className="st-link" href="/privacy/">보기<IconChevronRight size={15} /></A></Row>
              <Row title="위치기반서비스 이용약관"><A className="st-link" href="/terms/location/">보기<IconChevronRight size={15} /></A></Row>
              <Row title="오픈소스 라이선스"><A className="st-link" href="/licenses/">보기<IconChevronRight size={15} /></A></Row>
            </Group>
          </Panel>

          {/* 9 로그아웃·탈퇴 */}
          <Panel k="leave" active={active} title="로그아웃과 탈퇴">
            {member ? <AccountActions /> : <ul className="st-rows">
              <Row title="이 브라우저에서 로그아웃" sub="미리 보기 · 로그인 전"><button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" disabled>로그아웃</button></Row>
              <Row title="탈퇴" sub="보통 15분 안 삭제 · 되살리기 없음" tone="danger"><button type="button" className="ui-btn ui-btn--secondary ui-btn--sm st-danger" onClick={() => setLeaveOpen(true)}>탈퇴 안내</button></Row>
            </ul>}
          </Panel>

          {/* 자료 안내(§56): 대회·러닝 코스·모임·날씨 화면 아래 작은 글씨를 모음. 줄은 data/data-notes.ts(서버에서 넘겨받음 — 대회 자료를 휴대폰에 싣지 않게). */}
          <Panel k="data" active={active} title="자료 안내">
            <p className="ui-meta st-data-lead">화면마다 아래에 있던 출처·기준일을 여기 한 곳에 모았어요.</p>
            {dataNotes.map((group) => (
              <div key={group.key} className="st-group st-data" id={`st-data-${group.key}`}>
                <div className="st-group-hd"><h3>{group.title}</h3></div>
                <ul className="st-rows">
                  {group.notes.map((note) => (
                    <li key={note.what} className="st-row st-row--col">
                      <div className="st-row-t">
                        <b>{note.what}</b>
                        <small>{note.source}{note.asOf && <> · 기준일 {dotDay(note.asOf)}</>}{note.link && <> · <A href={note.link.href}>{note.link.label}</A></>}</small>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="st-links"><A className="st-link" href="/help/#ask">빠지거나 틀린 것 알리기<IconChevronRight size={15} /></A></p>
          </Panel>
        </div>
      </div>

      <AppQrModal target={qr} onClose={() => setQr(null)} />
      <Modal open={leaveOpen} onClose={() => setLeaveOpen(false)} title="탈퇴하면" labelledBy="st-leave-title">
        <ol className="st-leave">
          <li><b>탈퇴 요청</b><span>로그인 바로 중지</span></li>
          <li data-tone="danger"><b>보통 15분 안에 삭제</b><span>기록·레벨·배지 모두 · 되살리기 없음</span></li>
          <li><b>남는 것</b><span>로그인 기록 3개월 · 백업 최대 30일 · 결제 기록 5년</span></li>
        </ol>
        <p className="ui-meta st-leave-note">보통 15분 안 삭제 · 되살리기 없음</p>
        <div className="st-leave-acts">
          <button type="button" className="ui-btn ui-btn--secondary" onClick={() => { setLeaveOpen(false); goSection("export"); }}>먼저 기록 내려받기</button>
          <A className="ui-btn ui-btn--dark" href="/account/delete/">계정 지우기 안내</A>
        </div>
      </Modal>
    </div>
  );
}
