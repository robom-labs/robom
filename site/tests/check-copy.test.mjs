// v2 틀: 글 규칙 검사(scripts/check-copy.mjs, ④-1) — 작은 HTML 조각으로 잡는지·안 잡는지, 바닥선은 줄어들기만.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { compare, countHtml, groupOf, hintOf, lowered, MIN_CHARS, PROSE_ROUTES, pageTemplates, routeOf, sentencesOf } from "../scripts/check-copy.mjs";

const page = (body) => `<!DOCTYPE html><html lang="ko"><head><title>로봄</title><script>self.x="막대를 누르면 그 시간을 자세히 봐요."</script></head><body>${body}</body></html>`;
const count = (body) => countHtml(page(body));

test("설명 문장을 잡는다: 마침표·~요·~니다로 끝나는 긴 문장(쓰는 법·풀이)", () => {
  assert.equal(count("<p>막대를 누르면 그 시간을 자세히 봐요.</p>").sentence, 1);
  assert.equal(count("<p>위 막대 = 러닝 점수 · 아래 파란 막대 = 비 양. 막대를 누르면 그 시간을 자세히 봐요</p>").sentence, 2);
  assert.equal(count("<div><span>위치는 이 브라우저 안에서 동네를 찾는 데만 쓰고, </span><b>찾은 동네 이름만</b> 기억해요. <a href=\"/terms/\">약관</a></div>").sentence, 1, "링크·굵은 글이 섞인 한 문장");
  assert.equal(count("<p>대회 일정은 주최 측 발표를 따릅니다</p>").sentence, 1);
});

test("설명 문장이 아닌 것은 세지 않는다: 이름표·숫자·짧은 빈 화면 한 줄·버튼 글·숨긴 글·스크립트", () => {
  const body = [
    "<h2>오늘 달리기 좋은 시간</h2>", "<p>82점 · 바람 잔잔</p>", "<p>아직 기록이 없어요</p>",
    "<button>다시 해 보기를 눌러 주시면 다시 찾아 드려요.</button>", "<label>닉네임은 두 글자 이상이어야 해요.</label>",
    "<p hidden>숨긴 칸의 긴 설명 글도 세지 않아요.</p>", "<p aria-hidden=\"true\">읽어 주기에서 뺀 긴 글도 세지 않아요.</p>",
    "<span class=\"sr-only\">화면에 안 보이는 읽어 주기 글은 세지 않아요.</span>", "<svg width=\"300\"><text>그림 안 글자는 그림의 일부예요.</text></svg>",
    "<p>3.5km · 5:30/km · v2.1</p>", "<p><span>트레일 18K</span><span>트레일 10K</span><span>주최 측 확인 필요</span></p>", "<style>.a::after{content:\"긴 설명 문장을 여기에 넣어도 안 세요.\"}</style>",
  ].join("");
  assert.deepEqual(count(body).found.sentence, []);
});

test("문장을 써도 되는 세 곳(오류·법·빈 화면)은 data-copy 로 표시하면 세지 않는다", () => {
  assert.equal(count("<p data-copy=\"legal\">위치는 기기 안에서만 쓰고 서버로 보내지 않아요.</p>").sentence, 0);
  assert.equal(count("<div data-copy=\"empty\"><p>아직 이 달에 달린 기록이 하나도 없어요.</p></div>").sentence, 0);
  assert.equal(count("<p role=\"alert\" data-copy=\"error\">페이스는 2:30부터 12:59까지 넣을 수 있어요.</p>").sentence, 0);
});

test("그림·지도 바로 아래 풀이 글(범례·출처·누르면 ○○)을 잡는다", () => {
  assert.equal(count("<div class=\"web-map\"><canvas width=\"600\" height=\"400\"></canvas></div><p>지도 경계: 통계청 SGIS · 공공누리 제1유형</p>").caption, 1);
  assert.equal(count("<section><svg viewBox=\"0 0 300 120\" width=\"300\"></svg><p>막대를 누르면 그 시간을 자세히 봐요</p></section>").caption, 1);
  assert.equal(count("<div class=\"rc-course\"><div><img src=\"/c.webp\" alt=\"코스\" width=\"640\" height=\"400\"></div></div><small>주최 측 코스 그림만 보여 줘요</small>").caption, 1, "그림만 든 감싸개 바로 아래");
  assert.equal(count("<figure><img src=\"/a.webp\" alt=\"\" width=\"800\"><figcaption>출처: 대회 공식 누리집</figcaption></figure>").caption, 1);
  assert.equal(count("<div data-map><div></div></div><div>● 5K ● 10K · 색 = 종목</div>").caption, 1);
});

