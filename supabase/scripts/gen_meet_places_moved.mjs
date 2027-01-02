// 자리를 바로잡은 정모 장소를 서버 표에 맞추는 SQL 만들기: 앞 씨앗 파일의 자리와 site/data/places.json 의 지금 자리를 견줘 다른 곳만.
// 쓰는 법(저장소 맨 위에서): node supabase/scripts/gen_meet_places_moved.mjs <새 migration 파일 이름>
// 이미 적용된 파일은 고치지 않고 새 파일을 만든다. 서버의 자리가 씨앗 그대로인 줄만 고친다(관리자가 손댄 줄은 그대로).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), name = process.argv[2] ?? "";
if (!/^\d{14}_[a-z0-9_]+\.sql$/.test(name)) throw new Error("새 migration 파일 이름(14자리 시각_이름.sql)");
const dir = path.join(here, "../migrations/"), { places, asOf } = JSON.parse(fs.readFileSync(path.join(here, "../../site/data/places.json"), "utf8"));
const at = new Map(); // 지금 서버의 자리: 먼저 넣은 씨앗이 남고(do nothing), 뒤의 옮김 파일이 고친다
for (const file of fs.readdirSync(dir).filter((f) => /meet_places/.test(f) && f < name).sort()) {
  const text = fs.readFileSync(path.join(dir, file), "utf8");
  for (const m of text.matchAll(/^ {2}\('robom', '([^']+)', '(?:[^']|'')*', '[a-z]+', ([\d.]+), ([\d.]+), /gm)) if (!at.has(m[1])) at.set(m[1], [+m[2], +m[3]]);
  for (const m of text.matchAll(/^ {4}\('([^']+)', ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)\)/gm)) at.set(m[1], [+m[4], +m[5]]);
}
const rows = places.flatMap((p) => { const o = at.get(p.id); return o && (o[0] !== p.lat || o[1] !== p.lng) ? [[p.id, ...o, p.lat, p.lng]] : []; });
const gone = places.filter((p) => !at.has(p.id)).map((p) => p.id);
if (gone.length) throw new Error(`씨앗에 없는 장소(gen_meet_places_seed.mjs --add-only 로 먼저): ${gone.join(", ")}`);
const sql = (from, to, tail) => `begin;
update public.meet_places mp set lat = m.lat, lon = m.lon, updated_at = now()
  from (values
${rows.map((r) => `    ('${r[0]}', ${r[from]}, ${r[from + 1]}, ${r[to]}, ${r[to + 1]})`).join(",\n")}
  ) as m(ref, was_lat, was_lon, lat, lon)
  where mp.source = 'robom' and mp.source_ref = m.ref and abs(mp.lat - m.was_lat) < 1e-6 and abs(mp.lon - m.was_lon) < 1e-6;
commit;
`;
const down = name.replace(/\.sql$/, "_down.sql");
fs.writeFileSync(path.join(dir, name), `-- 정모 장소 ${rows.length}곳의 자리를 사이트 자료와 맞춤. 줄을 더하거나 지우지 않음.
-- 만든 곳: gen_meet_places_moved.mjs ← site/data/places.json (asOf ${asOf ?? "?"}). 손으로 고치지 말고 다시 만들기.
-- 왜: 핀이 호수 물 위나 다른 건물, 이름의 공원 밖에 있던 곳을 바로잡음. 앞 씨앗은 있는 줄을 그대로 두어서(on conflict do nothing) 서버에는 옛 자리가 남음.
-- 자리가 씨앗 그대로인 줄만 고침. 이 장소로 이미 연 정모는 장소 번호로 이어져 있어 새 자리로 보임(알림은 안 감).
-- 되돌리기: supabase/rollback/${down}
${sql(1, 3)}`);
fs.writeFileSync(path.join(here, "../rollback/", down), `-- 되돌리기: ${name}. 이 파일이 옮긴 ${rows.length}곳을 앞 자리로.\n${sql(3, 1)}`);
console.log(`${rows.length}곳 → ${name}, ${down}`);
