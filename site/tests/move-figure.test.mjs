// 동작 그림(⑰ · ⑱-17) 시험 — components/moves/figure/{body,draw,poses}.ts.
// 사전 133동작 빠짐 0(㉑ 21-F1 이 새 73을 채움) · 이상한 자세 0(무릎 · 팔꿈치 반대로 꺾임 · 바닥 아래로 뚫림 · 몸 마디 길이 바뀜) · 컷끼리 같은 틀.
// 발 확대 그림(발 아치 세우기 · 발가락 따로 들기) · 브리지 어깨 · 위팔이 매트에 · 클램쉘 옆으로 누움 · 밴드 = 코랄 · need 없으면 벽 · 기둥 · 의자 0.
//   node --experimental-strip-types --test tests/move-figure.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const B = await import("../components/moves/figure/body.ts");
const D = await import("../components/moves/figure/draw.ts");
const { FIGURES } = await import("../components/moves/figure/poses.ts");
const doc = JSON.parse(await readFile(new URL("../data/moves/moves.json", import.meta.url), "utf8"));
const MOVES = doc.moves;
const ENTRIES = Object.entries(FIGURES);

/** 닿는다고 적은 곳이 바닥에서 떨어져도 되는 거리(cm, 그림에서 약 2.5px). */
const TOUCH_GAP = 2.5;
/** 바닥 아래로 들어가도 되는 깊이(계산 오차). */
const BELOW = 0.05;
/** 칸 채움(몸 + 소품의 긴 쪽 / 칸). */
const FILL = [0.7, 0.8];
/** 컷끼리 가장 많이 움직인 관절(px, 240 칸 기준): 화살표 없이 · 화살표 있을 때. */
const MOVE_MIN = [20, 8];
/** 무릎 · 팔꿈치가 접히는 범위(도): 0 미만 = 반대로 꺾임. 무릎 꿇고 엉덩이를 발에 얹는 자세(아기 자세)까지 165. */
const BEND = [0, 165];

