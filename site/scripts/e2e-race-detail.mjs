// 대회 상세(/races/<id>/) 전용 브라우저 검사. scripts/e2e.mjs 가 화면 폭마다 부른다.
// 머리·주 버튼(상태 따라, 휴대폰은 아래에 붙음)·페이스 계산기·알림 미리 보기·끝난 대회 띠·가로 넘침·접근성을 본다.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const koreaToday = () => new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
const daysUntil = (iso, today) => (Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000;

/** 대회 목록과 같은 상태 규칙(race-status.ts raceBadge + 오늘 열림)으로 지금 보여야 할 주 버튼 종류를 정한다. */
function expectedCta(race, today) {
  if (race.date && daysUntil(race.date, today) < 0) return { kind: "alert", label: "다음 대회 알림", ended: true };
  if (race.date && daysUntil(race.date, today) === 0) return { kind: "link", label: "공식 사이트 보기", href: race.officialUrl };
  const close = race.regClose?.slice(0, 10);
  const open = race.regOpen?.slice(0, 10);
  if (close && daysUntil(close, today) < 0) return { kind: "alert", label: "다음 대회 알림" };
  if (open && daysUntil(open, today) > 0) return { kind: "alert", label: "접수 열리면 알림" };
  if (close) return { kind: "link", label: "공식 사이트에서 접수", href: race.registrationUrl ?? race.officialUrl };
  return race.date ? { kind: "link", label: "공식 사이트에서 확인", href: race.registrationUrl ?? race.officialUrl } : { kind: "alert", label: "날짜 나오면 알림" };
}

const raceWeatherIds = new Set(Object.keys(JSON.parse(await readFile(new URL("../data/race-weather.json", import.meta.url), "utf8")).races));
const hasWeather = (id) => raceWeatherIds.has(id);

export async function checkRaceDetail({ page, width, open, noOverflow, axe, races }) {
  const phone = width < 768;
  const today = koreaToday();
  // 날짜가 있는 대회 하나(참가비까지 있으면 그것), 자료가 많은 대회, 자료가 적은 대회.
  const dated = races.find((race) => race.date && race.fee) ?? races.find((race) => race.date);
  const rich = races.find((race) => race.id === "ahn-jung-geun-peace-marathon") ?? dated;
  const sparse = races.find((race) => !race.date && race.prevDate && !race.venue && !race.regOpen && !race.regClose && !race.capacity) ?? races.find((race) => !race.date);
  // 날짜를 하나도 모르는 대회(지난 날씨 대신 "대회 날짜 발표 전" 칸).
  const undated = races.find((race) => !race.date && !race.prevDate) ?? sparse;
  const targets = width === 390 || width === 1440 ? [dated, rich, sparse, undated] : [dated];

  for (const race of [...new Set(targets)]) {
    await open(page, `/races/${race.id}/`);
    // 앞 시험(대회 목록 알림 3/3)이 남긴 저장을 지우고 미리 보기 손님의 처음 상태(피리 알림 2개)에서 본다.
    await page.evaluate(() => { window.localStorage.removeItem("robom:race-alerts:v1"); window.dispatchEvent(new Event("robom:race-prefs")); });
    const name = `${width} ${race.id}`;
    // 바쁜 기계(fitcheck 와 동시)에서는 지운 뒤 화면이 다시 그려지기 전(알림 3/3 그대로)에 주 버튼을 눌러 '3개까지' 안내만 뜰 수 있다(0-A 12/10).
    // 알림 칸이 '무료 알림 3/3' 이 아닐 때까지 기다린다(알림 칸이 없는 쪽이면 바로 지나감).
    await page.waitForFunction(() => {
      const label = document.querySelector(".rd-alert-foot [aria-label^='무료 알림']")?.getAttribute("aria-label");
      return !label || !/^무료 알림 3\//.test(label);
    }, null, { timeout: 10_000 }).catch(() => { throw new Error(`${name}: 알림 저장을 지운 뒤에도 '무료 알림 3/3' 그대로(10초)`); });
    assert.equal(await page.locator("h1").innerText(), race.name, `${name}: 대회 이름`);
    assert.match(await page.locator(".ui-crumb").innerText(), /대회/, `${name}: 돌아가는 길`);

    // 주 버튼: 화면마다 하나만 보인다(휴대폰은 아래에 붙은 것, 넓은 화면은 머리의 것).
    const want = expectedCta(race, today);
    const visibleCtas = page.locator(".rd-cta:visible");
    assert.equal(await visibleCtas.count(), 1, `${name}: 보이는 주 버튼 하나`);
    const cta = visibleCtas.first();
    assert.equal(await cta.evaluate((node, cls) => node.classList.contains(cls), phone ? "rd-cta--dock" : "rd-cta--hero"), true, `${name}: 주 버튼 자리`);
    assert.match(await cta.innerText(), new RegExp(want.label), `${name}: 주 버튼 말`);
    if (want.kind === "link") assert.equal(await cta.getAttribute("href"), want.href, `${name}: 접수는 공식 사이트로`);
    else {
      // 미리 보기 손님은 피리의 알림 2개로 시작하므로, 처음 상태에서 바뀌는지를 본다.
      // 바쁜 기계에서는 첫 링크보다 이 버튼이 늦게 붙을 수 있다: 버튼에 React 가 붙은 뒤 누른다.
      await cta.evaluate((node) => new Promise((done) => { const ready = () => Object.keys(node).some((key) => key.startsWith("__react")); const tick = () => (ready() ? done() : setTimeout(tick, 50)); tick(); }));
      const before = await cta.getAttribute("aria-pressed");
      const after = before === "true" ? "false" : "true";
      await cta.click();
      assert.equal(await cta.getAttribute("aria-pressed"), after, `${name}: 알림 미리 보기 바뀜`);
      assert.equal(await page.locator(".rd-switch").getAttribute("aria-checked"), after, `${name}: 접수·알림 칸도 같이 바뀜`);
      await cta.click();
    }
    const box = await cta.boundingBox();
    assert.ok(box && box.height >= 48, `${name}: 주 버튼 터치 영역`);
    assert.equal(await page.locator(".rd-ended").count(), want.ended ? 1 : 0, `${name}: 끝난 대회 띠`);

    // 알림 스위치(미리 보기)는 켜고 끌 수 있다. 피리의 내 대회(안중근 하프)는 미리 보기에서 알림이 켜진 채 시작(QA 6).
    const sw = page.locator(".rd-switch");
    const piri = race.id === "ahn-jung-geun-peace-marathon";
    if (piri) {
      await page.waitForFunction(() => document.querySelector(".rd-switch")?.getAttribute("aria-checked") === "true", null, { timeout: 5000 });
      assert.match(await page.locator(".rd-alert-foot").innerText(), /2\s*\/3/, `${name}: 무료 알림 2/3`);
      assert.match(await page.locator(".rd-alert-mine").innerText(), /내 대회 · D-/, `${name}: 내 대회 표시`);
    }
    await sw.click();
    assert.equal(await sw.getAttribute("aria-checked"), piri ? "false" : "true", `${name}: 알림 바꾸기`);
    await sw.click();
    assert.equal(await sw.getAttribute("aria-checked"), piri ? "true" : "false", `${name}: 알림 되돌리기`);

    // 페이스 계산기: 목표를 바꾸면 평균 페이스와 구간 통과 시각이 바뀐다.
    const pace = page.locator(".rd-pace");
    await pace.scrollIntoViewIfNeeded();
    const presets = pace.locator(".rd-pace-chip");
    await presets.first().click();
    const firstPace = await pace.locator(".rd-pace-pace").innerText();
    await presets.last().click();
    const lastPace = await pace.locator(".rd-pace-pace").innerText();
    assert.notEqual(firstPace, lastPace, `${name}: 목표를 바꾸면 페이스가 바뀜`);
    const minutes = pace.locator('input[type="number"]').nth(1);
    await minutes.fill("0");
    await pace.locator('input[type="number"]').nth(0).fill("0");
    await pace.locator('input[type="number"]').nth(2).fill("0");
    assert.equal(await pace.locator(".rd-pace-empty").isVisible(), true, `${name}: 0이면 목표를 넣어 달라는 말`);
    await pace.locator('input[type="number"]').nth(0).fill("1");
    assert.ok((await pace.locator("tbody tr").count()) >= 1, `${name}: 구간 표`);

    // 지난 5년 같은 날 날씨: 기상청 자료가 있으면 표(해마다 한 줄), 없으면 같은 칸에 "대회 날짜 발표 전". 후기는 첫 후기.
    assert.equal(await page.locator(".rd-wx").count(), 1, `${name}: 날씨 칸은 늘 하나`);
    if (hasWeather(race.id)) assert.ok((await page.locator(".rd-wx-table tbody tr").count()) >= 4, `${name}: 지난 날씨 표`);
    else assert.match(await page.locator(".rd-wx").innerText(), /대회 날짜 발표 전/, `${name}: 날씨 자료 없으면 안내`);
    assert.match(await page.locator(".rd-reviews").innerText(), /아직 후기 없음/, `${name}: 후기 0`);
    assert.equal(await page.locator(".rd-phone").isVisible(), !phone, `${name}: 휴대폰으로 보내기는 넓은 화면에서만`);

    assert.equal(await noOverflow(page), true, `${name}: 가로 스크롤`);
    if (width === 390 || width === 1440) await axe(page, `대회 상세 ${name}`);
  }
}