test("그림 아래라도 풀이가 아닌 것은 세지 않는다: 카드 제목·버튼·아이콘 옆 이름표·지도 안 한 줄", () => {
  assert.equal(count("<a class=\"card\" href=\"/races/x/\"><div><img src=\"/p.webp\" alt=\"\" width=\"320\" height=\"200\"></div><h3>서울 마라톤</h3></a>").caption, 0, "카드 제목");
  assert.equal(count("<div class=\"web-map\"><canvas width=\"600\"></canvas></div><button>이 지역에서 다시 찾기</button>").caption, 0, "지도 아래 버튼");
  assert.equal(count("<p><svg width=\"16\" height=\"16\" aria-hidden=\"true\"></svg><span>현재 위치 · 마포구</span></p>").caption, 0, "아이콘 + 이름표");
  assert.equal(count("<p><img src=\"/i.svg\" width=\"20\" height=\"20\" alt=\"\"> 기상청 자료를 누르면 열려요</p>").caption, 0, "작은 아이콘은 그림이 아님");
  assert.equal(count("<div class=\"web-map\"><canvas width=\"600\"></canvas><small>© OpenStreetMap 기여자</small></div><h2>가까운 코스</h2>").caption, 0, "지도 위(안) 짧은 한 줄은 허용");
});

test("풀이 꼴 글(hint): 총괄 시안 검사기 copycheck.py 와 같은 눈 — 어디 있든 쓰는 법·출처·기준·범례·그림 풀이·긴 상태 글", () => {
  for (const t of ["막대를 누르면 자세히", "자료: 기상청", "12월 10일 기준", "핀: 북구 중심 · 모이는 곳은 공식 안내", "굵은 선 = 공식 코스", "색 = 종목", "코스 확인 중", "시간은 정해지지 않았어요"]) assert.ok(hintOf(t), t);
  for (const t of ["서울 마라톤", "5:30/km", "10K", "다시 해 보기", "기준선", "공식 페이지"]) assert.equal(hintOf(t), null, t);
  assert.equal(count("<main><section><h2>대회</h2><p>지도는 공식 코스 기준</p></section></main>").hint, 1, "그림 아래가 아니어도");
  const capped = count("<div class=\"web-map\"><canvas width=\"600\"></canvas></div><p>출처: 통계청</p>");
  assert.equal(capped.caption, 1); assert.equal(capped.hint, 0, "풀이 칸으로 이미 센 글은 다시 안 셈");
  assert.equal(count("<button>누르면 열려요</button><p hidden>출처: 기상청</p><p data-copy=\"legal\">출처: 기상청</p>").hint, 0, "버튼 글·숨긴 글·표시한 칸");
});

test("문장 나누기: 빈칸 뺀 글자 MIN_CHARS 이상만", () => {
  assert.equal(MIN_CHARS, 10);
  assert.deepEqual(sentencesOf("좋아요. 내 위치로 가까운 동네 날씨를 볼까요? 네."), ["내 위치로 가까운 동네 날씨를 볼까요?"]);
});

test("쪽 묶음: app 의 page 틀 하나가 한 묶음(대회 상세 수백 쪽 = 한 줄)", () => {
  const templates = pageTemplates();
  assert.equal(groupOf("/today/", templates), "/today/");
  assert.equal(groupOf("/", templates), "/");
  assert.equal(groupOf("/404", templates), "/404");
  assert.match(groupOf("/races/some-race-2027/", templates), /^\/races\/\[[^\]]+\]\/$/);
  assert.equal(routeOf("/d/static/places/seoul/index.html", "/d/static"), "/places/seoul/");
  assert.equal(routeOf("/d/static/404.html", "/d/static"), "/404");
  assert.ok(PROSE_ROUTES.some((re) => re.test("/privacy/")), "법 문서는 본문이 문장");
  assert.ok(!PROSE_ROUTES.some((re) => re.test("/today/")) && !PROSE_ROUTES.some((re) => re.test("/races/")) && !PROSE_ROUTES.some((re) => re.test("/guide/")), "앱 화면은 빼지 않음");
});

