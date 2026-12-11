// 저장소 supabase/tests/*.test.sql 을 CI 에서도 돌리는 시험(메모리 안 PGlite = Postgres 17, 서버 연결 없음).
// 순서: Supabase 흉내(supabase/tests/stubs.sql) → supabase/migrations 전부(이름 순서) → 시험 파일마다 하나씩.
// 시험 파일은 모두 begin … rollback 한 덩어리라 자료를 남기지 않아요. 'PASS: …' 알림을 세고, 끝까지 가면 'ALL PASS' 알림이 나와야 통과.
// 실패하면 'FAIL: …' 예외로 멈추고 → 여기서 rollback 한 뒤 다음 파일로 넘어가요(하나 실패해도 나머지는 돎).
// 돌리기: npm run test:live-sql   (PGlite 가 없으면 건너뜀 — live-sql.integration.mjs 와 같은 찾기 규칙)
//   LIVE_SQL_PGLITE=<pglite dist 폴더>  LIVE_SQL_MIGRATIONS=<migration 폴더>  LIVE_SQL_TESTS=<시험 폴더(기본: 저장소 supabase/tests)>
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";

const repo = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const PGLITE = process.env.LIVE_SQL_PGLITE ?? [repo("site/node_modules/@electric-sql/pglite/dist"), "/Volumes/RunningbomBuild38/source-v57/node_modules/@electric-sql/pglite/dist"].find((path) => existsSync(`${path}/index.js`)) ?? "";
const MIGRATIONS = process.env.LIVE_SQL_MIGRATIONS ?? repo("supabase/migrations");
const TESTS = process.env.LIVE_SQL_TESTS ?? repo("supabase/tests");
const STUBS = `${TESTS}/stubs.sql`;
const ready = [`${PGLITE}/index.js`, `${MIGRATIONS}/20261207090000_v24_web_signup.sql`, STUBS].every((path) => existsSync(path));
// live-sql 일은 "migration 파일 없음" 이 보이면 빨강으로 멈춘다 → 같은 말을 씀.
const skipWhy = !existsSync(`${PGLITE}/index.js`) ? "PGlite 없음(개발 의존성 @electric-sql/pglite 또는 LIVE_SQL_PGLITE)" : `migration 파일 없음(${MIGRATIONS} · ${STUBS})`;
// live-sql.integration.mjs 와 같은 규칙: PGlite 에 없는 확장(pg_net)만 쓰는 파일은 빼고, 2026-10 앱 사슬의 pg_cron 줄만 뺀다.
const PGLITE_SKIP = new Set(["20261020154202_private_network_extension_namespace.sql", "20261020153904_storage_account_cleanup_dispatch.sql"]);
const forPglite = (file, sql) => (file < "20261101" ? sql.replace(/create extension if not exists pg_cron[^;]*;/, "").replace(/select cron\.schedule\([\s\S]*$/m, "") : sql);

const files = ready ? readdirSync(TESTS).filter((name) => name.endsWith(".test.sql")).sort() : [];

test("supabase/tests/*.test.sql 전부(PGlite)", { skip: ready ? false : skipWhy, timeout: 900_000 }, async (t) => {
  assert.ok(files.length > 0, "시험 파일 0개 — supabase/tests 를 못 읽음");
  const { PGlite } = await import(pathToFileURL(`${PGLITE}/index.js`).href);
  const { pgcrypto } = await import(pathToFileURL(`${PGLITE}/contrib/pgcrypto.js`).href);
  const { pg_trgm } = await import(pathToFileURL(`${PGLITE}/contrib/pg_trgm.js`).href);
  const pg = new PGlite({ extensions: { pgcrypto, pg_trgm } });
  try {
    await pg.exec(readFileSync(STUBS, "utf8"));
    for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith(".sql")).sort()) {
      if (PGLITE_SKIP.has(file)) continue;
      try {
        await pg.exec(forPglite(file, readFileSync(`${MIGRATIONS}/${file}`, "utf8")));
      } catch (error) {
        throw new Error(`migration ${file}: ${error.message}`);
      }
    }

    for (const file of files) {
      await t.test(file, async () => {
        const notices = [];
        const sql = readFileSync(`${TESTS}/${file}`, "utf8");
        assert.match(sql, /^begin;/m, `${file}: begin; 으로 시작해야 함(자료를 남기지 않게)`);
        assert.match(sql, /^rollback;/m, `${file}: rollback; 으로 끝나야 함(자료를 남기지 않게)`);
        let failure = null;
        try {
          await pg.exec(sql, { onNotice: (notice) => notices.push(notice.message) });
        } catch (error) {
          failure = error;
          await pg.exec("rollback").catch(() => {});
        }
        const passed = notices.filter((message) => /^PASS/.test(message));
        assert.equal(failure, null, `${file}: PASS ${passed.length}개 뒤 멈춤 — ${failure?.message}`);
        assert.ok(passed.length > 0, `${file}: PASS 알림 0개`);
        assert.ok(notices.some((message) => /ALL PASS/.test(message)), `${file}: 끝에 ALL PASS 알림 없음(PASS ${passed.length}개)`);
        // 다음 파일이 깨끗한 바탕에서 시작하는지(거래가 열린 채 남지 않음).
        const after = [];
        await pg.exec("rollback", { onNotice: (notice) => after.push(notice.message) });
        assert.ok(after.some((message) => /no transaction in progress/.test(message)), `${file}: 거래가 열린 채 끝남`);
      });
    }
  } finally {
    await pg.close();
  }
});
