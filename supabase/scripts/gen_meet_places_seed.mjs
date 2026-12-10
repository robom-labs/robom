// 사이트 data/places.json → 정모 장소 씨앗 SQL(20261207100500_v24_meet_places_seed.sql) 만들기.
// 쓰는 법(저장소 맨 위에서): node supabase/scripts/gen_meet_places_seed.mjs [places.json 경로] [--add-only <새 migration 파일 이름>]
//   기본 경로: site/data/places.json
//   --add-only: 이미 적용된 migration 은 고치지 않고 새 파일을 만듦. 있는 장소 줄은 그대로 두고 없는 곳만 더함(on conflict do nothing).
//     예) node supabase/scripts/gen_meet_places_seed.mjs site/data/places.json --add-only 20261211090000_v2s_meet_places_seed2.sql
// 장소가 늘거나 바뀌면 다시 돌려서 파일을 새로 만들고, 같은 순서(migration 다음)로 다시 적용(같은 id 는 고쳐 씀).
// 지역 코드는 v24_web_signup 의 regions 줄과 맞춰 봄(없는 동네는 region_code null, 시·도만 남김).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const addOnlyAt = args.indexOf('--add-only');
const addOnly = addOnlyAt >= 0 ? args.splice(addOnlyAt, 2)[1] : null;
if (addOnlyAt >= 0 && !/^\d{14}_[a-z0-9_]+\.sql$/.test(addOnly ?? '')) throw new Error('--add-only 다음에 새 migration 파일 이름(14자리 시각_이름.sql)');
const src = args[0] ?? path.join(here, '../../site/data/places.json');
const out = path.join(here, '../migrations/', addOnly ?? '20261207100500_v24_meet_places_seed.sql');

// meet_place_categories.site_kinds 와 같은 짝(migration 14 구획)
const KIND = { 강변: 'riverside', 공원: 'park', 호수: 'lake', 운동장: 'track', 둘레길: 'trail', 숲길: 'trail', 언덕: 'hill', 해변: 'beach', 실내: 'indoor' };
// 12/10 사이트 자료에 새로 생긴 종류(하천 · 성곽길) — --add-only 파일이 meet_place_categories 에 새 줄로 더함(있는 줄은 그대로).
const KIND_NEW = { 하천: ['stream', '하천'], 성곽길: ['fortress', '성곽길'] };
if (addOnly) for (const [kind, [category]] of Object.entries(KIND_NEW)) KIND[kind] = category;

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

const header = addOnly
  ? `-- =====================================================================================
-- ${addOnly.replace(/^\d{14}_|\.sql$/g, '')} — 정모 장소 더하기(사이트 "좋은 장소" ${rows.length}곳 중 서버에 없는 곳). 더하기만.
-- 만든 곳: gen_meet_places_seed.mjs --add-only ← ${path.relative(path.join(here, '../..'), src)} (asOf ${data.asOf ?? '?'}). 손으로 고치지 말고 다시 만들기.
-- 왜: v24 씨앗은 12/6 자료 258곳 → 사이트는 지금 ${rows.length}곳을 고르게 함 → 없는 곳을 고르면 [열기]에서 실패(findings 3-1 B-1).
-- 있는 줄(이름·좌표·숨김)은 그대로 두고 없는 source_ref 만 넣음(on conflict do nothing). 사이트 자료가 늘면 새 파일로 다시.
-- 되돌리기: supabase/rollback/${addOnly.replace(/\.sql$/, '_down.sql')}
-- =====================================================================================`
  : `-- =====================================================================================
-- v24_meet_places_seed — 정모 장소 씨앗(로봄 "좋은 장소" ${rows.length}곳). **초안, 아직 어디에도 적용 안 함.**
-- 만든 곳: gen_meet_places_seed.mjs ← ${src} (asOf ${data.asOf ?? '?'}). 손으로 고치지 말고 다시 만들기.
-- 순서: 20261207100000_v24_meet_safety.sql 다음. 같은 장소 id 는 이름·종류·좌표만 고쳐 씀(관리자가 숨긴 status 는 그대로).
-- 결정(MASTER_PLAN §16-2): 정모 장소는 이 목록 + 관리자가 승인한 "장소 추가 요청"에서만. 네이버 장소 검색 없음.
-- 되돌리기: delete from public.meet_places where source = 'robom' and verified_by = 'site_data'
--          and not exists (select 1 from public.meetups m where m.meet_place_id = meet_places.id);
-- =====================================================================================`;
const conflict = addOnly
  ? 'on conflict (source, source_ref) do nothing;'
  : `on conflict (source, source_ref) do update set name = excluded.name, category = excluded.category, lat = excluded.lat,
  lon = excluded.lon, sido = excluded.sido, region_code = excluded.region_code, updated_at = now();`;
const categories = addOnly
  ? `-- 새 종류(있으면 그대로)
insert into public.meet_place_categories(category, label, site_kinds) values
${Object.entries(KIND_NEW).map(([kind, [category, label]]) => `  ('${category}', '${label}', array['${kind}'])`).join(',\n')}
on conflict (category) do nothing;
`
  : '';
const sql = `${header}
begin;
${categories}insert into public.meet_places(source, source_ref, name, category, lat, lon, sido, region_code, verified_by) values
${rows.join(',\n')}
${conflict}
commit;
`;
fs.writeFileSync(out, sql);
console.log(`${rows.length}곳 → ${out}`);
if (addOnly) {
  // 되돌리기: v24 씨앗에 없던 곳(이 파일이 처음 넣는 곳)만, 정모가 쓰지 않는 줄만 지움.
  const v24 = fs.readFileSync(path.join(here, '../migrations/20261207100500_v24_meet_places_seed.sql'), 'utf8');
  const had = new Set([...v24.matchAll(/^ {2}\('robom', '([^']+)'/gm)].map((m) => m[1]));
  const fresh = rows.map((r) => r.match(/^ {2}\('robom', '([^']+)'/)[1]).filter((ref) => !had.has(ref));
  const down = `-- 되돌리기: ${addOnly} — 이 파일이 새로 넣은 ${fresh.length}곳 중 정모가 쓰지 않는 줄만 지움(v24 씨앗 ${had.size}곳 · 관리자 · 요청 줄은 그대로).
begin;
delete from public.meet_places mp
where mp.source = 'robom' and mp.verified_by = 'site_data'
  and mp.source_ref in (
${fresh.map((ref) => `    ${q(ref)}`).join(',\n')}
  )
  and not exists (select 1 from public.meetups m where m.meet_place_id = mp.id)
  and not exists (select 1 from public.meet_place_requests r where r.meet_place_id = mp.id);
-- 새 종류: 아무 장소·요청도 쓰지 않을 때만
delete from public.meet_place_categories c
where c.category in (${Object.values(KIND_NEW).map(([category]) => `'${category}'`).join(', ')})
  and not exists (select 1 from public.meet_places p where p.category = c.category)
  and not exists (select 1 from public.meet_place_requests r where r.category = c.category);
commit;
`;
  const downOut = path.join(here, '../rollback/', addOnly.replace(/\.sql$/, '_down.sql'));
  fs.writeFileSync(downOut, down);
  console.log(`되돌리기 ${fresh.length}곳 → ${downOut}`);
}
if (problems.length) console.log(problems.join('\n'));
