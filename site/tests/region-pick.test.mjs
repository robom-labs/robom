// ⑲ 62-3 동네 고르기 3판: 자동완성(대구 → 구·군 / 대구 중구 → 동 / 구로 / 남산 / 분당 / ㄱㄹ) · 두 글자부터 · 동 목록이 없으면 시·군·구만 ·
// 맞은 글자 굵게 · 화면 글(예시 동네 0 · 설명 글 없음 · 위치는 useHere 한 창구).
// 동 목록은 19-D1 의 public/geo/dongs-v1.json 과 같은 모양의 고정 자료(tests/fixtures/dong/dongs-v1.subset.json — 그 파일의 일부 줄).
// 진짜 브라우저 확인(확인 카드 [맞아요] 한 번 · 근처 칩 · 찾기 · 네트워크 좌표 0)은 scripts/e2e-page-region.mjs.
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);

const model = await import("../components/region/region-model.ts");
const { parseDongList } = await import("../lib/dong-data.ts");
const { REGIONS } = await import("../data/regions.ts");
const fixture = JSON.parse(await readFile(new URL("./fixtures/dong/dongs-v1.subset.json", import.meta.url), "utf8"));
const DONGS = parseDongList(fixture);
const DAEGU_JUNG = { lat: 35.869, lng: 128.606 };
const GURO = { lat: 37.4954, lng: 126.8874 };
const names = (rows) => rows.map((row) => (row.kind === "dong" ? `${row.dong.name}@${row.region.key}` : `${row.kind}:${row.region.key}`));

test("동 목록 읽기: 19-D1 모양(sgg 표 · d 줄) → 동네 열쇠 · 구 이름 · 가운데 점 · 별칭", () => {
  assert.ok(DONGS.length > 50);
  const guro = DONGS.find((dong) => dong.name === "구로동" && dong.key === "서울 구로구");
  assert.ok(guro, "구로동");
  assert.deepEqual(guro.aliases, ["구로1동", "구로2동", "구로3동", "구로4동", "구로5동"], "번호 동은 한 줄 + 별칭");
  assert.ok(Math.abs(guro.lat - 37.4953) < 0.001 && Math.abs(guro.lng - 126.8835) < 0.001);
  const bundang = DONGS.find((dong) => dong.key === "경기 성남시" && dong.gu === "성남시 분당구");
  assert.ok(bundang, "시 안의 구 이름(성남시 분당구)도 읽음");
  assert.deepEqual(parseDongList({ v: 1, sgg: [["없는 동네", "x", "0"]], d: [["1", "가동", 0, 37, 127]] }), [], "사이트에 없는 동네 열쇠는 뺌");
  assert.deepEqual(parseDongList(null), []);
});

test("두 글자부터 · 띄어쓰기 · 한 글자는 안 찾음", () => {
  assert.equal(model.searchPlaces("대", DONGS, null).rows.length, 0);
  assert.equal(model.searchPlaces("  ", DONGS, null).step, "none");
  assert.deepEqual(names(model.searchPlaces("대구중구", DONGS, null).rows), names(model.searchPlaces("대구 중구", DONGS, null).rows), "띄어쓰기 없어도 같음");
});

test("대구 → 구·군 9곳 전부(달성군 · 군위군 포함 · regions.ts 와 같은 수) · 모르면 가나다 · 알면 가까운 순", () => {
  const all = REGIONS.filter((region) => region.sido === "대구");
  const abc = model.searchPlaces("대구", DONGS, null);
  assert.equal(abc.step, "sido");
  assert.equal(abc.rows.length, all.length);
  assert.equal(abc.rows.length, 9);
  assert.ok(abc.rows.every((row) => row.kind === "gu" && row.region.sido === "대구"));
  for (const city of ["달성군", "군위군"]) assert.ok(abc.rows.some((row) => row.region.city === city), city);
  const labels = abc.rows.map((row) => row.region.label);
  assert.deepEqual(labels, [...labels].sort(new Intl.Collator("ko").compare), "모르면 가나다");
  const near = model.searchPlaces("대구", DONGS, DAEGU_JUNG);
  assert.equal(near.rows[0].region.key, "대구 중구", "중구 자리에서는 중구가 맨 위");
  assert.ok(near.rows.every((row, index, list) => index === 0 || list[index - 1].km <= row.km), "가까운 순");
  assert.equal(model.searchPlaces("대구광역시", DONGS, null).rows.length, 9, "정식 이름도");
  assert.equal(model.fillFor(near.rows[0].region), "대구 중구 ", "누르면 칸이 '대구 중구 '로");
});

