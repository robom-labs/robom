"use client";
// 몰래 모드(§55-2, 피리님 12/9): 회사에서 톡방을 봐도 티가 안 나게. 방 창에만 있다.
// - 테마: 기본 톡방 · 엑셀 표 · 한글 문서 · 메모장(누르면 바로 바뀜). 탭 제목·아이콘도 문서처럼.
// - 글자 진하기(나는 보이고 옆 사람은 잘 안 보이게) · 배경·사진 숨기기 · 마우스 올린 줄만 또렷하게 · 창에서 벗어나면 흐리게.
// - Esc 두 번 = 바로 가림막(가짜 문서), 다시 Esc 두 번 = 돌아오기. 화면 안 알림(토스트)·탭 제목 안 읽은 수는 숨김.
// 설정은 이 브라우저(localStorage)에만 둔다. 서버로 보내지 않는다.
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { Modal, buttonClass } from "@/components/ui";

export type StealthTheme = "off" | "excel" | "hwp" | "memo";
export type StealthPrefs = { theme: StealthTheme; ink: number; plain: boolean; peek: boolean; away: boolean };

export const STEALTH_DEFAULT: StealthPrefs = { theme: "off", ink: 100, plain: false, peek: false, away: false };
const KEY = "robom:chat-stealth:v1";
const EVENT = "robom:chat-stealth";
const THEMES: readonly StealthTheme[] = ["off", "excel", "hwp", "memo"];

type ThemeInfo = { label: string; file: string; app: string; menu: string[]; color: string; mark: string };
export const STEALTH_THEMES: Record<Exclude<StealthTheme, "off">, ThemeInfo> = {
  excel: { label: "엑셀 표", file: "상반기 예산안_최종.xlsx", app: "Excel", menu: ["파일", "홈", "삽입", "페이지 레이아웃", "수식", "데이터", "검토", "보기"], color: "#1d6f42", mark: "X" },
  hwp: { label: "한글 문서", file: "주간 업무 보고.hwp", app: "한글", menu: ["파일", "편집", "보기", "입력", "서식", "쪽", "보안", "검토", "도구"], color: "#2b62c3", mark: "ㅎ" },
  memo: { label: "메모장", file: "회의 메모.txt", app: "메모장", menu: ["파일", "편집", "서식", "보기", "도움말"], color: "#5b6472", mark: "≡" },
};

let memory: string | null = null;
let cacheRaw: string | null | undefined;
let cacheValue: StealthPrefs = STEALTH_DEFAULT;

function read(): string | null {
  try { return window.localStorage.getItem(KEY) ?? memory; } catch { return memory; }
}
function parse(raw: string | null): StealthPrefs {
  if (!raw) return STEALTH_DEFAULT;
  try {
    const value = JSON.parse(raw) as Partial<StealthPrefs>;
    const ink = Number(value.ink);
    return {
      theme: THEMES.includes(value.theme as StealthTheme) ? (value.theme as StealthTheme) : "off",
      ink: Number.isFinite(ink) ? Math.min(100, Math.max(20, Math.round(ink))) : 100,
      plain: value.plain === true,
      peek: value.peek === true,
      away: value.away === true,
    };
  } catch { return STEALTH_DEFAULT; }
}
function snapshot(): StealthPrefs {
  const raw = read();
  if (raw !== cacheRaw) { cacheRaw = raw; cacheValue = parse(raw); }
  return cacheValue;
}
function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => { if (event.key === KEY) onChange(); };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onStorage); };
}

export function useStealth(): [StealthPrefs, (patch: Partial<StealthPrefs>) => void] {
  const prefs = useSyncExternalStore(subscribe, snapshot, () => STEALTH_DEFAULT);
  const set = (patch: Partial<StealthPrefs>) => {
    const raw = JSON.stringify({ ...snapshot(), ...patch });
    memory = raw;
    try { window.localStorage.setItem(KEY, raw); } catch { /* 이번 화면에서만 */ }
    window.dispatchEvent(new Event(EVENT));
  };
  return [prefs, set];
}

