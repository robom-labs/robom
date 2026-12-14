"use client";
// 배치 틀(⑱-15 · 판 Layout). 같은 조각을 화면 폭에 따라 자리만 옮긴다 — 화면 묶음은 조각만 넘긴다.
//   폰 <768        1단: 주인공 → 자세히. 서랍 = 하단바 위에 붙은 아래 시트(눌러 펼침). 곁칸 = 단추 → 아래 시트.
//   태블릿 세로 768–1023  위아래: 주인공 → 자세히. 서랍 = 아래에 붙은 시트. 곁칸 = 단추 → 아래 시트.
//   태블릿 가로 1024–1439 2단 60 : 40: 왼쪽 주인공 + 서랍, 오른쪽 자세히. 곁칸 = 단추 → 오른쪽에서 밀려 나오는 서랍.
//   PC 1440–1679   메뉴 13줄 + 본문 1,120(.sh-page 안쪽 전체 · 60 : 40). 곁칸 304 = 단추 → 본문 위로 밀려 나오는 오른쪽 서랍(본문 폭에 더하지 않음).
//   PC 1680~       3단: 메뉴 13줄 + 본문(가운데 1,080까지: 주인공 → 자세히 → 서랍) + 사이 20 + 곁칸 304(늘 보임, 단추 없음).
//   compactRailFrom1440(플랜 화면만): 1440–1679 에서도 3단 — 메뉴는 아이콘 줄 76 · 본문 1,040 · 곁칸 304.
// 곁칸은 한 번만 그린다(폭마다 두 벌 그리지 않음) — CSS 가 자리를 옮긴다. 열린 동안 뒤로 = 닫기(lib/back-close).
//
//   <Panes
//     main={<WeekBoard />}                                  ① 주인공(맨 위, 가장 크게)
//     detail={<DayOrder />}                                 ② 자세히
//     tray={{ title: "넣을 훈련", body: <Drawer /> }}        ③ 서랍
//     aside={{ title: "내 폰 미리보기", icon: <IconPhone />, body: <PhonePreview /> }}  ④ 곁칸
//     compactRailFrom1440                                   (플랜 화면만)
//   />
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useBackClose } from "@/lib/back-close";
import { IconChevronDown, IconClose } from "../../icons";
import { useDockHeight } from "./dock";
import { IconButton } from "./IconButton";

export type PaneSlot = { title: string; icon?: ReactNode; body: ReactNode };

/** 폭 기준(⑱-15 ㄷ). 미디어 쿼리에는 변수를 못 써서 값으로 적는다 — styles/ds.css 의 .ly 규칙과 같은 값. */
export const PANES_BP = { tablet: 768, landscape: 1024, pc: 1440, wide: 1680 } as const;

function subscribe(query: string) {
  return (onChange: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  };
}

/** 미디어 쿼리 하나가 맞는지. 서버·첫 그림은 false(폰 먼저). */
export function useMedia(query: string) {
  const sub = useCallback((onChange: () => void) => subscribe(query)(onChange), [query]);
  return useSyncExternalStore(sub, () => window.matchMedia(query).matches, () => false);
}

export function Panes({ main, detail, tray, aside, compactRailFrom1440 = false, className }: {
  main: ReactNode;
  detail?: ReactNode;
  tray?: PaneSlot;
  aside?: PaneSlot;
  /** 1440–1679 에서 왼쪽 메뉴를 아이콘 줄로 접고 3단(곁칸 늘 보임). 플랜 화면만. */
  compactRailFrom1440?: boolean;
  className?: string;
}) {
  const id = useId();
  const trayWide = useMedia(`(min-width: ${PANES_BP.landscape}px)`);
  const asideWide = useMedia(`(min-width: ${compactRailFrom1440 ? PANES_BP.pc : PANES_BP.wide}px)`);
  const [trayOpen, setTrayOpen] = useState(false);
  const [asideOpen, setAsideOpen] = useState(false);
  const openBtn = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const trayRef = useRef<HTMLElement>(null);
  // 폰·태블릿 세로에서 서랍 시트는 아래 고정 막대 — 토스트가 그 위로 뜨게 높이를 알린다.
  useDockHeight(trayRef, Boolean(tray) && !trayWide);
  // PC 폭에서는 곁칸이 늘 보이는 칸이라 열림 상태를 보지 않는다.
  const showAside = asideOpen && !asideWide;

  const closeAside = useCallback(() => setAsideOpen(false), []);
  useBackClose(showAside, closeAside);

  // 열리면 곁칸 몸통에 초점, 닫히면 단추로 되돌림. Esc = 닫기.
  useEffect(() => {
    if (!showAside) return;
    asideRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setAsideOpen(false); };
    window.addEventListener("keydown", onKey);
    const button = openBtn.current;
    return () => { window.removeEventListener("keydown", onKey); button?.focus({ preventScroll: true }); };
  }, [showAside]);

  const classes = ["ly", detail && "ly--detail", tray && "ly--tray", aside && "ly--aside", compactRailFrom1440 && "ly--rail1440", className].filter(Boolean).join(" ");

  return (
    <div className={classes}>
      {aside && !asideWide && (
        <div className="ly-bar">
          <button ref={openBtn} type="button" className="ly-aside-btn" aria-expanded={showAside} aria-controls={`${id}-aside`} onClick={() => setAsideOpen((open) => !open)}>
            {aside.icon && <span className="ly-ic" aria-hidden="true">{aside.icon}</span>}
            <span>{aside.title}</span>
          </button>
        </div>
      )}
      <div className="ly-main">{main}</div>
      {detail && <div className="ly-detail">{detail}</div>}
      {tray && (
        <section ref={trayRef} className="ly-tray" data-open={trayWide || trayOpen ? "" : undefined} aria-labelledby={`${id}-tray-t`}>
          <h2 className="ly-tray-h">
            {trayWide ? (
              <span id={`${id}-tray-t`} className="ly-tray-t">{tray.icon && <span className="ly-ic" aria-hidden="true">{tray.icon}</span>}{tray.title}</span>
            ) : (
              <button id={`${id}-tray-t`} type="button" className="ly-tray-t ly-tray-btn" aria-expanded={trayOpen} aria-controls={`${id}-tray`} onClick={() => setTrayOpen((open) => !open)}>
                {tray.icon && <span className="ly-ic" aria-hidden="true">{tray.icon}</span>}
                <span>{tray.title}</span>
                <IconChevronDown className="ly-tray-chev" size={22} aria-hidden="true" />
              </button>
            )}
          </h2>
          <div id={`${id}-tray`} className="ly-tray-body">{tray.body}</div>
        </section>
      )}
      {aside && (
        <aside ref={asideRef} id={`${id}-aside`} className="ly-aside" data-open={showAside ? "" : undefined} aria-labelledby={`${id}-aside-t`} tabIndex={-1}>
          <header className="ly-aside-head">
            <h2 id={`${id}-aside-t`}>{aside.title}</h2>
            {!asideWide && <IconButton label="닫기" className="ly-aside-close" onClick={closeAside}><IconClose size={22} /></IconButton>}
          </header>
          <div className="ly-aside-body">{aside.body}</div>
        </aside>
      )}
      {showAside && <button type="button" className="ly-scrim" aria-label={`${aside?.title ?? ""} 닫기`} tabIndex={-1} onClick={closeAside} />}
    </div>
  );
}
