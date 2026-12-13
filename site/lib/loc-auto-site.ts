// ⑲ 19-F1 "내 위치 기본" 스위치 판정 한 곳(게시판 lib/live/board-site.ts 와 같은 모양) — 동네 칩(모든 쪽에 실림)이 부르므로 아무것도 import 하지 않는 작은 조각.
// 사이트 설정(빌드 값 NEXT_PUBLIC_LOC_AUTO): "0" = 어디서든 끔(서버를 묻지도 않음) · 그 밖(기본) = 서버 스위치 loc.auto 를 따름.
// 서버 스위치는 브라우저가 붙은 뒤 한 번 묻는다(locAutoCheck). 그 전 · 서버 렌더 · 못 물음 · 꺼짐 = 꺼짐(확실하지 않으면 꺼짐).
// 꺼짐 = 예전 동작: 위치는 누를 때만 · 보여 주고 기억하는 것은 시·군·구까지(동 이름 · 동 저장 키 0).
// 켜짐 = 동 · 조용히 한 번 찾기(그것도 이 기기에 위치 약관 동의 기록이 있을 때만 — lib/loc-terms.ts).
// 서버 방이 바꾸기 30일 전에 알리고 켠다(위치 약관의 변경 고지).
const SITE = (process.env.NEXT_PUBLIC_LOC_AUTO ?? "").trim();
export const LOC_AUTO_SITE_OFF = SITE === "0";
/** 서버 스위치 이름(feature_flags.key). */
export const LOC_AUTO_FLAG = "loc.auto";

let serverOn = false;
let asked = false;
const listeners = new Set<() => void>();

/** 켜짐인가. 사이트 설정 꺼짐이면 서버가 켜져도 꺼짐. */
export function locAutoOpen(on = serverOn, siteOff = LOC_AUTO_SITE_OFF): boolean {
  return !siteOff && on;
}
/** 지금 판정(브라우저 값). */
export const locAutoSnapshot = () => locAutoOpen();
/** 서버 렌더 · 첫 그림 값 = 늘 꺼짐. */
export const locAutoServerSnapshot = () => false;
export function subscribeLocAuto(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
/** 서버 스위치를 한 번 묻는다. 사이트 설정 꺼짐이면 묻지 않음. 못 물으면 꺼짐. */
export function locAutoCheck(check: () => Promise<boolean>): void {
  if (asked || LOC_AUTO_SITE_OFF) return;
  asked = true;
  void check().then((value) => setLocAutoServerOn(value === true)).catch(() => setLocAutoServerOn(false));
}
/** 서버 스위치 값을 알게 된 곳이 알려 준다(시험도 이것으로 켠다). */
export function setLocAutoServerOn(value: boolean): void {
  asked = true;
  if (serverOn === value) return;
  serverOn = value;
  listeners.forEach((listener) => listener());
}
