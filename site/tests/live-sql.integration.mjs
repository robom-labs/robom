// 서버 자료 층(lib/live) + 가입 코드(lib/auth)를 진짜 SQL 에 붙여 보는 통합 시험(서버 연결 없음, 메모리 안 PGlite = Postgres 17).
// 순서: Supabase 흉내(supabase/tests/stubs.sql) → 저장소 supabase/migrations/ 전부(이름 순서) → 이 파일의 사람·장면.
// 함수 이름·인자 이름·돌려받는 모양·오류 코드가 migration 과 맞는지 본다. Realtime·진짜 JWT·pg_cron·Edge Function 은 흉내가 아니므로 스테이징에서.
// 돌리기: npm run test:live-sql   (PGlite 가 없으면 건너뜀. 개발 의존성 @electric-sql/pglite 또는 LIVE_SQL_PGLITE)
//   LIVE_SQL_PGLITE=<pglite dist 폴더>  LIVE_SQL_MIGRATIONS=<migration 폴더(기본: 저장소 supabase/migrations)>  LIVE_SQL_STUBS=<stubs.sql>
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);

const repo = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const PGLITE = process.env.LIVE_SQL_PGLITE ?? [repo("site/node_modules/@electric-sql/pglite/dist")].find((path) => existsSync(`${path}/index.js`)) ?? "";
const MIGRATIONS = process.env.LIVE_SQL_MIGRATIONS ?? repo("supabase/migrations");
const STUBS = process.env.LIVE_SQL_STUBS ?? repo("supabase/tests/stubs.sql");
const ready = [`${PGLITE}/index.js`, `${MIGRATIONS}/20261207090000_v24_web_signup.sql`, STUBS].every((path) => existsSync(path));
// 건너뛸 때 까닭을 나눠 적음 — CI(live-sql 일)는 "migration 파일 없음" 이 보이면 빨강으로 멈춘다.
const skipWhy = !existsSync(`${PGLITE}/index.js`) ? "PGlite 없음(개발 의존성 @electric-sql/pglite 또는 LIVE_SQL_PGLITE)" : `migration 파일 없음(${MIGRATIONS} · ${STUBS})`;
// 운영엔 있지만 PGlite 에는 없는 확장(pg_net)만 쓰는 파일. 함수 이름은 앞 파일이 이미 만듦.
const PGLITE_SKIP = new Set(["20261020154202_private_network_extension_namespace.sql", "20261020153904_storage_account_cleanup_dispatch.sql"]);
/** 앱 사슬(2026-10)은 pg_cron 을 조건 없이 부른다 → PGlite 에서는 그 줄만 뺀다. v24 부터는 파일 안에서 pg_cron 이 있을 때만 부른다. */
const forPglite = (file, sql) => (file < "20261101" ? sql.replace(/create extension if not exists pg_cron[^;]*;/, "").replace(/select cron\.schedule\([\s\S]*$/m, "") : sql);

const live = await import("../lib/live/api.ts");
const nickRules = await import("../lib/live/nickname.ts");
const view = await import("../lib/live/view.ts");
const stickers = await import("../lib/live/stickers.ts");
const auth = await import("../lib/auth/data.ts");
const admin = await import("../lib/live/admin.ts");
const notify = await import("../lib/live/notify.ts");
const { REQUIRED_CONSENTS } = await import("../lib/auth/consents.ts");

// 서버가 회원 손잡이(member_handles)를 id 앞 19자로 만들므로 사람마다 앞부분이 달라야 한다(진짜 id 는 무작위).
const id = (tail) => `${tail.repeat(4)}-0000-4000-8000-0000000000${tail}`;
const A = id("a1"), B = id("b1"), C = id("c1"), D = id("d1"), T = id("e1"), Y = id("f2"), X = id("f9");
const YEAR = Number(new Intl.DateTimeFormat("en", { timeZone: "Asia/Seoul", year: "numeric" }).format(new Date()));

let pg;
const meta = new Map();

/** PGlite 줄 → PostgREST 가 주는 JSON 모양(시각은 ISO 글자, 큰 정수는 숫자). */
function plain(value) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "bigint") return Number(value);
  if (Array.isArray(value)) return value.map(plain);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, plain(inner)]));
  return value;
}
const toDbError = (error) => ({ message: error.message, code: error.code, hint: error.hint, details: error.detail });
const ident = (name) => { if (!/^[a-z_][a-z0-9_]*$/.test(name)) throw new Error(`bad identifier ${name}`); return name; };
const arrayLiteral = (items) => `{${items.map((item) => (item === null ? "NULL" : `"${String(item).replace(/(["\\])/g, "\\$1")}"`)).join(",")}}`;

/** uid 로 로그인한 사람의 요청 하나(PostgREST 처럼 거래 하나 + authenticated 역할 + JWT 값). */
async function as(uid, work) {
  if (uid === null) {   // 손님(로그인 안 함): 빈 JWT + anon 역할
    return pg.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true)");
      await tx.exec("set local role anon");
      return work(tx);
    });
  }
  return pg.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)", [JSON.stringify({ sub: uid, role: "authenticated" }), uid]);
    await tx.exec("set local role authenticated");
    return work(tx);
  });
}

/** lib/live 의 LiveDb 를 PGlite 로. */
function dbFor(uid) {
  return {
    async rpc(fn, args = {}) {
      const info = meta.get(fn);
      if (!info) return { data: null, error: { message: `function ${fn} not found`, code: "PGRST202" } };
      const params = [];
      const named = Object.entries(args).map(([key, value]) => {
        if (value === null || value === undefined) return `${ident(key)} => null`;
        // 글자 · 숫자 배열은 Postgres 배열(text[]), 객체가 든 배열은 jsonb(PostgREST 와 같음)
        params.push(Array.isArray(value) && !value.some((item) => item && typeof item === "object") ? arrayLiteral(value) : typeof value === "object" ? JSON.stringify(value) : value);
        return `${ident(key)} => $${params.length}`;
      });
      try {
        const rows = await as(uid, async (tx) => (await tx.query(`select * from public.${ident(fn)}(${named.join(", ")})`, params)).rows);
        if (info.retset) return { data: plain(rows), error: null };
        if (info.type === "void") return { data: null, error: null };
        return { data: plain(rows[0]?.[fn] ?? null), error: null };
      } catch (error) {
        return { data: null, error: toDbError(error) };
      }
    },
    async query(table, spec) {
      const params = [];
      const where = (spec.filters ?? []).map(({ col, op, value }) => {
        const c = ident(col);
        if (op === "is") return `${c} is ${value === null ? "null" : value ? "true" : "false"}`;
        if (op === "in") { params.push(arrayLiteral(value)); return `${c}::text = any($${params.length}::text[])`; }
        params.push(value);
        const sign = { eq: "=", neq: "<>", gt: ">", gte: ">=", lt: "<", lte: "<=", like: "like" }[op];
        return `${c} ${sign} $${params.length}`;
      });
      const columns = spec.select.split(",").map((col) => ident(col.trim())).join(", ");
      const sql = `select ${columns} from public.${ident(table)}${where.length ? ` where ${where.join(" and ")}` : ""}${spec.order ? ` order by ${ident(spec.order.col)} ${spec.order.ascending ? "asc" : "desc"}` : ""}${spec.limit ? ` limit ${Number(spec.limit)}` : ""}`;
      try {
        return { data: plain(await as(uid, async (tx) => (await tx.query(sql, params)).rows)), error: null };
      } catch (error) {
        return { data: null, error: toDbError(error) };
      }
    },
    async insert(table, row) {
      const keys = Object.keys(row).map(ident);
      try {
        await as(uid, (tx) => tx.query(`insert into public.${ident(table)}(${keys.join(", ")}) values (${keys.map((_, index) => `$${index + 1}`).join(", ")})`, Object.values(row)));
        return { data: null, error: null };
      } catch (error) {
        return { data: null, error: toDbError(error) };
      }
    },
    listen() { return () => {}; }, // Realtime 은 스테이징에서(같은 RLS 를 query 로 확인)
  };
}

/** lib/auth 의 AuthBackend 모양(가입 코드를 그대로 돌리려고). */
function authFor(uid) {
  const db = dbFor(uid);
  return {
    kind: "mock",
    async getUser() { return { id: uid, provider: "kakao" }; },
    onChange() { return () => {}; },
    async signInWithOAuth() { return { error: null }; },
    async exchangeCode() { return { error: null }; },
    async signOut() {},
    async rpc(name, args) { const result = await db.rpc(name, args); return { data: result.data, error: result.error && { message: result.error.message, code: result.error.code } }; },
    async select(table, columns, eq) { return db.query(table, { select: columns, filters: Object.entries(eq ?? {}).map(([col, value]) => ({ col, op: "eq", value })) }); },
  };
}

/** 도배 막기(30초 6개 · 5분 같은 말)를 피하려고 시험 말을 10분 앞으로(관리자 연결). */
const ageMessages = () => pg.exec("update public.chat_messages set created_at = created_at - interval '10 minutes'");
const ok = (result, label) => { assert.equal(result.ok, true, `${label}: ${result.ok ? "" : `${result.error.code} ${result.error.raw}`}`); return result.data; };
const no = (result, code, label) => { assert.equal(result.ok, false, `${label}: 통과되면 안 됨`); assert.equal(result.error.code, code, `${label}: ${result.error.raw}`); return result.error; };

