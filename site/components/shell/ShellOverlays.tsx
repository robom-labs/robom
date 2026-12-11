"use client";
// 겹침 화면 모음: 찾기(⌘K / Ctrl+K), 동네 고르기, 휴대폰에서 이어 하기(QR), 더보기(휴대폰 메뉴), 토스트.
// 앱 틀과 첫 화면 틀이 한 번씩만 넣는다.
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import { useEffect, useMemo, useRef, useState } from "react";
import { ShellAccount } from "@/components/auth/ShellAuth";
import { useBackClose } from "@/lib/back-close";
import { LocateChip } from "@/components/region/LocateChip";
import { REGIONS, SIDO_NAMES, type SidoName } from "@/data/regions";
import type { SearchItem } from "@/data/search-index";
import { setRegion, useLocation, useRegion } from "@/lib/region-store";
import { INSTALL_QR_SRC, INSTALL_URL, PLAY_URL } from "@/lib/site";
import { Glyph, IconExternal, IconPhone, IconPlaces, IconRaces, IconSearch, IconTrain } from "../icons";
import { UtilIcon } from "../nav-icons";
import { A } from "../ui/A";
import { Modal } from "../ui/Modal";
import { toast, Toaster } from "../ui/Toast";
import { LoginSheet } from "@/components/auth/LoginSheet";
import { MenuIcon } from "./MenuIcon";
import { NAV_EXTRA, NAV_GROUPS, NAV_TABS, type NavKey, type NavSub } from "./nav";
import { onOverlay, openOverlay, type OverlayName } from "./overlay-bus";

type SearchModule = typeof import("@/data/search-index");

const KIND_ICON = { race: IconRaces, place: IconPlaces, workout: IconTrain } as const;
const KIND_LABEL = { race: "대회", place: "장소", workout: "훈련" } as const;

function SearchPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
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

  const results: SearchItem[] = useMemo(() => (index ? index.search(query) : []), [index, query]);
  const current = Math.min(active, Math.max(0, results.length - 1));

  return (
    <dialog
      ref={dialogRef}
      className="ui-modal sh-palette"
      aria-label="대회·장소·훈련 찾기"
      onClose={() => { setQuery(""); setActive(0); onClose(); }}
      onClick={(event) => { if (event.target === dialogRef.current) dialogRef.current?.close(); }}
    >
      <div className="sh-palette-input">
        <IconSearch size={20} />
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder="대회·장소·훈련 찾기"
          aria-label="찾을 말"
          autoComplete="off"
          enterKeyHint="search"
          onChange={(event) => { setQuery(event.target.value); setActive(0); }}
          onKeyDown={(event) => {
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
        {index && !results.length && <p className="sh-palette-empty">‘{query}’에 맞는 대회·장소·훈련이 없어요</p>}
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

function RegionPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const region = useRegion();
  const located = useLocation();
  const [picked, setPicked] = useState<SidoName | null>(null);
  const sido = picked ?? region.sido;
  const cities = REGIONS.filter((item) => item.sido === sido);
  return (
    <Modal open={open} onClose={() => { setPicked(null); onClose(); }} title="동네 고르기" wide labelledBy="region-title">
      <LocateChip className="sh-region-loc" variant="full" />
      <div className="sh-region-sido" role="group" aria-label="시·도">
        {SIDO_NAMES.map((name) => <button key={name} type="button" aria-pressed={name === sido} onClick={() => setPicked(name)}>{name}</button>)}
      </div>
      <div className="sh-region-city" role="group" aria-label={`${sido} 시·군·구`}>
        {cities.map((item) => (
          <button key={item.key} type="button" aria-pressed={item.key === region.key} onClick={() => { const wasHere = located.status === "on" && located.key !== item.key; setRegion(item.key); setPicked(null); onClose(); toast(wasHere ? `현재 위치 대신 ${item.label}(으)로 볼게요 · 동네 고르기에서 돌아갈 수 있어요` : `동네를 ${item.label}(으)로 바꿨어요`); }}>{item.city}</button>
        ))}
      </div>
    </Modal>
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
          <p style={{ marginTop: 10 }}>로봄 앱은 Google Play에서 받아요. 웹에서 쓴 기록·플랜은 같은 계정으로 앱에 이어져요.</p>
          <A className="ui-btn ui-btn--dark" href={PLAY_URL}>Google Play 열기 <IconExternal size={16} /></A>
        </div>
      </div>
    </Modal>
  );
}

type MoreItem = { key: string; label: string; href: string; icon?: React.ReactNode; current?: boolean };

function MoreSheet({ open, onClose, active, title, items, groups, small, search, account }: { open: boolean; onClose: () => void; active?: NavKey; title: string; items?: MoreItem[]; groups?: { label: string; items: MoreItem[] }[]; small?: MoreItem[]; search?: boolean; account?: boolean }) {
  return (
    <Modal open={open} onClose={onClose} title={title} labelledBy="more-title" className="sh-more">
      {/* 맨 위: 로그인한 사람은 이름(내 정보로), 손님은 로그인 — 감사 "☰ 시트에 회원 이름 대신 로그인" 고침. */}
      {account && <div className="sh-more-who"><ShellAccount /></div>}
      {search && <button type="button" className="sh-more-find" onClick={() => openOverlay("search")}><UtilIcon name="search" size={18} />대회·장소·훈련 찾기</button>}
      {groups?.map((group) => (
        <nav key={group.label} className="sh-more-grp" aria-label={group.label}>
          <p className="sh-more-cap">{group.label}</p>
          <div className="sh-more-list">
            {group.items.map((item) => <a key={item.key} href={item.href} aria-current={item.current ? "page" : undefined}>{item.icon}{item.label}</a>)}
          </div>
        </nav>
      ))}
      {items && (
        <nav className="sh-more-list" aria-label={title}>
          {items.map((item) => <a key={item.key} href={item.href} aria-current={item.key === active ? "page" : undefined}>{item.icon}{item.label}</a>)}
          <a href={PLAY_URL} target="_blank" rel="noopener noreferrer"><IconPhone size={20} />앱 받기</a>
        </nav>
      )}
      {small && (
        <nav className="sh-more-small" aria-label="그 밖에">
          {small.map((item) => <a key={item.key} href={item.href} aria-current={item.key === active ? "page" : undefined}>{item.label}</a>)}
          <button type="button" onClick={() => openOverlay("phone")}>앱 받기</button>
        </nav>
      )}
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
];

export function ShellOverlays({ active, variant = "app" }: { active?: NavKey; variant?: "app" | "public" }) {
  const [overlay, setOverlay] = useState<OverlayName | null>(null);

  useEffect(() => onOverlay(setOverlay), []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setOverlay((now) => (now === "search" ? null : "search")); }
    };
    window.addEventListener("keydown", onKey);
    // 단축키를 듣기 시작했다는 표시(e2e 가 이것을 보고 Ctrl+K 를 누른다 — 하이드레이션 전에 눌러 놓치지 않게).
    document.documentElement.dataset.shellKeys = "ready";
    return () => { window.removeEventListener("keydown", onKey); delete document.documentElement.dataset.shellKeys; };
  }, []);

  const close = () => setOverlay(null);
  // 대개편 0-B(④-6): 휴대폰 아래 다섯째 칸 "전체" 시트 = 나(이름·로그인) → 찾기 → 묶음(아래 탭에 없는 칸 + 훈련·모임 안의 칸) → 작은 줄.
  const subIcon = (sub: NavSub) => (sub.key === "gym" ? <Glyph name="strength" size={22} /> : sub.key === "diet" ? <Glyph name="fuel" size={22} /> : <MenuIcon item={{ icon: sub.key === "chat" ? "chat" : sub.key === "plan" ? "plan" : "train" }} on={!!sub.on && sub.on === active} size={22} />);
  const moreGroups = NAV_GROUPS.map((group) => ({
    label: group.label,
    items: group.items.flatMap((entry) => (NAV_TABS.includes(entry.key)
      ? (entry.subs ?? []).filter((sub) => sub.href !== entry.href).map((sub) => ({ key: `${entry.key}-${sub.key}`, label: sub.label, href: sub.href, current: !!sub.on && sub.on === active, icon: subIcon(sub) }))
      : [{ key: entry.key, label: entry.label, href: entry.href, current: entry.key === active, icon: <MenuIcon item={entry} on={entry.key === active} size={22} /> }])),
  })).filter((group) => group.items.length);
  const moreSmall = NAV_EXTRA.map((item) => ({ key: item.key, label: item.label, href: item.href }));

  return (
    <>
      <SearchPalette open={overlay === "search"} onClose={close} />
      <RegionPicker open={overlay === "region"} onClose={close} />
      <PhoneHandoff open={overlay === "phone"} onClose={close} />
      <LoginSheet open={overlay === "login"} onClose={close} />
      {variant === "app"
        ? <MoreSheet open={overlay === "more"} onClose={() => setOverlay((now) => (now === "more" ? null : now))} active={active} title="전체" search account groups={moreGroups} small={moreSmall} />
        : <MoreSheet open={overlay === "menu"} onClose={close} title="메뉴" items={PUBLIC_MENU} />}
      <Toaster />
    </>
  );
}
