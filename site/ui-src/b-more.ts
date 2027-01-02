// real-b-more.js(달리기 · 기록 · 나)가 쓰는 사이트 기능. 첫 화면에는 필요 없어서 따로 받아요.
import { callHealth, healthMessage } from "@/lib/app/bridge";
import { acceptLocTerms, hasLocTerms } from "@/lib/loc-terms";
import { personalBests } from "@/lib/records/bests";
import { addRecord, kindOf, patchRun, putRecords, readLog, type DeviceRun } from "@/lib/records/quick";
import { WEB_RUN_TRACK_ON } from "@/lib/site";
import { makeTracker } from "./b-gps";
import { FEEL, SCORE, lacks, runRecord, type RunDone } from "./b-run";
import { PHOTO_KEY } from "./b-photo";

const PHOTO_SIDE = 256;
/** 내 사진을 네모로 잘라 이 기기에만 담아요. */
export async function pickPhoto(file: File): Promise<string | null> {
  try {
    const image = await createImageBitmap(file);
    const side = Math.min(image.width, image.height);
    const canvas = Object.assign(document.createElement("canvas"), { width: PHOTO_SIDE, height: PHOTO_SIDE });
    canvas.getContext("2d")!.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, PHOTO_SIDE, PHOTO_SIDE);
    image.close();
    const url = canvas.toDataURL("image/jpeg", 0.85);
    window.localStorage.setItem(PHOTO_KEY, url);
    return url;
  } catch { return null; }
}
export const gps = makeTracker;
/** 웹 러닝의 거리 재기를 켰는가(위치 약관에 알린 시행일부터). 꺼져 있으면 시간만 잰다. */
export const gpsOn = WEB_RUN_TRACK_ON;
export const terms = { has: hasLocTerms, accept: acceptLocTerms };
export const bests = () => personalBests(readLog().filter((run) => kindOf(run) === "run")).byDistance;
export const addRun = (run: Omit<DeviceRun, "id" | "at">) => addRecord(run);
/** 끝낸 달리기를 기록에. id 를 주면 그 번호로 적는다(앱 기록함으로 같은 달리기가 늦게 와도 한 줄, 566). */
export const saveRun = (done: RunDone, id = "", min = 60) => {
  const run = runRecord(done, min);
  if (!run || !id) return run ? addRecord(run) : null;
  const saved: DeviceRun = { ...run, id, at: Date.now() };
  return putRecords([saved]) ? saved : null;
};
export { lacks };
export const feel = (id: string, at: number) => (FEEL[at] ? patchRun(id, { feeling: FEEL[at], feel: SCORE[at] }) : null);
export async function health(action: "connect" | "import") {
  const result = await callHealth(action);
  return { ok: result.ok && !result.reply.error && (result.reply.status ?? "ready") === "ready", text: healthMessage(action, result) };
}
