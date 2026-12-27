// 이어 보기(서버 저장)를 켜기 전에 꼭 있어야 하는 것: 보내기 앞에서 이 기기의 주인을 확인한다.
// 확인 없이 SERVER_SAVE_ON 이나 SAME_ID_ON 을 true 로 바꾸면 이 시험이 실패한다. 이 시험을 지우거나 고쳐서 넘기지 말고 확인을 넣는다.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { register } from "node:module";
import test from "node:test";

register("./support/ts-resolve.mjs", import.meta.url);
const read = (path) => { const url = new URL(`../${path}`, import.meta.url); return existsSync(url) ? readFileSync(url, "utf8") : ""; };
const { SAME_ID_ON, SERVER_SAVE_ON } = await import("../lib/live/server-save.ts");

/** 스위치를 보고 서버를 부르는 파일들. 새로 생기면 ownerOnly 를 쓰게 한 뒤 여기에 적는다. */
const CALLERS = ["components/account/AccountSync.tsx", "components/account/sync-run.ts", "components/account/use-server-save.ts", "components/blocks/use-days-sync.ts", "components/log/rest-store.ts", "components/records/AppRecordsInbox.tsx", "lib/blocks/sync.ts", "lib/live/server-save.ts", "lib/records/app-upload.ts", "lib/records/rest.ts"];
const walk = (dir) => readdirSync(new URL(`../${dir}/`, import.meta.url), { withFileTypes: true }).flatMap((item) => (item.isDirectory() ? walk(`${dir}/${item.name}`) : /\.tsx?$/.test(item.name) ? [`${dir}/${item.name}`] : []));

/** 빠진 것들. 비어 있어야 켤 수 있다. */
export function missing() {
  const run = read("components/account/sync-run.ts"), days = read("components/blocks/use-days-sync.ts"), db = read("lib/live/owner-db.ts");
  const rest = read("components/log/rest-store.ts"), inbox = read("components/records/AppRecordsInbox.tsx");
  const others = ["components", "lib"].flatMap(walk).filter((file) => !CALLERS.includes(file) && /\b(serverSaveOn|sameIdOn|useServerSave)\b/.test(read(file)));
  return [
    [!others.length, `주인 확인을 아직 안 본 파일: ${others.join(", ")}`],
    [/deviceUser\(\)\) === user \? db\.rpc/.test(db), "lib/live/owner-db.ts: 부를 때마다 주인 확인"],
    [/syncDocs\(ownerOnly\(db, user\)/.test(run) && !/syncDocs\(db,/.test(run), "sync-run.ts: 기록과 프로그램은 ownerOnly 로만 보냄"],
    [/holdsDevice\(user\)/.test(run), "sync-run.ts: 받은 것을 적기 앞에서 주인 확인"],
    [/ownerOnly\(db, user\)/.test(days) && !/syncDays\(await getLiveDb\(\)/.test(days), "use-days-sync.ts: 날짜별 훈련은 ownerOnly 로만 보냄"],
    [/holdsDevice\(user\)/.test(days), "use-days-sync.ts: 받은 것을 적기 앞에서 주인 확인"],
    [!/setRestDay\(db,/.test(rest) && /const db = ownerOnly\(live, user\)/.test(rest) && /holdsDevice\(user\)/.test(rest), "rest-store.ts: 쉬는 날은 ownerOnly 로만 보냄"],
    [/ownerOnly\(live, userId\)/.test(inbox), "AppRecordsInbox.tsx: 앱 기록은 ownerOnly 로만 보냄"],
    [Boolean(run) && !/dropSomeoneElse/.test(run), "sync-run.ts: 다른 사람 것을 지우지 않음"],
  ].filter(([ok]) => !ok).map(([, what]) => what);
}

test("서버 저장 스위치는 기기 주인 확인이 있을 때만 켤 수 있다", () => {
  if (SERVER_SAVE_ON || SAME_ID_ON) assert.deepEqual(missing(), [], "이것을 넣기 전에는 켤 수 없음");
});
