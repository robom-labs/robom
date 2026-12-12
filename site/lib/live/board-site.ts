// ⑲ 게시판 사이트 설정(빌드 값 NEXT_PUBLIC_BOARD) — 메뉴(모든 쪽에 실림)가 부르므로 아무것도 import 하지 않는 작은 조각.
// "1" = PC · 태블릿 메뉴 "모임" 묶음 맨 위에 게시판 줄 · "0" = 어디서든 끔 · 없음(기본) = 메뉴 줄 없음, 주소 · 모임 3칸은 서버 스위치를 따름.
// 서버 스위치 board.enabled 는 기본 꺼짐 → next · 운영은 아무 데도 게시판이 안 보인다.
const SITE = (process.env.NEXT_PUBLIC_BOARD ?? "").trim();
export const BOARD_SITE_OFF = SITE === "0";
export const BOARD_MENU = SITE === "1";