/** 컷 + 컷 사이(¼ · ½ · ¾) 자세 전부. */
function everyPose(spec) {
  const out = spec.cuts.map((cut, i) => ({ name: `컷${i + 1}`, full: B.fillPose(cut), cut }));
  const n = spec.cuts.length;
  for (let i = 0; i < n; i++) for (const q of [0.25, 0.5, 0.75]) out.push({ name: `컷${i + 1}→${((i + 1) % n) + 1} ${q}`, full: D.tweenPose(spec, i + q).full });
  return out;
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// ㉑ 21-F1: 사전 133동작(옛 60 + 새 70 + 옛 근력에서 옮긴 3) 모두 그림이 있다. 하나라도 빠지거나 사전에 없는 그림이 생기면 실패.
test("사전 133동작 모두 그림이 있고 남는 그림도 없다(id 로 묶음) · 그림 없는 동작 0", () => {
  assert.equal(MOVES.length, 133);
  const ids = MOVES.map((move) => move.id);
  const missing = ids.filter((id) => !Object.hasOwn(FIGURES, id));
  const extra = Object.keys(FIGURES).filter((id) => !ids.includes(id));
  assert.equal(Object.keys(FIGURES).length, 133);
  assert.equal(missing.length, 0, `그림 없는 동작 ${missing.length}개: ${missing.join(", ")}`);
  assert.deepEqual(extra, [], `사전에 없는 그림: ${extra.join(", ")}`);
});

test("발 확대 그림은 발 아치 세우기 · 발가락 따로 들기 둘뿐 · 컷마다 발 자세 하나", () => {
  const foot = ENTRIES.filter(([, spec]) => spec.foot).map(([id]) => id).sort();
  assert.deepEqual(foot, ["short-foot", "toe-yoga"]);
  for (const id of foot) {
    const spec = FIGURES[id];
    assert.equal(spec.foot.length, spec.cuts.length, id);
    const { frame, cuts } = D.drawFigure(spec);
    // 발 확대 = 발끝 · 아치 · 엄지 점이 있고, 어느 컷이든 발가락 · 발바닥이 바닥선 위
    for (const d of cuts) {
      for (const k of ["heel", "arch", "ball", "big", "toe2", "toe5"]) assert.ok(d.points[k], `${id} ${k}`);
      for (const k of ["heel", "ball", "big", "toe2", "toe3", "toe4", "toe5"]) assert.ok(d.points[k][1] <= frame.floorY + 0.5, `${id} ${k} 바닥 아래`);
    }
  }
});

// 짚기는 "짚어도 됨"(aid) 아이콘으로만 보여 준다: need 가 비어 있는 동작의 그림에는 벽 · 기둥(문틀) · 의자(벤치) · 발판 같은 놓인 소품이 0.
// 가져 다니는 도구(밴드 · 덤벨 · 폼롤러)는 소품이 아니라 gear 라서 따로 셈.
test("need 가 없는 동작의 그림에는 벽 · 기둥 · 의자 · 발판 소품이 0(짚기는 아이콘으로만)", () => {
  const PLACED = ["wall", "post", "bench", "box"];
  assert.ok(MOVES.some((m) => !m.need) && MOVES.some((m) => m.need), "need 있는 동작 · 없는 동작이 모두 있어야 함");
  const bad = MOVES.filter((m) => !m.need).flatMap((m) =>
    (FIGURES[m.id].props ?? []).filter((p) => !["band", "dumbbell", "roller"].includes(p.kind)).map((p) => `${m.id}: ${p.kind}`));
  // 알려진 소품 말고 다른 소품이 생겨도 여기서 걸리도록 PLACED 밖의 것도 모두 셈
  assert.deepEqual(bad, [], `need 없는데 그린 소품: ${bad.join(", ")}`);
  for (const m of MOVES) for (const p of FIGURES[m.id].props ?? []) assert.ok(PLACED.includes(p.kind) || ["band", "dumbbell", "roller"].includes(p.kind), `${m.id} 모르는 소품 ${p.kind}`);
});

test("천천히 걷기는 빠르게 걷기 그림을 같이 쓴다", () => {
  assert.equal(FIGURES["slow-walk"], FIGURES["brisk-walk"]);
});

// 코드 그림은 사진의 자세 뼈대이기도 하다: 눕는 브리지 꼴은 어깨(등 위) · 위팔(팔꿈치) · 손이 매트에 닿고 엉덩이만 든다.
test("브리지 꼴 동작: 모든 컷에서 등 위 · 팔꿈치 · 손이 매트에 닿는다(어깨 · 팔이 뜨지 않음)", () => {
  const bad = [];
  for (const id of ["bridge", "single-leg-bridge", "bridge-march", "band-bridge", "hamstring-walkout"]) {
    FIGURES[id].cuts.forEach((cut, i) => {
      for (const t of ["back", "elbowR"]) if (!(cut.touch ?? []).includes(t)) bad.push(`${id} 컷${i + 1} ${t} 없음`);
      const h = D.contactHeights(D.placeFull(B.fillPose(cut), FIGURES[id].props ?? []));
      for (const t of ["back", "elbowR", "handR"]) if (Math.abs(h[t]) > TOUCH_GAP) bad.push(`${id} 컷${i + 1} ${t} ${h[t].toFixed(1)}cm 뜸`);
    });
    // 2컷(위) = 엉덩이가 매트에서 뜸
    const top = D.contactHeights(D.placeFull(B.fillPose(FIGURES[id].cuts[1]), FIGURES[id].props ?? []));
    if (top.seat < 15) bad.push(`${id} 2컷 엉덩이 ${top.seat.toFixed(1)}cm`);
  }
  assert.deepEqual(bad, []);
});

test("클램쉘 · 옆으로 누운 동작: 몸을 옆으로 굴려 눕고 옆구리 · 아래 어깨가 매트에", () => {
  const bad = [];
  for (const id of ["clamshell", "side-leg-raise", "side-lying-adductor"]) {
    FIGURES[id].cuts.forEach((cut, i) => {
      if (Math.abs(Math.abs(cut.roll ?? 0) - 90) > 1e-9) bad.push(`${id} 컷${i + 1} 옆으로 안 누움(roll ${cut.roll})`);
      for (const t of ["side", "shoulderL"]) if (!(cut.touch ?? []).includes(t)) bad.push(`${id} 컷${i + 1} ${t} 없음`);
    });
  }
  assert.deepEqual(bad, []);
});

test("밴드 동작은 그림에 밴드가 있고 밴드 색은 코랄 토큰(사진의 고리 밴드와 같음)", async () => {
  const noBand = MOVES.filter((m) => m.gear === "band" && !(FIGURES[m.id].props ?? []).some((p) => p.kind === "band")).map((m) => m.id);
  assert.deepEqual(noBand, []);
  const css = await readFile(new URL("../components/moves/move-figure.css", import.meta.url), "utf8");
  assert.match(css, /--mf-band:\s*var\(--coral[a-z-]*\);/);
  assert.doesNotMatch(css, /--mf-band:[^;]*green/);
  assert.equal(D.PAINT.band, "var(--mf-band)");
});

test("동작마다 핵심 자세 2~3컷", () => {
  for (const [id, spec] of ENTRIES) assert.ok(spec.cuts.length >= 2 && spec.cuts.length <= 3, `${id}: 컷 ${spec.cuts.length}개`);
});

test("무릎 · 팔꿈치가 반대로 꺾인 곳 0(컷과 컷 사이 모두)", () => {
  const bad = [];
  for (const [id, spec] of ENTRIES) {
    for (const { name, full } of everyPose(spec)) {
      const a = B.anglesOf(full);
      for (const [joint, pair] of [["무릎", a.knee], ["팔꿈치", a.elbow]]) {
        pair.forEach((v, j) => { if (v < BEND[0] - 1e-9 || v > BEND[1] + 1e-9) bad.push(`${id} ${name} ${joint}${"RL"[j]} ${v.toFixed(1)}°`); });
      }
      // 모양으로도: 무릎은 엉덩이 → 발목 줄보다 앞(몸 앞쪽)으로만 나온다
      const rig = B.pose3d(full);
      for (const s of ["R", "L"]) {
        const P = rig.frames["T" + s];
        const hip = rig.joints["hip" + s], knee = rig.joints["knee" + s], ankle = rig.joints["ankle" + s];
        const fwd = [P[0], P[3], P[6]]; // 넓적다리 틀의 앞(x) 방향
        const mid = [(hip[0] + ankle[0]) / 2, (hip[1] + ankle[1]) / 2, (hip[2] + ankle[2]) / 2];
        const out = (knee[0] - mid[0]) * fwd[0] + (knee[1] - mid[1]) * fwd[1] + (knee[2] - mid[2]) * fwd[2];
        if (out < -1e-6) bad.push(`${id} ${name} 무릎${s} 뒤로 ${out.toFixed(2)}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test("바닥 아래로 뚫린 곳 0 · 닿는다고 적은 곳은 바닥에 닿음", () => {
  const bad = [];
  for (const [id, spec] of ENTRIES) {
    for (const { name, full, cut } of everyPose(spec)) {
      const posed = D.placeFull(full, spec.props ?? []);
      // 몸 겉 점 · 폼롤러 · 상자 · 의자 밑이 모두 바닥(0) 위
      const props = posed.props.flatMap((p) => (p.kind === "roller" ? [p.center[1] - p.r] : []));
      const low = Math.min(...posed.lows.map((p) => p[1]), ...props) - posed.lift;
      if (low < -BELOW) bad.push(`${id} ${name} 바닥 아래 ${low.toFixed(2)}`);
      // 폼롤러는 바닥에 닿고(뜨지 않음) 굵기는 지름 15~22
      for (const r of posed.props.filter((p) => p.kind === "roller")) {
        const gap = r.center[1] - r.r - posed.lift;
        if (Math.abs(gap) > BELOW) bad.push(`${id} ${name} 폼롤러 뜸 ${gap.toFixed(2)}`);
        if (r.r < 7.5 - 1e-9 || r.r > 11 + 1e-9) bad.push(`${id} ${name} 폼롤러 굵기 ${r.r.toFixed(1)}`);
      }
      if (!cut) continue;
      const h = D.contactHeights(posed);
      for (const t of cut.touch ?? []) {
        if (!(t in h)) bad.push(`${id} ${name} 모르는 닿는 곳 ${t}`);
        else if (Math.abs(h[t]) > TOUCH_GAP) bad.push(`${id} ${name} ${t} ${h[t].toFixed(1)}cm 뜸`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test("몸 마디 길이는 어느 자세에서나 같다", () => {
  const want = { thigh: B.SEG.thigh, shin: B.SEG.shin, upperArm: B.SEG.upperArm, forearm: B.SEG.forearm, hand: B.SEG.hand, lumbar: B.SEG.lumbar, thorax: B.SEG.thorax };
  const bad = [];
  for (const [id, spec] of ENTRIES) {
    for (const { name, full } of everyPose(spec)) {
      const j = B.pose3d(full).joints;
      const got = { lumbar: dist(j.pelvis, j.waist), thorax: dist(j.waist, j.neck) };
      for (const s of ["R", "L"]) {
        Object.assign(got, {
          ["thigh" + s]: dist(j["hip" + s], j["knee" + s]), ["shin" + s]: dist(j["knee" + s], j["ankle" + s]),
          ["upperArm" + s]: dist(j["shoulder" + s], j["elbow" + s]), ["forearm" + s]: dist(j["elbow" + s], j["wrist" + s]), ["hand" + s]: dist(j["wrist" + s], j["hand" + s]),
        });
      }
      for (const [k, v] of Object.entries(got)) {
        const base = want[k.replace(/[RL]$/, "")];
        if (Math.abs(v - base) > 1e-6) bad.push(`${id} ${name} ${k} ${v.toFixed(3)} ≠ ${base}`);
      }
      // 양쪽 엉덩이 · 어깨 너비도 그대로
      if (Math.abs(dist(j.hipR, j.hipL) - 2 * B.SEG.hipHalf) > 1e-6) bad.push(`${id} ${name} 골반 너비`);
      if (Math.abs(dist(j.shoulderR, j.shoulderL) - 2 * B.SEG.shoulderHalf) > 1e-6) bad.push(`${id} ${name} 어깨 너비`);
    }
  }
  assert.deepEqual(bad, []);
});

test("컷끼리 같은 틀(크기 · 배율 · 바닥 높이)이고 그림이 틀 밖으로 나가지 않는다(컷 사이 포함)", () => {
  const bad = [];
  for (const [id, spec] of ENTRIES) {
    const { frame, cuts } = D.drawFigure(spec);
    assert.equal(cuts.length, spec.cuts.length);
    assert.equal(frame.size, D.VIEW, id);
    assert.ok(frame.scale > 0.5 && frame.scale <= 2, `${id} 배율 ${frame.scale}`);
    const drawn = [...cuts, ...[0.5, 1.5, 2.5].slice(0, spec.cuts.length).map((t) => D.drawTween(spec, t, frame))];
    drawn.forEach((d, i) => {
      if (d.floorY !== frame.floorY) bad.push(`${id} ${i} 바닥 높이 ${d.floorY}`);
      for (const b of [d.box, d.marks].filter(Boolean)) {
        const { x0, x1, y0, y1 } = b;
        if (x0 < 0 || y0 < 0 || x1 > frame.size || y1 > frame.size) bad.push(`${id} ${i} 틀 밖 ${[x0, y0, x1, y1].map((v) => v.toFixed(1)).join(",")}`);
      }
      const { y1 } = d.box;
      if (y1 > frame.floorY + 1.5) bad.push(`${id} ${i} 바닥선 아래 ${y1.toFixed(1)}`);
      if (d.shapes.length < 10 || d.shapes.some((s) => !s.d)) bad.push(`${id} ${i} 빈 모양`);
    });
  }
  assert.deepEqual(bad, []);
});

test("칸 채움 70~80%: 몸 + 소품(모든 컷 · 컷 사이)의 긴 쪽이 칸의 70~80%", () => {
  const bad = [];
  for (const [id, spec] of ENTRIES) {
    const { frame, cuts } = D.drawFigure(spec);
    const tw = [0.25, 0.5, 0.75, 1.25, 1.5, 1.75, 2.25, 2.5, 2.75].filter((t) => t < spec.cuts.length).map((t) => D.drawTween(spec, t, frame));
    const all = [...cuts, ...tw].map((d) => d.box);
    const w = Math.max(...all.map((b) => b.x1)) - Math.min(...all.map((b) => b.x0));
    const h = Math.max(...all.map((b) => b.y1)) - Math.min(...all.map((b) => b.y0));
    const fill = Math.max(w, h) / frame.size;
    if (fill < FILL[0] || fill > FILL[1]) bad.push(`${id} ${(fill * 100).toFixed(0)}%`);
  }
  assert.deepEqual(bad, []);
});

test("컷끼리 차이가 눈에 보인다: 이웃 컷에서 가장 많이 움직인 관절이 칸의 1/12(20px) 이상, 움직임이 작은 동작은 화살표 + 8px 이상", () => {
  const bad = [];
  for (const [id, spec] of ENTRIES) {
    const { frame, cuts } = D.drawFigure(spec);
    const pairs = cuts.length === 2 ? [[0, 1]] : cuts.map((_, i) => [i, (i + 1) % cuts.length]);
    for (const [i, j] of pairs) {
      const a = cuts[i].points, b = cuts[j].points;
      const moved = Math.max(...Object.keys(a).map((k) => Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1])));
      const marked = (spec.marks ?? []).some((m) => (m.cuts ?? [0]).includes(i) || (m.cuts ?? [0]).includes(j));
      const need = marked ? MOVE_MIN[1] : MOVE_MIN[0];
      if (moved < (need * frame.size) / 240) bad.push(`${id} 컷${i + 1}→${j + 1} ${moved.toFixed(1)}px${marked ? "(화살표)" : ""}`);
    }
  }
  assert.deepEqual(bad, []);
});

test("색은 토큰(CSS 변수)만", () => {
  for (const [paint, value] of Object.entries(D.PAINT)) {
    assert.doesNotMatch(value, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i, paint);
    assert.match(value, /var\(--[a-z0-9-]+\)/, paint);
  }
});
