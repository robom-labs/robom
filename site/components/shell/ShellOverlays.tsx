"use client";
// 겹침 화면 모음: 찾기(⌘K / Ctrl+K · 찾기 칸), 동네 고르기, 휴대폰에서 이어 하기(QR), 공개 쪽 메뉴, 토스트.
// ⑲ 62-2: 폰 "전체" 시트는 "나" 화면(/me/ 의 MeHub)으로 합쳤다 — 앱 틀에는 더 이상 시트가 없다.
// 앱 틀과 첫 화면 틀이 한 번씩만 넣는다.
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useBackClose } from "@/lib/back-close";
import { RegionSheet } from "@/components/region/RegionSheet";
import type { SearchItem, SearchKind } from "@/data/search-index";
import { orderByKind } from "@/components/search/order";
import { INSTALL_QR_SRC, INSTALL_URL, PLAY_URL, PREMIUM_VISIBLE } from "@/lib/site";
import { IconExternal, IconPhone, IconPlaces, IconRaces, IconSearch, IconTrain } from "../icons";
import { A } from "../ui/A";
import { Modal } from "../ui/Modal";
import { Toaster } from "../ui/Toast";
import { LoginSheet } from "@/components/auth/LoginSheet";
import type { NavKey } from "./nav";
import { onOverlay, takeSearchHint, type OverlayName, type SearchHint } from "./overlay-bus";

type SearchModule = typeof import("@/data/search-index");

const KIND_ICON = { race: IconRaces, place: IconPlaces, workout: IconTrain } as const;
const KIND_LABEL = { race: "대회", place: "장소", workout: "훈련" } as const;

function SearchPalette({ open, onClose, hint }: { open: boolean; onClose: () => void; hint: SearchHint | null }) {
  // 찾기 칸에서 열면 그 종류 먼저 · 친 말 그대로(⑲ 62-2). ⌘K 는 힌트 없이. 열 때마다 새로 그린다(key).
  const first: SearchKind | null = hint?.kind ?? null;
  const [query, setQuery] = useState(hint?.query ?? "");
  const [active, setActive] = useState(0);
  const [index, setIndex] = useState<SearchModule | null>(null);
  const [failed, setFailed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useBackClose(open, onClose); // 직접 만든 <dialog> 라 여기서 한 줄(나머지 겹창은 Modal·Sheet 가 함)

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) { dialog.showModal(); inputRef.current?.focus(); }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open || index) return;
    let alive = true;
    import("@/data/search-index").then((module) => { if (alive) setIndex(module); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [open, index]);

  const results: SearchItem[] = useMemo(() => (index ? orderByKind(index.search(query), first) : []), [index, query, first]);
  const current = Math.min(active, Math.max(0, results.length - 1));

  return (
    <dialog
      ref={dialogRef}
      className="ui-modal sh-palette"
      aria-label="대회, 코스, 훈련 찾기"
      onClose={() => { setQuery(""); setActive(0); onClose(); }}
      onClick={(event) => { if (event.target === dialogRef.current) dialogRef.current?.close(); }}
    >
      <div className="sh-palette-input">
        <IconSearch size={20} />
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder="대회, 코스, 훈련 찾기"
          aria-label="찾을 말"
          autoComplete="off"
          enterKeyHint="search"
          onChange={(event) => { setQuery(event.target.value); setActive(0); }}
          onKeyDown={(event) => {
            // 찾기 칸(type=search)은 글이 있으면 Esc 를 글 지우기에 써 버려서, 한 번에 닫히게 여기서 닫아요(한글 조합 중은 그대로).
            if (event.key === "Escape" && !event.nativeEvent.isComposing) { event.preventDefault(); dialogRef.current?.close(); }
            if (event.key === "ArrowDown") { event.preventDefault(); setActive(Math.min(current + 1, results.length - 1)); }
            if (event.key === "ArrowUp") { event.preventDefault(); setActive(Math.max(current - 1, 0)); }
            if (event.key === "Enter" && results[current]) { event.preventDefault(); window.location.assign(results[current].href); }
          }}
        />
        <button type="button" className="ui-btn ui-btn--quiet ui-btn--sm" onClick={() => dialogRef.current?.close()}>닫기</button>
      </div>
      <div className="sh-palette-list" aria-live="polite">
        {failed && <p className="sh-palette-empty">찾기를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>}
        {!failed && !index && <p className="sh-palette-empty">불러오는 중</p>}
        {index && !results.length && <p className="sh-palette-empty">‘{query}’에 맞는 대회, 코스, 훈련이 없어요</p>}
        {results.map((item, position) => {
          const Icon = KIND_ICON[item.kind];
          const first = position === 0 || results[position - 1].kind !== item.kind;
          return (
            <div key={item.href}>
              {first && <p className="sh-palette-group">{query.trim() ? KIND_LABEL[item.kind] : `추천 ${KIND_LABEL[item.kind]}`}</p>}
              <a className="sh-palette-item" href={item.href} data-active={position === current} onMouseEnter={() => setActive(position)}>
                <Icon size={18} />
                <span><b>{item.title}</b><small>{item.sub}</small></span>
              </a>
            </div>
          );
        })}
      </div>
      <p className="sh-palette-hint"><span><kbd>↑</kbd> <kbd>↓</kbd> 고르기</span><span><kbd>Enter</kbd> 열기</span><span><kbd>Esc</kbd> 닫기</span></p>
    </dialog>
  );
}