test("lib/live + lib/auth 를 진짜 SQL(저장소 migration 전부)에", { skip: ready ? false : skipWhy, timeout: 600_000 }, async (t) => {
  const { PGlite } = await import(pathToFileURL(`${PGLITE}/index.js`).href);
  const { pgcrypto } = await import(pathToFileURL(`${PGLITE}/contrib/pgcrypto.js`).href);
  const { pg_trgm } = await import(pathToFileURL(`${PGLITE}/contrib/pg_trgm.js`).href);
  pg = new PGlite({ extensions: { pgcrypto, pg_trgm } });

  await t.test("migration 사슬 적용(저장소 supabase/migrations 전부, 이름 순서)", async () => {
    await pg.exec(readFileSync(STUBS, "utf8"));
    for (const file of readdirSync(MIGRATIONS).filter((name) => name.endsWith(".sql")).sort()) {
      if (PGLITE_SKIP.has(file)) continue;
      await pg.exec(forPglite(file, readFileSync(`${MIGRATIONS}/${file}`, "utf8")));
    }
    for (const row of (await pg.query("select p.proname, p.proretset, t.typname from pg_proc p join pg_type t on t.oid = p.prorettype where p.pronamespace = 'public'::regnamespace")).rows) {
      meta.set(row.proname, { retset: row.proretset, type: row.typname });
    }
    // 이 사이트가 부르는 서버 이름이 모두 있어야 한다(이름이 바뀌면 여기서 먼저 깨짐).
    for (const name of [...Object.values(live.LIVE_RPC), ...Object.values(auth.RPC), ...Object.values(admin.ADMIN_RPC)]) assert.ok(meta.has(name), `서버 함수 없음: ${name}`);
  });

  await t.test("가입(lib/auth 그대로): 동의 → 프로필 → 질문 3개 · 출생연도는 한 번만", async () => {
    const people = [[A, "시험방장", 1990], [B, "시험멤버B", 1991], [C, "시험멤버C", 1992], [D, "시험멤버D", 1993], [T, "시험십칠세", YEAR - 17], [Y, "시험경계해", YEAR - 19], [X, "시험지킴이", 1985]];
    for (const [uid, , , ] of people) {
      await pg.query("insert into auth.users(id, email, aud, role, created_at) values ($1, $2, 'authenticated', 'authenticated', now() - interval '30 days')", [uid, `live-${uid.slice(-2)}@example.invalid`]);
      await pg.query("insert into auth.identities(provider_id, user_id, identity_data, provider) values ($1::text, $1::uuid, jsonb_build_object('sub', $1::text), 'kakao')", [uid]);
    }
    for (const [uid, nickname, birthYear] of people) {
      const backend = authFor(uid);
      assert.equal(await auth.recordConsents(backend, REQUIRED_CONSENTS), null, `${nickname} 동의`);
      assert.deepEqual(await auth.completeSignup(backend, { nickname, birthYear, birthdayPassed: null, regionCode: "서울 마포구" }), { ok: true }, nickname);
    }
    // 질문 답: s4-auth 저장(가입 ③) · lib/live 저장(내 정보 › 내 목표) 둘 다 서버 검사를 통과
    assert.equal(await auth.saveQuizAnswers(authFor(A), { goals: ["record", "race"], level: "recent", days: [1, 3, 5], raceId: "seoul-marathon" }), null);
    ok(await live.saveQuiz(dbFor(B), { goals: ["health"], level: "none", days: [0, 2, 4], raceId: null }), "B 목표");
    const state = ok(await live.getSignupState(dbFor(A)), "A 상태");
    assert.equal(state.profileOk && state.termsOk && state.quizOk, true);
    assert.deepEqual(state.quiz, { goals: ["record", "race"], level: "recent", days: [1, 3, 5], raceId: "seoul-marathon" });
    assert.equal(state.regionLabel, "서울 마포구");
    const step = await auth.getOnboardingStep(authFor(A));
    assert.equal(step.source, "rpc");
    // 내 목표 바꾸기(같은 RPC 를 덮어씀)
    ok(await live.saveQuiz(dbFor(A), { goals: ["finish"], level: "30min", days: [5, 6], raceId: "x" }), "A 목표 바꾸기");
    assert.deepEqual(ok(await live.getQuiz(dbFor(A)), "A 목표 읽기"), { goals: ["finish"], level: "30min", days: [5, 6], raceId: null });
    // 출생연도는 한 번(나이를 올리려고 가입을 다시 불러도 잠김)
    assert.deepEqual(await auth.completeSignup(authFor(T), { nickname: "시험십칠세", birthYear: 1990, birthdayPassed: null, regionCode: "서울 마포구" }), { ok: false, reason: "birth-locked" });
    no(await live.setBirthYearOnce(dbFor(T), 1990), "BIRTH_YEAR_LOCKED", "T 출생연도 다시");
    await pg.query("insert into runningbom_private.admin_users(user_id, role) values ($1, 'owner')", [X]);
  });

  await t.test("만 19세 문: 17세는 방·정모·온도 모두 막힘, 경계 해는 생일 확인 뒤 열림", async () => {
    const teen = dbFor(T);
    const elig = ok(await live.getMeetEligibility(teen), "T 자격");
    assert.equal(elig.meetAgeOk, false);
    assert.ok(elig.roomBlockers.includes("MEET_AGE_REQUIRED"));
    assert.equal(no(await live.joinRoom(teen, "o-seoul", true), "MEET_AGE_REQUIRED", "T 공식방").text, "만 19세부터");
    no(await live.createCrewRoom(teen, { title: "십대 방", rulesAgreed: true }), "MEET_AGE_REQUIRED", "T 크루방");
    assert.deepEqual(ok(await live.listRooms(teen), "T 방 목록"), [], "만 19세 미만은 공식방 목록도 0");
    no(await live.getRunningTemps(teen, [A]), "MEET_AGE_REQUIRED", "T 남의 온도");

    const edge = dbFor(Y);
    assert.equal(ok(await live.getMeetEligibility(edge), "Y 자격").needsBirthdayCheck, true);
    no(await live.joinRoom(edge, "o-seoul", true), "MEET_AGE_REQUIRED", "Y 확인 전");
    assert.equal(ok(await live.confirmMeetBirthday(edge, false), "Y 아직").meetAgeOk, false);
    assert.equal(ok(await live.confirmMeetBirthday(edge, true), "Y 지남").meetAgeOk, true);
    const adult = ok(await live.getMeetEligibility(dbFor(A)), "A 자격");
    assert.equal(adult.meetAgeOk && adult.canCreateRoom && adult.canOpenMeetup, true);
    const freeRooms = (await pg.query("select free_limit from public.plan_limits where key = 'chat_rooms'")).rows[0].free_limit;
    assert.deepEqual(adult.limits.chatRooms, { used: 0, limit: freeRooms }, "무료 톡방 한도 = 서버 plan_limits");
    assert.ok(ok(await live.listRooms(dbFor(A), { sido: "서울" }), "A 서울 방").some((room) => room.id === "o-seoul" && room.isOfficial));
  });

  let room;
  await t.test("크루방 3명이면 열림: 만든 사람 포함 3명 전에는 대화 막힘(1:1 없음)", async () => {
    const made = ok(await live.createCrewRoom(dbFor(A), { title: "망원 토요 새벽런", regionCode: "서울 마포구", rulesAgreed: true }), "A 크루방");
    room = made.roomId;
    assert.match(room, /^c-[a-z]{20}$/);
    assert.equal(made.status, "recruiting");
    no(await live.sendChat(dbFor(A), room, "혼자 있어요"), "ROOM_NOT_OPEN", "A 혼자");
    assert.equal(ok(await live.joinRoom(dbFor(B), room, true), "B 들어감").status, "recruiting");
    no(await live.sendChat(dbFor(B), room, "둘이에요"), "ROOM_NOT_OPEN", "둘(사실상 1:1)");
    const third = ok(await live.joinRoom(dbFor(C), room, true), "C 들어감");
    assert.equal(third.status, "open");
    assert.equal(third.memberCount, 3);
    ok(await live.joinRoom(dbFor(D), room, true), "D 들어감");
    assert.equal(ok(await live.joinRoom(dbFor(D), room, true), "D 또").already, true);
    const mine = ok(await live.listMyRooms(dbFor(A), A), "A 내 방");
    assert.deepEqual(mine.map((item) => [item.id, item.role, item.status]), [[room, "leader", "open"]]);
    const members = ok(await live.listRoomMembers(dbFor(B), room), "멤버");
    assert.deepEqual(members.map((member) => member.nickname), ["시험방장", "시험멤버B", "시험멤버C", "시험멤버D"]);
    assert.equal(members[0].temp, 36.5);
    // 공식방: 들어가기는 되지만 3명 전에는 멈춤
    assert.equal(ok(await live.joinRoom(dbFor(A), "o-seoul", true), "A 공식방").status, "paused");
    no(await live.sendChat(dbFor(A), "o-seoul", "안녕하세요"), "ROOM_NOT_OPEN", "공식방 1명");
    assert.equal(ok(await live.getMeetEligibility(dbFor(A)), "A 한도").limits.chatRooms.used, 1, "공식방은 톡방 한도에 안 셈");
    ok(await live.leaveRoom(dbFor(A), "o-seoul"), "A 공식방 나감");
  });

  let maskedId;
  await t.test("연락처 가림: 서버가 가리고 경고 한 줄 · 멤버 아닌 사람은 대화를 못 읽음(Realtime 도 같은 RLS)", async () => {
    const plainSent = ok(await live.sendChat(dbFor(A), room, "토요일 7시 망원나들목 앞에서 봬요"), "A 말");
    assert.equal(plainSent.masked, false);
    assert.equal(plainSent.warning, null);
    const sent = ok(await live.sendChat(dbFor(B), room, "늦으면 010-1234-5678 로 문자 주세요"), "B 번호");
    assert.equal(sent.masked, true);
    assert.deepEqual(sent.maskKinds, ["phone"]);
    assert.equal(sent.warning, "연락처는 톡방 안에서만");
    assert.doesNotMatch(sent.body, /1234/);
    maskedId = sent.id;
    const messages = ok(await live.listMessages(dbFor(C), room), "C 대화");
    assert.deepEqual(messages.map((message) => message.id).slice(-2), [plainSent.id, sent.id]);
    const masked = messages.find((message) => message.id === sent.id);
    assert.equal(masked.masked, true);
    const names = new Map([[A, "시험방장"], [B, "시험멤버B"]]);
    const item = view.toChatItems(messages, names).find((entry) => entry.id === sent.id);
    assert.ok(item.parts.some((part) => part.t === "mask" && part.kind === "phone"), "화면 조각에 전화번호 가림");
    assert.deepEqual(ok(await live.listMessages(dbFor(Y), room), "Y(멤버 아님) 대화"), [], "멤버 아니면 0줄");
    const email = ok(await live.sendChat(dbFor(C), room, "메일은 runner@example.com 이에요"), "C 이메일");
    assert.deepEqual(email.maskKinds, ["email"]);
    // 안 읽은 수: A 는 아직 안 읽음(B 번호 말 + C 이메일 말), C 는 읽음 표시 뒤 0
    const aRooms = ok(await live.listMyRooms(dbFor(A), A), "A 방");
    assert.equal((await live.listUnreadCounts(dbFor(A), A, aRooms)).get(room), 2, "A: 남이 보낸 2개");
    ok(await live.touchRoom(dbFor(C), room), "읽음");
    const cRooms = ok(await live.listMyRooms(dbFor(C), C), "C 방");
    assert.equal((await live.listUnreadCounts(dbFor(C), C, cRooms)).get(room), 0, "C: 읽은 뒤 0");
    await ageMessages();
  });

  await t.test("이모티콘: 사이트 id(세트-번호)로 보냄 · 연속 3개까지", async () => {
    const seed = [1, 2, 3, 4].map((n) => ({ set: "meetup", n, label: ["안녕", "출발!", "도착", "수고"][n - 1] }));
    await pg.exec(stickers.stickerSeedSql(seed));
    const list = ok(await live.listStickers(dbFor(B)), "이모티콘 목록");
    // 사이트 이모티콘(data/meet-stickers.json) 하나하나가 서버에 같은 id 로 있어야 보낼 수 있다(migration 씨앗 192개).
    const siteIds = JSON.parse(readFileSync(new URL("../data/meet-stickers.json", import.meta.url), "utf8")).stickers.map((item) => stickers.stickerServerId(item.set, Number(item.file.split("/")[1].slice(0, 2))));
    const serverIds = new Set(list.map((item) => item.id));
    assert.deepEqual(siteIds.filter((sid) => !serverIds.has(sid)), [], "서버에 없는 사이트 이모티콘");
    assert.ok(list.every((item) => item.label), "모든 이모티콘에 이름(같은 말 5분 막기에 서로 안 걸리게)");
    for (const n of [1, 2, 3]) ok(await live.sendSticker(dbFor(B), room, stickers.stickerServerId("meetup", n)), `B 이모티콘 ${n}`);
    assert.equal(no(await live.sendSticker(dbFor(B), room, "meetup-04"), "STICKER_LIMIT", "4번째").text, "이모티콘 연속 3개까지");
    no(await live.sendSticker(dbFor(B), room, "nope-01"), "STICKER_NOT_AVAILABLE", "없는 이모티콘");
    ok(await live.sendChat(dbFor(B), room, "말 한 줄 뒤에는 다시"), "B 말");
    ok(await live.sendSticker(dbFor(B), room, "meetup-04"), "다시 이모티콘");
    const items = view.toChatItems(ok(await live.listMessages(dbFor(A), room), "대화"), new Map([[B, "시험멤버B"]]));
    assert.deepEqual(items.filter((item) => item.k === "sticker").map((item) => [item.set, item.n]), [["meetup", 1], ["meetup", 2], ["meetup", 3], ["meetup", 4]]);
    await ageMessages();
  });

  await t.test("정모 장소의 자리는 사이트 자료(data/places.json)와 같다", async () => {
    const site = JSON.parse(readFileSync(repo("site/data/places.json"), "utf8")).places.map((p) => [p.id, p.lat, p.lng]).sort();
    const rows = (await pg.query("select source_ref, lat::float8 as lat, lon::float8 as lon from public.meet_places where source = 'robom' and verified_by = 'site_data'")).rows;
    assert.deepEqual(rows.map((r) => [r.source_ref, r.lat, r.lon]).sort(), site);
  });

  let meetup;
  await t.test("러닝 온도: 정모 열기 → 참석 → 출석 확인(+0.2 · 연 사람 +0.3 · 노쇼 −1.0) → 칭찬(+0.1, 한 번) → 이의 신청 1번", async () => {
    // 정모 열기 장소 = 사이트 장소 목록의 id 로 서버 장소 찾기(씨앗 파일이 없으면 같은 모양으로 한 곳 넣음).
    if (!existsSync(`${MIGRATIONS}/20261207100500_v24_meet_places_seed.sql`)) {
      await pg.query("insert into public.meet_places(source, source_ref, name, category, lat, lon, region_code, verified_by) values ('robom', 'mangwon-hangang', '망원한강공원', 'riverside', 37.5546, 126.8956, '서울 마포구', 'admin')");
    }
    const found = ok(await live.resolvePlace(dbFor(A), "mangwon-hangang"), "망원한강공원 찾기");
    assert.equal(found.name, "망원한강공원");
    assert.equal(view.placeKindOf(found.category), "강변");
    assert.equal(ok(await live.resolvePlace(dbFor(A), "no-such-place"), "없는 장소"), null);
    assert.ok(ok(await live.listMeetPlaces(dbFor(A), { regionCode: "서울 마포구" }), "마포구 장소").some((place) => place.name === "망원한강공원"));
    const places = [found];
    const tomorrow10 = new Date(Date.UTC(...(() => { const k = new Date(Date.now() + 9 * 3_600_000 + 86_400_000); return [k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), 1, 0]; })())).toISOString(); // 한국 내일 10:00
    no(await live.createMeetup(dbFor(T), { placeId: places[0].id, startsAt: tomorrow10, capacity: 10, title: "십대 정모" }), "MEET_AGE_REQUIRED", "T 정모");
    const made = ok(await live.createMeetup(dbFor(A), { placeId: places[0].id, startsAt: tomorrow10, capacity: 10, title: "토요일 한강 8K", distanceM: 8000, paceLabel: "6:30", beginnerWelcome: true }), "A 정모");
    meetup = made.meetupId;
    assert.equal(made.status, "recruiting");
    for (const [uid, label] of [[B, "B"], [C, "C"], [D, "D"]]) ok(await live.joinMeetup(dbFor(uid), meetup), `${label} 참석`);
    const listed = ok(await live.listMeetups(dbFor(B), { userId: B, regionCode: "서울 마포구" }), "B 정모 목록");
    assert.equal(listed[0].id, meetup);
    assert.equal(listed[0].mine, "going");
    assert.equal(listed[0].hostNickname, "시험방장");
    assert.equal(listed[0].goingCount, 4);
    assert.equal(listed[0].place.name, "망원한강공원");
    assert.equal(view.toMeetView(listed[0]).livePlace.kind, "강변");
    assert.equal(ok(await live.listMeetups(dbFor(B), { sido: "서울" }), "B 서울 정모").length, 1, "시·도 거르기(like '서울 %')");
    assert.deepEqual(ok(await live.listMeetups(dbFor(T), { regionCode: "서울 마포구" }), "T 정모 목록"), [], "만 19세 미만은 정모 목록 0");
    no(await live.leaveMeetup(dbFor(A), meetup), "HOST_USE_CANCEL", "연 사람 참석 취소");
    no(await live.confirmAttendance(dbFor(A), meetup, [B, C], [D]), "ATTENDANCE_TOO_EARLY", "출발 전 출석 확인");
    assert.deepEqual(ok(await live.listRecentMeetups(dbFor(A), A), "출발 전 지난 정모"), [], "출발 전에는 출석 확인 칸 없음");
    await pg.exec(`alter table public.meetups disable trigger meetups_validate; update public.meetups set starts_at = now() - interval '2 hours' where id = '${meetup}'; alter table public.meetups enable trigger meetups_validate;`);
    no(await live.confirmAttendance(dbFor(A), meetup, [B], []), "ATTENDANCE_INCOMPLETE", "빠진 사람");
    const toCheck = ok(await live.listRecentMeetups(dbFor(A), A), "A 지난 정모");
    assert.deepEqual(toCheck.map((item) => [item.id, item.needsAttendance, item.canPraise]), [[meetup, true, false]], "연 사람: 출석 확인 칸");
    assert.deepEqual(toCheck[0].members.filter((member) => !member.isHost && member.status === "going").map((member) => member.nickname).sort(), ["시험멤버B", "시험멤버C", "시험멤버D"]);
    const checked = ok(await live.confirmAttendance(dbFor(A), meetup, [B, C], [D]), "출석 확인");
    assert.deepEqual(checked, { attended: 3, noShow: 1, tempCounted: true });
    const members = ok(await live.listMeetupMembers(dbFor(B), meetup), "정모 멤버");
    assert.deepEqual(Object.fromEntries(members.map((member) => [member.nickname, member.status])), { 시험방장: "attended", 시험멤버B: "attended", 시험멤버C: "attended", 시험멤버D: "no_show" });
    const temps = ok(await live.getRunningTemps(dbFor(B), [A, B, C, D]), "온도");
    assert.deepEqual([A, B, C, D].map((uid) => temps.get(uid)), [36.8, 36.7, 36.7, 35.5]);
    const history = ok(await live.getMyTempHistory(dbFor(B)), "B 원장");
    assert.deepEqual(history.map((line) => [line.label, line.delta, line.appealable]), [["정모 참석", 0.2, false]]);
    // 칭찬(함께 뛴 사람 칸)
    const toPraise = ok(await live.listRecentMeetups(dbFor(B), B), "B 지난 정모");
    assert.deepEqual(toPraise.map((item) => [item.id, item.needsAttendance, item.canPraise]), [[meetup, false, true]]);
    assert.deepEqual(toPraise[0].praisedIds, []);
    assert.equal(ok(await live.praiseRunner(dbFor(B), meetup, C, ["kind", "pace"]), "B→C 칭찬").tempCounted, true);
    no(await live.praiseRunner(dbFor(B), meetup, C, ["guide"]), "ALREADY_PRAISED", "B→C 또");
    assert.deepEqual(ok(await live.listRecentMeetups(dbFor(B), B), "B 칭찬 뒤").at(0).praisedIds, [C], "칭찬한 사람은 칸에서 잠김");
    no(await live.praiseRunner(dbFor(B), meetup, D, ["kind"]), "PRAISE_NOT_ALLOWED", "노쇼한 사람 칭찬");
    assert.equal(ok(await live.getRunningTemps(dbFor(B), [C]), "C 온도").get(C), 36.8);
    // 노쇼 이의 신청 1번
    const noshow = ok(await live.getMyTempHistory(dbFor(D)), "D 원장").find((line) => line.reason === "meetup_noshow");
    assert.equal(noshow.delta, -1);
    assert.equal(noshow.appealable, true);
    no(await live.appealTempChange(dbFor(D), noshow.id, "짧아요"), "INVALID_INPUT", "짧은 이의");
    ok(await live.appealTempChange(dbFor(D), noshow.id, "그날 정모 장소에 갔는데 노쇼로 처리됐어요"), "D 이의 신청");
    no(await live.appealTempChange(dbFor(D), noshow.id, "한 번 더 이의 신청을 해 봐요"), "APPEAL_ALREADY_USED", "D 두 번째");
    assert.equal(ok(await live.getMyTempHistory(dbFor(D)), "D 원장 다시").find((line) => line.id === noshow.id).appealable, false);
    // 연 사람 취소(새 정모)
    const second = ok(await live.createMeetup(dbFor(A), { placeId: places[0].id, startsAt: tomorrow10, capacity: 4, title: "일요일 회복 5K" }), "A 정모 2");
    ok(await live.joinMeetup(dbFor(B), second.meetupId), "B 참석 2");
    assert.equal(ok(await live.leaveMeetup(dbFor(B), second.meetupId), "B 취소").late, false);
    assert.equal(ok(await live.cancelMeetup(dbFor(A), second.meetupId), "A 정모 취소").cancelled, true);
    no(await live.cancelMeetup(dbFor(B), meetup), "NOT_HOST", "B 가 남의 정모 취소");
  });

  await t.test("방장 도구: 공지 고정 · 말 막기 · 내보내기(다시 못 들어옴 · 사유는 방장만) · 풀기 · 부방장 · 넘기기 · 방 닫기 예고", async () => {
    const leader = dbFor(A);
    const messages = ok(await live.listMessages(leader, room), "대화");
    ok(await live.pinNotice(leader, room, messages[0].id), "공지 고정");
    no(await live.pinNotice(dbFor(B), room, messages[0].id), "ROOM_MANAGER_REQUIRED", "멤버가 공지 고정");
    ok(await live.muteMember(leader, room, B, "1h", "도배"), "B 말 막기");
    no(await live.sendChat(dbFor(B), room, "말 막혔나요"), "MUTED", "B 보내기");
    ok(await live.muteMember(leader, room, B, "off"), "B 말 막기 풀기");
    ok(await live.sendChat(dbFor(B), room, "다시 말할 수 있어요"), "B 다시");
    no(await live.kickMember(leader, room, D, "bogus"), "KICK_REASON_REQUIRED", "사유 없음");
    no(await live.kickMember(dbFor(C), room, D, "ad"), "ROOM_MANAGER_REQUIRED", "멤버가 내보내기");
    const kicked = ok(await live.kickMember(leader, room, D, "ad", "광고 링크 3번"), "D 내보내기");
    assert.ok(kicked.actionId);
    assert.deepEqual(ok(await live.listMyRooms(dbFor(D), D), "D 내 방"), []);
    assert.equal(no(await live.joinRoom(dbFor(D), room, true), "ROOM_BANNED", "D 다시").text, "이 방 다시 입장 불가");
    const memberView = ok(await live.getRoomEvents(dbFor(B), room), "B 방 알림").find((event) => event.action === "kick");
    assert.equal(memberView.targetNickname, "시험멤버D");
    assert.equal(memberView.reason, null, "멤버에게는 사유 없음");
    assert.equal(ok(await live.getRoomEvents(leader, room), "A 방 알림").find((event) => event.action === "kick").reason, "ad");
    const sys = view.toChatItems([], new Map(), [memberView]).find((item) => item.k === "sys");
    assert.equal(sys.text, "시험방장님이 시험멤버D님을 내보냈어요");
    // 방장 행동 신고(당한 사람)
    ok(await live.reportRoomAction(dbFor(D), kicked.actionId, "unfair_kick", "광고 아니었어요"), "D 방장 행동 신고");
    no(await live.reportRoomAction(dbFor(D), kicked.actionId, "abuse"), "REPORT_ALREADY_OPEN", "D 또 신고");
    ok(await live.liftBan(leader, room, D), "D 풀기");
    ok(await live.joinRoom(dbFor(D), room, true), "D 다시 들어감");
    ok(await live.setCoLeader(leader, room, C, true), "C 부방장");
    assert.equal(ok(await live.listRoomMembers(dbFor(B), room), "멤버 역할").find((member) => member.userId === C).role, "co_leader");
    ok(await live.pinNotice(dbFor(C), room, null), "부방장 공지 풀기");
    no(await live.kickMember(dbFor(C), room, A, "other"), "ROOM_LEADER_REQUIRED", "부방장이 방장 내보내기");
    no(await live.scheduleRoomClose(dbFor(C), room), "ROOM_LEADER_REQUIRED", "부방장 방 닫기");
    ok(await live.updateRoomInfo(leader, room, { title: "망원 토요 새벽런", description: "토요일 7시", rules: "늦으면 톡으로" }), "소개 바꾸기");
    ok(await live.transferLeader(leader, room, C), "C 에게 방장 넘기기");
    no(await live.kickMember(leader, room, B, "ad"), "ROOM_MANAGER_REQUIRED", "넘긴 뒤 A");
    const closing = ok(await live.scheduleRoomClose(dbFor(C), room), "C 방 닫기 예고");
    assert.ok(Date.parse(closing.closeAt) > Date.now() + 6 * 86_400_000);
    assert.equal(ok(await live.scheduleRoomClose(dbFor(C), room, true), "예고 취소").closeAt, null);
    await ageMessages();
  });

  await t.test("장소 추가 요청: 공공장소 종류 · 연락처 안 됨 · 검토 대기 한도(서버 값) · 19세 미만 막힘", async (st) => {
    if (!meta.has("request_meet_place")) return st.skip("request_meet_place 없음(migration 전)");
    const base = { kind: "둘레길", lat: 37.567, lon: 126.91, regionCode: "서울 마포구", note: "입구 광장" };
    no(await live.requestMeetPlace(dbFor(T), { ...base, name: "십대 요청" }), "MEET_AGE_REQUIRED", "T 요청");
    no(await live.requestMeetPlace(dbFor(B), { ...base, name: "성미산 둘레길", note: "010-1234-5678 로 연락" }), "PLACE_REQUEST_CONTACT", "연락처 메모");
    // 검토 대기 한도는 서버 상태 JSON 에서 읽는다(무료 2 · 프리미엄 5, §15-20 — 숫자를 시험에 박지 않음).
    const pending = ok(await live.getMeetEligibility(dbFor(B)), "B 자격").limits.placeRequestsPending;
    assert.equal(pending.used, 0);
    assert.ok(Number.isInteger(pending.limit) && pending.limit >= 1, `검토 대기 한도 ${pending.limit}`);
    const names = ["성미산 둘레길", "와우산 언덕길", "매봉산 산책로", "노을 언덕", "하늘 산책로"].slice(0, pending.limit);
    for (const name of names) ok(await live.requestMeetPlace(dbFor(B), { ...base, name }), `요청 ${name}`);
    assert.equal(ok(await live.getMeetEligibility(dbFor(B)), "B 자격 다시").limits.placeRequestsPending.used, pending.limit);
    assert.equal(no(await live.requestMeetPlace(dbFor(B), { ...base, name: "한도 넘는 장소" }), "PLACE_REQUEST_LIMIT", "검토 대기 한도 넘음").text, "장소 요청 한도");
    ok(await live.requestMeetPlace(dbFor(C), { ...base, kind: "언덕", name: "노고산 언덕", sourceUrl: "https://map.naver.com/p/entry/place/1" }), "C 언덕 요청(지도 링크)");
    const rows = (await pg.query("select name, category, status from public.meet_place_requests order by created_at")).rows;
    assert.deepEqual(rows.map((row) => [row.name, row.category, row.status]), [...names.map((name) => [name, "trail", "PENDING"]), ["노고산 언덕", "hill", "PENDING"]]);
  });

  await t.test("신고: 서로 다른 3명이 신고하면 그 말이 가려짐 · 사람 신고 · 차단", async () => {
    no(await live.reportMessage(dbFor(B), B, maskedId, "욕설·비하"), "NOT_ALLOWED", "내 말 신고(서버 정책이 막음)");
    ok(await live.reportMessage(dbFor(A), A, maskedId, "개인정보 노출", "번호 요구"), "신고 A");
    no(await live.reportMessage(dbFor(A), A, maskedId, "개인정보 노출"), "REPORT_ALREADY_OPEN", "같은 사람 두 번");
    for (const uid of [C, D]) ok(await live.reportMessage(dbFor(uid), uid, maskedId, "개인정보 노출", "번호 요구"), `신고 ${uid.slice(-2)}`);
    assert.equal(ok(await live.listMessages(dbFor(C), room), "가린 뒤").some((message) => message.id === maskedId), false, "3명 신고 → 자동 가림");
    assert.ok(ok(await live.reportUser(dbFor(C), B, "사기·판매", "입금 요구"), "사람 신고").reportId);
    ok(await live.blockUser(dbFor(D), D, B), "D 가 B 차단");
    ok(await live.blockUser(dbFor(D), D, B), "D 가 B 또 차단(그대로 성공)");
    assert.equal(ok(await live.getRunningTemps(dbFor(D), [B]), "차단한 사람 온도").has(B), false, "차단 관계는 온도도 안 보임");
  });

  await t.test("제재 · 이의 신청 1번 · 제재 중 막힘", async () => {
    const issued = await dbFor(X).rpc("admin_issue_sanction", { p_user: D, p_reason: "욕설·비하", p_report_ref: "live-test", p_stage: 2 });
    assert.equal(issued.error, null, issued.error?.message);
    const elig = ok(await live.getMeetEligibility(dbFor(D)), "D 자격");
    assert.equal(elig.sanctioned, true);
    assert.equal(elig.canOpenMeetup, false);
    no(await live.sendChat(dbFor(D), room, "제재 중에 말하기"), "SANCTIONED", "제재 중 보내기");
    no(await live.joinRoom(dbFor(D), "o-busan", true), "SANCTIONED", "제재 중 들어가기");
    const sanction = ok(await live.getMySanction(dbFor(D), D), "D 제재");
    assert.equal(sanction.stage, 2);
    assert.equal(sanction.appealed, false);
    ok(await live.appealSanction(dbFor(D), sanction.id, "제가 쓴 말은 욕설이 아니었어요. 다시 봐 주세요"), "D 제재 이의 신청");
    no(await live.appealSanction(dbFor(D), sanction.id, "한 번 더 이의 신청을 해 봐요"), "APPEAL_ALREADY_USED", "두 번째");
    assert.equal(ok(await live.getMySanction(dbFor(D), D), "D 제재 다시").appealed, true);
  });

  await t.test("알림 · 방장 화면 · 운영 화면(v24_meet_admin)", async () => {
    // 알림: 내보냄(행동 id 붙음) · 제재 · 읽음
    const notes = ok(await live.listNotifications(dbFor(D), { limit: 50 }), "D 알림");
    const kickNote = notes.find((item) => item.kind === "room_kicked");
    assert.ok(kickNote && typeof kickNote.payload.action_id === "string", "내보냄 알림에 행동 id");
    assert.equal(notify.notificationView(kickNote).href, `/meet/chat/?report=${kickNote.payload.action_id}`);
    assert.ok(notes.some((item) => item.kind === "sanction"), "제재 알림");
    const unread = ok(await live.countUnreadNotifications(dbFor(D)), "D 안 읽음");
    assert.ok(unread >= 2);
    assert.equal(ok(await live.markNotificationsRead(dbFor(D), [notes[0].id]), "하나 읽음"), 1);
    assert.equal(ok(await live.countUnreadNotifications(dbFor(D)), "D 안 읽음 다시"), unread - 1);
    ok(await live.markAllNotificationsRead(dbFor(D)), "모두 읽음");
    assert.equal(ok(await live.countUnreadNotifications(dbFor(D)), "D 안 읽음 0"), 0);
    assert.ok(ok(await live.listNotifications(dbFor(C)), "C 알림").some((item) => item.kind === "room_leader_changed"), "방장 넘겨받음 알림");
    // 톡방 정보 편집: 방장(C)만 · 연락처 서버 가림 · 규칙 3줄 · 페이스 조
    const settings = { title: "망원 토요 새벽런", description: "토요일 7시 · 문의 010-2222-3333", regionCode: "서울 마포구", paceLabel: "6:30", rules: ["정모 10분 전 도착", "페이스 조 지키기"] };
    no(await live.updateRoomSettings(dbFor(B), room, settings), "ROOM_LEADER_REQUIRED", "멤버가 편집");
    no(await live.updateRoomSettings(dbFor(C), room, { ...settings, rules: ["1", "2", "3", "4"] }), "INVALID_INPUT", "규칙 4줄");
    const saved = ok(await live.updateRoomSettings(dbFor(C), room, settings), "C 편집");
    assert.equal(saved.masked, true);
    assert.ok(saved.changed.includes("규칙") && saved.changed.includes("페이스 조"), saved.changed.join(","));
    const mine = ok(await live.listMyRooms(dbFor(B), B), "B 방").find((item) => item.id === room);
    assert.equal(mine.paceLabel, "6:30");
    assert.deepEqual(live.ruleLines(mine.rules), settings.rules);
    assert.doesNotMatch(mine.description, /2222-3333/);
    // 내보낸 사람 목록(방장·부방장만): D 는 풀린 줄로 보임
    const bans = ok(await live.listRoomBans(dbFor(C), room), "C 내보낸 사람");
    const dBan = bans.find((ban) => ban.userId === D);
    assert.equal(dBan.reason, "ad");
    assert.ok(dBan.liftedAt, "풀린 줄");
    assert.equal(dBan.bannedBy, "시험방장");
    no(await live.listRoomBans(dbFor(B), room), "ROOM_MANAGER_REQUIRED", "멤버는 목록 못 봄");
    // 방장 활동 기록: 멤버 모두 · 사유는 방장만 · 신고한 줄은 "신고함"
    const logB = ok(await live.getRoomActionLog(dbFor(B), room), "B 기록");
    const kickB = logB.find((line) => line.action === "kick");
    assert.equal(kickB.reason, null);
    assert.equal(kickB.reportable, true);
    assert.equal(ok(await live.getRoomActionLog(dbFor(D), room), "D 기록").find((line) => line.id === kickB.id).reported, true);
    assert.equal(ok(await live.getRoomActionLog(dbFor(C), room), "C 기록").find((line) => line.id === kickB.id).reason, "ad");
    assert.match(logB.find((line) => line.action === "edit_info").detail ?? "", /규칙/);
    // 운영 화면: 관리자만
    assert.equal(await admin.checkAdmin(dbFor(B)), false);
    assert.equal(await admin.checkAdmin(dbFor(X)), true);
    no(await admin.listPlaceRequests(dbFor(B)), "ADMIN_REQUIRED", "멤버가 장소 요청 목록");
    const requests = ok(await admin.listPlaceRequests(dbFor(X)), "장소 요청 목록");
    assert.ok(requests.length >= 2);
    const placeId = ok(await admin.approvePlaceRequest(dbFor(X), requests[0].id, { name: "성미산 둘레길 입구", category: "trail", lat: 37.5671, lon: 126.9112 }), "승인").placeId;
    assert.deepEqual((await pg.query("select name, lat, lon, source from public.meet_places where id = $1", [placeId])).rows[0], { name: "성미산 둘레길 입구", lat: 37.5671, lon: 126.9112, source: "request" });
    no(await admin.rejectPlaceRequest(dbFor(X), requests[1].id, " "), "REASON_REQUIRED", "사유 없는 거절");
    ok(await admin.rejectPlaceRequest(dbFor(X), requests[1].id, "공공장소 아님"), "거절");
    const results = ok(await live.listNotifications(dbFor(requests[1].userId)), "요청한 사람 알림").filter((item) => item.kind === "place_request_result");
    assert.ok(results.some((item) => item.payload.reason === "공공장소 아님"), "거절 사유 알림");
    const reports = ok(await admin.listReports(dbFor(X)), "신고함");
    const chatReport = reports.find((row) => row.targetType === "CHAT" && row.targetId === maskedId);
    assert.equal(chatReport.reportCount, 3);
    assert.ok(reports.some((row) => row.targetType === "ROOM_ACTION" && row.priority === 5), "방장 행동 신고(우선 5)");
    assert.ok(reports.some((row) => row.targetType === "PROFILE" && row.targetId === B), "사람 신고");
    ok(await admin.decideReport(dbFor(X), { targetType: "CHAT", targetId: maskedId, confirm: false, note: "문맥상 괜찮음" }), "기각");
    assert.equal(ok(await live.listMessages(dbFor(C), room), "기각 뒤").some((message) => message.id === maskedId), true, "기각 → 말 되살림");
    no(await admin.decideReport(dbFor(X), { targetType: "PROFILE", targetId: B, confirm: true }), "SEVERITY_REQUIRED", "세기 없는 확정");
    const decided = ok(await admin.decideReport(dbFor(X), { targetType: "PROFILE", targetId: B, confirm: true, severity: "light" }), "사람 신고 확정");
    assert.equal(decided.decision, "ACTIONED");
    assert.equal(ok(await admin.listReports(dbFor(X)), "신고함 다시").some((row) => row.targetId === B || row.targetId === maskedId), false, "결정한 것은 빠짐");
    const sanctions = ok(await admin.listSanctions(dbFor(X)), "제재 목록");
    assert.equal(sanctions.find((row) => row.userId === D).appealStatus, "OPEN");
    const limits = ok(await admin.listPlanLimits(dbFor(X)), "한도");
    assert.equal(limits.find((row) => row.key === "chat_rooms").pass, 30);
    no(await admin.setPlanLimit(dbFor(B), "race_alerts", 3, 40), "ADMIN_REQUIRED", "멤버가 한도");
    ok(await admin.setPlanLimit(dbFor(X), "race_alerts", 3, null), "알림 한도 무제한");
    assert.equal(ok(await admin.listPlanLimits(dbFor(X)), "한도 다시").find((row) => row.key === "race_alerts").pass, null);
    ok(await admin.setPlanLimit(dbFor(X), "race_alerts", 3, 30), "되돌림");
    assert.deepEqual(ok(await admin.listMeetFlags(dbFor(X)), "스위치"), { "crew.create_conditions": false, "friend.on": false, "meet.create_min_temp": false, "meet.edit": false, "meet.legacy_rooms_enforce": false, "meet.seat_alert": false, "notify.app_push_enqueue": false, "ops.ui_errors": false, "talk.kick_hide": false, "talk.photo": false, "talk.place": false, "talk.poll": false, "talk.reply": false }, "새 스위치도 모두 꺼진 채");
    ok(await admin.setMeetFlag(dbFor(X), "meet.create_min_temp", true), "스위치 켬");
    assert.equal(ok(await admin.listMeetFlags(dbFor(X)), "스위치 다시")["meet.create_min_temp"], true);
    ok(await admin.setMeetFlag(dbFor(X), "meet.create_min_temp", false), "스위치 끔");
  });

  await t.test("나가기: 방장이 나가면 다음 사람에게 넘어감 · 남은 사람 3명 밑이면 대화 멈춤", async () => {
    assert.deepEqual(ok(await live.leaveRoom(dbFor(C), room), "C(방장) 나감"), { left: true, status: "open" });
    const members = ok(await live.listRoomMembers(dbFor(A), room), "남은 멤버");
    assert.equal(members.filter((member) => member.role === "leader").length, 1);
    ok(await live.leaveRoom(dbFor(B), room), "B 나감");
    const rest = ok(await live.listMyRooms(dbFor(A), A), "A 방");
    assert.equal(rest[0].status, "paused", "2명 = 대화 멈춤");
    no(await live.sendChat(dbFor(A), room, "둘만 남았어요"), "ROOM_NOT_OPEN", "2명 방");
  });

  await t.test("닉네임(§15-24): 중복 확인 · 저장 때 다시 확인 · 30일 바꾸기 · 금지어 목록이 사이트와 같음", async () => {
    // 손님(가입 전) 창구: anon 역할, IP 머리말
    const guest = {
      async rpc(fn, args = {}) {
        try {
          const rows = await pg.transaction(async (tx) => {
            await tx.query("select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true), set_config('request.headers', $1, true)", [JSON.stringify({ "cf-connecting-ip": "203.0.113.50" })]);
            await tx.exec("set local role anon");
            return (await tx.query(`select public.${ident(fn)}($1) as r`, [args.p])).rows;
          });
          return { data: plain(rows[0].r), error: null };
        } catch (error) { return { data: null, error: toDbError(error) }; }
      },
    };
    assert.equal(await live.nicknameCheck(guest, "시험멤버b"), "taken", "대소문자 다른 있는 이름");
    assert.equal(await live.nicknameCheck(guest, " 시험방장 "), "taken", "앞뒤 빈칸");
    assert.equal(await live.nicknameCheck(guest, "시험방장".normalize("NFD")), "taken", "NFD");
    assert.equal(await live.nicknameCheck(guest, "새벽닉네임"), "ok");
    assert.equal(await live.nicknameCheck(guest, "로봄지기"), "banned");
    // 금지어: 사이트 목록 = 서버 목록(서로 빠진 말 없음)
    const def = (await pg.query("select pg_get_functiondef('runningbom_private.nickname_banned(text)'::regprocedure) as d")).rows[0].d;
    const serverWords = [...def.slice(def.indexOf("array["), def.indexOf("]) w")).matchAll(/'([^']+)'/g)].map((m) => m[1]);
    assert.deepEqual([...serverWords].sort(), [...nickRules.NICKNAME_BANNED].sort(), "금지어 목록이 서버와 같음");
    for (const word of nickRules.NICKNAME_BANNED) {
      const probe = Array.from(word).length < 2 ? `가${word}` : word;
      assert.equal((await pg.query("select runningbom_private.nickname_banned(runningbom_private.nickname_norm($1)) as b", [probe])).rows[0].b, true, probe);
    }
    // 속도 제한: 같은 IP 1분 20번(위에서 4번 물음)
    let limited = 0;
    for (let i = 0; i < 20; i += 1) if ((await live.nicknameCheck(guest, `속도닉${i}`)) === "limited") limited += 1;
    assert.equal(limited, 4, "20번 넘으면 limited");
    // 저장 때 다시 확인: 회원 E(새 사람) 가입 — 남이 쓰는 이름 → taken, 금지어 → banned
    const E = id("e7");
    await pg.query("insert into auth.users(id, email, aud, role, created_at) values ($1, 'live-e7@example.invalid', 'authenticated', 'authenticated', now())", [E]);
    await pg.query("insert into auth.identities(provider_id, user_id, identity_data, provider) values ($1::text, $1::uuid, jsonb_build_object('sub', $1::text), 'kakao')", [E]);
    assert.equal(await auth.recordConsents(authFor(E), REQUIRED_CONSENTS), null);
    const input = { birthYear: 1990, birthdayPassed: null, regionCode: "서울 마포구" };
    assert.deepEqual(await auth.completeSignup(authFor(E), { nickname: "시험멤버b", ...input }), { ok: false, reason: "taken" });
    assert.deepEqual(await auth.completeSignup(authFor(E), { nickname: "공식러너", ...input }), { ok: false, reason: "banned" });
    assert.deepEqual(await auth.completeSignup(authFor(E), { nickname: "피 리", ...input }), { ok: false, reason: "invalid" });
    assert.deepEqual(await auth.completeSignup(authFor(E), { nickname: "새벽닉네임", ...input }), { ok: true });
    // 설정에서 바꾸기: 30일에 1번 · 예전 이름 예약
    assert.equal(ok(await live.getNicknameStatus(dbFor(E)), "E 상태").canChange, true);
    no(await live.changeNickname(dbFor(E), "시험방장"), "NICKNAME_TAKEN", "남의 이름으로");
    const changed = ok(await live.changeNickname(dbFor(E), "새벽닉둘"), "E 바꿈");
    assert.equal(changed.nickname, "새벽닉둘");
    assert.ok(changed.counted && changed.nextChangeAt);
    const soon = no(await live.changeNickname(dbFor(E), "새벽닉셋"), "NICKNAME_CHANGE_TOO_SOON", "30일 안 다시");
    assert.match(soon.hint ?? "", /^\d{4}-\d{2}-\d{2}$/, "hint = 다음 날짜");
    const state = ok(await live.getNicknameStatus(dbFor(E)), "E 상태 다시");
    assert.equal(state.canChange, false);
    assert.ok(state.nextChangeAt);
    assert.equal(await live.nicknameCheck(dbFor(A), "새벽닉네임"), "taken", "E 의 예전 이름은 30일 동안 남이 못 씀");
    assert.equal(await live.nicknameCheck(dbFor(E), "새벽닉네임"), "ok", "본인에게는 ok");
  });

  // ── ov13(대개편 13번): 새 표·함수마다 손님 / 다른 회원 / 본인 ──
  const P1 = id("a7"), P2 = id("b7"), P3 = id("c7"), P4 = id("d7");
  const call = (uid, fn, args) => dbFor(uid).rpc(fn, args);
  const yes = (result, label) => { assert.equal(result.error, null, `${label}: ${result.error?.message} ${result.error?.hint ?? ""}`); return result.data; };
  const nope = (result, code, label) => { assert.ok(result.error, `${label}: 통과되면 안 됨`); assert.equal(result.error.message, code, `${label}: ${result.error.message}`); return result.error; };
  const rows = (uid, sql, params = []) => as(uid, async (tx) => (await tx.query(sql, params)).rows);
  const guestRows = (sql, params = []) => pg.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claims', '', true), set_config('request.jwt.claim.sub', '', true)");
    await tx.exec("set local role anon");
    return (await tx.query(sql, params)).rows;
  });
  const sqlDate = async (expr) => String((await pg.query(`select (${expr})::text as d`)).rows[0].d);
  const TODAY = await sqlDate("runningbom_private.kst_today()");
  const day = (offset) => sqlDate(`runningbom_private.kst_today() + ${Number(offset)}`);
  const rules = (uid) => call(uid, "record_user_consent", { next_consent_type: "COMMUNITY_RULES", next_consent_version: "2026-10-18", next_action: "ACCEPTED" });

  await t.test("ov13 준비: 새 회원 4명(가입 길 그대로) · 새 프로필 기본값은 비공개", async () => {
    for (const [uid, nickname] of [[P1, "오버피일"], [P2, "오버피이"], [P3, "오버피삼"], [P4, "오버피사"]]) {
      await pg.query("insert into auth.users(id, email, aud, role, email_confirmed_at, created_at) values ($1, $2, 'authenticated', 'authenticated', now(), now() - interval '40 days')", [uid, `ov13-${uid.slice(-2)}@example.invalid`]);
      await pg.query("insert into auth.identities(provider_id, user_id, identity_data, provider) values ($1::text, $1::uuid, jsonb_build_object('sub', $1::text), 'kakao')", [uid]);
      assert.equal(await auth.recordConsents(authFor(uid), REQUIRED_CONSENTS), null, nickname);
      assert.deepEqual(await auth.completeSignup(authFor(uid), { nickname, birthYear: 1988, birthdayPassed: null, regionCode: "서울 마포구" }), { ok: true }, nickname);
    }
    assert.equal((await pg.query("select profile_visibility from public.profiles where user_id = $1", [P1])).rows[0].profile_visibility, "PRIVATE");
  });

  await t.test("ov13 ① 프로필: 손님은 회원 목록 못 받음 · 회원은 이름 4칸만 · 공개 칸은 공개로 둔 사람만", async () => {
    for (const table of ["profiles", "public_profiles", "member_handles"]) {
      await assert.rejects(guestRows(`select user_id from public.${table} limit 1`), /permission denied/, `손님 ${table}`);
    }
    // 다른 회원: 비공개(P1)여도 이름은 보임(톡방·피드에 이름) · 동네·가입 시각·회원 번호는 못 읽음
    assert.deepEqual(await rows(P2, "select nickname, profile_visibility from public.profiles where user_id = $1", [P1]), [{ nickname: "오버피일", profile_visibility: "PRIVATE" }]);
    for (const column of ["region_label", "region_code", "signup_completed_at", "member_no", "bio", "*"]) {
      await assert.rejects(rows(P2, `select ${column} from public.profiles where user_id = $1`, [P1]), /permission denied/, `남의 ${column}`);
    }
    await assert.rejects(rows(P1, "select region_label from public.profiles where user_id = $1", [P1]), /permission denied/, "본인도 표로는 못 읽음(서버 함수로)");
    assert.equal(ok(await live.getSignupState(dbFor(P1)), "본인 가입 상태").regionLabel, "서울 마포구", "본인 동네는 서버 함수로");
    // public_profiles: 이름은 보이고 자기소개 등은 공개로 둔 사람만
    assert.deepEqual(await rows(P2, "select nickname, bio, created_at from public.public_profiles where user_id = $1", [P1]), [{ nickname: "오버피일", bio: null, created_at: null }]);
    assert.deepEqual(yes(await call(P1, "set_profile_privacy", { p_profile_visibility: "PUBLIC" }), "P1 공개로"), { profile_visibility: "PUBLIC", neighborhood_visibility: "SIGUNGU" });
    assert.equal((await rows(P2, "select bio from public.public_profiles where user_id = $1", [P1]))[0].bio, "", "공개로 두면 자기소개 칸이 채워짐");
    nope(await call(P1, "set_profile_privacy", { p_profile_visibility: "EVERYONE" }), "INVALID_INPUT", "모르는 값");
    yes(await call(P1, "set_profile_privacy", { p_profile_visibility: "PRIVATE" }), "다시 비공개");
    // 차단한 사이: 이름 줄도 안 보임
    await rows(P2, "insert into public.blocks(blocker_id, blocked_id) values ($1, $2)", [P2, P4]);
    assert.deepEqual(await rows(P2, "select user_id from public.profiles where user_id = $1", [P4]), []);
    assert.deepEqual(await rows(P4, "select user_id from public.profiles where user_id = $1", [P2]), [], "차단당한 쪽에서도");
    await rows(P2, "delete from public.blocks where blocker_id = $1 and blocked_id = $2", [P2, P4]);
    // 톡방 이름 띄우기(lib/live 가 profiles 의 user_id·nickname 을 읽음)는 그대로
    assert.equal((await rows(A, "select nickname from public.profiles where user_id = $1", [B]))[0].nickname, "시험멤버B");
  });

  let plan;
  await t.test("ov13 ② 플랜: 직접 쓰기 막힘 · save_plan · 진행 중 한도 · 저장 개수 한도 · 상태 바꾸기", async () => {
    await assert.rejects(rows(P1, "insert into public.plans(user_id, kind, origin, title, start_on, end_on, engine_version, plan_json) values ($1, 'run', 'custom', 'x', current_date, current_date + 7, 1, '{}')", [P1]), /permission denied/, "직접 insert");
    const start = await day(-2), end = await day(40);
    const args = { p_kind: "run", p_origin: "custom", p_title: "첫 10K", p_start_on: start, p_end_on: end, p_engine_version: 2, p_plan: { weeks: 6 } };
    plan = yes(await call(P1, "save_plan", args), "P1 플랜").id;
    nope(await call(P1, "save_plan", { ...args, p_replace: false }), "PASS_REQUIRED:custom_plan_run", "무료 진행 중 1개");
    const again = yes(await call(P1, "save_plan", { ...args, p_title: "다시 10K" }), "바꿔 저장(앞 것 보관)");
    assert.equal(again.archived, 1);
    yes(await call(P1, "set_plan_status", { p_plan_id: again.id, p_status: "archived" }), "새 것 보관");
    yes(await call(P1, "set_plan_status", { p_plan_id: plan, p_status: "active" }), "첫 것 다시 진행");
    nope(await call(P2, "set_plan_status", { p_plan_id: plan, p_status: "done" }), "NOT_FOUND", "남의 플랜");
    nope(await call(P1, "save_plan", { ...args, p_plan: JSON.stringify([1, 2]) }), "INVALID_INPUT", "모양 틀림");
    assert.deepEqual(await rows(P2, "select id from public.plans where id = $1", [plan]), [], "남의 플랜은 안 보임");
    await assert.rejects(guestRows("select id from public.plans"), /permission denied/);
    // 저장 개수 한도(plan_limits 'plans_stored' — 시험에서는 3으로 낮춤)
    await pg.query("update public.plan_limits set free_limit = 3 where key = 'plans_stored'");
    yes(await call(P1, "save_plan", { ...args, p_origin: "template", p_template_id: "first-5k" }), "세 번째");
    nope(await call(P1, "save_plan", { ...args, p_origin: "template", p_template_id: "half" }), "PLAN_STORE_FULL", "네 번째");
    await pg.query("update public.plan_limits set free_limit = 30 where key = 'plans_stored'");
    // 오늘 첫 방문 플랜 고르기(save_first_plan)도 그대로 돎
    assert.ok(yes(await call(P2, "save_first_plan", { p_title: "첫 5K", p_start_on: TODAY, p_end_on: await day(56), p_engine_version: 1, p_plan: { source: "web-today-pick" } }), "P2 첫 플랜"));
  });

  let sessions;
  await t.test("ov13 ③ plan_sessions: 넣기 · 끝냄 · 건너뜀 · 옮김 · 자동 조정 · 되돌리기 · 남은 안 됨", async () => {
    const list = [
      { on_date: await day(-1), week_no: 1, kind: "easy", workout_id: "easy-30", target_minutes: 30, pace_min_sec: 400, pace_max_sec: 440 },
      { on_date: TODAY, week_no: 1, kind: "interval", workout_id: "int-400x6", target_minutes: 40 },
      { on_date: await day(1), week_no: 1, kind: "rest" },
      { on_date: await day(3), week_no: 1, kind: "long", target_km: 12.5 },
    ];
    assert.deepEqual(yes(await call(P1, "put_plan_sessions", { p_plan_id: plan, p_sessions: JSON.stringify(list) }), "넣기"), { removed: 0, added: 4, total: 4 });
    sessions = await rows(P1, "select id, on_date::text, kind, day_no, status from public.plan_sessions where plan_id = $1 order by on_date", [plan]);
    assert.equal(sessions.length, 4);
    assert.equal(sessions[0].day_no, new Date(`${sessions[0].on_date}T00:00:00Z`).getUTCDay(), "요일은 서버가 날짜로 계산");
    nope(await call(P1, "put_plan_sessions", { p_plan_id: plan, p_sessions: JSON.stringify([{ on_date: await day(400), week_no: 1, kind: "easy" }]) }), "INVALID_INPUT", "기간 밖");
    nope(await call(P1, "put_plan_sessions", { p_plan_id: plan, p_sessions: JSON.stringify([{ on_date: TODAY, week_no: 1, kind: "easy", target_minutes: 900 }]) }), "INVALID_INPUT", "600분 넘음");
    // 남·손님
    nope(await call(P2, "put_plan_sessions", { p_plan_id: plan, p_sessions: "[]" }), "NOT_FOUND", "남의 플랜에 넣기");
    nope(await call(P2, "mark_session", { p_session_id: sessions[0].id, p_status: "done" }), "NOT_FOUND", "남의 일정 끝냄");
    assert.deepEqual(await rows(P2, "select id from public.plan_sessions where plan_id = $1", [plan]), []);
    await assert.rejects(guestRows("select id from public.plan_sessions"), /permission denied/);
    await assert.rejects(rows(P1, "update public.plan_sessions set status = 'done' where id = $1", [sessions[0].id]), /permission denied/, "직접 고치기");
    // 본인: 어제 건너뜀 · 되돌림 · 끝냄
    yes(await call(P1, "mark_session", { p_session_id: sessions[0].id, p_status: "skipped", p_note: "비" }), "건너뜀");
    nope(await call(P1, "mark_session", { p_session_id: sessions[0].id, p_status: "done" }), "SESSION_NOT_PLANNED", "건너뛴 것을 바로 끝냄");
    yes(await call(P1, "mark_session", { p_session_id: sessions[0].id, p_status: "planned" }), "되돌림");
    yes(await call(P1, "mark_session", { p_session_id: sessions[0].id, p_status: "done" }), "기록 없이 끝냄");
    nope(await call(P1, "mark_session", { p_session_id: sessions[3].id, p_status: "done" }), "SESSION_IN_FUTURE", "사흘 뒤를 끝냄");
    // 옮김: 롱런을 이틀 뒤로 → 새 줄 · 되돌리면 새 줄 사라짐
    const moved = yes(await call(P1, "mark_session", { p_session_id: sessions[3].id, p_status: "moved", p_to_date: await day(5) }), "옮김");
    assert.ok(moved.new_id);
    assert.deepEqual(await rows(P1, "select on_date::text, status, moved_from from public.plan_sessions where id = $1", [moved.new_id]), [{ on_date: await day(5), status: "planned", moved_from: sessions[3].id }]);
    nope(await call(P1, "mark_session", { p_session_id: sessions[2].id, p_status: "moved", p_to_date: await day(30) }), "INVALID_MOVE", "2주 넘게");
    yes(await call(P1, "mark_session", { p_session_id: sessions[3].id, p_status: "planned" }), "옮김 취소");
    assert.deepEqual(await rows(P1, "select id from public.plan_sessions where id = $1", [moved.new_id]), [], "옮겨 간 줄 지움");
    // 자동 조정: 인터벌 → 쉬운 달리기 20분, 되돌리면 원래대로
    yes(await call(P1, "mark_session", { p_session_id: sessions[1].id, p_status: "auto_changed", p_note: "어제 빠져서 가볍게", p_changes: { kind: "easy", target_minutes: 20 } }), "자동 조정");
    assert.deepEqual(await rows(P1, "select kind, target_minutes, status, original->>'kind' as was from public.plan_sessions where id = $1", [sessions[1].id]), [{ kind: "easy", target_minutes: 20, status: "auto_changed", was: "interval" }]);
    nope(await call(P1, "mark_session", { p_session_id: sessions[2].id, p_status: "auto_changed", p_changes: { target_minutes: 9999 } }), "INVALID_INPUT", "바꿀 값 범위");
    yes(await call(P1, "mark_session", { p_session_id: sessions[1].id, p_status: "planned" }), "조정 취소");
    assert.deepEqual(await rows(P1, "select kind, target_minutes, original from public.plan_sessions where id = $1", [sessions[1].id]), [{ kind: "interval", target_minutes: 40, original: null }]);
    // 다시 짜기: 오늘부터의 예정 줄만 바뀌고 끝낸 어제 줄은 남음
    const redo = yes(await call(P1, "put_plan_sessions", { p_plan_id: plan, p_from: TODAY, p_sessions: JSON.stringify([{ on_date: TODAY, week_no: 1, kind: "easy", target_minutes: 25 }]) }), "다시 짜기");
    assert.deepEqual(redo, { removed: 3, added: 1, total: 2 });
    sessions = await rows(P1, "select id, on_date::text, kind, status from public.plan_sessions where plan_id = $1 order by on_date", [plan]);
    assert.deepEqual(sessions.map((row) => row.status), ["done", "planned"]);
  });

  let runId;
  await t.test("ov13 ④ 달린 기록: 손으로 적기 · 파일 요약(원본·좌표 없음) · 중복 · 고치기 · 지우기 · 남은 안 됨", async () => {
    const at = `${TODAY}T00:00:30+09:00`; // 오늘 0시 직후(새벽에 돌려도 '앞날'이 아님)
    const logged = yes(await call(P1, "log_run", { p: { completed_at: at, duration_sec: 1800, distance_km: 5.2, feel: 4, note: "가볍게", plan_session_id: sessions[1].id } }), "적기 + 오늘 훈련 끝냄");
    assert.equal(logged.session_done, true);
    runId = logged.id;
    assert.deepEqual(await rows(P1, "select status, activity_id from public.plan_sessions where id = $1", [sessions[1].id]), [{ status: "done", activity_id: runId }]);
    assert.deepEqual(await rows(P1, "select source, duration_minutes, avg_pace_sec, feel from public.activities where id = $1", [runId]), [{ source: "SELF_LOGGED", duration_minutes: 30, avg_pace_sec: 346, feel: 4 }]);
    const hash = "ab".repeat(32);
    const file = { completed_at: `${await day(-3)}T06:00:00+09:00`, duration_sec: 3000, distance_km: 10.01, source: "FILE_IMPORT", file_kind: "gpx", import_hash: hash, avg_hr: 151, elevation_gain_m: 42 };
    const imported = yes(await call(P1, "log_run", { p: file }), "파일 요약");
    assert.equal(imported.duplicate, false);
    assert.deepEqual(yes(await call(P1, "log_run", { p: file }), "같은 파일 다시"), { id: imported.id, duplicate: true, session_done: false });
    nope(await call(P1, "log_run", { p: { ...file, import_hash: "cd".repeat(32), points: [[37.5, 126.9]] } }), "INVALID_INPUT", "좌표는 안 받음");
    nope(await call(P1, "log_run", { p: { ...file, import_hash: null } }), "INVALID_INPUT", "파일인데 지문 없음");
    nope(await call(P1, "log_run", { p: { completed_at: at, duration_sec: 10 } }), "INVALID_INPUT", "10초");
    nope(await call(P1, "log_run", { p: { completed_at: "2099-01-01T00:00:00Z", duration_sec: 1800 } }), "INVALID_INPUT", "앞날");
    // 직접 쓰기(앱 길): FILE_IMPORT 는 막힘 · 남의 일정에 잇기 막힘 · SELF_LOGGED 는 그대로 됨
    const direct = (uid, source, sessionId = null) => rows(uid, "insert into public.activities(id, user_id, local_uuid, kind, duration_minutes, source, completed_at, client_created_at, plan_session_id) values (gen_random_uuid(), $1, gen_random_uuid(), 'run', 20, $2, now(), now(), $3)", [uid, source, sessionId]);
    await assert.rejects(direct(P1, "FILE_IMPORT"), /row-level security/, "FILE_IMPORT 직접");
    await assert.rejects(direct(P2, "SELF_LOGGED", sessions[0].id), /plan session not owned/, "남의 일정에 잇기");
    await direct(P2, "SELF_LOGGED");
    // 남·손님
    assert.deepEqual(await rows(P2, "select id from public.activities where id = $1", [runId]), []);
    nope(await call(P2, "update_run", { p_id: runId, p: { feel: 1 } }), "NOT_FOUND", "남의 기록 고침");
    nope(await call(P2, "delete_run", { p_id: runId }), "NOT_FOUND", "남의 기록 지움");
    await assert.rejects(guestRows("select id from public.activities"), /permission denied/);
    // 고치기 · 지우기(끝낸 일정은 예정으로)
    yes(await call(P1, "update_run", { p_id: runId, p: { distance_km: 6, note: "조금 더" } }), "고침");
    assert.deepEqual(await rows(P1, "select distance_km::text as km, avg_pace_sec, note from public.activities where id = $1", [runId]), [{ km: "6.000", avg_pace_sec: 300, note: "조금 더" }]);
    nope(await call(P1, "update_run", { p_id: runId, p: { source: "FILE_IMPORT" } }), "INVALID_INPUT", "출처는 못 바꿈");
    assert.deepEqual(yes(await call(P1, "delete_run", { p_id: runId }), "지움"), { id: runId, reopened_sessions: 1 });
    assert.equal((await rows(P1, "select status from public.plan_sessions where id = $1", [sessions[1].id]))[0].status, "planned");
    // 하루 30개
    for (let i = 0; i < 28; i += 1) yes(await call(P3, "log_run", { p: { completed_at: at, duration_sec: 600 + i } }), `P3 ${i}`);
    yes(await call(P3, "log_run", { p: { completed_at: at, duration_sec: 900 } }), "P3 29");
    yes(await call(P3, "log_run", { p: { completed_at: at, duration_sec: 901 } }), "P3 30");
    nope(await call(P3, "log_run", { p: { completed_at: at, duration_sec: 902 } }), "RUN_RATE_LIMIT", "31번째");
  });

  await t.test("ov13 ⑤ 내 대회: 넣기·고치기 · 알림 한도 · 개수 한도 · 남은 안 됨", async () => {
    const first = yes(await call(P1, "save_my_race", { p_race_id: "2027-seoul-marathon", p: { status: "registered", race_date: "2027-03-21", course: "풀", goal_sec: 14400 } }), "넣기");
    assert.equal(first.created, true);
    assert.equal(first.status, "registered");
    const edited = yes(await call(P1, "save_my_race", { p_race_id: "2027-seoul-marathon", p: { goal_sec: 13800, note: "4시간 안" } }), "고치기");
    assert.equal(edited.created, false);
    assert.equal(edited.course, "풀", "빠진 칸은 그대로");
    nope(await call(P1, "save_my_race", { p_race_id: "Seoul Marathon!", p: {} }), "INVALID_INPUT", "id 모양");
    nope(await call(P1, "save_my_race", { p_race_id: "x-race", p: { goal_sec: 120 } }), "INVALID_INPUT", "2분 목표");
    nope(await call(P1, "save_my_race", { p_race_id: "x-race", p: { result_activity_id: "00000000-0000-4000-8000-000000000000" } }), "NOT_FOUND", "없는 기록");
    for (const race of ["r-a", "r-b", "r-c"]) yes(await call(P1, "save_my_race", { p_race_id: race, p: { alert: true } }), race);
    nope(await call(P1, "save_my_race", { p_race_id: "r-d", p: { alert: true } }), "LIMIT_RACE_ALERTS", "무료 알림 3개");
    await pg.query("update public.plan_limits set free_limit = 5 where key = 'my_races'");
    yes(await call(P1, "save_my_race", { p_race_id: "r-d" }), "다섯 번째");
    nope(await call(P1, "save_my_race", { p_race_id: "r-e" }), "LIMIT_MY_RACES", "여섯 번째");
    await pg.query("update public.plan_limits set free_limit = 20 where key = 'my_races'");
    assert.deepEqual(await rows(P2, "select race_id from public.my_races where user_id = $1", [P1]), [], "남의 대회는 안 보임");
    await assert.rejects(guestRows("select race_id from public.my_races"), /permission denied/);
    await assert.rejects(rows(P1, "insert into public.my_races(user_id, race_id) values ($1, 'direct')", [P1]), /permission denied/, "직접 넣기");
    assert.equal(yes(await call(P2, "remove_my_race", { p_race_id: "2027-seoul-marathon" }), "남의 것 지우기"), false);
    assert.equal(yes(await call(P1, "remove_my_race", { p_race_id: "r-d" }), "지우기"), true);
    assert.equal((await rows(P1, "select count(*)::integer as n from public.my_races")).at(0).n, 4);
  });

  await t.test("ov13 ⑥ 피드: 규칙 동의 · 연락처 가림 · 도배 · 응원 · 댓글 · 차단 · 신고 3명 가림 · 손님", async () => {
    nope(await call(P1, "create_feed_post", { p_body: "첫 글" }), "RULES_REQUIRED", "규칙 동의 전");
    for (const uid of [P1, P2, P3, P4]) await rules(uid);
    const run = yes(await call(P1, "log_run", { p: { completed_at: `${TODAY}T00:01:00+09:00`, duration_sec: 2700, distance_km: 9 } }), "기록");
    const post = yes(await call(P1, "create_feed_post", { p_body: "한강 9km 달렸어요 같이 뛸 분 010-9876-5432", p_topic: "러닝일상", p_region: "서울", p_activity_id: run.id }), "글");
    assert.equal(post.masked, true);
    assert.equal(post.warning, "연락처는 톡방 안에서만");
    const [saved] = await rows(P1, "select body, run_km::text as km, run_sec, run_pace_sec from public.posts where id = $1", [post.id]);
    assert.doesNotMatch(saved.body, /9876/);
    assert.deepEqual([saved.km, saved.run_sec, saved.run_pace_sec], ["9.00", 2700, 300]);
    nope(await call(P1, "create_feed_post", { p_body: "x".repeat(301) }), "INVALID_INPUT", "301자");
    yes(await call(P1, "create_feed_post", { p_body: "둘째 글" }), "둘째");
    nope(await call(P1, "create_feed_post", { p_body: "둘째 글" }), "POST_DUPLICATE", "같은 글");
    yes(await call(P1, "create_feed_post", { p_body: "셋째 글" }), "셋째");
    nope(await call(P1, "create_feed_post", { p_body: "넷째 글" }), "POST_RATE_LIMIT", "1분 3개");
    await pg.query("update public.posts set created_at = created_at - interval '2 minutes' where author_id = $1", [P1]);
    // 목록: 다른 회원(P2)이 봄, 응원·댓글
    const feed = yes(await call(P2, "list_feed", { p_scope: "all" }), "P2 피드");
    const mine = feed.find((row) => row.id === post.id);
    assert.equal(mine.author_nickname, "오버피일", "비공개 프로필이어도 글쓴이 이름");
    assert.equal(mine.mine, false);
    assert.equal(yes(await call(P2, "list_feed", { p_scope: "region", p_region: "서울" }), "서울").some((row) => row.id === post.id), true);
    assert.equal(yes(await call(P2, "list_feed", { p_scope: "region", p_region: "부산" }), "부산").some((row) => row.id === post.id), false);
    assert.equal(yes(await call(P1, "list_feed", { p_scope: "mine", p_limit: 2 }), "내 글 2개").length, 2, "나눠 받기");
    const page = yes(await call(P1, "list_feed", { p_scope: "mine", p_limit: 2 }), "첫 쪽");
    const next = yes(await call(P1, "list_feed", { p_scope: "mine", p_limit: 2, p_before: page[1].created_at, p_before_id: page[1].id }), "다음 쪽");
    assert.equal(next.some((row) => page.some((seen) => seen.id === row.id)), false, "겹치지 않음");
    assert.deepEqual(yes(await call(P2, "cheer_post", { p_post_id: post.id }), "응원"), { cheered: true, cheer_count: 1 });
    assert.deepEqual(yes(await call(P2, "cheer_post", { p_post_id: post.id, p_on: false }), "응원 끔"), { cheered: false, cheer_count: 0 });
    yes(await call(P2, "cheer_post", { p_post_id: post.id }), "다시 응원");
    const comment = yes(await call(P2, "add_feed_comment", { p_post_id: post.id, p_body: "멋져요! 메일 run@example.com" }), "댓글");
    assert.equal(comment.masked, true);
    const comments = yes(await call(P1, "list_feed_comments", { p_post_id: post.id }), "댓글 목록");
    assert.equal(comments.length, 1);
    assert.doesNotMatch(comments[0].body, /example\.com/);
    nope(await call(P1, "delete_feed_comment", { p_comment_id: comment.id }), "NOT_FOUND", "남의 댓글 지우기");
    nope(await call(P2, "add_feed_comment", { p_post_id: post.id, p_body: "x".repeat(201) }), "INVALID_INPUT", "201자");
    const after = yes(await call(P1, "list_feed", { p_scope: "mine" }), "내 글 다시").find((row) => row.id === post.id);
    assert.deepEqual([after.cheer_count, after.comment_count, after.mine], [1, 1, true]);
    // 손님: 피드 함수 못 부름 · 공개 글 보기(public_posts)는 그대로, 이름도 붙음(프로필 비공개와 무관)
    await assert.rejects(guestRows("select * from public.list_feed()"), /permission denied/);
    const open = await guestRows("select author_nickname, author_handle from public.public_posts where id = $1", [post.id]);
    assert.equal(open[0].author_nickname, "오버피일");
    assert.ok(open[0].author_handle);
    // 차단: P2 가 P1 을 막으면 P1 글이 안 보이고 응원도 안 됨
    await rows(P2, "insert into public.blocks(blocker_id, blocked_id) values ($1, $2)", [P2, P1]);
    assert.equal(yes(await call(P2, "list_feed", {}), "차단 뒤").some((row) => row.author_id === P1), false);
    nope(await call(P2, "cheer_post", { p_post_id: post.id }), "NOT_FOUND", "차단한 사람 글에 응원");
    await rows(P2, "delete from public.blocks where blocker_id = $1 and blocked_id = $2", [P2, P1]);
    // 신고 서로 다른 3명 → 자동 가림 → 목록에서 빠짐
    for (const uid of [P2, P3, P4]) yes(await call(uid, "submit_report", { next_target_type: "POST", next_target_id: post.id, next_reason: "광고", next_details: "" }), `신고 ${uid.slice(-2)}`);
    assert.equal(yes(await call(P2, "list_feed", {}), "가림 뒤").some((row) => row.id === post.id), false);
    assert.equal((await pg.query("select status from public.posts where id = $1", [post.id])).rows[0].status, "QUARANTINED");
    // 내 글 지우기
    const extra = yes(await call(P4, "create_feed_post", { p_body: "지울 글" }), "P4 글");
    nope(await call(P1, "delete_feed_post", { p_post_id: extra.id }), "NOT_FOUND", "남의 글 지우기");
    assert.equal(yes(await call(P4, "delete_feed_post", { p_post_id: extra.id }), "지움"), true);
    assert.equal(yes(await call(P4, "list_feed", { p_scope: "mine" }), "지운 뒤").some((row) => row.id === extra.id), false);
  });

  await t.test("ov13 ⑦ 주간 연속: 목표 주 n회 · 한 달에 한 번 쉼은 이어짐 · 남의 것 안 섞임", async () => {
    const thisWeek = await sqlDate("runningbom_private.kst_today() - ((extract(dow from runningbom_private.kst_today())::integer - 1 + 7) % 7)");
    const weekAgo = async (n) => sqlDate(`'${thisWeek}'::date - ${7 * n}`);
    assert.deepEqual(yes(await call(P4, "set_weekly_goal", { p_goal: 1 }), "목표 1"), { weekly_goal: 1 });
    nope(await call(P4, "set_weekly_goal", { p_goal: 9 }), "INVALID_INPUT", "주 9회");
    for (const n of [3, 2]) yes(await call(P4, "log_run", { p: { completed_at: `${await weekAgo(n)}T08:00:00+09:00`, duration_sec: 1500 } }), `${n}주 전`);
    let streak = yes(await call(P4, "get_week_streak", { p_week_start: 1, p_weeks: 4 }), "연속");
    assert.equal(streak.weekly_goal, 1);
    assert.equal(streak.streak, 2, "3·2주 전 채움, 지난주는 그 달 첫 빠짐이라 쉼(이어짐)");
    assert.deepEqual(streak.weeks.map((week) => [week.count, week.met, week.rest]), [[1, true, false], [1, true, false], [0, false, true], [0, false, false]]);
    assert.equal(streak.this_week.left, 1);
    yes(await call(P4, "log_run", { p: { completed_at: new Date().toISOString(), duration_sec: 1500 } }), "오늘");
    streak = yes(await call(P4, "get_week_streak", {}), "오늘 뒤");
    assert.equal(streak.streak, 3);
    assert.equal(streak.best, 3);
    assert.equal(streak.this_week.left, 0);
    assert.equal(yes(await call(P2, "get_week_streak", {}), "P2").streak, 0, "남의 기록은 안 섞임");
    await assert.rejects(guestRows("select public.get_week_streak()"), /permission denied/);
  });

  await t.test("ov13 ⑧ 도배 막기(차단·톡 신고 횟수) · 방 채널 실시간은 그 방 사람만 · 안 읽은 수", async () => {
    // 차단: 하루 30명
    await pg.query("insert into auth.users(id, aud, role) select gen_random_uuid(), 'authenticated', 'authenticated' from generate_series(1, 31)");
    const others = (await pg.query("select id from auth.users where email is null order by id limit 31")).rows.map((row) => row.id);
    for (const other of others.slice(0, 30)) await pg.query("insert into public.blocks(blocker_id, blocked_id) values ($1, $2)", [P3, other]);
    await assert.rejects(rows(P3, "insert into public.blocks(blocker_id, blocked_id) values ($1, $2)", [P3, others[30]]), /BLOCK_RATE_LIMIT/, "31번째 차단");
    await pg.query("delete from public.blocks where blocker_id = $1", [P3]);
    // 톡 신고: 1시간 20개(옛 방 daily 에 남의 말 21개 — 시험 준비는 트리거 잠시 끄고)
    await pg.exec("alter table public.chat_messages disable trigger user");
    const messageIds = (await pg.query("insert into public.chat_messages(room_id, sender_id, body) select 'daily', $1, '말 ' || g from generate_series(1, 21) g returning id", [P4])).rows.map((row) => row.id);
    await pg.exec("alter table public.chat_messages enable trigger user");
    for (const message of messageIds.slice(0, 20)) await pg.query("insert into public.chat_reports(reporter_id, message_id, reason) values ($1, $2, '광고')", [P3, message]);
    await assert.rejects(rows(P3, "insert into public.chat_reports(reporter_id, message_id, reason) values ($1, $2, '광고')", [P3, messageIds[20]]), /REPORT_RATE_LIMIT/, "21번째 신고");
    // 방 채널: 스위치 꺼짐 = 보내지 않음, 켜면 room:<id> 로 · 그 방을 못 읽는 사람은 채널 글을 못 봄
    const channel = (uid, topic) => as(uid, async (tx) => { await tx.query("select set_config('realtime.topic', $1, true)", [topic]); return (await tx.query("select topic, event from realtime.messages where topic = realtime.topic()")).rows; });
    await pg.query("insert into public.chat_messages(room_id, sender_id, body) values ('daily', $1, '스위치 꺼짐')", [P4]).catch(() => null);
    assert.equal((await pg.query("select count(*)::integer as n from realtime.messages")).rows[0].n, 0, "꺼져 있으면 0");
    await pg.query("update public.feature_flags set enabled = true where key = 'meet.room_broadcast'");
    await pg.query("update public.chat_messages set status = 'QUARANTINED' where id = $1", [messageIds[0]]);
    assert.deepEqual((await pg.query("select topic, event from realtime.messages")).rows, [{ topic: "room:daily", event: "UPDATE" }], "켜면 방 채널로");
    await pg.query("insert into realtime.messages(topic, extension, event, payload) values ($1, 'broadcast', 'INSERT', '{}')", [`room:${room}`]);
    assert.equal((await channel(A, `room:${room}`)).length, 1, "크루방 멤버는 봄");
    assert.deepEqual(await channel(Y, `room:${room}`), [], "멤버 아니면 0");
    assert.deepEqual(await channel(Y, "room:o-busan"), [], "다른 채널 이름으로도 0");
    await pg.query("update public.feature_flags set enabled = false where key = 'meet.room_broadcast'");
    // 안 읽은 수: 내 방마다 한 줄
    const unread = yes(await call(A, "count_my_unread_by_room", {}), "A 안 읽음");
    assert.ok(unread.some((line) => line.room_id === room && typeof line.unread === "number"));
    assert.deepEqual(yes(await call(P1, "count_my_unread_by_room", {}), "방 없는 사람"), []);
    await assert.rejects(guestRows("select * from public.count_my_unread_by_room()"), /permission denied/);
  });

  // ── v2s(대개편 v2 서버 2차): 정모 열기 2단계 · 톡방 4묶음 · 동네·대회 방 — 손님 / 다른 회원 / 본인 ──
  await t.test("v2s 정모 열기(핀) · 정모 방은 참석자만 · 톡방 4묶음 · 동네·대회 방 · 옛 목록엔 안 섞임", async () => {
    for (const uid of [P2, P3, P4]) yes(await rules(uid), "규칙 동의");
    await pg.query("update public.feature_flags set enabled = true where key = 'meet.pin_anywhere'");   // 지도에서 고른 곳(약관 시행일부터 켬)
    const startsAt = await sqlDate("((runningbom_private.kst_today() + 3) + time '07:00') at time zone 'Asia/Seoul'");
    const input = { pin: { lat: 37.5501, lon: 126.9101, label: "망원 유수지 입구" }, region_code: "서울 마포구", starts_at: startsAt, title: "v2s 망원 새벽", capacity: 12, min_members: 3, distance_m: 8000, pace_groups: ["5:30", "walkrun"], with_room: true };
    // 손님은 새 함수 못 부름
    for (const sql of ["select public.create_meetup_at('{}'::jsonb)", "select * from public.list_room_groups()", "select public.join_dong_room('서울 마포구', true)", "select public.join_race_room('x', true)"]) {
      await assert.rejects(guestRows(sql), /permission denied/, sql);
    }
    nope(await call(P2, "create_meetup_at", { p: { ...input, capacity: 1 } }), "MEETUP_CAPACITY", "인원 1");
    nope(await call(P2, "create_meetup_at", { p: { ...input, pin: { lat: 37.55, lon: 126.9, label: "010-1234-5678 앞" } } }), "PIN_LABEL_PRIVATE", "연락처 핀");
    nope(await call(P2, "create_meetup_at", { p: { ...input, home: "x" } }), "INVALID_INPUT", "모르는 칸");
    const made = yes(await call(P2, "create_meetup_at", { p: input }), "P2 정모 열기");
    assert.match(made.room_id, live.V2S_ROOM_ID);
    const [meetup] = await rows(P3, "select pin_label, capacity2, min_members2, going_count2, pace_groups, distance_m2 from public.meetups where id = $1", [made.meetup_id]);
    assert.deepEqual(meetup, { pin_label: "망원 유수지 입구", capacity2: 12, min_members2: 3, going_count2: 1, pace_groups: ["5:30", "walkrun"], distance_m2: 8000 }, "남도 새 칸을 읽음");
    nope(await call(P3, "join_room", { p_room_id: made.room_id, p_rules_agreed: true }), "MEETUP_ROOM_ONLY", "참석 전 정모 방");
    await pg.query("update public.feature_flags set enabled = true where key = 'meet.room_min_members'");   // 켜면 1명부터 대화
    yes(await call(P3, "join_meetup", { p_meetup_id: made.meetup_id }), "P3 참석");
    yes(await call(P3, "send_chat", { p_room_id: made.room_id, p_body: "정모 방 첫 말" }), "P3 정모 방 말(2명)");
    await pg.query("update public.feature_flags set enabled = false where key = 'meet.room_min_members'");
    assert.equal((await rows(P3, "select count(*)::integer as n from public.chat_messages where room_id = $1", [made.room_id]))[0].n, 1, "참석자는 읽음");
    assert.equal((await rows(P4, "select count(*)::integer as n from public.chat_messages where room_id = $1", [made.room_id]))[0].n, 0, "다른 회원은 0줄");
    // 톡방 4묶음
    const p3 = yes(await call(P3, "list_room_groups", {}), "P3 목록");
    const mine = p3.find((line) => line.grp === "mine" && line.room_id === made.room_id);
    assert.equal(mine.last_body, "정모 방 첫 말");
    assert.ok(p3.some((line) => line.grp === "meetup_race" && line.room_id === made.room_id), "정모·대회 묶음");
    assert.ok(p3.some((line) => line.grp === "topic" && line.room_id === "daily"), "주제 묶음(옛 앱 방)");
    assert.ok(p3.some((line) => line.grp === "dong" && line.room_id === null && line.title === "서울 마포구 러너"), "아직 없는 동네 방은 빈 줄");
    const p4 = yes(await call(P4, "list_room_groups", {}), "P4 목록");
    assert.equal(p4.some((line) => line.room_id === made.room_id), false, "남의 정모 방은 안 보임");
    assert.equal(p4.filter((line) => line.joined === false).every((line) => line.last_body === null && line.unread === null), true, "안 들어간 방은 글 내용 없음");
    // 동네 · 대회 방
    const dong = yes(await call(P2, "join_dong_room", { p_region_code: "서울 마포구", p_rules_agreed: true }), "P2 동네 방");
    assert.equal(yes(await call(P4, "join_dong_room", { p_region_code: "서울 마포구", p_rules_agreed: true }), "P4 동네 방").room_id, dong.room_id, "같은 동네 = 같은 방");
    nope(await call(P4, "join_dong_room", { p_region_code: "없는 동네", p_rules_agreed: true }), "INVALID_REGION", "없는 동네");
    const raceId = (await pg.query("select race_id from public.chat_rooms where room_type = 'race' order by race_date, race_id limit 1")).rows[0].race_id;
    assert.match(yes(await call(P4, "join_race_room", { p_race_id: raceId, p_rules_agreed: true }), "P4 대회 방").room_id, live.V2S_ROOM_ID);
    nope(await call(P4, "join_race_room", { p_race_id: "no-such-race", p_rules_agreed: true }), "ROOM_NOT_FOUND", "없는 대회");
    nope(await call(P4, "admin_upsert_race_room", { p_race_id: "fake", p_title: "가짜", p_race_date: TODAY }), "ADMIN_REQUIRED", "운영자만 대회 방");
    nope(await call(P4, "admin_create_topic_room", { p_title: "가짜 주제" }), "ADMIN_REQUIRED", "운영자만 주제 방");
    // 옛 화면(lib/live listRooms)에는 새 방이 안 섞임 · 옛 함수 그대로
    const old = ok(await live.listRooms(dbFor(P4)), "옛 방 목록");
    assert.ok(old.length > 0 && old.every((room) => !live.V2S_ROOM_ID.test(room.id)), "옛 목록에 새 방 없음");
    assert.equal((await pg.query("select count(*)::integer as n from public.chat_rooms where room_type = 'race'")).rows[0].n > 0, true, "대회 방 씨앗 있음");
    await ageMessages();
    nope(await call(P4, "send_chat", { p_room_id: dong.room_id, p_body: "2명 방" }), "ROOM_NOT_OPEN", "스위치 꺼짐 = 3명부터(옛 동작)");
  });

  // ── 8 모임·톡방 창구(lib/live/meet-v2.ts) — 화면이 부를 함수 그대로 진짜 SQL 에 ──
  await t.test("8 창구(meet-v2): 정모 열기 2단계 → 참석하면 정모 방 · 4묶음 · 동네 방 · 피드 쪽 나누기 · 응원 · 댓글", async () => {
    const m2 = await import("../lib/live/meet-v2.ts");
    const startsAt = await sqlDate("to_char(((runningbom_private.kst_today() + 4) + time '06:30') at time zone 'Asia/Seoul' at time zone 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"')");
    const input = { pin: { lat: 37.5175, lon: 126.9707, label: "이촌 한강공원  입구" }, regionCode: "서울 용산구", startsAt, title: "창구 시험 정모", capacity: 6, minMembers: 3, distanceM: 10_000, paceGroups: ["6:00", "4:30"], withRoom: true };
    // 보내기 전 검사에 걸리면 서버까지 안 감 · 서버도 같은 코드로 막음
    assert.equal((await m2.createMeetupAt(dbFor(P4), { ...input, capacity: 101 })).error.code, "MEETUP_CAPACITY");
    nope(await call(P4, "create_meetup_at", { p: m2.meetupV2Payload({ ...input, capacity: 101 }) }), "MEETUP_CAPACITY", "서버도 같은 코드");
    nope(await call(P4, "create_meetup_at", { p: m2.meetupV2Payload({ ...input, paceGroups: ["2:29"] }) }), "MEETUP_PACE", "서버 페이스 경계");
    const made = ok(await m2.createMeetupAt(dbFor(P4), input), "P4 정모(창구)");
    assert.match(made.roomId, live.V2S_ROOM_ID);
    assert.deepEqual(made.pin, { lat: 37.5175, lon: 126.9707, label: "이촌 한강공원 입구" }, "빈칸 하나로");
    assert.equal(made.regionCode, "서울 용산구");
    // 참석 → 정모 방에 저절로 · 4묶음 '정모·대회' 에 보임
    ok(await live.joinMeetup(dbFor(P3), made.meetupId), "P3 참석");
    const p3 = ok(await m2.listRoomGroups(dbFor(P3), "서울 용산구"), "P3 4묶음");
    assert.ok(p3.meetup_race.some((line) => line.roomId === made.roomId && line.roomType === "meetup" && line.joined), "정모 방(참석자)");
    assert.ok(p3.mine.some((line) => line.roomId === made.roomId), "내 방에도");
    const dongLine = (groups) => groups.dong.find((line) => line.roomType === "dong" && line.regionCode === "서울 용산구");
    assert.equal(dongLine(p3)?.roomId, null, "용산 동네 방은 아직 없음(빈 줄)");
    // 동네 방: 처음 들어가는 사람이 만듦 · 다음 사람은 같은 방
    const d1 = ok(await m2.joinDongRoom(dbFor(P3), "서울 용산구", true), "P3 용산 동네 방");
    assert.match(d1.roomId, live.V2S_ROOM_ID);
    assert.equal(ok(await m2.joinDongRoom(dbFor(P4), "서울 용산구", true), "P4 같은 방").roomId, d1.roomId);
    assert.equal(dongLine(ok(await m2.listRoomGroups(dbFor(P3), "서울 용산구"), "다시 4묶음"))?.roomId, d1.roomId, "만든 뒤엔 그 방");
    assert.equal((await m2.joinDongRoom(dbFor(P3), "없는 동네", true)).error.code, "INVALID_REGION");
    assert.equal((await m2.joinRaceRoom(dbFor(P3), "no-such-race", true)).error.code, "ROOM_NOT_FOUND");
    // 남의 정모 방은 안 보임(참석 안 한 P1)
    assert.equal(ok(await m2.listRoomGroups(dbFor(P1)), "P1 4묶음").meetup_race.some((line) => line.roomId === made.roomId), false);
    // 피드: 쓰기 → 쪽 나누기(겹침 0) → 응원 켜고 끄기 → 댓글 → 지우기
    const post = ok(await m2.createFeedPost(dbFor(P3), { body: "창구 시험 글 이촌 10km", topic: "러닝일상", region: "서울" }), "P3 글");
    assert.equal(post.masked, false);
    const first = ok(await m2.listFeed(dbFor(P2), { limit: 2 }), "P2 첫 쪽");
    assert.equal(first.posts.length, 2);
    assert.ok(first.next, "다음 쪽 있음");
    const second = ok(await m2.listFeed(dbFor(P2), { limit: 2, cursor: first.next }), "P2 다음 쪽");
    assert.equal(second.posts.some((p) => first.posts.some((q) => q.id === p.id)), false, "겹치지 않음");
    assert.ok(ok(await m2.listFeed(dbFor(P2), { scope: "region", region: "서울", limit: 50 }), "서울").posts.some((p) => p.id === post.id));
    assert.deepEqual(ok(await m2.cheerPost(dbFor(P2), post.id, true), "응원"), { cheered: true, cheerCount: 1 });
    assert.deepEqual(ok(await m2.cheerPost(dbFor(P2), post.id, false), "응원 끄기"), { cheered: false, cheerCount: 0 });
    const comment = ok(await m2.addFeedComment(dbFor(P2), post.id, "같이 뛰어요"), "댓글");
    const comments = ok(await m2.listFeedComments(dbFor(P3), post.id), "댓글 목록");
    assert.deepEqual(comments.map((c) => [c.id, c.body, c.mine]), [[comment.id, "같이 뛰어요", false]]);
    assert.equal(ok(await m2.deleteFeedComment(dbFor(P2), comment.id), "댓글 지우기"), true);
    assert.equal(ok(await m2.deleteFeedPost(dbFor(P3), post.id), "글 지우기"), true);
    assert.equal(ok(await m2.listFeed(dbFor(P2), { scope: "region", region: "서울", limit: 50 }), "지운 뒤").posts.some((p) => p.id === post.id), false);
  });

  // ── v2s 2차 나머지(피드 2판 · 사진 1장 · 저절로 올리기 · 웹 알림 바탕) — 손님 / 다른 회원 / 본인 ──
  await t.test("v2s 피드 2차(feed-v2) · 알림 바탕 웹 + 앱(notify-v2): 스위치 꺼짐 = 옛 동작 · 사진 1장 · 신고 숨김 · 손님은 프리미엄 오픈만 · 앱 기기는 회원만", async () => {
    const f2 = await import("../lib/live/feed-v2.ts");
    const n2 = await import("../lib/live/notify-v2.ts");
    const m2 = await import("../lib/live/meet-v2.ts");
    const guest = dbFor(null);
    await pg.query("update public.posts set created_at = created_at - interval '5 minutes' where created_at > now() - interval '1 day'");
    // 피드 설정: 기본 꺼짐 · 스위치 꺼짐이면 설정을 켜도 기록이 글이 되지 않음(옛 동작)
    assert.deepEqual(ok(await f2.getFeedPrefs(dbFor(P2)), "P2 설정"), { autoPostRuns: false, autoRegion: null, switchOn: false });
    ok(await f2.setFeedPrefs(dbFor(P2), { autoPostRuns: true, autoRegion: "서울" }), "P2 저절로 켬");
    ok(await f2.setFeedPrefs(dbFor(P1), { autoPostRuns: true }), "P1 저절로 켬(탈퇴 시험용)");
    const off = yes(await call(P2, "log_run", { p: { completed_at: new Date(Date.now() - 3_600_000).toISOString(), duration_sec: 1800, distance_km: 5 } }), "꺼짐 기록");
    assert.equal(ok(await f2.listFeedV2(dbFor(P2), { scope: "mine", limit: 50 }), "P2 내 글").posts.some((p) => p.activityId === off.id), false, "꺼짐 → 글 없음");
    // 저절로 올리기(스위치 켬): 본인 기록 → 공개 글 하나 · 기록 id 는 본인만 · 다시 끔
    await pg.query("update public.feature_flags set enabled = true where key = 'feed.auto_post_runs'");
    const on = yes(await call(P2, "log_run", { p: { completed_at: new Date(Date.now() - 3_600_000).toISOString(), duration_sec: 2730, distance_km: 9.1, title: "망원 저녁" } }), "켜짐 기록");
    await pg.query("update public.feature_flags set enabled = false where key = 'feed.auto_post_runs'");
    const autoMine = ok(await f2.listFeedV2(dbFor(P2), { scope: "mine", limit: 50 }), "P2 내 글 2").posts.find((p) => p.activityId === on.id);
    assert.deepEqual([autoMine?.autoPosted, autoMine?.body, autoMine?.region], [true, "망원 저녁 9.1km · 45:30 · 5:00/km", "서울"]);
    const autoSeen = ok(await f2.listFeedV2(dbFor(P3), { limit: 50 }), "P3 피드").posts.find((p) => p.id === autoMine.id);
    assert.deepEqual([autoSeen?.autoPosted, autoSeen?.activityId, autoSeen?.mine], [true, null, false], "남에게는 기록 id 없음");
    // 사진 1장: 글 → 올림(Storage 흉내) → 붙임 → 2판 목록 · 손님 공개 보기
    const post = ok(await m2.createFeedPost(dbFor(P3), { body: "사진 시험 글 성산 7km", region: "서울" }), "P3 글");
    const path = f2.feedPhotoPath(P3, post.id, "0f0f0f0f-1111-4222-8333-444444444444");
    await pg.query("insert into storage.objects(bucket_id, name, metadata) values ('runningbom-posts', $1, '{\"size\":120000,\"mimetype\":\"image/jpeg\"}')", [path]);
    assert.equal((await f2.attachFeedPhoto(dbFor(P3), { postId: post.id, objectPath: path, width: 2049, height: 10, byteSize: 120_000 })).error.code, "FEED_PHOTO_INVALID", "보내기 전 검사");
    assert.equal((await f2.attachFeedPhoto(dbFor(P3), { postId: post.id, objectPath: path, width: 1600, height: 1200, byteSize: 99 })).error.code, "FEED_PHOTO_NOT_UPLOADED", "크기 다름");
    ok(await f2.attachFeedPhoto(dbFor(P3), { postId: post.id, objectPath: path, width: 1600, height: 1200, byteSize: 120_000, alt: "성산 다리" }), "사진 붙임");
    assert.equal((await f2.attachFeedPhoto(dbFor(P3), { postId: post.id, objectPath: path, width: 1600, height: 1200, byteSize: 120_000 })).error.code, "FEED_PHOTO_ONE");
    const otherPath = f2.feedPhotoPath(P4, post.id, "0f0f0f0f-1111-4222-8333-555555555555");
    assert.equal((await f2.attachFeedPhoto(dbFor(P4), { postId: post.id, objectPath: otherPath, width: 10, height: 10, byteSize: 10 })).error.code, "NOT_FOUND", "남의 글에 붙이기");
    assert.equal((await f2.removeFeedPhoto(dbFor(P4), post.id)).error.code, "NOT_FOUND", "남의 사진 떼기");
    const seen = ok(await f2.listFeedV2(dbFor(P4), { limit: 50 }), "P4 피드").posts.find((p) => p.id === post.id);
    assert.deepEqual(seen?.photo, { objectPath: path, width: 1600, height: 1200, alt: "성산 다리" });
    assert.equal((await guestRows("select media from public.public_posts where id = $1", [post.id]))[0].media.length, 1, "손님 공개 보기에도 1장");
    assert.equal((await f2.listFeedV2(guest, {})).error.code, "NOT_ALLOWED", "손님은 피드 2판 못 부름(권한 없음)");
    // 신고하면 신고한 사람 목록에서만 빠짐
    ok(await f2.reportFeed(dbFor(P4), { type: "POST", id: post.id }, "광고"), "P4 신고");
    assert.equal(ok(await f2.listFeedV2(dbFor(P4), { limit: 50 }), "신고 뒤 P4").posts.some((p) => p.id === post.id), false);
    assert.equal(ok(await f2.listFeedV2(dbFor(P2), { limit: 50 }), "신고 뒤 P2").posts.some((p) => p.id === post.id), true);
    assert.deepEqual(ok(await f2.removeFeedPhoto(dbFor(P3), post.id), "사진 떼기"), [path]);

    // 웹 알림 바탕: 손님은 프리미엄 오픈만 · 회원 고르기 · 남의 구독 못 건드림 · 스위치 꺼짐이라 보낼 줄 0
    const keys = (tag) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/live-${tag}-0123456789abcdef`, p256dh: "B" + tag.padEnd(86, "A"), auth: tag.padEnd(22, "k") });
    assert.deepEqual(ok(await n2.pushSubscribe(guest, keys("g1"), { guest: true }), "손님 구독"), { guest: true, topics: ["premium_open"] });
    nope(await dbFor(null).rpc("push_subscribe", { p_endpoint: keys("g2").endpoint, p_p256dh: keys("g2").p256dh, p_auth: keys("g2").auth, p_topics: ["meetup_eve"] }), "GUEST_TOPIC", "손님 정모 알림");
    assert.equal((await n2.getNotifyPrefs(guest)).error.code, "NOT_ALLOWED", "손님 고르기 읽기 막힘(권한 없음)");
    assert.equal((await n2.pushSubscribe(guest, { ...keys("g3"), endpoint: "https://evil.example.com/push/0123456789abcdef01" })).error.code, "PUSH_INVALID");
    assert.deepEqual(ok(await n2.pushSubscribe(dbFor(P2), keys("p2"), { topics: ["meetup_eve", "dong_meetup"] }), "P2 구독"), { guest: false, topics: ["dong_meetup", "meetup_eve"] });
    ok(await n2.pushSubscribe(dbFor(P1), keys("p1"), { topics: ["premium_open"] }), "P1 구독(탈퇴 시험용)");
    const mine = ok(await n2.getNotifyPrefs(dbFor(P2), keys("p2").endpoint), "P2 고르기");
    assert.deepEqual([mine.prefs.meetup_eve, mine.prefs.good_time, mine.devices, mine.thisDevice, mine.switchOn], [true, false, 1, true, false]);
    assert.equal(ok(await n2.getNotifyPrefs(dbFor(P3), keys("p2").endpoint), "P3 고르기").thisDevice, false, "남의 기기 아님");
    assert.equal(ok(await n2.pushUnsubscribe(dbFor(P3), { endpoint: keys("p2").endpoint, auth: keys("zz").auth }), "P3 끊기"), false, "남의 구독 못 끊음");
    assert.equal((await n2.pushSubscribe(dbFor(P3), { ...keys("zz"), endpoint: keys("p2").endpoint })).error.code, "PUSH_INVALID", "남의 구독 못 덮음");
    assert.deepEqual(ok(await n2.setNotifyPrefs(dbFor(P2), { good_time: true, goodTimeHour: 6 }), "P2 고르기 바꿈"), { good_time: true, race_open: false, meetup_eve: true, dong_meetup: true, premium_open: false, goodTimeHour: 6 });
    assert.equal((await n2.setNotifyPrefs(dbFor(P2), { goodTimeHour: 4 })).error.code, "INVALID_INPUT");
    assert.equal((await pg.query("select runningbom_private.push_enqueue_premium_open() as n")).rows[0].n, 0, "스위치 꺼짐 → 쌓지 않음");
    assert.equal((await pg.query("select count(*)::integer as n from runningbom_private.push_outbox")).rows[0].n, 0, "보낼 줄 0");
    await assert.rejects(rows(P2, "select * from runningbom_private.push_subscriptions"), /permission denied/, "구독 표 직접 읽기 막힘");
    assert.equal(ok(await n2.pushUnsubscribe(dbFor(P2), { endpoint: keys("p2").endpoint, auth: null }), "P2 끊기"), true);
    // 앱 기기(FCM 토큰): 회원만 · 고르기는 웹과 같은 표 · 남의 기기 못 지움
    const token = (tag) => `live-${tag}:APA91b${"x".repeat(140)}`;
    assert.equal((await n2.appPushRegister(guest, token("g"))).error.code, "NOT_ALLOWED", "손님은 앱 기기 등록 못 함");
    assert.deepEqual(ok(await n2.appPushRegister(dbFor(P2), token("p2"), { appVersion: "0.24.0", topics: ["race_open"] }), "P2 앱 등록"), { topics: ["race_open"] });
    const both = ok(await n2.getNotifyPrefs(dbFor(P2)), "P2 고르기(앱 뒤)");
    assert.deepEqual([both.prefs.race_open, both.prefs.meetup_eve, both.appDevices, both.appSwitchOn], [true, false, 1, false], "앱에서 고르면 웹 고르기도 같이");
    ok(await n2.appPushRegister(dbFor(P1), token("p1")), "P1 앱 등록(탈퇴 시험용)");
    assert.equal(ok(await n2.appPushUnregister(dbFor(P3), token("p2")), "P3 앱 해지"), false, "남의 기기 못 지움");
    assert.equal((await pg.query("select runningbom_private.push_enqueue('race_open', 'live-app', '시험') as n")).rows[0].n, 0, "앱 스위치 꺼짐 → 0");
    assert.equal(ok(await n2.appPushUnregister(dbFor(P2), token("p2")), "P2 앱 해지"), true);
  });

  // ── v2s ⑱ 톡 창구(lib/live/talk-v2.ts) — 방장 · 부방장 · 왕관 · 가림 · 들어오는 방식 · 접힌 창 숫자를 진짜 SQL 에 ──
  await t.test("v2s ⑱ 톡 창구(talk-v2): 손님 막힘 · 왕관 · @불림 숫자 · 가리기(글 남음) · 멤버는 관리 못 함 · 승인 방 · 딱지 찾기", async () => {
    const tk = await import("../lib/live/talk-v2.ts");
    for (const sql of ["select * from public.talk_unread_counts()", "select * from public.talk_find_rooms()", "select public.talk_room_info('daily')"]) {
      await assert.rejects(guestRows(sql), /permission denied/, sql);
    }
    const room = yes(await call(P1, "create_crew_room", { p_title: "톡 창구 시험", p_description: "", p_rules: "", p_region_code: "서울 마포구", p_rules_agreed: true }), "P1 크루방").room_id;
    for (const uid of [P2, P3, P4]) assert.equal(ok(await tk.talkJoin(dbFor(uid), room, true), "들어가기").state, "joined");
    assert.equal(ok(await tk.talkSetCoLeader(dbFor(P1), room, P2, true), "부방장").limit, 3);
    no(await tk.talkSetCoLeader(dbFor(P2), room, P3, true), "ROOM_LEADER_REQUIRED", "부방장은 부방장 못 세움");
    const badges = ok(await tk.talkBadges(dbFor(P4), { roomId: room }), "왕관");
    assert.deepEqual([badges.get(P1).crown, badges.get(P2).crown, badges.get(P4).crown], ["gold", "silver", null]);
    await ageMessages();
    await pg.query("update public.chat_members set last_read_at = now() - interval '1 minute' where user_id = $1 and room_id = $2", [P4, room]);
    const sent = yes(await call(P3, "send_chat", { p_room_id: room, p_body: "@오버피사 내일 7시 어때요" }), "P3 말");
    const [count] = ok(await tk.talkUnreadCounts(dbFor(P4), [room]), "P4 숫자");
    assert.equal(count.unread >= 1 && count.mentioned, true, "@불림 · 안 읽은 수(실시간 없이)");
    no(await tk.talkHideMessage(dbFor(P3), sent.id), "ROOM_MANAGER_REQUIRED", "멤버는 가리기 못 함");
    assert.equal(ok(await tk.talkHideMessage(dbFor(P2), sent.id, true, "시험"), "부방장 가리기").hidden, true);
    const msgs = await dbFor(P4).query("chat_messages", { select: tk.TALK_MESSAGE_COLUMNS, filters: [{ col: "id", op: "eq", value: sent.id }] });
    assert.equal(msgs.data.length, 1, "글은 남음");
    assert.equal(msgs.data[0].body, tk.HIDDEN_BODY);
    assert.equal(tk.isHidden(msgs.data[0]), true);
    assert.equal(ok(await tk.talkModLog(dbFor(P2), room), "관리 기록").some((line) => line.action === "hide" && line.source === "talk"), true);
    no(await tk.talkModLog(dbFor(P4), room), "ROOM_MANAGER_REQUIRED", "멤버는 관리 기록 못 봄");
    assert.deepEqual(ok(await tk.talkSetRoomTags(dbFor(P1), room, ["slow", "beginner"]), "딱지"), ["beginner", "slow"]);
    assert.equal(ok(await tk.talkFindRooms(dbFor(P4), { tags: ["beginner"] }), "찾기").some((card) => card.roomId === room), true);
    assert.equal(ok(await tk.talkSetJoinMode(dbFor(P1), room, "approval"), "승인 방").joinMode, "approval");
    ok(await tk.talkKick(dbFor(P2), room, P4, "other"), "부방장 내보내기");
    no(await live.joinRoom(dbFor(P4), room, true), "ROOM_JOIN_APPROVAL", "옛 들어가기는 승인 방에서 막힘");
    assert.equal(ok(await tk.talkJoin(dbFor(P4), room, true), "요청").state, "pending");
    assert.equal(ok(await tk.talkJoinRequests(dbFor(P2), room), "요청 목록")[0].userId, P4);
    assert.equal(ok(await tk.talkDecideJoin(dbFor(P2), room, P4, true), "받기").state, "joined");
    const info = ok(await tk.talkRoomInfo(dbFor(P4), room), "창 머리");
    assert.deepEqual([info.myRole, info.joinMode, info.inviteCode, info.pendingJoins], ["member", "approval", null, null]);
  });

  await t.test("⑱ 맞추기 창구(sync-v2): 블록 줄 · 두 기기 나중 것 · 되돌리기 · 가져오기 · 내 것 · 즐겨찾기 · 설정 · 이어 하기 · 합친 기록 · 남 안 섞임", async () => {
    const sv = await import("../lib/live/sync-v2.ts");
    const now = Date.now();
    const run = { id: "b2", kind: "run", title: "템포런", min: 30, workout: { mode: "run", kind: "tempo", min: 30, source: "fit", steps: [{ kind: "main", min: 20, effort: "tempo" }] } };
    const pcBlocks = [{ id: "b1", kind: "warmup", title: "준비", min: 8, moves: [{ moveId: "leg-swing", sec: 30, sets: 1, restSec: 0 }] }, run, { id: "b3", kind: "strength", title: "근력", min: 15 }];
    const phoneBlocks = [pcBlocks[2], pcBlocks[0], pcBlocks[1]];
    // 보내기 전 바이트 셈 = 서버 octet_length(jsonb::text)
    const bytes = (await pg.query("select octet_length($1::jsonb::text) as n", [JSON.stringify(pcBlocks)])).rows[0].n;
    assert.equal(sv.jsonbBytes(pcBlocks), bytes, "jsonbBytes = 서버 바이트");
    // PC 가 짬 → 폰이 가져옴 → 폰이 순서 바꿈 → PC 의 늦은 옛 고침은 버려지고 서버 줄을 받음
    assert.equal(ok(await sv.putLines(dbFor(P1), [{ id: "day-1", date: TODAY, slot: "am", blocks: pcBlocks, updatedAt: now - 20_000 }], TODAY), "PC 넣기")[0].applied, true);
    const first = ok(await sv.pullSync(dbFor(P1)), "폰 처음 가져오기");
    assert.deepEqual(first.lines.map((l) => [l.id, l.rev, l.blocks.length]), [["day-1", 1, 3]]);
    assert.equal(ok(await sv.putLines(dbFor(P1), [{ id: "day-1", date: TODAY, slot: "am", blocks: phoneBlocks, updatedAt: now - 10_000 }], TODAY), "폰 고침")[0].applied, true);
    const late = ok(await sv.putLines(dbFor(P1), [{ id: "day-1", date: TODAY, slot: "am", blocks: [run], updatedAt: now - 15_000 }], TODAY), "PC 늦은 고침")[0];
    assert.deepEqual([late.applied, late.line.rev, late.line.blocks.map((b) => b.id)], [false, 2, ["b3", "b1", "b2"]], "나중 것(폰)이 남음");
    const back = ok(await sv.revertLine(dbFor(P1), "day-1"), "되돌리기");
    assert.deepEqual([back.rev, back.blocks.map((b) => b.id), back.canRevert], [3, ["b1", "b2", "b3"], true]);
    const since = ok(await sv.pullSync(dbFor(P1), first.nextSince), "since 가져오기");
    assert.deepEqual(since.lines.map((l) => [l.id, l.rev]), [["day-1", 3]]);
    assert.equal(since.full, false);
    // 서버도 몸 자료 · 위치를 막음(창구를 거치지 않아도)
    nope(await call(P1, "sync_put_lines", { p_lines: [{ id: "x", date: TODAY, blocks: [{ id: "a", kind: "run", workout: { weight_kg: 70 } }], client_ms: now }] }), "BODY_DATA_NOT_STORED", "서버 몸 자료");
    nope(await call(P1, "sync_put_lines", { p_lines: [{ id: "x", date: TODAY, blocks: [{ id: "a", kind: "fly" }], client_ms: now }] }), "INVALID_INPUT", "서버 블록 종류");
    // 하루 2줄(아침 · 저녁)까지
    ok(await sv.putLines(dbFor(P1), [{ id: "day-2", date: TODAY, slot: "pm", seq: 1, blocks: [{ id: "w", kind: "walk", title: "걷기", min: 20 }], updatedAt: now }], TODAY), "저녁 줄");
    assert.equal((await sv.putLines(dbFor(P1), [{ id: "day-3", date: TODAY, slot: null, blocks: [], updatedAt: now }], TODAY)).error.code, "SYNC_DAY_FULL");
    // 내 것 · 즐겨찾기 · 설정 · 이어 하기
    assert.equal(ok(await sv.putItem(dbFor(P1), { kind: "day", id: "my-day", name: "퇴근 런 하루", body: { blocks: phoneBlocks }, updatedAt: now }), "내 하루 저장").applied, true);
    ok(await sv.putItem(dbFor(P1), { kind: "routine", id: "knee", name: "무릎 지킴", body: { group: "strength", min: 10, moves: [{ moveId: "bridge", reps: 12, sets: 2, restSec: 30 }] }, updatedAt: now }), "내 루틴");
    ok(await sv.putItem(dbFor(P1), { kind: "workout", id: "hill6", name: "언덕 6개", body: run.workout, updatedAt: now }), "내 훈련");
    assert.equal(ok(await sv.setFavorite(dbFor(P1), "course", "hangang-banpo-5k", true), "코스 즐겨찾기").on, true);
    assert.equal(ok(await sv.putSettings(dbFor(P1), { metronome_bpm: 180, auto_blocks: "ask", voice_on: true }), "설정").settings.metronome_bpm, 180);
    assert.equal((await sv.putSettings(dbFor(P1), { metronome_bpm: 221 })).error.code, "INVALID_INPUT");
    nope(await call(P1, "sync_put_settings", { p_patch: { metronome_bpm: 221 } }), "INVALID_INPUT", "서버 bpm 경계");
    assert.equal(ok(await sv.putResume(dbFor(P1), { lineId: "day-1", date: TODAY, blockIndex: 1, stepIndex: 0, sec: 95, summary: { left_blocks: 2 }, updatedAt: now }), "멈춘 자리").resume.sec, 95);
    const all = ok(await sv.pullSync(dbFor(P1)), "다른 기기 처음 가져오기");
    assert.deepEqual([all.lines.length, all.items.length, all.favorites.length, all.settings.settings.auto_blocks, all.resume.blockIndex], [2, 3, 1, "ask", 1]);
    assert.equal(ok(await sv.clearResume(dbFor(P1)), "자리 비움").resume.cleared, true);
    // 합친 기록: 타이머 + 워치(파일) → 한 카드 → [워치 거리로] → [따로 두기]
    const at = new Date(Date.now() - 3 * 3_600_000);
    const timer = yes(await call(P1, "log_run", { p: { completed_at: at.toISOString(), duration_sec: 1800, distance_km: 4.85 } }), "타이머 기록").id;
    const watchAt = new Date(at.getTime() + 41_000).toISOString();
    const watch = yes(await call(P1, "log_run", { p: { completed_at: watchAt, duration_sec: 1841, distance_km: 5.03, source: "FILE_IMPORT", file_kind: "fit", import_hash: "b".repeat(64), avg_hr: 158, cadence_spm: 176, elevation_gain_m: 12 } }), "워치 기록").id;
    const rule = sv.sameRun({ completedAt: at.toISOString(), durationSec: 1800 }, { completedAt: watchAt, durationSec: 1841 });
    const merged = ok(await sv.mergeRuns(dbFor(P1), timer, watch), "합치기");
    assert.deepEqual([rule.same, rule.overlapPct, rule.startGapSec], [true, merged.overlapPct, merged.startGapSec], "창구 규칙 = 서버 규칙");
    assert.deepEqual([merged.merged.distanceKm, merged.merged.durationSec, merged.merged.avgHr, merged.merged.cadenceSpm, merged.merged.elevationGainM], [4.85, 1800, 158, 176, 12]);
    assert.equal(ok(await sv.mergeRuns(dbFor(P1), timer, watch, "watch"), "워치 거리로").merged.distanceKm, 5.03);
    assert.equal(ok(await sv.splitRuns(dbFor(P1), timer), "따로 두기").split, true);
    assert.equal(ok(await sv.pullSync(dbFor(P1)), "따로 둔 뒤").merges.length, 0);
    ok(await sv.mergeRuns(dbFor(P1), timer, watch), "다시 묶기");
    // 다른 회원 · 손님
    const other = ok(await sv.pullSync(dbFor(P2)), "P2 가져오기");
    assert.deepEqual([other.lines.length, other.items.length, other.favorites.length, other.settings, other.resume, other.merges.length], [0, 0, 0, null, null, 0]);
    assert.equal((await sv.revertLine(dbFor(P2), "day-1")).error.code, "NOT_FOUND");
    assert.equal((await sv.mergeRuns(dbFor(P2), timer, watch)).error.code, "NOT_FOUND");
    // [오늘은 쉬기]: 폰에서 켬 → PC 가 가져와 연속 기록 날짜로 · 늦은 옛 고침 버림 · 되돌리기 · 남은 못 봄
    assert.equal(ok(await sv.setRestDay(dbFor(P1), TODAY, true, now - 5_000, TODAY), "쉬기").day.rest, true);
    assert.equal(ok(await sv.setRestDay(dbFor(P1), TODAY, false, now - 9_000, TODAY), "늦은 옛 고침").applied, false);
    assert.deepEqual(sv.restDates(ok(await sv.pullSync(dbFor(P1)), "쉬는 날 가져오기").restDays), [TODAY], "YYYY-MM-DD 그대로");
    assert.equal(ok(await sv.setRestDay(dbFor(P1), TODAY, false, now, TODAY), "쉬기 풂").day.rev, 2);
    assert.equal(ok(await sv.revertRestDay(dbFor(P1), TODAY), "되돌리기").rest, true);
    assert.equal(ok(await sv.pullSync(dbFor(P2)), "P2").restDays.length, 0);
    assert.equal((await sv.revertRestDay(dbFor(P2), TODAY)).error.code, "NOT_FOUND");
    const guest = await pg.transaction(async (tx) => { await tx.exec("set local role anon"); try { await tx.query("select public.sync_pull(null)"); return "통과"; } catch (error) { return error.code; } });
    assert.equal(guest, "42501", "손님은 못 부름");
  });

  await t.test("⑲ 게시판 창구(board-v2): 꺼짐 = BOARD_OFF · 글 · 목록 · 댓글 · 답글 1단 · 추천/취소 · 내 글 추천 거절 · 손님 읽기(사용자 id 없음) · 피드에 안 섞임", async () => {
    const bv = await import("../lib/live/board-v2.ts");
    const asGuest = { ...dbFor(P2), async rpc(fn, args = {}) {
      const named = Object.keys(args).map((key, index) => `${ident(key)} => $${index + 1}`);
      try { return { data: plain(await guestRows(`select * from public.${ident(fn)}(${named.join(", ")})`, Object.values(args))), error: null }; }
      catch (error) { return { data: null, error: toDbError(error) }; }
    } };
    assert.equal(ok(await bv.boardEnabled(dbFor(P2)), "스위치 읽기"), false);
    assert.equal((await bv.listBoard(dbFor(P2))).error.code, "BOARD_OFF");
    assert.equal((await bv.listBoard(asGuest)).error.code, "BOARD_OFF");
    await pg.query("update public.feature_flags set enabled = true where key = 'board.enabled'");
    assert.equal(ok(await bv.boardEnabled(dbFor(P2)), "켠 뒤"), true);
    assert.equal((await bv.createBoardPost(dbFor(P2), { cat: "공지", title: "공지 글", body: "본문" })).error.code, "NOTICE_ADMIN_ONLY");
    assert.equal((await bv.createBoardPost(dbFor(P2), { cat: "질문", title: "한", body: "본문" })).error.code, "INVALID_INPUT");
    const saved = ok(await bv.createBoardPost(dbFor(P2), { cat: "질문", title: "첫 하프 페이스", body: "하프 처음인데 페이스 어떻게 잡나요?" }), "글쓰기");
    assert.equal(saved.masked, false);
    const list = ok(await bv.listBoard(dbFor(P3)), "목록");
    assert.equal(list[0].id, saved.id);
    assert.deepEqual([list[0].cat, list[0].title, list[0].authorId, list[0].mine, list[0].linkOk], ["질문", "첫 하프 페이스", P2, false, true]);
    assert.equal(ok(await bv.searchBoard(dbFor(P3), "하프"), "찾기").length, 1);
    assert.equal((await bv.searchBoard(dbFor(P3), "하")).error.code, "SEARCH_TOO_SHORT");
    const c1 = ok(await bv.addBoardComment(dbFor(P3), saved.id, "5분 30초부터요"), "댓글");
    const r1 = ok(await bv.addBoardComment(dbFor(P4), saved.id, "@오버피삼 맞아요", c1.id), "답글");
    const r2 = ok(await bv.addBoardComment(dbFor(P2), saved.id, "고마워요", r1.id), "답글의 답글");
    assert.deepEqual([r1.parentId, r2.parentId], [c1.id, c1.id], "답글 1단");
    const comments = ok(await bv.listBoardComments(dbFor(P2), saved.id), "댓글 목록");
    assert.deepEqual(comments.map((c) => c.parentId), [null, c1.id, c1.id]);
    assert.equal(comments[2].isPostAuthor, true);
    assert.equal(bv.nextCommentCursor(comments).afterId, c1.id);
    assert.equal((await bv.recommendPost(dbFor(P2), saved.id)).error.code, "OWN_POST");
    assert.deepEqual(ok(await bv.recommendPost(dbFor(P3), saved.id), "추천"), { recommended: true, upCount: 1, best: false });
    assert.deepEqual(ok(await bv.recommendPost(dbFor(P3), saved.id, false), "취소"), { recommended: false, upCount: 0, best: false });
    const post = ok(await bv.getBoardPost(dbFor(P3), saved.id), "글 하나");
    assert.deepEqual([post.body, post.commentCount, post.recommended], ["하프 처음인데 페이스 어떻게 잡나요?", 3, false]);
    // 손님: 읽기만 · 사용자 id 없음
    const guestList = ok(await bv.listBoard(asGuest), "손님 목록");
    assert.deepEqual([guestList[0].id, guestList[0].authorId, guestList[0].authorNickname], [saved.id, null, "오버피이"]);
    assert.ok(ok(await bv.listBoardComments(asGuest, saved.id), "손님 댓글").every((c) => c.authorId === null));
    // 피드에 안 섞임
    assert.ok(!yes(await call(P3, "list_feed", { p_limit: 50 }), "피드").some((row) => row.id === saved.id), "피드에 게시판 글 0");
    // 고치기 · 지우기 · 신고(지금 함수)
    assert.equal(ok(await bv.updateBoardPost(dbFor(P2), saved.id, { title: "첫 하프 페이스 질문" }), "고치기").id, saved.id);
    ok(await bv.reportBoard(dbFor(P4), "COMMENT", c1.id, bv.BOARD_REPORT_REASONS[0]), "댓글 신고");
    assert.ok(!ok(await bv.listBoardComments(dbFor(P4), saved.id), "신고한 사람").some((c) => c.id === c1.id && !c.deleted), "신고한 댓글은 나에게 자리만");
    ok(await bv.deleteBoardPost(dbFor(P2), saved.id), "지우기");
    assert.equal((await bv.getBoardPost(dbFor(P3), saved.id)).error.code, "NOT_FOUND");
    await pg.query("update public.feature_flags set enabled = false where key = 'board.enabled'");
  });

  await t.test("ov13 탈퇴: 계정 지우기 요청 → 처리 → 새 표의 내 자료가 모두 같이 지워짐", async () => {
    yes(await call(P1, "request_account_deletion", {}), "지우기 요청");
    nope(await call(P1, "log_run", { p: { completed_at: new Date().toISOString(), duration_sec: 900 } }), "AUTH_REQUIRED", "요청 뒤에는 쓰기 막힘");
    await pg.query("update public.deletion_jobs set next_attempt_at = now() - interval '1 minute' where user_id = $1", [P1]);
    const result = (await pg.query("select runningbom_private.process_account_deletions() as r")).rows[0].r;
    assert.ok(result.completed >= 1, JSON.stringify(result));
    for (const [table, column] of [["plans", "user_id"], ["plan_sessions", "user_id"], ["activities", "user_id"], ["my_races", "user_id"], ["posts", "author_id"], ["comments", "author_id"], ["reactions", "user_id"], ["profiles", "user_id"], ["user_settings", "user_id"], ["sync_lines", "user_id"], ["sync_items", "user_id"], ["sync_favorites", "user_id"], ["sync_settings", "user_id"], ["sync_resume", "user_id"], ["run_merges", "user_id"], ["sync_rest_days", "user_id"]]) {
      assert.equal((await pg.query(`select count(*)::integer as n from public.${table} where ${column} = $1`, [P1])).rows[0].n, 0, `${table} 남음`);
    }
    // v2s 2차 나머지: 피드 설정 · 웹 구독 · 앱 기기 · 고르기도 같이 지워짐
    for (const table of ["public.feed_prefs", "runningbom_private.push_subscriptions", "runningbom_private.app_push_devices", "runningbom_private.notify_prefs"]) {
      assert.equal((await pg.query(`select count(*)::integer as n from ${table} where user_id = $1`, [P1])).rows[0].n, 0, `${table} 남음`);
    }
  });

  await pg.close();
});
