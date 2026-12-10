// 사이트 data/races.json → 대회 방 씨앗 migration(+ 되돌리기) 만들기. 대회 방 = 운영 방(room_type 'race'), 회원은 join_race_room 으로 들어가기만.
// 쓰는 법(저장소 맨 위에서): node supabase/scripts/gen_race_rooms_seed.mjs [races.json 경로] [새 migration 파일 이름]
//   기본: site/data/races.json · 20261211090200_v2s_race_rooms_seed.sql
// 넣는 대회: 날짜가 있고, 자료 기준일(asOf) 14일 전 이후(대회 방은 대회 14일 뒤 닫힘). 이름·날짜는 공식 자료 그대로.
// 대회 자료가 바뀌면 새 파일 이름으로 다시 만들어 적용(같은 대회 = 같은 방, 제목·날짜만 고쳐 씀). 운영에서는 서비스 열쇠로
// public.admin_upsert_race_room(...) 을 바로 불러도 같음.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = process.argv[2] ?? path.join(here, '../../site/data/races.json');
const name = process.argv[3] ?? '20261211090200_v2s_race_rooms_seed.sql';
if (!/^\d{14}_[a-z0-9_]+\.sql$/.test(name)) throw new Error('migration 파일 이름(14자리 시각_이름.sql)');
const out = path.join(here, '../migrations/', name);
const downOut = path.join(here, '../rollback/', name.replace(/\.sql$/, '_down.sql'));

const data = JSON.parse(fs.readFileSync(src, 'utf8'));
const races = data.races ?? data;
const asOf = String(data.asOf ?? '').slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf)) throw new Error('races.json asOf 가 날짜가 아님');
const from = new Date(`${asOf}T00:00:00Z`);
from.setUTCDate(from.getUTCDate() - 14);
const fromDay = from.toISOString().slice(0, 10);

const signup = fs.readFileSync(path.join(here, '../migrations/20261207090000_v24_web_signup.sql'), 'utf8');
const regionCodes = new Set([...signup.matchAll(/^ {2}\('([^']+)', '([^']+)', '([^']+)'/gm)].map((m) => m[1]));
const q = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);

const rows = [];
const problems = [];
const seen = new Set();
for (const r of races) {
  if (!r.date || !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || r.date < fromDay) continue;
  if (r.status === 'cancelled') continue;
  if (!/^[a-z0-9][a-z0-9-]{1,119}$/.test(r.id) || seen.has(r.id)) { problems.push(`${r.id}: id 꼴·중복`); continue; }
  const title = String(r.name ?? '').trim();
  if ([...title].length < 2 || [...title].length > 60) { problems.push(`${r.id}: 이름 길이`); continue; }
  seen.add(r.id);
  const code = r.sido && r.city ? `${r.sido} ${r.city}` : null;
  rows.push({ id: r.id, title, date: r.date, sido: r.sido ?? null, code: code && regionCodes.has(code) ? code : null });
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
rows.sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date.localeCompare(b.date)));

const sql = `-- =====================================================================================
-- ${name.replace(/^\d{14}_|\.sql$/g, '')} — 대회 방 씨앗 ${rows.length}곳(대회 날 ${fromDay} 이후). 더하기만.
-- 만든 곳: gen_race_rooms_seed.mjs ← ${path.relative(path.join(here, '../..'), src)} (asOf ${asOf}). 손으로 고치지 말고 다시 만들기.
-- 순서: 20261211090100_v2s_meet_core.sql 다음(admin_upsert_race_room). 같은 대회는 같은 방(제목·날짜만 고쳐 씀).
-- 방은 처음엔 멈춤(0명), 들어오면 저절로 열림(1명부터 스위치 · 꺼져 있으면 3명). 대회 14일 뒤 닫힘(새 말만 막음).
-- 되돌리기: supabase/rollback/${name.replace(/\.sql$/, '_down.sql')}
-- =====================================================================================
begin;
do $seed$
begin
${rows.map((r) => `  perform public.admin_upsert_race_room(${q(r.id)}, ${q(r.title)}, ${q(r.date)}::date, ${q(r.sido)}, ${q(r.code)});`).join('\n')}
end $seed$;
commit;
`;
const down = `-- 되돌리기: ${name} — 이 씨앗의 대회 방 중 아직 말이 없는 방만 지움(멤버 줄은 같이 지워짐). 말이 있는 방은 남김.
begin;
delete from public.chat_rooms r
where r.room_type = 'race' and r.race_id in (
${rows.map((r) => `    ${q(r.id)}`).join(',\n')}
  )
  and not exists (select 1 from public.chat_messages c where c.room_id = r.id);
commit;
`;
fs.writeFileSync(out, sql);
fs.writeFileSync(downOut, down);
console.log(`대회 방 ${rows.length}곳 → ${out}\n되돌리기 → ${downOut}`);
