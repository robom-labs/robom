// ㉒ 22-W1(REVISION §65-4 · §65-10 ⑤ ⑩ · 시안 Free ① ② ⑥): 안내 글 · 설정 "이용 안내" · 고객센터 두 질문(무료 · 이용 한도) · 약관 알림 줄.
// 빌드 없이 돈다. 단계(open · paid)는 launch-phase 시험처럼 새 node 를 띄워 빌드 값(NEXT_PUBLIC_LAUNCH_PHASE)을 바꿔 넣고,
// 한도 숫자는 서버 마이그레이션 글에서 다시 읽어 화면 상수(lib/limits.ts)와 맞춰 본다. 쪽 전체는 scripts/e2e-page-open.mjs 가 본다.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

register("./support/ts-resolve.mjs", import.meta.url);

const SITE = fileURLToPath(new URL("..", import.meta.url));
const REPO = fileURLToPath(new URL("../..", import.meta.url));
const at = (path) => pathToFileURL(`${SITE}${path}`).href;
const src = (path) => readFileSync(`${SITE}${path}`, "utf8");
const sql = (name) => readFileSync(`${REPO}supabase/migrations/${name}`, "utf8");
const CAN_RENDER = existsSync(`${SITE}node_modules/react-dom/server.js`) && existsSync(`${SITE}node_modules/esbuild/package.json`);

/** 피리님이 정한 글(§65-4) — 글자 · 느낌표까지. */
const LEAD = "지금은 로봄의 모든 기능을 무료로 마음껏 경험해 보세요!";
const SUB = "달리고, 기록하고, 함께 나누는 모든 걸 열어 두었어요.";
/** 화면에 0(§65-10 ⑤ · 약관 · 처리방침만 예외). */
const LATER = /유료|30일 전|나중에 .*바뀔/;

function inPhase(phase) {
  const code = `
    import { register } from "node:module";
    register(${JSON.stringify(at("tests/support/ts-resolve.mjs"))});
    ${CAN_RENDER ? `register(${JSON.stringify(at("tests/support/tsx-load.mjs"))});` : ""}
    const notice = await import(${JSON.stringify(at("lib/free-notice.ts"))});
    const faq = await import(${JSON.stringify(at("app/help/faq.ts"))});
    const out = { visible: notice.FREE_NOTICE_VISIBLE, faqs: faq.FAQS.map((item) => ({ id: item.id, q: item.q, a: item.a, rows: item.rows ?? null, link: item.link ?? null, hot: !!item.hot, fixed: !!item.fixed })) };
    ${CAN_RENDER ? `
    const { createElement: h } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const fn = await import(${JSON.stringify(at("components/notice/FreeNotice.tsx"))});
    out.me = renderToStaticMarkup(h(fn.FreeNotice, { place: "me" }));
    out.settings = renderToStaticMarkup(h(fn.FreeNotice, { place: "settings" }));` : ""}
    process.stdout.write(JSON.stringify(out));
  `;
  const env = { ...process.env, NEXT_PUBLIC_LAUNCH_PHASE: phase };
  return JSON.parse(execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], { cwd: SITE, env, encoding: "utf8" }));
}

const open = inPhase("");
const notice = inPhase("notice");
const paid = inPhase("paid");

test("안내 글(§65-4): 피리님 글 글자 그대로 · open · notice 에만(paid 는 없음)", async () => {
  const fn = await import("../lib/free-notice.ts");
  assert.equal(fn.FREE_NOTICE_LEAD, LEAD);
  assert.equal(fn.FREE_NOTICE_SUB, SUB);
  assert.equal(open.visible, true);
  assert.equal(notice.visible, true, "notice 도 무료 그대로");
  assert.equal(paid.visible, false, "paid: 모든 기능 무료가 사실이 아니라 안 그림");
  for (const text of [LEAD, SUB]) assert.doesNotMatch(text, LATER);
});

