// v2 ⑯-3 동네 고르기 2판: 탭 · 첫 탭 · 가까운 순 · 찾기(두 글자 · 별칭) · 맨 아래 버튼 글자 · 설명 글 없음.
// 진짜 브라우저 확인(위치 허락 → 내 동네 골라진 채 · 위치 함수 1번)은 scripts/e2e-page-frame.mjs.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);

const model = await import("../components/region/region-model.ts");
const { REGIONS, SIDO_NAMES } = await import("../data/regions.ts");
const MAPO = { lat: 37.566, lng: 126.902 };

test("탭: 위치를 알면 [내 지역][서울][경기][그 외], 모르면 내 지역 없이 서울이 먼저", () => {
  assert.deepEqual(model.tabsFor("서울 마포구"), ["mine", "seoul", "gyeonggi", "etc"]);
  assert.deepEqual(model.tabsFor(null), ["seoul", "gyeonggi", "etc"]);
  assert.deepEqual(model.tabsFor("없는 동네"), ["seoul", "gyeonggi", "etc"]);
  assert.equal(model.firstTab("서울 마포구", null), "mine");
  assert.equal(model.firstTab(null, null), "seoul", "위치도 고른 동네도 없으면 서울");
  assert.equal(model.firstTab(null, "경기 성남시"), "gyeonggi");
  assert.equal(model.firstTab(null, "부산 해운대구"), "etc");
  assert.equal(model.firstTab(null, "전국"), "seoul");
});

test("그 외 = 서울·경기를 뺀 14곳(광주·전남은 한 칸) — 누르기 전엔 지방이 서울·경기 탭에 섞이지 않음", () => {
  assert.equal(model.OTHER_SIDO.length, 14);
  assert.ok(!model.OTHER_SIDO.includes("서울") && !model.OTHER_SIDO.includes("경기"));
  assert.equal(model.OTHER_SIDO.length + 2, SIDO_NAMES.length);
  assert.ok(model.regionsIn("서울", null).every((r) => r.sido === "서울"));
  assert.ok(model.regionsIn("경기", MAPO).every((r) => r.sido === "경기"));
});

test("가까운 순(위치를 알 때) · 가나다(모를 때)", () => {
  const near = model.regionsIn("서울", MAPO).map((r) => r.city);
  assert.equal(near[0], "마포구", "제자리가 맨 앞");
  assert.ok(near.indexOf("서대문구") < near.indexOf("강동구"), "가까운 구가 먼 구보다 앞");
  const abc = model.regionsIn("서울", null).map((r) => r.city);
  assert.deepEqual(abc, [...abc].sort(new Intl.Collator("ko").compare), "모르면 가나다");
  assert.equal(abc[0], "강남구");
  const etc = model.sortSido(model.OTHER_SIDO, { lat: 35.163, lng: 129.164 });
  assert.equal(etc[0], "부산", "해운대에서는 그 외 첫 칸이 부산");
  assert.deepEqual(model.sortSido(model.OTHER_SIDO, null), model.OTHER_SIDO, "모르면 행정 순서");
});

test("내 지역 = 내 동네 + 가까운 동네 3(시·도가 달라도)", () => {
  const near = model.nearRegions("서울 마포구", MAPO);
  assert.equal(near.length, 3);
  assert.ok(!near.some((r) => r.key === "서울 마포구"));
  assert.ok(near.map((r) => r.city).includes("서대문구"), `마포 근처: ${near.map((r) => r.city)}`);
  assert.deepEqual(model.nearRegions("없는 동네", null), []);
});

test("찾기: 두 글자부터 · 이름 · 시 안의 구 이름 · 띄어쓰기 무시", () => {
  assert.deepEqual(model.searchRegions("마", null), [], "한 글자는 안 찾음");
  assert.deepEqual(model.searchRegions(" ", null), []);
  assert.equal(model.searchRegions("마포", null)[0].region.key, "서울 마포구");
  const bundang = model.searchRegions("분당", null);
  assert.equal(bundang[0].region.key, "경기 성남시", "분당 → 성남시");
  assert.equal(bundang[0].via, "분당구");
  assert.equal(model.searchRegions("해운대", null)[0].region.key, "부산 해운대구");
  assert.equal(model.searchRegions("부산해운대", null)[0].region.key, "부산 해운대구");
  assert.equal(model.searchRegions("일산", null)[0].region.key, "경기 고양시");
  // 같은 이름(중구·남구 …)은 가까운 곳이 먼저
  assert.equal(model.searchRegions("중구", MAPO)[0].region.key, "서울 중구");
  assert.equal(model.searchRegions("중구", { lat: 35.106, lng: 129.032 })[0].region.key, "부산 중구");
  assert.ok(model.searchRegions("구", null).length === 0);
  for (const region of REGIONS) assert.ok(model.searchRegions(region.city.length >= 2 ? region.city : region.label, null, 50).some((hit) => hit.region.key === region.key), `${region.key} 는 이름으로 찾힘`);
});

test("맨 아래 버튼: [○○구로 정하기] — 받침에 맞춰 '로/으로', 고른 게 없으면 '정하기'", () => {
  assert.equal(model.confirmLabel("서울 마포구"), "마포구로 정하기");
  assert.equal(model.confirmLabel("제주 애월읍"), "애월읍으로 정하기");
  assert.equal(model.confirmLabel("경기 성남시"), "성남시로 정하기");
  assert.equal(model.confirmLabel(null), "정하기");
  assert.equal(model.withRo("서울"), "서울로", "ㄹ 받침은 '로'");
  assert.equal(model.withRo("부산 해운대구"), "부산 해운대구로");
});

test("화면 글: 설명 문장 없음 · 위치 약관은 ⓘ 안 · 가입이 쓸 수 있게 몸통과 버튼을 따로 내보냄", async () => {
  const chooser = await readFile(new URL("../components/region/RegionChooser.tsx", import.meta.url), "utf8");
  const sheet = await readFile(new URL("../components/region/RegionSheet.tsx", import.meta.url), "utf8");
  assert.match(chooser, /export function RegionChooser/);
  assert.match(chooser, /export function RegionConfirm/);
  assert.match(chooser, /useHere\(\)/, "위치는 useHere 한 창구");
  assert.doesNotMatch(chooser, /navigator\.geolocation|findMyRegion\(/, "부품이 직접 위치를 묻지 않음");
  assert.doesNotMatch(chooser, /볼까요|기억해요|골라도 돼요|막혀 있어요/, "옛 설명 글 없음");
  assert.match(sheet, /\/terms\/location\//, "위치 약관 링크는 ⓘ 안에 남김");
  const shell = await readFile(new URL("../components/shell/ShellOverlays.tsx", import.meta.url), "utf8");
  assert.match(shell, /<RegionSheet /, "셸 동네 고르기 = 2판");
  assert.doesNotMatch(shell, /SIDO_NAMES\.map/, "시·도 16개를 한꺼번에 늘어놓지 않음");
});
