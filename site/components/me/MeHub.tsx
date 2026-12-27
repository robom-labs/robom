"use client";
// "나" 한 화면(폰 · ⑲ 62-2). 폰 머리줄 프로필 동그라미를 누르면 오는 곳 — 옛 "전체" 시트(머리줄 ▦ · 아래 "전체")를 여기로 합쳤다.
// 순서(시안 2판 FrameA): ① 사진 · 이름 ② 이번 달 km ③ 내 것 줄 ④ 찾기 칸 + 전체 메뉴 ⑤ 설정 · 고객센터 · 프리미엄 · 로그아웃.
// 태블릿·PC(768 이상)에서는 숨는다(me-hub.css) — 그 크기는 왼쪽 메뉴 · 윗줄이 지금 그대로 같은 일을 한다.
import { useEffect, useState, useSyncExternalStore } from "react";
import { useLeaveAsk } from "@/components/auth/LeaveAsk";
import { useMemberView } from "@/components/auth/member";
import { useDeviceLog } from "@/components/log/sync-store";
import { IconChevronRight, IconFlag, IconList } from "@/components/icons";
import { NavIcon, UtilIcon } from "@/components/nav-icons";
import { SearchField } from "@/components/search/SearchField";
import { filterByWords, searchWords } from "@/components/search/order";
import { MenuIcon } from "@/components/shell/MenuIcon";
import { MyPhoto } from "@/components/shell/MyPhoto";
import { useGateOpen } from "@/components/shell/board-gate";
import { hubMenu } from "@/components/shell/hub-menu";
import { NAV_ALL, NAV_GROUPS } from "@/components/shell/nav";
import { PHONE_TABS } from "@/components/shell/phone-tabs";
import { openSearch } from "@/components/shell/overlay-bus";
import { AppLink } from "@/components/shell/OverlayButton";
import { A } from "@/components/ui/A";
import { signOut } from "@/lib/auth/session";
import { todayInKorea } from "@/lib/dates";
import { kindOf } from "@/lib/records/quick";
import { monthSummary } from "@/lib/records/screen";
import { PREMIUM_VISIBLE } from "@/lib/site";
import { useUnits } from "@/lib/prefs/display";
import { memberLevel } from "./level";
import "./me-hub.css";

const noSubscribe = () => () => {};
const MENU = hubMenu(NAV_GROUPS, PHONE_TABS, { skip: ["me", "settings", "help"], subsOf: ["meet"] });
/** 게시판(19-B1 이 메뉴 목록에 넣음)이 생기면 "내 글"이 그쪽으로. 서버 스위치(gate)가 꺼져 있으면 칸을 그리지 않는다(없는 쪽으로 보내지 않게). */
const BOARD = NAV_ALL.flatMap((entry) => [entry, ...(entry.subs ?? [])]).find((entry) => entry.href.startsWith("/board/")) ?? null;

function MenuGlyph({ item }: { item: (typeof MENU)[number] }) {
  if (item.sub === "chat") return <NavIcon name="chat" size={22} />;
  const nav = NAV_ALL.find((entry) => entry.key === item.key);
  return nav ? <MenuIcon item={nav} on={false} size={22} /> : <IconList size={22} />;
}

function ProfileCard() {
  const view = useMemberView();
  if (view.status !== "member") {
    return (
      <section className="me-hub-card" aria-label="내 정보">
        <MyPhoto guest size={116} />
        <A className="ui-btn ui-btn--secondary me-hub-login" href="/login/">로그인</A>
      </section>
    );
  }
  const name = view.data.nickname?.trim() || "러너";
  const { level } = memberLevel();
  return (
    <section className="me-hub-card" aria-labelledby="me-hub-name">
      <A className="me-hub-photo" href="/settings/#account" aria-label="사진 바꾸기">
        <MyPhoto size={116} />
        <i aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8.5h3.2L9 6h6l1.8 2.5H20V19H4z" /><circle cx="12" cy="13.3" r="3.2" /></svg></i>
      </A>
      <h2 id="me-hub-name">{name}</h2>
      <p className="num">Lv. {level}</p>
    </section>
  );
}

/** 이번 달 달린 거리(시안 2판 FrameA). 이 기기 기록에서 — 누르면 기록. */
function MonthKm() {
  const runs = useDeviceLog();
  const today = useSyncExternalStore(noSubscribe, todayInKorea, () => null);
  const units = useUnits();
  if (!runs || !today) return <A className="me-hub-month" href="/log/"><span>이번 달</span></A>;
  const km = units.km(monthSummary(runs.filter((run) => kindOf(run) === "run"), today.slice(0, 7)).km);
  return <A className="me-hub-month" href="/log/"><span>{Number(today.slice(5, 7))}월</span><b className="num">{km.value}</b><small>{km.unit}</small></A>;
}

