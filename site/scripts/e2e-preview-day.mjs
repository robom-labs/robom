// e2e 공용: 미리 보기(예시 러너 피리)의 '오늘'을 정해 둔다. 화면은 진짜 오늘에 맞춰 이야기 날짜를 미는데(lib/preview-clock),
// 시험은 어느 날 돌려도 같은 글자를 보도록 이야기를 써 둔 날(12/6)로 고정한다. 날씨·대회 같은 진짜 날짜는 그대로 진짜 오늘이다.
// 값은 window.__robomPreviewToday 로 넣고, 사이트는 내 컴퓨터 주소(localhost·127.0.0.1)에서만 읽는다(운영 주소는 무시).
// PREVIEW_DAY=2027-01-10 처럼 다른 날로 돌려 볼 수 있다(그 날의 글자를 보는 시험은 tests/preview-clock.test.mjs).
import { settleBeforeLeaving } from "./e2e-settle.mjs";

export const PREVIEW_DAY = process.env.PREVIEW_DAY || "2026-12-06";

/** 이 브라우저에서 새로 여는 묶음(context)마다 미리 보기 날을 심는다. */
export function pinPreviewDay(browser, day = PREVIEW_DAY) {
  const open = browser.newContext.bind(browser);
  browser.newContext = async (...args) => {
    const context = await open(...args);
    await context.addInitScript((value) => { window.__robomPreviewToday = value; }, day);
    context.on("page", settleBeforeLeaving); // 다음 쪽으로 가기(goto) 전에 지금 쪽이 받던 것을 다 받음(e2e-settle.mjs)
    return context;
  };
  return browser;
}
