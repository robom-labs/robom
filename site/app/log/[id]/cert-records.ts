// ⑳ 기록 상세 → 인증 카드용 기록(20-P2). 이 기록 + 같은 날 다른 기록(달리기 · 근력)을 시작 시각 순으로.
// 옮기는 것: 종류 · 이름(훈련 종류) · 거리 · 시간 · 케이던스 · 1km마다. 심박 · 칼로리 · 장소 · 시작 시각 · 길은 옮기지 않아요.
// 날짜는 화면에 보이는 날(미리 보기 시계로 민 날)로 맞춰요.
import type { CertRecord } from "@/lib/board/cert-records";
import type { LogEntry, RunEntry, RunType, Split } from "@/data/log";

/** "28:40" · "1:02:30" → 초(틀리면 0) */
export function clockSec(text: string): number {
  const parts = String(text).split(":").map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  return parts.reduce((sum, part) => sum * 60 + part, 0);
}

/** 1km 를 다 채운 구간의 초(앞에서부터) */
export function fullKmLaps(splits: readonly Pick<Split, "from" | "to" | "sec">[]): number[] {
  return splits.filter((split) => split.to - split.from >= 0.999).map((split) => Math.round(split.sec));
}

/** 훈련 종류 이름(카드 · 제목 이름): "템포런·빌드업" → "템포런" */
export const typeName = (types: Record<RunType, string>, type: RunType) => types[type].split("·")[0];

function entryRecord(entry: LogEntry, date: string, types: Record<RunType, string>): CertRecord {
  if (entry.kind === "gym") return { id: entry.id, date, kind: "strength", label: "근력", sec: entry.minutes * 60 };
  return { id: entry.id, date, kind: "run", label: typeName(types, entry.type), km: entry.km, sec: clockSec(entry.time), cadence: entry.cad ?? null };
}

/**
 * 기록 상세 하나 → 그날 기록들(이 기록이 들어 있음 · 시작 시각 순 · 6개까지는 부르는 쪽 sameDayRecords 가 자름).
 * run = 화면에 보이는 기록(날짜를 민 것) · storyDate = 자료 속 날짜(같은 날 다른 기록 찾기) · all = 모든 기록.
 */
export function detailCertRecords(run: RunEntry, splits: readonly Pick<Split, "from" | "to" | "sec">[], storyDate: string, all: readonly LogEntry[], types: Record<RunType, string>): CertRecord[] {
  const others = all.filter((entry) => entry.date === storyDate && entry.id !== run.id);
  const main: CertRecord = { ...entryRecord(run, run.date, types), laps: fullKmLaps(splits) };
  return [{ start: run.start, record: main }, ...others.map((entry) => ({ start: entry.start, record: entryRecord(entry, run.date, types) }))]
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0))
    .map((row) => row.record);
}