test("안내 글 그리기: 내 정보 · 설정 두 곳 · 정해 둔 글 표시(data-copy=fixed) · paid 는 빈 것", { skip: !CAN_RENDER && "react · esbuild 없음(npm ci 전)" }, () => {
  for (const html of [open.me, open.settings]) {
    assert.ok(html.includes(LEAD) && html.includes(SUB), html);
    assert.match(html, /data-copy="fixed"/);
  }
  assert.match(open.me, /data-place="me"/);
  assert.match(open.settings, /data-place="settings"/);
  assert.equal(paid.me, "");
  assert.equal(paid.settings, "");
});

test("자리(§65-4 표): 내 정보 맨 아래(손님 · 회원) · 설정 이용 안내 칸 + [약관 보기] — 다른 화면에는 안내 글 0", () => {
  const me = src("components/me/MeScreen.tsx");
  assert.match(me, /<Shortcuts \/>\s*\{\/\*[^}]*\*\/\}\s*<FreeNotice place="me" \/>\s*<\/div>/, "손님 미리 보기: 맨 아래");
  assert.match(src("components/me/MeMember.tsx"), /<FreeNotice place="me" \/>\s*<\/div>\s*\);\s*\}\s*$/, "회원: 맨 아래");
  const settings = src("components/settings/SettingsScreen.tsx");
  assert.match(settings, /\{ key: "premium", label: "프리미엄 결제"[^\n]*\n {2}\{ key: "usage", label: "이용 안내"/, "옛 프리미엄 결제 칸 자리(시안 2판 이름, 가운뎃점 없음)");
  assert.match(settings, /section\.key === "premium" \? PREMIUM_VISIBLE : section\.key === "usage" \? FREE_NOTICE_VISIBLE : true/);
  assert.match(settings, /\{FREE_NOTICE_VISIBLE && <Panel k="usage" active=\{active\} title="이용 안내">\s*<FreeNotice place="settings" \/>\s*<p className="st-links"><a className="st-link" href="\/terms\/">약관 보기<IconChevronRight size=\{15\} \/><\/a><\/p>\s*<\/Panel>\}/);
  // 알림 줄 없음(§65-3 다 · 2078줄): open 의 알림 칸은 "소식 · 새 기능"만(할인 낱말 0).
  assert.match(settings, /\{PREMIUM_VISIBLE && <Row title="프리미엄 오픈 알림"/);
  assert.match(settings, /<Row title=\{PREMIUM_VISIBLE \? "소식·혜택" : "소식 · 새 기능"\} sub=\{PREMIUM_VISIBLE \? "선택 · 새 기능과 할인" : "선택"\}>/);
  // 안내 글 · fixed 표시는 정해 둔 곳에만(§65-4 "넣지 않는 곳": 달리는 화면 · 오늘 · 첫 화면 · 가입 · 팝업 · 띠 · 알림).
  const users = [];
  const walk = (dir) => {
    for (const entry of readdirSync(`${SITE}${dir}`, { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) { if (!["node_modules", "dist", ".next"].includes(entry.name)) walk(path); continue; }
      if (!/\.(tsx?|mjs)$/.test(entry.name)) continue;
      const text = src(path.slice(1));
      if (/<FreeNotice\b|FREE_NOTICE_LEAD|data-copy="fixed"/.test(text)) users.push(path.slice(1));
    }
  };
  for (const dir of ["/app", "/components", "/lib"]) walk(dir);
  assert.deepEqual(users.sort(), ["app/help/HelpCenter.tsx", "app/help/faq.ts", "components/me/MeMember.tsx", "components/me/MeScreen.tsx", "components/notice/FreeNotice.tsx", "components/settings/SettingsScreen.tsx", "lib/free-notice.ts"]);
  // 글 규칙 검사 예외 줄에 근거가 적혀 있다.
  assert.match(src("scripts/check-copy.mjs"), /data-copy="fixed"[^\n]*\n[^\n]*components\/notice\/FreeNotice/);
});

test("한도 숫자(lib/limits.ts) = 서버 마이그레이션의 지금 운영 값(무료 행 · 트리거) — 화면과 서버가 어긋나지 않게", async () => {
  const limits = await import("../lib/limits.ts");
  // 무료 행 값 = 마이그레이션을 파일 이름(시간) 순으로 읽어 가장 늦은 값: 처음 insert 값 → 뒤의 "update public.plan_limits set free_limit = N … key = 'K'" 가 덮음.
  //   (insert … on conflict do nothing 은 있는 행을 바꾸지 않으니 처음 값만 센다.)
  const files = readdirSync(`${REPO}supabase/migrations`).filter((name) => name.endsWith(".sql")).sort();
  const free = (key) => {
    let value = null;
    for (const name of files) {
      const text = sql(name).replace(/--[^\n]*/g, "");
      const insert = text.match(new RegExp(`\\('${key}', (\\d+), (\\d+|null),`));
      if (insert && value === null) value = Number(insert[1]);
      for (const update of text.matchAll(new RegExp(`update public\\.plan_limits set free_limit = (\\d+)[^;]*where key = '${key}'`, "g"))) value = Number(update[1]);
    }
    return value;
  };
  assert.deepEqual({ ...limits.ROOM_LIMITS.now }, { meetupsHosting: free("meetups_hosting"), chatRooms: free("chat_rooms"), crewRoomsOwned: free("crew_rooms_owned") },
    "가장 늦은 마이그레이션 값(정모 3 은 서버 방의 A회차 마이그레이션이 먼저 들어가야 맞음)");
  assert.deepEqual({ ...limits.ROOM_LIMITS.now }, { meetupsHosting: 3, chatRooms: 3, crewRoomsOwned: 1 }, "총괄이 정한 꼭 들어갈 값");
  const chat = sql("20261018090407_member_chat_automation.sql");
  assert.match(chat, new RegExp(`chat_messages where sender_id=actor and created_at>now\\(\\)-interval '${limits.RATE_LIMITS.chat.seconds} seconds';\\s*if n>=${limits.RATE_LIMITS.chat.count} then`));
  const feed = sql("20261210090500_ov13_feed.sql");
  for (const [table, { perMinute, perDay }] of [["posts", limits.RATE_LIMITS.post], ["comments", limits.RATE_LIMITS.comment]]) {
    assert.match(feed, new RegExp(`from public\\.${table} where author_id = v_uid and created_at > now\\(\\) - interval '1 minute';\\s*if n >= ${perMinute} then`), `${table} 1분`);
    assert.match(feed, new RegExp(`from public\\.${table} where author_id = v_uid and created_at > now\\(\\) - interval '1 day';\\s*if n >= ${perDay} then`), `${table} 하루`);
  }
  // 켜는 날 값(§65-1 나): 방장 5 · 들어가기 100 · 정모 7.
  assert.deepEqual({ ...limits.ROOM_LIMITS.open }, { meetupsHosting: 7, chatRooms: 100, crewRoomsOwned: 5 });
});

test("이용 한도 글: 지금 = 운영 값 · 그 줄 없음 / 켜는 날 = ㉒ 값 + '요금과 상관없이 모두에게 같게' — 갈래는 LIMITS_FREE_OPEN 하나", async () => {
  const limits = await import("../lib/limits.ts");
  assert.equal(limits.LIMITS_FREE_OPEN, false, "서버 launch.free_open 을 켜는 날까지 false");
  const now = limits.helpLimitRows(false);
  const on = limits.helpLimitRows(true);
  const row = (rows, label) => rows.find((item) => item.label === label)?.value;
  // 약관 제13 · 14조(#271)가 "이용 한도로 정하며 고객센터에 적음" — 정모 · 톡방 · 크루방 숫자가 여기 꼭 있어야 한다.
  assert.equal(row(now, "동시에 여는 정모"), "3개");
  assert.equal(row(now, "들어갈 수 있는 톡방"), "3개 · 공식 동네방은 한도 밖");
  assert.equal(row(now, "운영할 수 있는 크루방"), "1개");
  assert.equal(row(on, "동시에 여는 정모"), "7개");
  assert.equal(row(on, "들어갈 수 있는 톡방"), "100개 · 공식 동네방은 한도 밖");
  assert.equal(row(on, "운영할 수 있는 크루방"), "5개");
  for (const rows of [now, on]) {
    assert.equal(row(rows, "톡 보내기"), "30초에 6개");
    assert.equal(row(rows, "피드 글"), "1분에 3개 · 하루 30개");
    assert.equal(row(rows, "댓글"), "1분에 10개 · 하루 200개");
  }
  assert.equal(limits.helpLimitsSameLine(false), null, "지금은 그 줄 없음(운영 한도표가 등급별로 다름)");
  assert.equal(limits.helpLimitsSameLine(true), "요금과 상관없이 모두에게 같게 적용하는 한도예요.");
  assert.deepEqual(limits.helpLimitRows(), now, "기본 = 지금");
  for (const rows of [now, on]) for (const { label, value } of rows) assert.doesNotMatch(`${label} ${value}`, /무료|유료|프리미엄|업그레이드|30일/);
});

test("고객센터(§65-3 다 · 시안 Free ⑥): open 맨 앞에 두 질문 · 답 글자 그대로 + [이용약관] · 한도 줄 · paid 는 옛 목록", async () => {
  const [f1, f2] = open.faqs;
  assert.deepEqual([f1.id, f2.id], ["f1", "f2"]);
  assert.equal(f1.q, "로봄은 무료인가요?");
  assert.equal(f1.a, "네. 지금은 로봄의 모든 기능을 무료로 쓸 수 있어요.");
  assert.deepEqual(f1.link, { href: "/terms/", label: "이용약관" });
  assert.equal(f2.q, "이용 한도가 있나요?");
  assert.equal(f2.a, "", "지금은 '모두에게 같게' 줄 없음");
  const limits = await import("../lib/limits.ts");
  assert.deepEqual(f2.rows, limits.helpLimitRows(false));
  assert.ok(f1.hot && f2.hot && f1.fixed && f2.fixed);
  assert.deepEqual(notice.faqs.map((item) => item.id), open.faqs.map((item) => item.id), "notice = open");
  assert.ok(!paid.faqs.some((item) => ["f1", "f2"].includes(item.id)), "paid: 옛 목록 그대로");
  const faq = await import("../app/help/faq.ts");
  const later = faq.freeFaqs(true);
  assert.equal(later[1].a, "요금과 상관없이 모두에게 같게 적용하는 한도예요.");
  assert.deepEqual(later[1].rows, limits.helpLimitRows(true));
  const visible = open.faqs.map((item) => `${item.q} ${item.a} ${item.link?.label ?? ""} ${(item.rows ?? []).map((r) => `${r.label} ${r.value}`).join(" ")}`).join("\n");
  assert.doesNotMatch(visible, LATER, "open: 유료 · 30일 전 0");
  assert.doesNotMatch(visible, /결제|환불|할인|프리미엄/, "open: 결제 · 환불 · 할인 · 프리미엄 0");
  // 화면: 정해 둔 답은 data-copy="fixed" · 한도 줄은 이름 · 값(dl).
  const center = src("app/help/HelpCenter.tsx");
  assert.match(center, /item\.fixed \? item\.a && <span data-copy="fixed">\{item\.a\}<\/span> : item\.a/);
  assert.match(center, /<dl className="hp-limits">/);
});

test("open 에서 유료 · 결제 낱말 0: /support/ 설명 · 계정 지우기 · 가입 약관 요약 · 가민 줄 — paid 는 옛 글 그대로", () => {
  const support = src("app/support/page.tsx");
  assert.match(support, /description: PREMIUM_VISIBLE\s*\? "[^"]*환불 안내도 여기서[^"]*"\s*: "[^"]*자주 묻는 질문도 여기서[^"]*"/);
  assert.doesNotMatch(support.match(/: "(로봄 고객 지원[^"]*자주 묻는 질문도 여기서[^"]*)"/)[1], /환불|결제|유료/);
  const del = src("app/account/delete/page.tsx");
  assert.match(del, /\{PREMIUM_VISIBLE && <li>결제·환불 기록: 유료 판매 시작 뒤 전자상거래법 5년 · 지금은 결제 없음<\/li>\}/);
  const terms = src("components/welcome/TermsStep.tsx");
  assert.match(terms, /TERMS: \["로봄 이용 기본 규칙", "모임·톡방 커뮤니티 규칙", PREMIUM_VISIBLE \? "결제는 앱에서만" : "모든 기능 지금 무료"\]/);
  const connect = src("components/insights/ConnectList.tsx");
  assert.match(connect, /status = PREMIUM_VISIBLE \? "준비 중 · 열리면 알림" : "앱에서 연결";/);
  assert.match(connect, /: <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm" onClick=\{\(\) => onQr\("가민 연결", "설정 › 기록·연결"\)\}>앱에서 연결하기<\/button>;/);
  const today = src("app/today/TodayScreen.tsx");
  assert.match(today, /\{PREMIUM_VISIBLE \? <><span>쉬는 날 보호권 1장<\/span><span className="ui-meta">매달 2장 <PremiumChip \/><\/span><\/> : <><span>쉬는 날 보호권 2장<\/span><span className="ui-meta">매달 2장<\/span><\/>\}/);
});

test("약관 알림 줄(#271 짝): TERMS_22_NOTICE 가 null 이면 없음 · 날짜가 있으면 한 줄 → /terms/ · 첫 화면 · 오늘에만", async () => {
  const { termsNoticeLine } = await import("../components/notice/terms-notice.ts");
  const legal = await import("../data/legal.ts");
  // 두 갈래: 알리기 전(null) = 안 그림 · 알린 날이 있으면 "시행일부터 제목" 한 줄(가운뎃점 없음)(시행일 = 알린 날 + 7일).
  assert.equal(termsNoticeLine(null), null, "알리기 전에는 아무것도 안 보임");
  assert.equal(termsNoticeLine(legal.termsNotice("2026-12-20")), "2026년 12월 27일부터 이용약관이 바뀌어요");
  // 지금 첫 화면에 거는 것: 로그인 알림. 12/21 에 시행된 약관 알림은 내려갔고, 글은 약관 화면에 그대로 남는다.
  assert.equal(termsNoticeLine(legal.LOGIN_NOTICE), "2027년 1월 5일부터 로그인한 뒤에 볼 수 있어요");
  const now = termsNoticeLine(legal.TERMS_22_NOTICE);
  if (legal.TERMS_22_NOTICE_POSTED === null) assert.equal(now, null);
  else {
    assert.equal(now, `${legal.koreanDateOf(legal.TERMS_22_NOTICE.effective)}부터 이용약관이 바뀌어요`);
    if (legal.TERMS_22_NOTICE_POSTED === "2026-12-14") assert.equal(now, "2026년 12월 21일부터 이용약관이 바뀌어요", "12/14 알림 · 12/21 시행");
  }
  // 알림 줄 글에 ㉒ 금지 낱말 0(§65-A ① · §65-4): 날짜를 여러 개 넣어 봐도 같다.
  for (const posted of [legal.TERMS_22_NOTICE_POSTED, "2026-12-14", "2027-01-30"].filter(Boolean)) {
    const line = termsNoticeLine(legal.termsNotice(posted));
    assert.doesNotMatch(line, /유료|30일|프리미엄|사전\s*체험|곧\s*오픈|오픈하면\s*알림|결제|환불|할인|11,900|59,900|99,000|129,000/, `알림 줄 금지 낱말: ${line}`);
  }
  const band = src("components/notice/TermsNoticeBand.tsx");
  assert.match(band, /notice = LOGIN_NOTICE/);
  assert.match(band, /if \(!line\) return null;/);
  assert.match(band, /<A className="tn-link" href="\/terms\/">/);
  const shell = src("components/shell/AppShell.tsx");
  assert.match(shell, /<OfflineBand \/>\s*\{termsNotice && <TermsNoticeBand \/>\}/);
  assert.match(src("app/page.tsx"), /<AppShell mainClassName="ld" termsNotice>/);
  assert.match(src("app/today/page.tsx"), /<AppShell active="today" preview termsNotice>/);
  // #271 의 LegalDoc children · Block 은 손대지 않는다.
  assert.doesNotMatch(band, /LegalDoc|Block/);
});