const Go = () => <IconChevronRight size={18} />;
const Glyph = ({ d }: { d: string }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const watchHash = (fn: () => void) => { window.addEventListener("hashchange", fn); return () => window.removeEventListener("hashchange", fn); };

export function MeHub() {
  const view = useMemberView();
  // 내 대회: 회원은 대회 화면을 ☆내 대회 거르기가 켜진 채로 연다(19-R1 · /races/?mine=1). 손님은 대회 화면 그대로.
  const raceHref = view.status === "member" ? "/races/?mine=1" : "/races/";
  const [query, setQuery] = useState(""), leave = useLeaveAsk();
  // ⑲ 게시판 칸은 서버 스위치를 따름(첫 그림 = 숨김 · 판정은 lib/live/board-site 한 곳).
  const boardOpen = useGateOpen("board");
  const shown = filterByWords(MENU.filter((item) => !item.gate || boardOpen), query, (item) => item.label);
  const searching = searchWords(query) !== null;
  // 배지 · 레벨 칸(#me-passport)은 [배지]를 눌렀을 때만 폰에서 펼침(시안은 짧은 한 화면).
  const pass = useSyncExternalStore(watchHash, () => window.location.hash === "#me-passport", () => false);
  useEffect(() => { if (pass && window.matchMedia("(max-width: 767px)").matches) window.scrollTo(0, 0); }, [pass]); // 접힌 칸이 펴지며 밀린 자리 대신 맨 위부터
  return (
    <div className="me-hub" data-pass={pass || undefined}>
      {/* 배지를 펼친 화면: ‹ 배지 한 줄만(시안 2판 LogB) */}
      {pass && <A className="me-hub-back" href="#"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>배지</A>}
      {/* ① 사진 · 이름(시안 2판 FrameA). 알림은 머리줄 종으로. */}
      <ProfileCard />
      {/* ② 이번 달 */}
      <MonthKm />
      {/* ③ 내 것 */}
      <nav className="me-hub-mine" aria-label="내 것">
        <A href="/log/"><Glyph d="M12 6v6l4 2M12 21a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM9.5 2h5" /><b>러닝 기록</b><Go /></A>
        <A href="/me/#me-passport"><Glyph d="M8 3l4 5 4-5M12 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 12.5v5" /><b>배지</b><Go /></A>
        <A href={raceHref}><IconFlag size={22} /><b>내 대회</b><Go /></A>
        <A href="/meet/"><NavIcon name="meet" size={22} /><b>내 정모</b><Go /></A>
        {BOARD && boardOpen && <A href={BOARD.href}><Glyph d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /><b>내 글</b><Go /></A>}
      </nav>
      {/* ④ 찾기 칸 + 전체 메뉴(아래 탭에 없는 곳) */}
      <SearchField value={query} onChange={setQuery} placeholder="메뉴 찾기" onSubmit={(value) => { if (searchWords(value) && !shown.length) openSearch({ query: value }); }} />
      <nav className="me-hub-menu" aria-label="전체 메뉴">
        {shown.map((item) => <A key={item.key} href={item.href}><span><MenuGlyph item={item} /></span>{item.label}</A>)}
        {searching && !shown.length && (
          <button type="button" className="me-hub-more" onClick={() => openSearch({ query })}><UtilIcon name="search" size={20} />‘{query.trim()}’ 대회·장소·훈련에서 찾기</button>
        )}
      </nav>
      {/* ⑤ 설정 · 고객센터 · 프리미엄 · 로그아웃 */}
      <nav className="me-hub-foot" aria-label="설정 · 고객센터">
        <A href="/settings/"><NavIcon name="settings" size={22} />설정</A>
        <A href="/help/"><NavIcon name="help" size={22} />고객센터</A>
        {/* ㉒ §65-3: open 단계에는 프리미엄 칸 없음(PREMIUM_VISIBLE 이 참일 때만). */}
        {PREMIUM_VISIBLE && <A href="/premium/"><NavIcon name="premium" size={22} />프리미엄</A>}
        {/* 앱 받기: 폰 웹은 Google Play 로 바로. 앱 안에서는 data-overlay="phone" 규칙(#225)으로 숨는다. */}
        <AppLink><UtilIcon name="phone" size={22} />앱 받기</AppLink>
        {view.status === "member" && <button type="button" onClick={() => leave.ask(() => { void signOut("local").then(() => window.location.assign("/")); })}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4.5h4.5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H14M10 8l-4 4 4 4M6 12h9.5" /></svg>로그아웃</button>}
      </nav>
      {leave.sheet}
    </div>
  );
}
