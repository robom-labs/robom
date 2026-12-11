// 쪽마다 손님·회원에게 무엇을 보여 주나 — 한 표(대개편 0-B, 예전 SWAP·LOGIN_ONLY·MEET_PAGES 를 합침).
// guest: "open" = 손님도 그대로 본다(저장할 때만 로그인 시트) · "login" = 로그인 안내(로그인이 켜진 빌드만, 시험 빌드는 미리 보기)
// member: "mine" = 회원이면 예시 자료를 내 자료·빈 상태로 바꾼다 · "same" = 그대로(화면이 useRunner 로 스스로 내 값을 읽는다)
// hold: 로그인 표시가 있는 브라우저가 확인 중일 때 예시 자료 대신 회색 뼈대(12/9 급한 것 4) · live: 회원은 실시간 모임 자료
import type { NavKey } from "@/components/shell/nav";

export type PageRule = { guest: "open" | "login"; member: "mine" | "same"; hold?: boolean; live?: boolean };

export const PAGE_RULES: Partial<Record<NavKey, PageRule>> = {
  today: { guest: "open", member: "mine" },
  plan: { guest: "open", member: "mine", hold: true },
  train: { guest: "open", member: "same" },
  gym: { guest: "open", member: "same" },
  diet: { guest: "open", member: "same" },
  tools: { guest: "open", member: "same" },
  dict: { guest: "open", member: "same" },
  meet: { guest: "open", member: "mine", hold: true, live: true },
  feed: { guest: "open", member: "mine", hold: true, live: true },
  chat: { guest: "open", member: "mine", hold: true, live: true },
  log: { guest: "login", member: "mine", hold: true },
  me: { guest: "login", member: "same", hold: true }, // 9번: 내 정보 회원 화면은 components/me/MeView 가 useRunner 로 그린다
  settings: { guest: "login", member: "same", hold: true },
};

const OPEN: PageRule = { guest: "open", member: "same" };
export const ruleOf = (page: NavKey | undefined): PageRule => (page && PAGE_RULES[page]) || OPEN;
