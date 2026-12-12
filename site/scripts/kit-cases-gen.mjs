// 시험 값 40개(tests/fixtures/kit-cases.json) 다시 만들기: 사전(data/moves/moves.json)이나 lib/kit 이 바뀌면 `node --experimental-strip-types scripts/kit-cases-gen.mjs` (앱도 이 값을 되풀이해요).
import { register } from "node:module";
import { writeFileSync } from "node:fs";
register(new URL("../tests/support/ts-resolve.mjs", import.meta.url), import.meta.url);
const K = await import(new URL("../lib/kit/index.ts", import.meta.url).href);
const { KIT_MOVES: moves } = await import(new URL("../tests/support/kit-data.mjs", import.meta.url).href);
const S = { sn: { floor: false, band: false }, sb: { floor: false, band: true }, fn: { floor: true, band: false }, fb: { floor: true, band: true } };
const cases = [];
const add = (fn, input) => cases.push({ id: `${String(cases.length + 1).padStart(2, "0")}-${fn}`, fn, input });
const rec = (list) => [list.map(([slot, move]) => ({ slot, move }))];
// 준비 12
add("warmup", { date: "2026-12-12", minutes: 5, level: 3, next: "run" });
add("warmup", { date: "2026-12-12", minutes: 5, level: 3, next: "run", reroll: 1 });
add("warmup", { date: "2026-12-13", minutes: 8, level: 4, next: "run" });
add("warmup", { date: "2026-12-14", minutes: 12, level: 5, next: "run", run: "interval" });
add("warmup", { date: "2026-12-15", minutes: 15, level: 6, next: "run", run: "race" });
add("warmup", { date: "2026-12-16", minutes: 5, level: 0, next: "strength" });
add("warmup", { date: "2026-12-16", minutes: 5, level: 7, next: "strength", salt: "b2" });
add("warmup", { date: "2026-12-17", minutes: 3, level: 1, next: "walk" });
add("warmup", { date: "2026-12-18", minutes: 10, level: 4, template: "warmup-cold-10", tempC: 2 });
add("warmup", { date: "2026-12-19", minutes: 6, level: 2, next: "run", tempC: 3 });
add("warmup", { date: "2026-12-20", minutes: 8, level: 8, next: "run", recent: rec([["P", "brisk-walk"], ["A", "ankle-circle"], ["H", "hip-circle"], ["H", "knee-hug"], ["B", "leg-swing-front"], ["F", "squat"], ["T", "torso-twist"]]) });
add("warmup", { date: "2026-12-21", minutes: 20, level: 5, next: "run", reroll: 3 });
// 마무리 10
add("cooldown", { date: "2026-12-12", minutes: 5, level: 3, next: "run" });
add("cooldown", { date: "2026-12-12", minutes: 5, level: 3, next: "run", reroll: 2 });
add("cooldown", { date: "2026-12-13", minutes: 3, level: 0, next: "walk" });
add("cooldown", { date: "2026-12-14", minutes: 10, level: 4, next: "run", run: "interval" });
add("cooldown", { date: "2026-12-15", minutes: 15, level: 6, next: "run", run: "long" });
add("cooldown", { date: "2026-12-16", minutes: 6, level: 2, template: "cooldown-calf-foot-6" });
add("cooldown", { date: "2026-12-17", minutes: 8, level: 5, template: "cooldown-hip-8" });
add("cooldown", { date: "2026-12-18", minutes: 7, level: 4, next: "run" });
add("cooldown", { date: "2026-12-19", minutes: 12, level: 8, next: "run", run: "hill" });
add("cooldown", { date: "2026-12-20", minutes: 5, level: 4, next: "run", recent: rec([["W", "slow-walk"], ["C", "calf-stretch"], ["Q", "quad-stretch"], ["M", "forward-fold"], ["G", "it-band-stretch"]]) });
// 근력 14
add("strength", { date: "2026-12-12", minutes: 10, setup: S.sn, focus: "full", level: 0 });
add("strength", { date: "2026-12-12", minutes: 15, setup: S.sb, focus: "full", level: 4 });
add("strength", { date: "2026-12-12", minutes: 20, setup: S.fn, focus: "full", level: 5 });
add("strength", { date: "2026-12-12", minutes: 30, setup: S.fb, focus: "full", level: 7 });
add("strength", { date: "2026-12-13", minutes: 10, setup: S.fn, focus: "leg", level: 3 }); // 바닥 다리 = 모으기(adduct) 무리까지 앱과 맞춰 봄
add("strength", { date: "2026-12-13", minutes: 10, setup: S.fb, focus: "hip", level: 4 });
add("strength", { date: "2026-12-14", minutes: 10, setup: S.fn, focus: "core", level: 6 });
add("strength", { date: "2026-12-14", minutes: 10, setup: S.sb, focus: "upper", level: 5 });
add("strength", { date: "2026-12-15", minutes: 8, setup: S.sn, focus: "foot", level: 4 });
add("strength", { date: "2026-12-15", minutes: 12, setup: S.fb, focus: "knee", level: 2 });
add("strength", { date: "2026-12-16", minutes: 8, setup: S.fn, focus: "ankle", level: 8 });
add("strength", { date: "2026-12-16", minutes: 15, setup: S.fb, focus: "band", level: 5 });
add("strength", { date: "2026-12-17", minutes: 15, setup: S.sn, focus: "full", level: 4, reroll: 1 });
add("strength", { date: "2026-12-18", minutes: 10, setup: S.fn, focus: "full", level: 4, recent: rec([["leg", "squat"], ["hip", "bridge"], ["core", "plank"], ["calf", "calf-raise"]]) });
// 바꾸기 2 · 쉬운 걸로 2
add("swap", { id: "squat", setup: S.sn, level: 4, kind: "strength", exclude: ["squat", "bridge"] });
add("swap", { id: "calf-stretch", setup: S.fb, level: 3, kind: "cooldown", slot: "C" });
add("easier", { id: "side-leg-raise", setup: S.fn, level: 4, kind: "strength", value: 15 });
add("easier", { id: "single-leg-rdl", setup: S.sn, level: 6, kind: "strength" });

