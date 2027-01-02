// 읽는 쪽이 사실만 말하는지(말씀 546). 다른 AI 의 평가에서 짚은 것을 직접 확인해 고친 것이 되살아나지 않게.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const src = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const json = (path) => JSON.parse(src(path));

test("길이를 모르는 길(한 바퀴도 구간도 아님)은 길이를 안 적는다", () => {
  const code = src("data/places-courses.ts");
  assert.match(code, /const isOpen = \(id: string, loop: boolean\) => !loop && !\/구간\|~\/\.test/);
  const names = new Map(json("data/places.json").places.map((p) => [p.id, p.name]));
  const open = Object.entries(json("data/places-courses.json").courses).filter(([id, c]) => !c.loop && !/구간|~/.test(names.get(id) ?? "")).map(([id]) => id);
  for (const id of ["yeouido-hangang", "ttukseom-hangang", "anyangcheon", "hongjecheon", "jungnangcheon"]) assert.ok(open.includes(id), id);
  for (const file of ["data/place-summary.ts", "app/places/card-types.ts", "data/course-credits.ts", "components/seo/PlaceGroup.tsx", "app/places/[sido]/[id]/page.tsx", "app/places/[sido]/[id]/PlaceKey.tsx", "app/places/PlacesV3.tsx"]) assert.match(src(file), /\.open\b/, file);
});

test("코스 첫 화면의 지역 숫자는 「전국」과 같은 것을 센다", () => {
  const code = src("app/places/PlacesBrowser.tsx"), from = code.indexOf("const perSido = useMemo"), body = code.slice(from, code.indexOf("}, [pool]);", from));
  assert.ok(from > 0 && body.length < 400);
  assert.doesNotMatch(body, /indexCount|dataPool/);
});

test("예시 러너는 로그인이 켜진 빌드에서 서버가 만든 쪽에 안 나온다", () => {
  const gate = src("components/auth/MemberGate.tsx");
  assert.ok(gate.indexOf('if (AUTH_CONFIGURED && rule.guest === "login")') < gate.indexOf('className="mb-preview"'));
  assert.doesNotMatch(gate, /로그인 없이도/);
});

test("1월 5일부터 로그인해야 이어서 보므로 「가입 없이 무료」라고 하지 않는다", () => {
  for (const file of ["app/tools/page.tsx", "app/dict/page.tsx", "components/tools/ToolPage.tsx", "components/tools/EngineToolPage.tsx"]) assert.doesNotMatch(src(file), /가입 없이/, file);
});
