// 모임의 지역 고르기(551): 지도 칸 이름(수원시장안구, 인천 서구)으로 골라도 그 지역의 정모와 톡방이 나온다
//   node --experimental-strip-types --test tests/area-names-551.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { REGIONS } from "../data/regions.ts";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8"), live = read("../ui-src/b-live.ts"), rg = read("../ui/js/rg207.js"), meet = read("../ui/js/mt207.js");

const now = new Function(`${/const INCHEON_NOW[^\n]*\n/.exec(live)[0].replace(/: Record<[^=]*>/, "")}${/const nowNames[^\n]*\n/.exec(live)[0].replace("(name: string): string[]", "(name)")}return nowNames;`)();
const [RN7, GN] = new Function(`${/const IC7[^\n]*\n/.exec(rg)[0]}${/const GN =[^\n]*?"\$1 \$2"\)/.exec(rg)[0]};return [RN7, GN];`)();
const KEYS = ["수원시장안구", "성남시분당구", "안양시동안구", "안산시단원구", "고양시일산동구", "용인시수지구", "화성시동탄구", "부천시원미구"].map((x) => "경기 " + x).concat("충북 청주시흥덕구", "충남 천안시서북구", "경북 포항시북구", "경남 창원시마산합포구", "전북 전주시완산구", "인천 중구", "인천 동구", "인천 서구", "서울 송파구", "대구 중구", "경기 시흥시");

test("지도 칸 이름마다 지금 있는 지역으로 이어진다", () => {
  const has = new Set(REGIONS.map((r) => `${r.sido} ${r.city}`));
  for (const key of KEYS) {
    const names = now(key);
    assert.ok(names.length && names.every((n) => has.has(n)), `${key} → ${names}`);
    for (const n of names) assert.ok(RN7(key).some((x) => n.startsWith(x)), `${key} 화면 거르기 → ${n}`);
  }
  assert.ok(!RN7("경기 수원시장안구").some((x) => "경기 성남시".startsWith(x)));
});

test("보이는 이름: 시와 구를 띄우고, 인천은 지금 이름", () => {
  assert.equal(GN("경기 수원시장안구"), "수원시 장안구");
  assert.equal(GN("서울 송파구"), "송파구");
  assert.equal(GN("경기 시흥시"), "시흥시");
  assert.equal(GN("인천 서구"), "서해구, 검단구");
});

test("날짜 단추의 이름: 주말과 오늘은 낱말로", () => {
  assert.match(meet, /DT\[dt\] \|\| \(N5\.ph\(\) \?/);
});
