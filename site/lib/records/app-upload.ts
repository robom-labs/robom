// 앱 기록 올리기 한 번(⑱-4 · 총괄 12/12): 기기에 있는 타이머 · 워치 기록 중 아직 안 올린 것을 log_run 으로(lib/records/upload.ts).
// - 로그인한 회원만. 손님은 아무것도 안 보내요.
// - 요약만: appRunInput 이 심박 · 길 · 구간을 싣지 않아요(느낌은 1~5 눈금으로 실음). 기기 기록은 그대로 두고 serverId 만 적어요.
// - 같은 기록 = 같은 uuid(appRunUuid) → 두 번 올려도 서버에 한 줄. 올린 기록은 다시 부르지 않아요.
// - 실패하면 던지지 않고 기기에 남겨요. 서버가 안 받으면(운영 DB 백업 전에는 늘 이래요) 그 자리에서 멈추고
//   잠깐(coolMs) 쉬었다가 다음 부름에서 다시 해요. 화면에는 아무것도 띄우지 않아요.
// - 새 서버 저장 스위치(lib/live/server-save.ts)가 꺼져 있으면 아무것도 보내지 않아요(skipped "off"). 기록은 기기에만.
import type { LiveDb } from "../live/db";
import { serverSaveOn } from "../live/server-save";
import { readLog, type DeviceRun } from "./quick";
import { appSourceOf, uploadAppRun } from "./upload";

/** 한 번에 올리는 수(오래된 것부터). 남은 것은 다음 번에. */
export const APP_UPLOAD_BATCH = 20;
/** 서버가 안 받은 뒤 다시 해 보기까지 쉬는 시간. */
export const APP_UPLOAD_COOL_MS = 10 * 60_000;

type Store = Pick<Storage, "getItem" | "setItem">;
export type AppUploadPass = {
  /** 서버에 보낸 수 */
  tried: number;
  /** 올라간 수 */
  sent: number;
  /** 아직 안 올라간 앱 기록 수(기기에 남음) */
  kept: number;
  /** 안 돈 까닭: 스위치 꺼짐 · 손님 · 다른 한 번이 도는 중 · 서버 실패 뒤 쉬는 중 */
  skipped: "off" | "guest" | "busy" | "cooling" | null;
};

const pendingOf = (log: readonly DeviceRun[]) =>
  log.filter((run) => !run.serverId && appSourceOf(run)).sort((a, b) => (a.startAt ?? a.at) - (b.startAt ?? b.at));

/** 올리기 하나(겹침 막기 · 쉬기 시각을 가짐). 화면 하나에 하나. */
export function makeAppUploader(options: { now?: () => number; coolMs?: number; on?: () => boolean } = {}) {
  const now = options.now ?? Date.now;
  const coolMs = options.coolMs ?? APP_UPLOAD_COOL_MS;
  const on = options.on ?? serverSaveOn;
  let busy = false;
  let coolUntil = 0;

  async function pass(args: { db: Pick<LiveDb, "rpc">; userId: string | null; store?: Store | null }): Promise<AppUploadPass> {
    if (!on()) return { tried: 0, sent: 0, kept: 0, skipped: "off" };
    if (!args.userId) return { tried: 0, sent: 0, kept: 0, skipped: "guest" };
    if (busy) return { tried: 0, sent: 0, kept: 0, skipped: "busy" };
    busy = true;
    try {
      let pending: DeviceRun[];
      try {
        pending = pendingOf(args.store === undefined ? readLog() : readLog(args.store));
      } catch {
        return { tried: 0, sent: 0, kept: 0, skipped: null };
      }
      if (now() < coolUntil) return { tried: 0, sent: 0, kept: pending.length, skipped: "cooling" };
      let tried = 0;
      let sent = 0;
      for (const run of pending.slice(0, APP_UPLOAD_BATCH)) {
        const result = await uploadAppRun(args.db as LiveDb, run, args.userId, { blockResults: run.blockResults, store: args.store, now: now() });
        if (result.ok) {
          tried += 1;
          sent += 1;
          continue;
        }
        if (result.reason === "server") {
          tried += 1;
          coolUntil = now() + coolMs;
          break;
        }
        // not-app · bad-input: 서버가 받지 않을 모양 → 이것만 건너뛰고 기기에 둬요.
      }
      return { tried, sent, kept: pending.length - sent, skipped: null };
    } catch {
      return { tried: 0, sent: 0, kept: 0, skipped: null };
    } finally {
      busy = false;
    }
  }

  return { pass };
}
