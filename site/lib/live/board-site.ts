// ⑲ 게시판 스위치 판정 한 곳 — 메뉴(모든 쪽에 실림)가 부르므로 아무것도 import 하지 않는 작은 조각.
// 사이트 설정(빌드 값 NEXT_PUBLIC_BOARD): "0" = 어디서든 끔(서버를 묻지도 않음) · 그 밖(기본) = 서버 스위치 board.enabled 를 따름.
// 서버 스위치는 브라우저가 붙은 뒤 한 번 묻는다(boardMenuCheck). 그 전 · 서버 렌더 · 꺼짐 = 숨김 → 첫 그림이 늘 같아 하이드레이션 어긋남 없음.
// 서버 스위치는 기본 꺼짐이고 운영 DB 에는 아직 그 줄이 없다 → next · 운영은 아무 데도 게시판이 안 보인다.
const SITE = (process.env.NEXT_PUBLIC_BOARD ?? "").trim();
export const BOARD_SITE_OFF = SITE === "0";

/** 메뉴 칸의 gate. 지금은 "board" 하나. */
export type BoardGateName = "board";

let serverOn = false;
let asked = false;
const listeners = new Set<() => void>();

/** 이 칸을 보여도 되나(gate 없는 칸은 늘 보임). 사이트 설정 꺼짐이면 서버가 켜져도 숨김. */
export function gateOpen(gate: BoardGateName | undefined, on = serverOn, siteOff = BOARD_SITE_OFF): boolean {
  return !gate || (!siteOff && on);
}
/** 지금 판정(브라우저 값). */
export const boardMenuSnapshot = () => gateOpen("board");
/** 서버 렌더 · 첫 그림 값 = 늘 숨김. */
export const boardMenuServerSnapshot = () => false;
export function subscribeBoardMenu(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
/** 서버 스위치를 한 번 묻는다(check = lib/live/board 의 boardOn 을 감싼 것). 사이트 설정 꺼짐이면 묻지 않음. */
export function boardMenuCheck(check: () => Promise<boolean>): void {
  if (asked || BOARD_SITE_OFF) return;
  asked = true;
  void check().then((value) => setBoardServerOn(value)).catch(() => setBoardServerOn(false));
}
/** 서버 스위치 값을 알게 된 곳(게시판 화면의 같은 물음)이 알려 준다. */
export function setBoardServerOn(value: boolean): void {
  asked = true;
  if (serverOn === value) return;
  serverOn = value;
  listeners.forEach((listener) => listener());
}
