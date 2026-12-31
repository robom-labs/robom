// IGS 초고속 위성 자리표(앞으로 24시간 예측)를 앱이 읽을 작은 파일로 줄여요. 자료: International GNSS Service(IGS), 누구나 쓸 수 있음
// 앱(robom/run/orbits.ts)이 받아 써요. 쓰는 법: node site/scripts/build-orbits.mjs 나갈파일.json
import { gunzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";

const BASE = "https://igs.bkg.bund.de/root_ftp/IGS/products/";
const GPS0 = Date.UTC(1980, 0, 6) / 1000;
const week = (ms) => Math.floor((ms / 1000 - GPS0) / 604800);
const get = async (url) => {
  const r = await fetch(url, { signal: AbortSignal.timeout(30_000), headers: { "User-Agent": "orbit-table-builder" } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return Buffer.from(await r.arrayBuffer());
};

/** SP3 글에서 위성마다 [x, y, z, 시계](m). 때는 GPS 초 */
export function readSp3(text) {
  const rows = {}, times = [];
  for (const l of text.split("\n")) {
    if (l[0] === "*") {
      const [y, mo, d, h, mi, s] = l.slice(1).trim().split(/\s+/).map(Number);
      times.push(Date.UTC(y, mo - 1, d, h, mi, s) / 1000 - GPS0);
    } else if (l[0] === "P" && /^P[GE]\d\d/.test(l)) {
      const id = l.slice(1, 4), v = [l.slice(4, 18), l.slice(18, 32), l.slice(32, 46), l.slice(46, 60)].map(Number);
      const L = (rows[id] ??= []);
      while (L.length < times.length - 1) L.push(null);
      const lost = !v.slice(0, 3).every(Number.isFinite) || v.slice(0, 3).every((q) => q === 0) || !(Math.abs(v[3]) < 999_999);
      L.push(lost ? null : [v[0] * 1000, v[1] * 1000, v[2] * 1000, v[3] * 1e-6 * 299_792_458].map((q) => Math.round(q * 100) / 100));
    }
  }
  return { t0: times[0], step: times[1] - times[0], n: times.length, rows };
}

export async function build(now = Date.now()) {
  const names = [];
  for (const w of [week(now), week(now) - 1]) {
    const html = await get(`${BASE}${w}/`).then(String, () => "");
    names.push(...[...new Set(html.match(/IGS0OPSULT_\d{11}_02D_15M_ORB\.SP3\.gz/g) ?? [])].map((n) => `${w}/${n}`));
    if (names.length) break;
  }
  const last = names.sort().at(-1);
  if (!last) throw new Error("자리표를 못 찾았어요");
  const all = readSp3(gunzipSync(await get(BASE + last)).toString("latin1"));
  // 지난 몫은 덜어요: 지금보다 3시간 앞부터 끝까지
  const from = Math.max(0, Math.floor((now / 1000 - GPS0 - all.t0) / all.step) - 12);
  const rows = Object.fromEntries(Object.entries(all.rows).map(([k, L]) => [k, L.slice(from)]).filter(([, L]) => L.filter(Boolean).length > 20));
  const table = { src: "IGS", file: last.split("/")[1], t0: all.t0 + from * all.step, step: all.step, rows };
  const hours = ((table.t0 + (all.n - from - 1) * table.step) - (now / 1000 - GPS0)) / 3600;
  if (Object.keys(rows).length < 24 || hours < 6) throw new Error(`자리표가 모자라요: 위성 ${Object.keys(rows).length}, 남은 시간 ${hours.toFixed(1)}`);
  return { table, hours };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { table, hours } = await build();
  writeFileSync(process.argv[2], JSON.stringify(table));
  console.log(`${table.file} 위성 ${Object.keys(table.rows).length}개, 앞으로 ${hours.toFixed(1)}시간`);
}