const run = (c) => {
  const i = { moves, ...c.input };
  if (c.fn === "warmup") { const r = K.buildWarmup(i); return { template: r.template, moves: r.items.map((x) => x.move), seconds: r.seconds, suggest: r.suggest }; }
  if (c.fn === "cooldown") { const r = K.buildCooldown(i); return { template: r.template, moves: r.items.map((x) => x.move), seconds: r.seconds }; }
  if (c.fn === "strength") { const r = K.buildStrength(i); return { moves: r.items.map((x) => x.move), seconds: r.seconds }; }
  if (c.fn === "swap") return { moves: K.swapCandidates(c.input.id, i) };
  if (c.fn === "easier") { const r = K.easierOf(c.input.id, i, c.input.value); return r.kind === "move" ? { moves: [r.move] } : { moves: [r.move], half: r.value }; }
};
for (const c of cases) c.expect = run(c);
const doc = {
  note: "lib/kit 시험 값 40개(§64-7 · 64-10 5): 사이트 · 앱이 같은 입력이면 같은 목록. 동작 자료 = data/moves/moves.json 판 2(21-D1 · 133동작) — 사전이 바뀌면 scripts/kit-cases-gen.mjs 로 다시 만들어요. 날짜 · 씨앗 · 최근 기록 · [↻] 수는 input 에 다 들어 있어요.",
  moves: "data/moves/moves.json",
  cases,
};
writeFileSync(new URL("../tests/fixtures/kit-cases.json", import.meta.url), JSON.stringify(doc, null, 1) + "\n");
console.log(cases.length);
for (const c of cases) console.log(c.id, JSON.stringify(c.expect));