test("대구 중구 → 맨 위 '중구 전체' + 그 구의 동만", () => {
  const found = model.searchPlaces("대구 중구", DONGS, null);
  assert.equal(found.step, "gu");
  assert.equal(found.region.key, "대구 중구");
  assert.equal(found.rows[0].kind, "all");
  const dongs = found.rows.slice(1);
  assert.ok(dongs.length >= 5);
  assert.ok(dongs.every((row) => row.kind === "dong" && row.region.key === "대구 중구"), "그 구의 동만");
  assert.deepEqual(names(model.searchPlaces("대구 중구 남산", DONGS, null).rows), ["남산동@대구 중구"], "구 안에서 동 앞글자");
  // 동 목록이 없으면(19-D1 전) "중구 전체" 하나 — 동을 지어내지 않음
  assert.deepEqual(names(model.searchPlaces("대구 중구", null, null).rows), ["all:대구 중구"]);
});

test("구로 → 구(서울 구로구) → 동(구로동) → 이름에 든 다른 곳", () => {
  const rows = model.searchPlaces("구로", DONGS, GURO).rows;
  assert.equal(names(rows)[0], "gu:서울 구로구");
  assert.equal(names(rows)[1], "구로동@서울 구로구");
  assert.deepEqual(names(model.searchPlaces("구로", null, GURO).rows), ["gu:서울 구로구"], "동 목록이 없으면 구만");
  assert.equal(names(model.searchPlaces("구로구 고척", DONGS, null).rows)[0], "고척동@서울 구로구", "구 이름 + 동");
});

test("남산 → 여러 시·도의 남산동 · 남산면이 가까운 순 · '남산' = '남산동'(꼬리 없어도)", () => {
  const rows = model.searchPlaces("남산", DONGS, DAEGU_JUNG).rows;
  assert.ok(rows.length >= 4);
  assert.equal(names(rows)[0], "남산동@대구 중구", "대구 중구 자리에서는 대구 남산동이 먼저");
  const sido = new Set(rows.map((row) => row.region.sido));
  assert.ok(sido.size >= 3, `여러 시·도: ${[...sido]}`);
  const starts = rows.filter((row) => row.kind === "dong" && row.dong.name.startsWith("남산"));
  assert.ok(starts.every((row, index, list) => index === 0 || list[index - 1].km <= row.km), "앞글자가 맞은 줄은 가까운 순");
  const inside = rows.findIndex((row) => row.dong?.name === "평화남산동");
  assert.ok(inside > starts.length - 1, "이름 안에 든 곳(평화남산동)은 그 뒤");
  assert.ok(names(model.searchPlaces("남산1", DONGS, null).rows).includes("남산동@대구 중구"), "번호 동 이름(남산1동)으로도");
  assert.deepEqual(model.searchPlaces("남산", null, null).rows, [], "동 목록이 없으면 0줄(→ '찾는 동네가 없어요' + 시·도 칩)");
});

test("분당 · 판교(별칭) → 성남시 · 첫소리 ㄱㄹ → 구로구 · 구리시 · 계룡시 …", () => {
  const bundang = model.searchPlaces("분당", DONGS, null).rows;
  assert.equal(bundang[0].region.key, "경기 성남시");
  assert.equal(bundang[0].via, "분당구");
  assert.equal(model.searchPlaces("판교", DONGS, null).rows[0].region.key, "경기 성남시");
  const giyeok = model.searchPlaces("ㄱㄹ", DONGS, GURO).rows;
  const gu = giyeok.filter((row) => row.kind === "gu").map((row) => row.region.city);
  for (const city of ["구로구", "구리시", "계룡시", "고령군"]) assert.ok(gu.includes(city), `ㄱㄹ → ${city}`);
  assert.equal(giyeok[0].region.city, "구로구", "구로에서는 구로구가 먼저");
  assert.equal(model.initials("구로구"), "ㄱㄹㄱ");
  assert.equal(model.isInitials("ㄱㄹ"), true);
  assert.equal(model.isInitials("구ㄹ"), false);
  // 모든 시·군·구는 이름으로 찾힘
  for (const region of REGIONS) {
    const q = region.city.length >= 2 ? region.city : region.label;
    assert.ok(model.searchPlaces(q, null, null).rows.some((row) => row.region.key === region.key), `${region.key} 는 이름으로 찾힘`);
  }
  assert.equal(model.searchPlaces("부산진구", null, null).rows[0].region.key, "부산 부산진구", "시·도 이름으로 시작하는 구");
});

