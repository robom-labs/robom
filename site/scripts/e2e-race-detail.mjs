// 대회 상세(/races/<id>/) 전용 브라우저 검사. scripts/e2e.mjs 가 화면 폭마다 부른다.
// 머리·주 버튼(상태 따라, 휴대폰은 아래에 붙음)·페이스 계산기·알림 미리 보기·끝난 대회 띠·가로 넘침·접근성을 본다.
// 대개편 5 1단계: 공식 사이트에서 확인한 날 · 접수 칸 주소는 사람이 읽는 이름(xn-- 그대로 X) · 폰 아래 버튼이 탭 막대(솟은 가운데 탭 포함)와 안 겹침 ·
// 표시 설정 마일(페이스 /mi · 구간 mi · 참가비 표 거리 mi) 한 번.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { domainToUnicode } from "node:url";
// ㉒ 여는 단계: 빌드와 같은 규칙(NEXT_PUBLIC_LAUNCH_PHASE · 없으면 lib/site.ts 기본값)으로 읽어 알림 칸을 그 갈래로 본다.
import { premiumVisible } from "./site-routes.mjs";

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
/** 접수 주소의 사람이 읽는 이름(한글 도메인은 한글로, www. 뺌) — 화면(lib/race-host.ts)과 따로 node 로 계산해 견준다. */
const readableHost = (url) => domainToUnicode(new URL(url).hostname).replace(/^www\./, "");
const isIdn = (race) => { try { return Boolean(race.registrationUrl) && new URL(race.registrationUrl).hostname.split(".").some((label) => label.startsWith("xn--")); } catch { return false; } };
/** 아래 붙는 버튼과 탭 막대 사이에 둘 틈(가운데 솟은 탭이 약 16px 올라옴). */
const DOCK_GAP = 16;