test("바닥선: 늘면 실패, 줄면 낮추라고 알림, 새 묶음은 0 · --update 는 낮추기만", () => {
  const baseline = { groups: { "/today/": { sentence: 5, caption: 2 } } };
  const { worse, better } = compare({ "/today/": { pages: 1, sentence: 6, caption: 1 }, "/new/": { pages: 1, sentence: 1, caption: 0 } }, baseline);
  assert.deepEqual(worse.map((p) => `${p.group} ${p.rule} ${p.isNew}`), ["/today/ sentence false", "/new/ sentence true"]);
  assert.deepEqual(better.map((p) => `${p.group} ${p.rule} ${p.limit}→${p.count}`), ["/today/ caption 2→1"]);
  const next = lowered({ "/today/": { pages: 1, sentence: 9, caption: 1 }, "/new/": { pages: 1, sentence: 3, caption: 0 } }, baseline);
  assert.deepEqual(next, { "/today/": { sentence: 5, caption: 1, hint: 0 } }, "늘린 값·새 묶음은 바닥선에 안 들어감");
  assert.deepEqual(lowered({ "/today/": { pages: 1, sentence: 0, caption: 0 } }, baseline), {}, "0 이 되면 목록에서 빠짐(이제 0 강제)");
});

test("바닥선 파일과 package.json 스크립트", () => {
  const url = new URL("../scripts/check-copy-baseline.json", import.meta.url);
  assert.ok(existsSync(url), "scripts/check-copy-baseline.json 이 있어야 함");
  const baseline = JSON.parse(readFileSync(url, "utf8"));
  assert.equal(baseline.minChars, MIN_CHARS, "문장 길이 기준을 바꾸면 바닥선도 다시 재야 함");
  for (const [group, counts] of Object.entries(baseline.groups)) assert.ok(counts.sentence >= 0 && counts.caption >= 0, group);
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.match(pkg.scripts["check:copy"], /check-copy\.mjs/);
});

test("자료 묶음([ ] 주소)은 쪽당 개수로: 대회가 늘어도 빨강 아님 · 틀에 설명 한 줄 더하면 여전히 빨강 · 정적 쪽은 한 줄도 안 늘어남", () => {
  const baseline = { groups: { "/races/[slug]/": { pages: 455, sentence: 6, caption: 910, hint: 2355 }, "/tools/": { sentence: 0, caption: 0, hint: 0 } } };
  // 대회 10개가 새로 들어옴(쪽마다 풀이 꼴 5개 남짓 그대로, 자료 문장 2개 더) → 통과
  let r = compare({ "/races/[slug]/": { pages: 465, sentence: 8, caption: 930, hint: 2403 } }, baseline);
  assert.deepEqual(r.worse, [], "자료가 늘어 생긴 차이는 빨강이 아님");
  // 대회 상세 틀(page.tsx)에 설명 문장 한 줄을 더함 → 465쪽 모두 +1 → 쪽당 0.0 → 1.0 → 실패
  r = compare({ "/races/[slug]/": { pages: 455, sentence: 6 + 455, caption: 910, hint: 2355 } }, baseline);
  assert.equal(r.worse.length, 1);
  assert.equal(r.worse[0].rule, "sentence");
  // 틀에 풀이 꼴 한 줄(출처 줄 등)을 더함 → 실패
  r = compare({ "/races/[slug]/": { pages: 455, sentence: 6, caption: 910, hint: 2355 + 455 } }, baseline);
  assert.equal(r.worse[0]?.rule, "hint");
  // 정적 쪽은 합계 그대로: 설명 문장 한 줄만 늘어도 실패
  r = compare({ "/tools/": { pages: 1, sentence: 1, caption: 0, hint: 0 } }, baseline);
  assert.equal(r.worse.length, 1);
  // --update 는 자료 묶음도 쪽당 값이 줄 때만 낮춘다
  const down = lowered({ "/races/[slug]/": { pages: 455, sentence: 6, caption: 455, hint: 2355 } }, baseline);
  assert.equal(down["/races/[slug]/"].caption, 455);
  const same = lowered({ "/races/[slug]/": { pages: 500, sentence: 9, caption: 1000, hint: 2600 } }, baseline);
  assert.deepEqual([same["/races/[slug]/"].sentence, same["/races/[slug]/"].caption, same["/races/[slug]/"].hint], [6, 910, 2355], "쪽당 같으면 바닥선 그대로(늘리지 않음)");
});