test("맞은 글자 굵게(mark) · 받침 '로/으로' · 거리 글", () => {
  assert.deepEqual(model.mark("대구 중구", "대구"), ["", "대구", " 중구"]);
  assert.deepEqual(model.mark("대구 중구", "구중"), ["대", "구 중", "구"], "띄어쓰기를 건너뛰고 맞춤");
  assert.deepEqual(model.mark("구로구", "ㄱㄹ"), ["", "구로", "구"], "첫소리");
  assert.deepEqual(model.mark("남산동", "없음"), ["남산동", "", ""]);
  assert.equal(model.withRo("구로동"), "구로동으로");
  assert.equal(model.withRo("서울"), "서울로");
  assert.equal(model.kmText(0.44), "0.4");
  assert.equal(model.kmText(234.4), "234");
  assert.equal(model.tagOf({ kind: "gu", region: REGIONS.find((r) => r.city === "달성군") }), "군");
});

test("다시 그려짐 없음: 찾기 타이머는 찾을 글자만 맞추고 [더 보기]를 접지 않음 · 줄 key 는 고정 id", async () => {
  const picker = await readFile(new URL("../components/region/RegionPicker.tsx", import.meta.url), "utf8");
  const timers = [...picker.matchAll(/setTimeout\(([\s\S]*?), \d+\)/g)].map((m) => m[1]);
  assert.ok(timers.length >= 1, "찾기 타이머");
  for (const body of timers) assert.doesNotMatch(body, /setMore|setQuery|setNoCard|setOtherSido/, `타이머가 화면 상태를 되돌리지 않음: ${body}`);
  assert.match(picker, /onClick=\{\(\) => setMore\(true\)\}/, "더 보기 = 누를 때만 펼침");
  assert.match(picker, /onChange=\{\(event\) => \{[^}]*setMore\(false\)/, "글자를 바꾸면 접음");
  // 줄 key: 동 id · 종류:시군구 열쇠(렌더마다 바뀌는 순번 · 시각 없음)
  assert.match(picker, /<RowButton key=\{row\.kind === "dong" \? row\.dong\.id : `\$\{row\.kind\}:\$\{row\.region\.key\}`\}/);
  assert.doesNotMatch(picker, /key=\{(?:index|i|Math\.random|Date\.now)\b/, "흔들리는 key 없음");
  // 창: <dialog> 를 showModal 로(열린 창 밖이 클릭을 가로채지 않음)
  const modal = await readFile(new URL("../components/ui/Modal.tsx", import.meta.url), "utf8").catch(() => "");
  if (modal) assert.match(modal, /showModal\(\)/, "창은 showModal");
});

test("화면 글: 예시 동네 0 · 설명 글 없음 · 위치는 useHere 한 창구 · 같은 부품을 가입 · 오늘 · 셸이 씀", async () => {
  const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
  const picker = await read("components/region/RegionPicker.tsx");
  const sheet = await read("components/region/RegionSheet.tsx");
  assert.match(picker, /useHere\(\)/, "위치는 useHere 한 창구");
  assert.doesNotMatch(picker, /navigator\.geolocation|findMyRegion\(/, "부품이 직접 위치를 묻지 않음");
  assert.match(picker, /현재 위치가 맞나요\?/);
  assert.match(picker, /placeholder="구 · 동 이름"/);
  assert.doesNotMatch(picker, /볼까요|기억해요|골라도 돼요|막혀 있어요|보여 줘요/, "설명 문장 없음");
  assert.match(sheet, /\/terms\/location\//, "위치 약관 링크는 ⓘ 안에만");
  assert.match(sheet, /전국으로 보기/);
  const shell = await read("components/shell/ShellOverlays.tsx");
  assert.match(shell, /<RegionSheet /, "셸 동네 고르기 = 3판");
  for (const path of ["components/welcome/ProfileStep.tsx", "app/today/TodayScreen.tsx"]) assert.match(await read(path), /<RegionPicker /, `${path} 가 같은 부품`);
  assert.match(await read("components/landing/HeroScore.tsx"), /<RegionChip /, "첫 화면 카드 = 동네 칩");
  assert.match(await read("components/shell/RegionPill.tsx"), /chipOf\(/, "머리줄 알약 = 동네 칩과 같은 글");
  // 엉뚱한 예시 동네 목록(HOME_QUICK · "다른 동네 고르기…")은 어디에도 없음
  const walk = async (dir) => (await readdir(new URL(`../${dir}`, import.meta.url), { withFileTypes: true })).flatMap((entry) => (entry.isDirectory() ? [] : [`${dir}/${entry.name}`]));
  for (const dir of ["components/landing", "components/region", "components/shell", "app/today", "components/welcome"]) {
    for (const path of await walk(dir)) {
      if (!/\.tsx?$/.test(path)) continue;
      const text = await read(path);
      assert.doesNotMatch(text, /HOME_QUICK|다른 동네 고르기/, `${path}: 예시 동네 목록 없음`);
    }
  }
  const css = await read("components/region/region.css");
  assert.match(css, /max-width: 599px\) \{[^@]*\.rg-near \.rg-chip:nth-of-type\(n \+ 4\) \{ display: none; \}/, "근처 칩: 폰 3 · PC 4");
  assert.match(css, /\.rg-row \{[^}]*min-height: 56px/, "줄 높이 56px");
  assert.match(css, /\.rg-no, \.rg-yes \{[^}]*min-height: 56px/, "[맞아요] 56px");
});

test("확인 카드 작은 동 모양: 받아 둔 경계로 SVG path · 없으면 그림 0 · 점은 모양 상자 안 · 새 요청 0", async () => {
  const { decodeDongs, outlineFor } = await import("../lib/dong-shape.ts");
  const file = JSON.parse(await readFile(new URL("./fixtures/dong/11530.json", import.meta.url), "utf8"));
  const shapes = decodeDongs(file);
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => { calls += 1; throw new Error("fetch 금지"); };
  try {
    const inBox = (shape, [x, y]) => x >= shape.box[0] && x <= shape.box[2] && y >= shape.box[1] && y <= shape.box[3];
    for (const dong of shapes) {
      const shape = outlineFor(shapes, dong.id, null, 80);
      assert.ok(shape, `${dong.name}: 모양`);
      assert.match(shape.d, /^M[\d.]+ [\d.]+(L[\d.]+ [\d.]+){2,}Z/, `${dong.name}: SVG path`);
      const nums = shape.d.match(/[\d.]+/g).map(Number);
      assert.ok(nums.every((n) => n >= 0 && n <= 80), `${dong.name}: 80px 칸 안`);
      const raw = dong.rings.reduce((sum, ring) => sum + ring.length / 2, 0);
      assert.ok(nums.length / 2 <= raw, `${dong.name}: 점 수는 원래보다 많지 않음`);
      assert.ok(inBox(shape, shape.dot), `${dong.name}: 동 가운데 점이 상자 안`);
      const far = outlineFor(shapes, dong.id, { lat: dong.box[2] + 1, lng: dong.box[1] - 1 }, 80);
      assert.ok(inBox(far, far.dot), `${dong.name}: 먼 점도 상자 끝으로`);
      assert.deepEqual(far.dot, [far.box[0], far.box[1]], `${dong.name}: 북서쪽 먼 점 = 왼쪽 위(북쪽이 위)`);
    }
    const guro = shapes.find((dong) => dong.name === "구로동");
    const here = outlineFor(shapes, guro.id, { lat: guro.lat, lng: guro.lng }, 80);
    assert.deepEqual(here.dot, outlineFor(shapes, guro.id, null, 80).dot, "지금 위치를 쓰면 그 자리");
    assert.equal(outlineFor(null, guro.id, null), null, "경계 파일이 없으면 그림 0");
    assert.equal(outlineFor(shapes, null, null), null, "동을 모르면 그림 0");
    assert.equal(outlineFor(shapes, "없는 id", null), null);
    assert.equal(calls, 0, "모양 그리기는 fetch 0");
  } finally { globalThis.fetch = realFetch; }

  const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
  const part = await read("components/region/DongShape.tsx");
  const code = part.replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(code, /fetch\(|loadDong|XMLHttpRequest|navigator\.|map\.naver|naver\.maps|localStorage|sessionStorage/, "받아 둔 경계만 읽음(새 요청 · 지도 · 저장 0)");
  assert.match(code, /peekDongShapes\(/);
  assert.match(code, /if \(!shape\) return null;/, "없으면 빈 상자도 없이 null");
  assert.doesNotMatch(code, /<(p|span|text|figcaption)\b/, "그림 아래 풀이 글 0");
  const picker = await read("components/region/RegionPicker.tsx");
  assert.match(picker, /<DongShape regionKey=\{card\.region\.key\}/, "확인 카드 안");
  assert.doesNotMatch(picker, /naver|NaverMap/i, "확인 카드에 네이버 지도 없음");
  const css = await read("components/region/region.css");
  assert.match(css, /\.rg-shape-area \{ fill: var\(--c-surface\); stroke: var\(--c-accent\); \}/, "선은 코랄 토큰");
});
