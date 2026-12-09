// 사이트 data/places.json → 정모 장소 씨앗 SQL(20261207100500_v24_meet_places_seed.sql) 만들기.
// 쓰는 법(저장소 맨 위에서): node supabase/scripts/gen_meet_places_seed.mjs [places.json 경로]
//   기본 경로: site/data/places.json
// 장소가 늘거나 바뀌면 다시 돌려서 파일을 새로 만들고, 같은 순서(migration 다음)로 다시 적용(같은 id 는 고쳐 씀).
// 지역 코드는 v24_web_signup 의 regions 줄과 맞춰 봄(없는 동네는 region_code null, 시·도만 남김).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = process.argv[2] ?? path.join(here, '../../site/data/places.json');
const out = path.join(here, '../migrations/20261207100500_v24_meet_places_seed.sql');

// meet_place_categories.site_kinds 와 같은 짝(migration 14 구획)
const KIND = { 강변: 'riverside', 공원: 'park', 호수: 'lake', 운동장: 'track', 둘레길: 'trail', 숲길: 'trail', 언덕: 'hill', 해변: 'beach', 실내: 'indoor' };

const data = JSON.parse(fs.readFileSync(src, 'utf8'));
const places = data.places ?? data;
const signup = fs.readFileSync(path.join(here, '../migrations/20261207090000_v24_web_signup.sql'), 'utf8');
const regionCodes = new Set([...signup.matchAll(/^ {2}\('([^']+)', '([^']+)', '([^']+)'/gm)].map((m) => m[1]));

const q = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const problems = [];
const seen = new Set();
const rows = [];
for (const p of places) {
  const category = KIND[p.kind];
  if (!category) { problems.push(`${p.id}: 모르는 kind ${p.kind}`); continue; }
  if (!/^[a-z0-9][a-z0-9-]{0,119}$/.test(p.id) || seen.has(p.id)) { problems.push(`${p.id}: id 꼴·중복`); continue; }
  if (!(p.lat >= 33 && p.lat <= 39 && p.lng >= 124 && p.lng <= 132)) { problems.push(`${p.id}: 좌표 범위 밖`); continue; }
  const name = String(p.name).trim();
  if ([...name].length < 2 || [...name].length > 60) { problems.push(`${p.id}: 이름 길이`); continue; }
  seen.add(p.id);
  const code = `${p.sido} ${p.city}`;
  if (!regionCodes.has(code)) problems.push(`${p.id}: 지역 코드 없음(${code}) → null`);
  rows.push(`  ('robom', ${q(p.id)}, ${q(name)}, '${category}', ${p.lat}, ${p.lng}, ${q(p.sido)}, ${regionCodes.has(code) ? q(code) : 'null'}, 'site_data')`);
}
if (problems.some((x) => !x.includes('→ null'))) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const sql = `-- =====================================================================================
-- v24_meet_places_seed — 정모 장소 씨앗(로봄 "좋은 장소" ${rows.length}곳). **초안, 아직 어디에도 적용 안 함.**
-- 만든 곳: gen_meet_places_seed.mjs ← ${src} (asOf ${data.asOf ?? '?'}). 손으로 고치지 말고 다시 만들기.
-- 순서: 20261207100000_v24_meet_safety.sql 다음. 같은 장소 id 는 이름·종류·좌표만 고쳐 씀(관리자가 숨긴 status 는 그대로).
-- 결정(MASTER_PLAN §16-2): 정모 장소는 이 목록 + 관리자가 승인한 "장소 추가 요청"에서만. 네이버 장소 검색 없음.
-- 되돌리기: delete from public.meet_places where source = 'robom' and verified_by = 'site_data'
--          and not exists (select 1 from public.meetups m where m.meet_place_id = meet_places.id);
-- =====================================================================================
begin;
insert into public.meet_places(source, source_ref, name, category, lat, lon, sido, region_code, verified_by) values
${rows.join(',\n')}
on conflict (source, source_ref) do update set name = excluded.name, category = excluded.category, lat = excluded.lat,
  lon = excluded.lon, sido = excluded.sido, region_code = excluded.region_code, updated_at = now();
commit;
`;
fs.writeFileSync(out, sql);
console.log(`${rows.length}곳 → ${out}`);
if (problems.length) console.log(problems.join('\n'));
