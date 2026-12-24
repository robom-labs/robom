// 대기질 측정소 이름 → 좌표 표(data/air-stations.json)를 만든다. 열쇠 없이, 측정소가 바뀌었을 때만 손으로 돌린다.
//   node --experimental-strip-types scripts/build-air-stations.mjs [저장해 둔 측정소 정보 쪽.html]
// 이름과 주소는 에어코리아 "측정소 정보" 쪽(도시대기 측정소 전체), 좌표는 그 주소의 동을 우리 동 자료(public/geo/dongs-v1.json)에서 찾은 가운데 점이다.
// 동을 못 찾은 측정소는 넣지 않는다(짐작한 자리로 가까운 측정소를 고르면 안 된다).
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { REGIONS } from "../data/regions.ts";
import { sidoOf } from "../lib/weather/air.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const PAGE = "https://www.airkorea.or.kr/web/stationInfo?pMENU_NO=93";
const html = process.argv[2] ? readFileSync(process.argv[2], "utf8") : await (await fetch(PAGE, { signal: AbortSignal.timeout(60_000) })).text();
const clean = (s) => s.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const stations = [...html.matchAll(/<li id="liMapAddr\d+">([\s\S]*?)<\/li>/g)].map(([, li]) => ({
  name: clean(li.match(/class="cen">([\s\S]*?)<\/span>/)?.[1] ?? ""),
  address: clean(li.match(/<\/span><\/div>\s*<div>([\s\S]*?)<button/)?.[1] ?? ""),
})).filter((s) => s.name && s.address);
if (stations.length < 400) throw new Error(`측정소가 ${stations.length}곳뿐 — 쪽 모양이 바뀌었는지 보기`);

const geo = JSON.parse(readFileSync(resolve(root, "public/geo/dongs-v1.json"), "utf8"));
const cities = geo.sgg.map(([key, name], i) => ({ key, name, sido: key.split(" ")[0], dongs: geo.d.filter((d) => d[2] === i) }));
const bare = (s) => s.replace(/제?\d+(?=동$)/, "");
const names = (d) => [d[1], ...(d[5] ?? [])];
const mid = (dongs) => [dongs.reduce((n, d) => n + d[3], 0) / dongs.length, dongs.reduce((n, d) => n + d[4], 0) / dongs.length];
const km = ([a, b], d) => Math.hypot((d[3] - a) * 111, (d[4] - b) * 88);

/** 측정소 하나의 자리. 못 찾으면 null. */
function locate({ name, address }) {
  const sido = sidoOf(address.split(" ")[0]);
  const rest = address.slice(address.indexOf(" ") + 1);
  const inSido = cities.filter((c) => c.sido === sido);
  let at = inSido.filter((c) => rest.startsWith(`${c.name} `));
  if (!at.length) at = inSido.filter((c) => rest.startsWith(`${c.name.split(" ")[0]} `));
  if (!at.length && sido === "세종") at = inSido;
  const dongs = at.flatMap((c) => c.dongs);
  const words = [name.replace(/\(.*?\)/g, "").trim(), ...(address.replace(/(행정복지센터|주민센터|주민자치센터|사무소|복지센터)/g, " ").match(/[가-힣0-9]+(?:읍|면|동)(?![가-힣])/g) ?? [])];
  for (const word of words) {
    for (const same of [(d) => names(d).includes(word), (d) => names(d).some((n) => bare(n) === bare(word)), (d) => ["동", "읍", "면"].some((t) => d[1] === word + t), (d) => word.endsWith("면") && d[1] === `${word.slice(0, -1)}읍`]) { // 마지막은 읍이 된 면
      const hit = dongs.filter(same);
      if (!hit.length) continue;
      const center = mid(hit);
      return hit.every((d) => km(center, d) <= 4) ? center : null;
    }
  }
  if (at.length !== 1) return null;
  // 시청 · 시의회에 있는 곳은 시청 자리(data/regions.ts)
  if (/시청(?![로길])|시의회/.test(address.replace(/시청\d*[로길]/g, ""))) { const r = REGIONS.find((x) => x.key === at[0].key); if (r) return [r.lat, r.lng]; }
  // 작은 구 · 시(동 다섯 가운데 넷이 가운데에서 4km 안)는 가운데 점
  const center = mid(dongs), far = dongs.map((d) => km(center, d)).sort((a, b) => a - b);
  return far[Math.floor(far.length * 0.8)] <= 4 ? center : null;
}

const rows = [], missed = [];
for (const s of stations) {
  const at = locate(s);
  if (at) rows.push([s.name, sidoOf(s.address.split(" ")[0]), Number(at[0].toFixed(3)), Number(at[1].toFixed(3))]); else missed.push(s.name);
}
rows.sort((a, b) => a[0].localeCompare(b[0], "ko"));
if (new Set(rows.map((r) => r[0])).size !== rows.length) throw new Error("같은 이름의 측정소가 둘 — 시·도로 나눠야 함");
writeFileSync(resolve(root, "data/air-stations.json"), `{"v":1,"source":${JSON.stringify(`에어코리아 측정소 정보(${PAGE}) · 좌표는 public/geo/dongs-v1.json 의 동 가운데`)},"fields":["측정소","시·도","위도","경도"],"s":[\n${rows.map((r) => JSON.stringify(r)).join(",\n")}\n]}\n`);
console.log(`측정소 ${stations.length}곳 중 ${rows.length}곳 자리 정함, 뺀 ${missed.length}곳: ${missed.join(", ")}`);
const reach = REGIONS.map((r) => [r.key, Math.min(...rows.map((s) => Math.hypot((s[2] - r.lat) * 111, (s[3] - r.lng) * 88)))]).sort((a, b) => b[1] - a[1]);
console.log(`가장 가까운 측정소: 5km 안 ${reach.filter((r) => r[1] <= 5).length} · 20km 밖 ${reach.filter((r) => r[1] > 20).length} / 동네 ${reach.length} · 먼 곳 ${reach.slice(0, 6).map(([k, d]) => `${k} ${d.toFixed(1)}km`).join(", ")}`);
