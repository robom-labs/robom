// 서버 자료 층(lib/live) + 가입 코드(lib/auth)를 진짜 SQL 에 붙여 보는 통합 시험(서버 연결 없음, 메모리 안 PGlite = Postgres 17).
// 순서: Supabase 흉내(stubs) → 앱 서버 사슬(source-v57) → v24_web_signup → v24_meet_safety → 이 파일의 사람·장면.
// 함수 이름·인자 이름·돌려받는 모양·오류 코드가 migration 과 맞는지 본다. Realtime·진짜 JWT·pg_cron·Edge Function 은 흉내가 아니므로 스테이징에서.
// 돌리기: npm run test:live-sql   (PGlite·migration 위치는 환경 값으로 바꿀 수 있음, 없으면 건너뜀)
//   LIVE_SQL_PGLITE=<pglite dist 폴더>  LIVE_SQL_CHAIN=<source-v57 migrations>  LIVE_SQL_MIGRATIONS=<v24 초안 폴더>  LIVE_SQL_STUBS=<stubs.sql>
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { register } from "node:module";
import { pathToFileURL } from "node:url";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);

const PGLITE = process.env.LIVE_SQL_PGLITE ?? "/Volumes/RunningbomBuild38/source-v57/node_modules/@electric-sql/pglite/dist";
const CHAIN = process.env.LIVE_SQL_CHAIN ?? "/Volumes/RunningbomBuild38/source-v57/supabase/migrations";
const V24 = process.env.LIVE_SQL_MIGRATIONS ?? "/Volumes/러닝봄작업/robom-site-work/migrations";
const STUBS = process.env.LIVE_SQL_STUBS ?? "/Volumes/러닝봄작업/임시/meet-safety-check/stubs.sql";
const ready = [`${PGLITE}/index.js`, CHAIN, `${V24}/20261207090000_v24_web_signup.sql`, `${V24}/20261207100000_v24_meet_safety.sql`, STUBS].every((path) => existsSync(path));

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
        params.push(Array.isArray(value) ? arrayLiteral(value) : typeof value === "object" ? JSON.stringify(value) : value);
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

test("lib/live + lib/auth 를 진짜 SQL(두 migration 적용)에", { skip: ready ? false : "PGlite·migration 파일 없음(외장 하드 연결 필요)", timeout: 600_000 }, async (t) => {
  const { PGlite } = await import(pathToFileURL(`${PGLITE}/index.js`).href);
  const { pgcrypto } = await import(pathToFileURL(`${PGLITE}/contrib/pgcrypto.js`).href);
  const { pg_trgm } = await import(pathToFileURL(`${PGLITE}/contrib/pg_trgm.js`).href);
  pg = new PGlite({ extensions: { pgcrypto, pg_trgm } });

  await t.test("migration 사슬 적용", async () => {
    const skip = new Set(["20261020154202_private_network_extension_namespace.sql", "20261020153904_storage_account_cleanup_dispatch.sql"]);
    await pg.exec(readFileSync(STUBS, "utf8"));
    for (const file of readdirSync(CHAIN).sort()) {
      if (skip.has(file) || !file.endsWith(".sql")) continue;
      await pg.exec(readFileSync(`${CHAIN}/${file}`, "utf8").replace(/create extension if not exists pg_cron[^;]*;/, "").replace(/select cron\.schedule\([\s\S]*$/m, ""));
    }
    await pg.exec(readFileSync(`${V24}/20261207090000_v24_web_signup.sql`, "utf8"));
    await pg.exec(readFileSync(`${V24}/20261207100000_v24_meet_safety.sql`, "utf8"));
    // 정모 장소 씨앗(로봄 "좋은 장소" → meet_places, source 'robom' + 사이트 장소 id). 있으면 올림.
    if (existsSync(`${V24}/20261207100500_v24_meet_places_seed.sql`)) await pg.exec(readFileSync(`${V24}/20261207100500_v24_meet_places_seed.sql`, "utf8"));
    // 모임 운영(알림 · 방장 화면 · 운영 화면 서버 함수)
    if (existsSync(`${V24}/20261207110000_v24_meet_admin.sql`)) await pg.exec(readFileSync(`${V24}/20261207110000_v24_meet_admin.sql`, "utf8"));
    // 닉네임 중복 확인 · 30일 바꾸기(§15-24)
    if (existsSync(`${V24}/20261207120000_v24_nickname_unique.sql`)) await pg.exec(readFileSync(`${V24}/20261207120000_v24_nickname_unique.sql`, "utf8"));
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

  let meetup;
  await t.test("러닝 온도: 정모 열기 → 참석 → 출석 확인(+0.2 · 연 사람 +0.3 · 노쇼 −1.0) → 칭찬(+0.1, 한 번) → 이의 신청 1번", async () => {
    // 정모 열기 장소 = 사이트 장소 목록의 id 로 서버 장소 찾기(씨앗 파일이 없으면 같은 모양으로 한 곳 넣음).
    if (!existsSync(`${V24}/20261207100500_v24_meet_places_seed.sql`)) {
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
    assert.deepEqual(ok(await admin.listMeetFlags(dbFor(X)), "스위치"), { "crew.create_conditions": false, "meet.create_min_temp": false, "meet.legacy_rooms_enforce": false });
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

  await pg.close();
});
