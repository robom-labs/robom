// 글자 맞춤(fitcheck) 기준선 — ⑱-15 로 폭(320·390·430·800·820·1180)과 검사(center·bump)를 늘리며 지금 걸리는 곳을 묶어 둔다.
// check-copy 바닥선과 같은 꼴: 늘면 실패 · 줄기만(--update 는 낮추기만) · 기준선에 없는 칸은 0.
//
// 칸 = 브라우저 × 쪽 묶음(app 의 page 틀 하나, check-copy 와 같은 묶음) × 폭 × 종류.
// 값 = 그 묶음의 한 쪽에서 나온 가장 많은 수(쪽당 상한). 대회·코스 상세처럼 자료로 쪽 수가 바뀌는 묶음도 새 쪽이 상한 안이면 통과하고,
//      대표 쪽만 보는 PR 검사(sample)나 조각(shard)에서도 쪽마다 바로 견줄 수 있다. 한 쪽에서 한 칸만 새로 어긋나도 그 쪽이 상한을 넘어 실패.
// 'error'(쪽이 안 열림)는 기준선에 넣지 않는다(늘 0).
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groupOf, pageTemplates } from "../check-copy.mjs";

export const BASELINE_PATH = fileURLToPath(new URL("../fitcheck-baseline.json", import.meta.url));
export const STRICT_KINDS = new Set(["error"]);
const SITE = fileURLToPath(new URL("../..", import.meta.url));

/** 주소 → 쪽 묶음 이름(/races/[slug]/ 꼴). 404 쪽은 "/404". */
export function routeGrouper(site = SITE) {
  const templates = pageTemplates(site);
  return (route) => groupOf(route === "/404.html" ? "/404" : route, templates);
}

/** fitcheck 보고서 results([{route,width,counts}]) → { [묶음]: { [폭]: { [종류]: 쪽당 가장 많은 수 } } } (0 은 적지 않음) */
export function tally(results, groupOfRoute) {
  const out = {};
  for (const { route, width, counts } of results) {
    for (const [kind, count] of Object.entries(counts ?? {})) {
      if (!count || STRICT_KINDS.has(kind)) continue;
      const group = groupOfRoute(route);
      const cell = ((out[group] ??= {})[width] ??= {});
      cell[kind] = Math.max(cell[kind] ?? 0, count);
    }
  }
  return out;
}

const limitOf = (base, group, width, kind) => (STRICT_KINDS.has(kind) ? 0 : base?.[group]?.[width]?.[kind] ?? 0);

/** 쪽마다 견줌 → { worse: 상한을 넘은 쪽·폭·종류, better: 묶음·폭·종류 가장 많은 수가 상한보다 작은 것(본 쪽 기준) }.
 *  better 는 그 묶음의 모든 쪽을 봤을 때(전체 검사)만 뜻이 있다. */
export function compare(results, base, groupOfRoute) {
  const worse = [];
  for (const { route, width, counts } of results) {
    const group = groupOfRoute(route);
    for (const [kind, count] of Object.entries(counts ?? {})) {
      const limit = limitOf(base, group, width, kind);
      if (count > limit) worse.push({ route, group, width, kind, count, limit, isNew: limit === 0 });
    }
  }
  const now = tally(results, groupOfRoute);
  const better = [];
  for (const [group, widths] of Object.entries(base ?? {})) {
    for (const [width, kinds] of Object.entries(widths)) {
      if (!results.some((result) => String(result.width) === String(width) && groupOfRoute(result.route) === group)) continue;
      for (const [kind, limit] of Object.entries(kinds)) {
        const count = now[group]?.[width]?.[kind] ?? 0;
        if (count < limit) better.push({ group, width: Number(width), kind, count, limit });
      }
    }
  }
  return { worse, better };
}

/** 기준선 낮추기: 칸마다 더 작은 값만(늘리지 못함). 처음(old 없음)은 지금 값 전부. 0 이 된 칸·없어진 묶음은 뺀다(이제 0 강제). */
export function lowered(now, old) {
  if (!old) return sortDeep(now);
  const out = {};
  for (const [group, widths] of Object.entries(old)) {
    for (const [width, kinds] of Object.entries(widths)) {
      for (const [kind, limit] of Object.entries(kinds)) {
        const value = Math.min(limit, now[group]?.[width]?.[kind] ?? 0);
        if (value > 0) ((out[group] ??= {})[width] ??= {})[kind] = value;
      }
    }
  }
  return sortDeep(out);
}

function sortDeep(tree) {
  const out = {};
  for (const group of Object.keys(tree).sort()) {
    out[group] = {};
    for (const width of Object.keys(tree[group]).sort((a, b) => Number(a) - Number(b))) {
      out[group][width] = Object.fromEntries(Object.entries(tree[group][width]).sort(([a], [b]) => a.localeCompare(b)));
    }
  }
  return out;
}

/** 종류별 합(상한의 합 = 묶어 둔 수). center · bump · 그 밖 */
export function totals(tree) {
  const sum = {};
  for (const widths of Object.values(tree ?? {})) for (const kinds of Object.values(widths)) for (const [kind, n] of Object.entries(kinds)) sum[kind] = (sum[kind] ?? 0) + n;
  return Object.fromEntries(Object.entries(sum).sort(([a], [b]) => a.localeCompare(b)));
}

/** data-fit-left(가로 왼쪽 맞춤이 뜻인 칸) 쓰는 곳 수 — app·components 의 .tsx/.ts. 기준선 leftMax(손으로 정한 작은 상한, 늘리려면 PR 에 이유)를 넘지 못함. */
export function countFitLeft(site = SITE) {
  let count = 0;
  const visit = (dir) => {
    let entries;
    try { entries = readdirSync(join(site, dir), { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const rel = join(dir, entry.name);
      if (entry.isDirectory()) visit(rel);
      else if (/\.(tsx|ts|jsx|js)$/.test(entry.name)) count += (readFileSync(join(site, rel), "utf8").match(/data-fit-left\b/g) ?? []).length;
    }
  };
  visit("app"); visit("components");
  return count;
}

export function readBaseline(path = BASELINE_PATH) {
  try { return JSON.parse(readFileSync(path, "utf8")); } catch { return null; }
}

/** 한 묶음 한 줄로 쓴다(바뀐 곳이 diff 에서 잘 보이게). */
export function writeBaseline(data, path = BASELINE_PATH) {
  const lines = ["{"];
  const head = Object.entries(data).filter(([key]) => key !== "browsers");
  for (const [key, value] of head) lines.push(`  ${JSON.stringify(key)}: ${JSON.stringify(value)},`);
  lines.push('  "browsers": {');
  const browsers = Object.entries(data.browsers ?? {});
  browsers.forEach(([browser, tree], bi) => {
    lines.push(`    ${JSON.stringify(browser)}: {`);
    const groups = Object.entries(tree);
    groups.forEach(([group, widths], gi) => lines.push(`      ${JSON.stringify(group)}: ${JSON.stringify(widths)}${gi < groups.length - 1 ? "," : ""}`));
    lines.push(`    }${bi < browsers.length - 1 ? "," : ""}`);
  });
  lines.push("  }", "}");
  writeFileSync(path, `${lines.join("\n")}\n`);
}