export async function checkRaceDetail({ page, width, open, noOverflow, axe, races }) {
  const phone = width < 768;
  const today = koreaToday();
  // 날짜가 있는 대회 하나(참가비까지 있으면 그것), 자료가 많은 대회, 자료가 적은 대회.
  const dated = races.find((race) => race.date && race.fee) ?? races.find((race) => race.date);
  const rich = races.find((race) => race.id === "ahn-jung-geun-peace-marathon") ?? dated;
  const sparse = races.find((race) => !race.date && race.prevDate && !race.venue && !race.regOpen && !race.regClose && !race.capacity) ?? races.find((race) => !race.date);
  // 날짜를 하나도 모르는 대회(지난 날씨 대신 "대회 날짜 발표 전" 칸).
  const undated = races.find((race) => !race.date && !race.prevDate) ?? sparse;
  // 한글 도메인 접수 주소가 있는 대회(12/10 "xn--…"가 줄을 넘던 것).
  const idn = races.find(isIdn);
  const targets = width === 390 || width === 1440 ? [dated, rich, sparse, undated, idn].filter(Boolean) : [dated];

  for (const race of [...new Set(targets)]) {
    await open(page, `/races/${race.id}/`);
    // 앞 시험(대회 목록)이 남긴 알림 저장을 지우고 미리 보기 손님의 처음 상태(피리 알림 2개)에서 본다.
    await page.evaluate(() => { window.localStorage.removeItem("robom:race-alerts:v1"); window.dispatchEvent(new Event("robom:race-prefs")); });
    const name = `${width} ${race.id}`;
    // paid: 바쁜 기계(fitcheck 와 동시)에서는 지운 뒤 화면이 다시 그려지기 전(알림 3/3 그대로)에 주 버튼을 눌러 '3개까지' 안내만 뜰 수 있다(0-A 12/10).
    // 알림 칸이 '무료 알림 3/3' 이 아닐 때까지 기다린다(알림 칸이 없는 쪽이면 바로 지나감). open 은 n/3 이 없어 기다릴 것이 없다.
    if (premiumVisible) {
      await page.waitForFunction(() => {
        const label = document.querySelector(".rd-alert-foot [aria-label^='무료 알림']")?.getAttribute("aria-label");
        return !label || !/^무료 알림 3\//.test(label);
      }, null, { timeout: 10_000 }).catch(() => { throw new Error(`${name}: 알림 저장을 지운 뒤에도 '무료 알림 3/3' 그대로(10초)`); });
    }
    assert.equal(await page.locator("h1").innerText(), race.name, `${name}: 대회 이름`);
    assert.match(await page.locator(".ui-crumb").innerText(), /대회/, `${name}: 돌아가는 길`);

    // 공식 사이트에서 확인한 날: 핵심 6칸 아래 한 줄, 자료의 checked 와 같은 날(대개편 5).
    if (race.checked) {
      const [, month, day] = race.checked.slice(0, 10).split("-").map(Number);
      assert.equal(await page.locator(".rd-checked").count(), 1, `${name}: 확인한 날 한 줄`);
      assert.match(await page.locator(".rd-checked").innerText(), new RegExp(`공식 사이트 확인 ${month}월 ${day}일`), `${name}: 확인한 날`);
    }
    // 접수 칸 주소: 사람이 읽는 이름, 칸 밖으로 안 나가고 잘리지 않음.
    const joinHost = page.locator(".rd-join-link:not([data-empty]) span");
    if (race.registrationUrl && await joinHost.count()) {
      const text = (await joinHost.innerText()).trim();
      assert.equal(text, readableHost(race.registrationUrl), `${name}: 접수 주소 이름`);
      assert.doesNotMatch(text, /xn--/, `${name}: 접수 주소에 xn-- 없음`);
      // 긴 주소는 칸 안에서 줄을 바꾼다(잘리거나 칸 밖으로 나가지 않음).
      const fit = await joinHost.evaluate((node) => {
        const own = node.getBoundingClientRect();
        const box = node.closest(".rd-join-link").getBoundingClientRect();
        return { inside: own.right <= box.right + 1 && own.left >= box.left - 1, clipped: node.scrollWidth > node.clientWidth + 1 };
      });
      assert.deepEqual(fit, { inside: true, clipped: false }, `${name}: 접수 주소 칸 안 · 잘림 없음`);
    }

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
      if ((await cta.getAttribute("aria-pressed")) !== after) {
        const why = await page.evaluate(() => JSON.stringify({ toast: document.querySelector("[role=status], .ui-toast, .t3p-toast")?.textContent ?? null, keys: Object.fromEntries(Object.entries(localStorage).filter(([key]) => /alert|race/i.test(key))) }));
        assert.fail(`${name}: 알림 미리 보기 바뀜 ${before}→? ${why.slice(0, 600)}`);
      }
      assert.equal(await page.locator(".rd-switch").getAttribute("aria-checked"), after, `${name}: 접수·알림 칸도 같이 바뀜`);
      await cta.click();
    }
    const box = await cta.boundingBox();
    assert.ok(box && box.height >= 48, `${name}: 주 버튼 터치 영역`);
    if (phone) {
      // 아래 붙는 버튼은 탭 막대 위로, 가운데 솟은 탭이 덮지 않을 만큼 떨어져 있다(12/9 "다음 대회 알림"을 "훈련" 동그라미가 덮음).
      const tabs = await page.locator(".sh-tabs").boundingBox();
      if (tabs) assert.ok(box.y + box.height <= tabs.y - DOCK_GAP, `${name}: 아래 버튼 ↔ 탭 막대 틈 ${Math.round(tabs.y - box.y - box.height)}px`);
    }
    assert.equal(await page.locator(".rd-ended").count(), want.ended ? 1 : 0, `${name}: 끝난 대회 띠`);

    // 알림 스위치(미리 보기)는 켜고 끌 수 있다. v2 5 대회 2차: 손님에게는 예시 러너(피리)의 내 대회·알림을 보이지 않는다(/races/ 와 같은 규칙) —
    // 안중근 하프도 알림 0/3 · 내 대회 표시 없음으로 시작한다(바뀐 화면에 맞춰 바꾼 단언).
    const sw = page.locator(".rd-switch");
    const piri = race.id === "ahn-jung-geun-peace-marathon";
    if (piri) {
      // 손님에게는 예시 러너의 알림 · 내 대회를 보이지 않는다(5 대회 2차). 숫자 줄은 paid 에서만(㉒).
      if (premiumVisible) assert.match(await page.locator(".rd-alert-foot").innerText(), /0\s*\/3/, `${name}: 손님 알림 0/3`);
      assert.equal(await page.locator(".rd-alert-mine").count(), 0, `${name}: 손님에게 예시 러너 내 대회 없음`);
    }
    // 바쁜 기계에서는 스위치에 React 가 늦게 붙는다(12/10 412폭에서 붙기 전에 눌려 안 바뀜): 붙은 뒤 누른다.
    await sw.evaluate((node) => new Promise((done) => { const tick = () => (Object.keys(node).some((key) => key.startsWith("__react")) ? done() : setTimeout(tick, 50)); tick(); }));
    await sw.click();
    assert.equal(await sw.getAttribute("aria-checked"), "true", `${name}: 알림 바꾸기`);
    await sw.click();
    assert.equal(await sw.getAttribute("aria-checked"), "false", `${name}: 알림 되돌리기`);

    // ㉒ paid: 옛 화면 그대로 — n/3 막대 · 프리미엄 30개 길 · 3개 켠 뒤 4번째는 막히고 "무료 알림 3개까지" 안내.
    if (premiumVisible) {
      assert.match(await page.locator(".rd-alert-foot").innerText(), /무료 알림\s*\d\s*\/3/, `${name}: paid 무료 알림 n/3`);
      assert.equal(await page.locator(".rd-alert-foot em").count(), 3, `${name}: paid 막대 3칸`);
      assert.equal(await page.locator(".rd-alert a.rd-alert-pm[href='/premium/']").count(), 1, `${name}: paid 프리미엄 길`);
      assert.match(await page.locator(".rd-alert-pm").innerText(), /프리미엄 30개/, `${name}: paid 프리미엄 30개`);
      if (!piri) {
        await page.evaluate(() => { window.localStorage.setItem("robom:race-alerts:v1", "e2e-a,e2e-b,e2e-c"); window.dispatchEvent(new Event("robom:race-prefs")); });
        await page.waitForFunction(() => /^무료 알림 3\//.test(document.querySelector(".rd-alert-foot [aria-label^='무료 알림']")?.getAttribute("aria-label") ?? ""), null, { timeout: 5000 });
        await sw.click();
        assert.equal(await sw.getAttribute("aria-checked"), "false", `${name}: paid 4번째 알림은 안 켜짐`);
        await page.getByText("무료 알림 3개까지 · 프리미엄 무제한(곧 오픈)").first().waitFor({ timeout: 5000 });
        await page.evaluate(() => { window.localStorage.removeItem("robom:race-alerts:v1"); window.dispatchEvent(new Event("robom:race-prefs")); });
      }
    }
    // ㉒ open: 알림 한도는 화면에 없다: 숫자 · 프리미엄 글 0, 다른 대회 3개를 켠 뒤 4번째도 켜진다.
    if (!premiumVisible) {
      assert.doesNotMatch(await page.locator(".rd-alert").innerText(), /프리미엄|무료|곧 오픈|\d+\s*\/\s*\d+/, `${name}: 알림 칸에 한도 · 프리미엄 글 없음`);
      assert.equal(await page.locator(".rd-alert a[href='/premium/']").count(), 0, `${name}: 알림 칸에서 /premium/ 길 없음`);
    }
    if (!premiumVisible && !piri) {
      await page.evaluate(() => { window.localStorage.setItem("robom:race-alerts:v1", "e2e-a,e2e-b,e2e-c"); window.dispatchEvent(new Event("robom:race-prefs")); });
      await page.waitForFunction(() => document.querySelector(".rd-switch")?.getAttribute("aria-checked") === "false", null, { timeout: 5000 });
      await sw.click();
      assert.equal(await sw.getAttribute("aria-checked"), "true", `${name}: 4번째 알림 켜짐`);
      assert.equal(await page.evaluate(() => window.localStorage.getItem("robom:race-alerts:v1").split(",").length), 4, `${name}: 알림 4개 저장`);
      // 숨은 천장(30)에 닿았을 때만 한 줄 — 숫자는 천장(서버가 주면 그 숫자).
      await page.evaluate(() => { window.localStorage.setItem("robom:race-alerts:v1", Array.from({ length: 30 }, (_, i) => `e2e-${i}`).join(",")); window.dispatchEvent(new Event("robom:race-prefs")); });
      await page.waitForFunction(() => document.querySelector(".rd-switch")?.getAttribute("aria-checked") === "false", null, { timeout: 5000 });
      await sw.click();
      assert.equal(await sw.getAttribute("aria-checked"), "false", `${name}: 천장에서는 안 켜짐`);
      await page.getByText("알림은 30개까지 켤 수 있어요").first().waitFor({ timeout: 5000 });
      await page.evaluate(() => { window.localStorage.removeItem("robom:race-alerts:v1"); window.dispatchEvent(new Event("robom:race-prefs")); });
    }

    // 페이스 계산기: 목표를 바꾸면 평균 페이스와 구간 통과 시각이 바뀐다. v2 5 대회 2차: 접힌 줄을 열고 본다.
    await page.locator('.rd-fold[data-fold="pace"] > summary').click();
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
    if (hasWeather(race.id)) {
      // v2 5 대회 2차: 해마다 날씨 그림 카드(표 없음). 시간별 숫자는 카드를 눌렀을 때만.
      const cards = page.locator(".rd-wxc-card");
      assert.ok((await cards.count()) >= 4, `${name}: 해마다 날씨 카드`);
      assert.equal(await page.locator(".rd-wxc-hours li").count(), 0, `${name}: 시간별 숫자는 처음엔 닫힘`);
      await cards.first().click();
      assert.ok((await page.locator(".rd-wxc-hours li").count()) >= 4, `${name}: 카드를 누르면 시간별 숫자`);
      await cards.first().click();
    }
    else assert.match(await page.locator(".rd-wx").innerText(), /대회 날짜 발표 전/, `${name}: 날씨 자료 없으면 안내`);
    // v2 5 대회 2차: 후기는 접힌 줄(Fold "review") 안 — 접힌 채로도 HTML 에 있고(검색 · 자바스크립트 없이), 열면 보인다.
    const reviewFold = page.locator('.rd-fold[data-fold="review"]');
    assert.match(await reviewFold.locator(".rd-reviews").evaluate((node) => node.textContent ?? ""), /아직 후기 없음/, `${name}: 후기 0(접힌 채 HTML)`);
    await page.locator('.rd-fold[data-fold="review"] > summary').click();
    assert.match(await page.locator(".rd-reviews").innerText(), /아직 후기 없음/, `${name}: 후기 0`);
    assert.equal(await page.locator(".rd-phone").isVisible(), !phone, `${name}: 휴대폰으로 보내기는 넓은 화면에서만`);

    assert.equal(await noOverflow(page), true, `${name}: 가로 스크롤`);
    if (width === 390 || width === 1440) await axe(page, `대회 상세 ${name}`);
  }

  // 표시 설정 마일(설정 › 표시 · lib/prefs/display): 페이스 계산기·구간·참가비 표 거리가 마일로. 한 폭에서 한 번.
  if (width === 390) {
    await open(page, `/races/${rich.id}/`);
    await page.evaluate(() => window.localStorage.setItem("robom:display:v1", JSON.stringify({ unit: "mile", pace: "per" })));
    await open(page, `/races/${rich.id}/`);
    const name = `${width} ${rich.id} 마일`;
    try {
      await page.locator('.rd-fold[data-fold="pace"] > summary').click();
      const pace = page.locator(".rd-pace");
      await pace.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => /\/mi/.test(document.querySelector(".rd-pace-pace")?.textContent ?? ""), null, { timeout: 10_000 })
        .catch(() => { throw new Error(`${name}: 평균 페이스가 /mi 로 안 바뀜`); });
      assert.match(await pace.locator("tbody tr").first().innerText(), /mi/, `${name}: 구간 mi`);
      assert.doesNotMatch(await pace.locator("tbody").innerText(), /km/, `${name}: 구간에 km 없음`);
      // 폰은 거리 칸을 숨기므로 글(textContent)로 본다.
      const feeKm = await page.locator(".rd-fee-table td.r > span.num").evaluateAll((nodes) => nodes.map((node) => node.textContent ?? ""));
      if (feeKm.length) assert.ok(feeKm.every((text) => /mi$/.test(text.trim())), `${name}: 참가비 표 거리 mi ${feeKm.join(",")}`);
      assert.equal(await noOverflow(page), true, `${name}: 가로 스크롤`);
    } finally {
      await page.evaluate(() => window.localStorage.removeItem("robom:display:v1"));
    }
  }
}
