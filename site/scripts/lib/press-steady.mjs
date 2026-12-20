// 누르는 동안 단추가 그대로인가(e2e 공용 도우미). 글 칸이 포커스를 잃을 때(blur) 칸이 줄거나 도움 줄이 사라지면
// 그 아래 · 옆의 [보내기] · [저장] 단추가 mousedown 과 mouseup 사이에 움직여, mouseup 이 단추 밖에 떨어지고 click 이 사라진다
// (#257 게시판 댓글 칸: :focus 에만 min-height 96px → 820 폭에서 48px 위로). Playwright 의 locator.click() 은 이걸 못 잡으니
// 사람처럼 마우스를 내리고 → 두 프레임 기다리고 → 올린다.
//
//   import { pressSteady } from "./lib/press-steady.mjs";
//   await pressSteady(page, page.locator(".bd-send"), { field: page.locator("#bd-input"), text: "좋아요", label: `${width}: 댓글 보내기` });
//
// field(+text)가 있으면 글을 넣고 포커스한 뒤 누른다. 단추가 1px 넘게 움직이거나 click 이 단추에 안 일어나면 실패.
// 제출 처리가 실제로 불렸는지는 부른 쪽이 결과(새 댓글 · 저장 알림)로 이어서 본다.
import assert from "node:assert/strict";

const twoFrames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));

/**
 * @param {import("playwright").Page} page
 * @param {import("playwright").Locator} button 누를 단추
 * @param {{ field?: import("playwright").Locator, text?: string, label?: string, tolerance?: number }} [options]
 * @returns {Promise<{ moved: { dx: number, dy: number }, clicked: boolean }>}
 */
export async function pressSteady(page, button, { field, text, label = "단추", tolerance = 1 } = {}) {
  if (field) {
    if (text !== undefined) await field.fill(text);
    await field.focus();
  }
  await button.scrollIntoViewIfNeeded();
  await twoFrames(page);
  const before = await button.boundingBox();
  assert.ok(before, `${label}: 단추가 화면에 없음`);
  await button.evaluate((el) => {
    window.__pressSteadyClicked = false;
    el.addEventListener("click", () => { window.__pressSteadyClicked = true; }, { once: true, capture: true });
  });
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  await twoFrames(page);
  const after = await button.boundingBox();
  await page.mouse.up();
  const clicked = await page.evaluate(() => window.__pressSteadyClicked === true);
  const moved = after ? { dx: Math.round(after.x - before.x), dy: Math.round(after.y - before.y) } : { dx: NaN, dy: NaN };
  assert.ok(after && Math.abs(after.x - before.x) <= tolerance && Math.abs(after.y - before.y) <= tolerance,
    `${label}: 누르는 동안 단추가 움직임 (x ${moved.dx}px, y ${moved.dy}px)`);
  assert.equal(clicked, true, `${label}: 누른 click 이 단추에 안 일어남`);
  return { moved, clicked };
}