test("자료 파일(site/data) 글도 파일마다 합계로: 한 줄 더하면 실패 · 법 문서·사전 풀이는 뺌", async () => {
  const { mkdtempSync, writeFileSync, mkdirSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { scanData } = await import("../scripts/check-copy.mjs");
  const dir = mkdtempSync(join(tmpdir(), "check-copy-data-"));
  mkdirSync(join(dir, "dict"));
  writeFileSync(join(dir, "races.json"), JSON.stringify([{ id: "a", name: "서울 마라톤", note: "출발 30분 전까지 물품을 맡겨 주세요." }]));
  writeFileSync(join(dir, "train.ts"), 'export const T = [{ name: "템포런", tip: "숨이 조금 찰 만큼 일정하게 달려요." }];\n// 이 줄은 주석이라 세지 않아요.\n');
  writeFileSync(join(dir, "legal.ts"), 'export const L = "개인정보는 법에 따라 안전하게 보관합니다.";');
  writeFileSync(join(dir, "dict", "terms.ts"), 'export const D = "젖산 역치는 젖산이 쌓이기 시작하는 세기예요.";');
  const before = scanData({ dir });
  assert.deepEqual(Object.keys(before).sort(), ["data:races.json", "data:train.ts"], "법 문서·사전 풀이·주석은 세지 않음");
  assert.equal(before["data:races.json"].sentence, 1);
  const baseline = { groups: before };
  assert.deepEqual(compare(before, baseline).worse, [], "그대로면 통과");
  // 자료 파일 한 곳에 설명 문장 한 줄을 더함 → 실패
  writeFileSync(join(dir, "races.json"), JSON.stringify([{ id: "a", name: "서울 마라톤", note: "출발 30분 전까지 물품을 맡겨 주세요." }, { id: "b", name: "부산 바다", note: "바닷바람이 세니 모자를 꼭 챙겨 오세요." }]));
  let r = compare(scanData({ dir }), baseline);
  assert.equal(r.worse.length, 1);
  assert.deepEqual([r.worse[0].group, r.worse[0].rule], ["data:races.json", "sentence"]);
  // 새 자료 파일에 풀이 꼴(출처 줄) 하나 → 새 묶음은 0 → 실패
  writeFileSync(join(dir, "new.ts"), 'export const N = "출처: 대한육상연맹";');
  r = compare(scanData({ dir }), baseline);
  assert.ok(r.worse.some((w) => w.group === "data:new.ts" && w.rule === "hint" && w.isNew));
});

test("바닥 줄 출처·저작권(날씨 자료: 기상청 · ©)은 data-copy=legal 로 세지 않는다 — 표시를 빼면 다시 잡힌다", () => {
  const line = "날씨 자료: 기상청 · © 2026 로봄 · 웹 v0.24.0 · build abc1234";
  assert.equal(count(`<footer><a href="/terms/">이용약관</a><span class="sh-foot-meta" data-copy="legal">${line}</span></footer>`).hint, 0);
  assert.equal(count(`<footer><p class="pub-foot-meta" data-copy="legal">${line}</p></footer>`).hint, 0);
  assert.equal(count(`<footer><span class="sh-foot-meta">${line}</span></footer>`).hint, 1, "표시 없으면 풀이 꼴 1");
});