export function PhoneHandoff({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="휴대폰에서 이어 하기" labelledBy="handoff-title">
      <div className="sh-handoff">
        <div className="ui-qr"><img src={INSTALL_QR_SRC} alt={`로봄 앱 설치 주소 ${INSTALL_URL} QR 코드`} width={200} height={200} /></div>
        <div>
          <h3>휴대폰 카메라로 QR을 찍어요</h3>
          <p>타이머로 달리기, 목소리 코치, 워치 연결은 앱에서 해요.</p>
          <span className="sh-handoff-addr">robom.kr/get/runningbom</span>
          <p style={{ marginTop: 10 }}>로봄 앱은 Google Play에서 받아요. 웹에서 쓴 기록, 플랜은 같은 계정으로 앱에 이어져요.</p>
          <A className="ui-btn ui-btn--dark" href={PLAY_URL}>Google Play 열기 <IconExternal size={16} /></A>
        </div>
      </div>
    </Modal>
  );
}

type MoreItem = { key: string; label: string; href: string; icon?: React.ReactNode; current?: boolean };

function MoreSheet({ open, onClose, active, title, items }: { open: boolean; onClose: () => void; active?: NavKey; title: string; items: MoreItem[] }) {
  return (
    <Modal open={open} onClose={onClose} title={title} labelledBy="more-title" className="sh-more">
      <nav className="sh-more-list" aria-label={title}>
        {items.map((item) => <a key={item.key} href={item.href} aria-current={item.key === active ? "page" : undefined}>{item.icon}{item.label}</a>)}
        <a href={PLAY_URL} target="_blank" rel="noopener noreferrer" data-overlay="phone"><IconPhone size={20} />앱 받기</a>
      </nav>
    </Modal>
  );
}

const PUBLIC_MENU = [
  { key: "features", label: "기능", href: "/#features" },
  { key: "races", label: "대회", href: "/races/" },
  { key: "places", label: "러닝 코스", href: "/places/" },
  { key: "premium", label: "프리미엄", href: "/premium/" },
  { key: "help", label: "고객센터", href: "/help/" },
  { key: "login", label: "로그인", href: "/login/" },
].filter((entry) => PREMIUM_VISIBLE || entry.key !== "premium"); // ㉒ §65-3: open 단계에는 프리미엄 칸 없음

export function ShellOverlays({ active, variant = "app" }: { active?: NavKey; variant?: "app" | "public" }) {
  const [overlay, setOverlay] = useState<OverlayName | null>(null);
  const [search, setSearch] = useState<{ n: number; hint: SearchHint | null }>({ n: 0, hint: null });
  const shownRef = useRef<OverlayName | null>(null);
  useEffect(() => { shownRef.current = overlay; }, [overlay]);

  useEffect(() => onOverlay((name) => {
    if (name === "search") {
      const hint = takeSearchHint();
      if (shownRef.current !== "search") setSearch((now) => ({ n: now.n + 1, hint }));
    }
    setOverlay(name);
  }), []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (shownRef.current === "search") { setOverlay(null); return; }
        setSearch((was) => ({ n: was.n + 1, hint: null }));
        setOverlay("search");
      }
    };
    window.addEventListener("keydown", onKey);
    // 단축키를 듣기 시작했다는 표시(e2e 가 이것을 보고 Ctrl+K 를 누른다 — 하이드레이션 전에 눌러 놓치지 않게).
    document.documentElement.dataset.shellKeys = "ready";
    return () => { window.removeEventListener("keydown", onKey); delete document.documentElement.dataset.shellKeys; };
  }, []);

  // 창마다 "내가 지금 떠 있을 때만" 닫는다. 창 A 에서 창 B 로 바꿔 열면(동네 → 찾기 등) A 의 <dialog> close 일은 B 가 뜬 뒤에
  // 오는데, 그때 아무 조건 없이 닫으면 막 뜬 B 까지 닫혀 버린다(칸은 B 가 물려받았으니 B 는 그대로 있어야 한다).
  const closeOf = (name: OverlayName) => () => setOverlay((now) => (now === name ? null : now));

  return (
    <>
      <SearchPalette key={search.n} open={overlay === "search"} onClose={closeOf("search")} hint={search.hint} />
      <RegionSheet open={overlay === "region"} onClose={closeOf("region")} />
      <PhoneHandoff open={overlay === "phone"} onClose={closeOf("phone")} />
      <LoginSheet open={overlay === "login"} onClose={closeOf("login")} />
      {variant === "public" && <MoreSheet open={overlay === "menu"} onClose={closeOf("menu")} active={active} title="메뉴" items={PUBLIC_MENU} />}
      <Toaster />
    </>
  );
}
