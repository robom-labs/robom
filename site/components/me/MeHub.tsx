"use client";
// "나" 한 화면(폰 · ⑲ 62-2). 폰 머리줄 프로필 동그라미를 누르면 오는 곳 — 옛 "전체" 시트(머리줄 ▦ · 아래 "전체")를 여기로 합쳤다.
// 순서 5묶음: ① 프로필 카드 ② 알림 ③ 내 것 ④ 찾기 칸 + 전체 메뉴 ⑤ 설정 · 고객센터 · 프리미엄 · 로그아웃.
// 태블릿·PC(768 이상)에서는 숨는다(me-hub.css) — 그 크기는 왼쪽 메뉴 · 윗줄이 지금 그대로 같은 일을 한다.
import { useState } from "react";
import { useMemberView } from "@/components/auth/member";
import { IconFlag, IconList } from "@/components/icons";
import { NavIcon, UtilIcon } from "@/components/nav-icons";
import { SearchField } from "@/components/search/SearchField";
import { filterByWords, searchWords } from "@/components/search/order";
import { MenuIcon } from "@/components/shell/MenuIcon";
import { NotifyBell } from "@/components/shell/NotifyBell";
import { useGateOpen } from "@/components/shell/board-gate";
import { hubMenu } from "@/components/shell/hub-menu";
import { NAV_ALL, NAV_GROUPS } from "@/components/shell/nav";
import { PHONE_TABS } from "@/components/shell/phone-tabs";
import { openSearch } from "@/components/shell/overlay-bus";
import { AppLink } from "@/components/shell/OverlayButton";
import { A } from "@/components/ui/A";
import { signOut } from "@/lib/auth/session";
import { PREMIUM_VISIBLE } from "@/lib/site";
import { LevelFrame } from "./LevelFrame";
import { memberLevel } from "./level";
import "./me-hub.css";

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
        <span className="me-hub-guest"><NavIcon name="me" size={40} /></span>
        <A className="ui-btn ui-btn--secondary me-hub-login" href="/login/">로그인</A>
      </section>
    );
  }
  const name = view.data.nickname?.trim() || "러너";
  const { level, pct } = memberLevel();
  return (
    <section className="me-hub-card" aria-labelledby="me-hub-name">
      <LevelFrame level={level} initial={name.slice(0, 1)} size={92} pct={pct} />
      <div className="me-hub-id">
        <h2 id="me-hub-name">{name}</h2>
        {view.data.regionLabel && <p><UtilIcon name="pin" size={15} />{view.data.regionLabel}</p>}
      </div>
      <A className="ui-btn ui-btn--secondary ui-btn--sm me-hub-edit" href="/settings/#account">프로필 고치기</A>
    </section>
  );
}

export function MeHub() {
  const view = useMemberView();
  // 내 대회: 회원은 대회 화면을 ☆내 대회 거르기가 켜진 채로 연다(19-R1 · /races/?mine=1). 손님은 대회 화면 그대로.
  const raceHref = view.status === "member" ? "/races/?mine=1" : "/races/";
  const [query, setQuery] = useState("");
  // ⑲ 게시판 칸은 서버 스위치를 따름(첫 그림 = 숨김 · 판정은 lib/live/board-site 한 곳).
  const boardOpen = useGateOpen("board");
  const shown = filterByWords(MENU.filter((item) => !item.gate || boardOpen), query, (item) => item.label);
  const searching = searchWords(query) !== null;
  return (
    <div className="me-hub">
      {/* ① 프로필 */}
      <ProfileCard />
      {/* ② 알림(폰 머리줄 종을 여기로 — 안 읽은 수) */}
      <NotifyBell variant="row" />
      {/* ③ 내 것 */}
      <nav className="me-hub-mine" aria-label="내 것">
        <A href="/log/"><span><NavIcon name="log" size={24} /></span>기록</A>
        {/* 러닝 여권: 따로 쪽이 없어 내 정보 칸(#me-passport)으로. */}
        <A href="/me/#me-passport"><span><NavIcon name="me" size={24} /></span>러닝 여권</A>
        <A href={raceHref}><span><IconFlag size={24} /></span>내 대회</A>
        {/* 내 정모: 모임에 "내 정모" 거르기가 아직 없어 모임 화면으로(19-M1 뒤 그 거르기로). */}
        <A href="/meet/"><span><NavIcon name="meet" size={24} /></span>내 정모</A>
        {BOARD && boardOpen && <A href={BOARD.href}><span><IconList size={24} /></span>내 글</A>}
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
        {view.status === "member" && <button type="button" onClick={() => { void signOut("local").then(() => window.location.assign("/")); }}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4.5h4.5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H14M10 8l-4 4 4 4M6 12h9.5" /></svg>로그아웃</button>}
      </nav>
    </div>
  );
}
