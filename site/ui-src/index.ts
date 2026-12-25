// 새 화면(robom.kr/m/)이 쓰는 사이트 기능 묶음. scripts/build-ui.mjs 가 이 파일을 묶어 window.RB 로 내놓는다.
// a.ts = 날짜 · 날씨 · 동네 · 대회 · 코스, b.ts = 로그인 · 계획 · 기록 · 모임. b.ts 가 아직 없어도 만들어진다.
import "./a";
import { offer } from "./rb";

// b.ts 는 오늘 화면에 필요 없어 나중 묶음과 함께 받는다(ui-src/real-a.js 의 LATE).
offer({ late: () => import("virtual:ui-b") });