function favicon(info: ThemeInfo | null) {
  if (!info) return null;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="3" y="3" width="26" height="26" rx="5" fill="${info.color}"/><text x="16" y="22" font-family="Arial,sans-serif" font-size="16" font-weight="700" text-anchor="middle" fill="#fff">${info.mark}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** 테마가 켜져 있으면 탭 제목·아이콘을 문서처럼, 화면 안 알림을 숨김(html[data-stealth]). 끄면 되돌린다. */
export function useStealthDocument(theme: StealthTheme) {
  useEffect(() => {
    if (theme === "off") return;
    const info = STEALTH_THEMES[theme];
    const title = document.title;
    const icons = [...document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')];
    const hrefs = icons.map((link) => link.getAttribute("href"));
    const fake = document.createElement("link");
    fake.rel = "icon";
    fake.href = favicon(info) ?? "";
    fake.dataset.stealth = "1";
    icons.forEach((link) => link.setAttribute("href", fake.href));
    document.head.appendChild(fake);
    const fileTitle = theme === "memo" ? `${info.file} - 메모장` : `${info.file} - ${info.app}`;
    document.title = fileTitle;
    // 다른 코드가 제목을 바꿔도(안 읽은 수 등) 문서 이름으로 되돌린다.
    const keep = new MutationObserver(() => { if (document.title !== fileTitle) document.title = fileTitle; });
    const titleEl = document.querySelector("title");
    if (titleEl) keep.observe(titleEl, { childList: true, characterData: true, subtree: true });
    document.documentElement.dataset.stealth = theme;
    return () => {
      keep.disconnect();
      document.title = title;
      icons.forEach((link, index) => { const href = hrefs[index]; if (href) link.setAttribute("href", href); });
      fake.remove();
      delete document.documentElement.dataset.stealth;
    };
  }, [theme]);
}

/** Esc 두 번(0.5초 안) = 가림막 켜고 끄기. 창에서 벗어나면(away 켬) 흐리게. */
export function useStealthKeys(onToggleCover: () => void, away: boolean, setAwayNow: (value: boolean) => void) {
  const last = useRef(0);
  const toggle = useRef(onToggleCover);
  useEffect(() => { toggle.current = onToggleCover; });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // 창(설정·신고 등)이 열려 있으면 Esc 는 그 창 닫기. 가림막 셈에 넣지 않는다.
      if (document.querySelector("dialog[open]")) { last.current = 0; return; }
      const now = Date.now();
      if (now - last.current < 500) { last.current = 0; toggle.current(); } else last.current = now;
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!away) { setAwayNow(false); return; }
    const off = () => setAwayNow(true);
    const on = () => setAwayNow(false);
    const onVis = () => setAwayNow(document.visibilityState === "hidden");
    window.addEventListener("blur", off);
    window.addEventListener("focus", on);
    document.addEventListener("visibilitychange", onVis);
    return () => { window.removeEventListener("blur", off); window.removeEventListener("focus", on); document.removeEventListener("visibilitychange", onVis); };
  }, [away, setAwayNow]);
}

/** 테마 머리(제목 줄 · 메뉴 줄 · 엑셀 수식 줄/열 머리 · 한글 눈금자). 진짜 단추는 도구 아이콘처럼 작게. */
export function StealthChrome({ theme, roomName, tools, extra }: { theme: Exclude<StealthTheme, "off">; roomName: string; tools: ReactNode; extra?: ReactNode }) {
  const info = STEALTH_THEMES[theme];
  return (
    <header className="ms-chrome" data-theme={theme}>
      <div className="ms-titlebar">
        <span className="ms-appmark" aria-hidden="true">{info.mark}</span>
        <span className="ms-file">{info.file}<span className="ms-app"> - {info.app}</span></span>
        <span className="ms-tools">{tools}</span>
      </div>
      <h2 id="mc-room-name" className="sr-only">{roomName}</h2>
      <nav className="ms-menu" aria-hidden="true">{info.menu.map((item) => <span key={item}>{item}</span>)}</nav>
      {theme === "excel" && (
        <>
          <div className="ms-formula" aria-hidden="true"><span className="ms-cellref">C1</span><span className="ms-fx">fx</span><span className="ms-fxval">{roomName}</span></div>
          <div className="ms-cols" aria-hidden="true"><span /><span>A</span><span>B</span><span>C</span></div>
        </>
      )}
      {theme === "hwp" && <div className="ms-ruler" aria-hidden="true" />}
      {extra}
    </header>
  );
}

/** 테마 아래 줄(엑셀 시트 탭 · 한글/메모장 상태 줄). */
export function StealthFoot({ theme, roomName, lines }: { theme: Exclude<StealthTheme, "off">; roomName: string; lines: number }) {
  if (theme === "excel") return <div className="ms-foot ms-sheets" aria-hidden="true"><span>예산 요약</span><span data-on="true">{roomName}</span><span>+</span></div>;
  if (theme === "hwp") return <div className="ms-foot" aria-hidden="true"><span>1/1쪽</span><span>단 1</span><span>줄 {lines}</span><span>칸 1</span><span>삽입</span></div>;
  return <div className="ms-foot" aria-hidden="true"><span>줄 {lines}, 열 1</span><span>100%</span><span>Windows (CRLF)</span><span>UTF-8</span></div>;
}

const COVER_ROWS = [
  ["구분", "1월", "2월", "3월", "합계"],
  ["인건비", "12,400", "12,400", "12,950", "37,750"],
  ["운영비", "3,180", "2,960", "3,410", "9,550"],
  ["마케팅", "1,200", "1,850", "1,640", "4,690"],
  ["교육·연수", "420", "380", "510", "1,310"],
  ["예비비", "300", "300", "300", "900"],
  ["합계", "17,500", "17,890", "18,810", "54,200"],
];
const COVER_TEXT = [
  "1. 이번 주 진행 사항",
  "  - 상반기 예산안 부서별 취합 완료, 재무팀 검토 요청",
  "  - 거래처 계약 갱신 2건 일정 조율(목요일 오후)",
  "2. 다음 주 계획",
  "  - 분기 보고 자료 초안 작성 및 팀장 보고",
  "  - 신규 입사자 교육 일정 확정",
  "3. 협조 요청",
  "  - 회의실 예약(화 10시) 및 자료 출력 20부",
];

/** 가림막: 방 창 전체를 가짜 문서로 덮는다. Esc 두 번 · 두 번 누르기 · 구석 단추로 돌아온다. */
export function StealthCover({ theme, onClose }: { theme: StealthTheme; onClose: () => void }) {
  const kind: Exclude<StealthTheme, "off"> = theme === "off" ? "excel" : theme;
  const info = STEALTH_THEMES[kind];
  return (
    <div className="ms-cover" data-theme={kind} role="dialog" aria-modal="true" aria-label={`${info.file} 가림막`} onDoubleClick={onClose}>
      <div className="ms-titlebar"><span className="ms-appmark" aria-hidden="true">{info.mark}</span><span className="ms-file">{info.file}<span className="ms-app"> - {info.app}</span></span></div>
      <nav className="ms-menu" aria-hidden="true">{info.menu.map((item) => <span key={item}>{item}</span>)}</nav>
      {kind === "excel" ? (
        <table className="ms-cover-sheet">
          <thead><tr><th aria-hidden="true" />{["A", "B", "C", "D", "E"].map((col) => <th key={col} scope="col">{col}</th>)}</tr></thead>
          <tbody>{COVER_ROWS.map((row, index) => <tr key={row[0]}><th scope="row">{index + 1}</th>{row.map((cell, col) => <td key={col}>{cell}</td>)}</tr>)}</tbody>
        </table>
      ) : (
        <div className="ms-cover-doc">{COVER_TEXT.map((line) => <p key={line}>{line}</p>)}</div>
      )}
      <button type="button" className="ms-cover-back" onClick={onClose}>돌아가기</button>
    </div>
  );
}

/** 몰래 모드 설정 창. */
export function StealthSettings({ prefs, set, onClose, onCover }: { prefs: StealthPrefs; set: (patch: Partial<StealthPrefs>) => void; onClose: () => void; onCover: () => void }) {
  const choices: { id: StealthTheme; label: string; sub: string }[] = [
    { id: "off", label: "기본 톡방", sub: "평소 화면" },
    { id: "excel", label: STEALTH_THEMES.excel.label, sub: "셀 줄 · 시트 탭" },
    { id: "hwp", label: STEALTH_THEMES.hwp.label, sub: "문서 쪽 · 눈금자" },
    { id: "memo", label: STEALTH_THEMES.memo.label, sub: "글자만 줄줄이" },
  ];
  const sw = (key: "plain" | "peek" | "away", label: string, sub: string) => (
    <button type="button" role="switch" aria-checked={prefs[key]} className="ms-switch" onClick={() => set({ [key]: !prefs[key] })}>
      <span><b>{label}</b><small>{sub}</small></span><i aria-hidden="true" />
    </button>
  );
  return (
    <Modal open onClose={onClose} title="몰래 모드" labelledBy="ms-title">
      <div className="ms-set">
        <fieldset className="ms-themes">
          <legend>화면 테마 · 누르면 바로 바뀜</legend>
          <div role="radiogroup" aria-label="화면 테마">
            {choices.map((choice) => (
              <button key={choice.id} type="button" role="radio" aria-checked={prefs.theme === choice.id} className="ms-theme" data-theme={choice.id} onClick={() => set({ theme: choice.id })}>
                <span className="ms-theme-pic" aria-hidden="true" /><b>{choice.label}</b><small>{choice.sub}</small>
              </button>
            ))}
          </div>
        </fieldset>
        <label className="ms-ink" htmlFor="ms-ink">
          <span><b>글자 진하기 {prefs.ink}%</b><small>낮추면 가까이 앉은 나만 보이게</small></span>
          <input id="ms-ink" type="range" min={20} max={100} step={5} value={prefs.ink} onChange={(event) => set({ ink: Number(event.target.value) })} />
        </label>
        {sw("plain", "배경·사진 숨기기", "말풍선 색·프로필·이모티콘 그림 없이 글자만")}
        {sw("peek", "마우스 올린 줄만 또렷하게", "나머지 줄은 아주 흐리게")}
        {sw("away", "창에서 벗어나면 흐리게", "다른 프로그램을 누르면 대화가 뿌옇게")}
        <ul className="ms-tips">
          <li><b>Esc 두 번</b> = 바로 가짜 문서로 가리기 · 다시 Esc 두 번 = 돌아오기</li>
          <li>테마를 켜면 탭 제목·아이콘이 문서 이름으로 바뀌고, 화면 안 알림과 안 읽은 수는 숨겨요</li>
          <li>이 설정은 이 브라우저에만 저장돼요(서버로 안 보냄)</li>
        </ul>
        <div className="ms-actions">
          <button type="button" className={buttonClass({})} onClick={() => { onClose(); onCover(); }}>지금 가리기</button>
          <button type="button" className={buttonClass({ variant: "dark" })} onClick={onClose}>닫기</button>
        </div>
      </div>
    </Modal>
  );
}
