// ⑳ 기록 → 인증 카드(20-P2 · REVISION_v24 §63-3 라 · §63-4 다). React · DOM 없이 — 단위 시험이 바로 부른다.
//
// 사이트 기록에는 길이 없어요(§63-4 다) → 카드는 기록 카드(묶음이면 묶음 카드)만 · route 자료 0 · faces = ["stats"].
// 카드에 싣는 것: 종류 · 이름 · 거리 · 시간 · 페이스 · (기록 하나면) 케이던스 · 1km마다 · 가장 빠른 1km · 느낌.
// 싣지 않는 것: 심박 · 칼로리 · 몸무게 · 나이 · 시작 시각 · 좌표 · 장소(§63-A ③). 들어온 기록에 있어도 여기서 버려요.
// 같은 날 묶기: 그날 기록을 6개까지 한 카드에(items[] · 합계 = 더한 값). 짧은 기록(200m 미만 · 60초 미만)은 빼요(§63-3 가).
// 마지막 검사는 늘 certCard(= lib/runcard checkCard board: true + 날짜 범위)예요. 통과 못 하면 카드 없음(null).
import { KIND_LABEL, autoTitle, cleanText, type CardFields, type Feel, type ItemKind, type RunCard } from "../runcard";
import { LABEL_MAX } from "../runcard/check";
import type { DeviceRun } from "../records/quick";
import { cardsAutoTitle, certCard, type CertDraft } from "./cert";

/** 카드로 만들 기록 한 줄(사이트 기록 · 기기 기록에서 옮겨 담음). 몸 자료 칸은 없어요. */
export type CertRecord = {
  id: string;
  /** 한 날(YYYY-MM-DD · 한국 날짜) */
  date: string;
  kind: ItemKind;
  /** 훈련 이름(없으면 종류 이름) */
  label?: string | null;
  /** 거리(km · 근력 · 실내는 없음) */
  km?: number | null;
  /** 시간(초) */
  sec: number;
  /** 평균 케이던스(spm) */
  cadence?: number | null;
  /** 1km마다 걸린 초(앞에서부터) */
  laps?: readonly number[] | null;
  feel?: Feel | null;
};

/** 같은 날 한 카드에 넣는 기록 수(lib/runcard ITEMS_MAX 와 같음) */
export const SAME_DAY_MAX = 6;
/** 짧은 기록: 200m 미만이거나 60초 미만(§63-3 가) — 인증 없음 */
export const SHORT_KM = 0.2;
export const SHORT_SEC = 60;

const round2 = (n: number) => Math.round(n * 100) / 100;
const kmOf = (record: Pick<CertRecord, "kind" | "km">) => (record.kind !== "strength" && typeof record.km === "number" && Number.isFinite(record.km) && record.km > 0 ? round2(record.km) : 0);

/** 짧은 기록인가(거리를 쟀는데 200m 아래 · 또는 60초 아래). 거리 없는 실내 · 근력은 시간만 봐요. */
export function isShortRecord(record: Pick<CertRecord, "kind" | "km" | "sec">): boolean {
  if (!Number.isFinite(record.sec) || record.sec < SHORT_SEC) return true;
  const km = record.kind !== "strength" && typeof record.km === "number" ? record.km : 0;
  return km > 0 && km < SHORT_KM;
}

/** 이름 한 줄: 손질 · 20자 안 · 비면 종류 이름 */
function labelOf(record: Pick<CertRecord, "kind" | "label">): string {
  const clean = cleanText(record.label ?? "");
  if (!clean) return KIND_LABEL[record.kind];
  const chars = Array.from(clean);
  return chars.length > LABEL_MAX ? chars.slice(0, LABEL_MAX).join("").trim() : clean;
}

/** 그날 카드에 넣을 기록: 그날 것만 · 짧은 기록 빼고 · 옛 것부터 · 6개까지. */
export function sameDayRecords<T extends CertRecord>(records: readonly T[], day: string): T[] {
  return records.filter((record) => record.date === day && !isShortRecord(record)).slice(0, SAME_DAY_MAX);
}

export type CardOptions = { theme?: string };

/**
 * 기록들(같은 날) → 카드 자료(검사 전). 기록 하나면 고른 칸(케이던스 · 1km마다 · 가장 빠른 · 느낌)을, 여럿이면 줄만.
 * 날짜가 섞여 있거나 비어 있으면 null.
 */
export function cardInputOf(records: readonly CertRecord[], options: CardOptions = {}): Record<string, unknown> | null {
  const list = records.slice(0, SAME_DAY_MAX);
  if (list.length === 0 || list.some((record) => record.date !== list[0].date)) return null;
  const items = list.map((record) => {
    const km = kmOf(record);
    const sec = Math.round(record.sec);
    const item: { kind: ItemKind; label: string; km?: number; sec: number; pace?: number } = { kind: record.kind, label: labelOf(record), sec };
    if (km > 0) { item.km = km; item.pace = Math.round(sec / km); }
    return item;
  });
  const withKm = items.filter((item) => item.km !== undefined);
  const total: { km?: number; sec: number } = { sec: items.reduce((sum, item) => sum + item.sec, 0) };
  if (withKm.length) total.km = round2(withKm.reduce((sum, item) => sum + (item.km ?? 0), 0));
  const fields: CardFields = {};
  if (list.length === 1) {
    const one = list[0];
    if (typeof one.cadence === "number" && one.cadence >= 100 && one.cadence <= 260) fields.cadence = Math.round(one.cadence);
    const laps = (one.laps ?? []).filter((sec) => Number.isFinite(sec) && sec >= 100 && sec <= 3600).slice(0, 5).map(Math.round);
    if (laps.length) fields.laps = laps;
    if (laps.length > 1) fields.bestKm = Math.min(...laps);
    if (one.feel === "easy" || one.feel === "good" || one.feel === "hard") fields.feel = one.feel;
  }
  return { v: 1, theme: options.theme ?? "robom", items, total, date: list[0].date, fields, side: "left", faces: ["stats"] };
}

/** 기록들 → 검사한 카드(서버와 같은 규칙). 못 만들면 null. */
export function certCardOf(records: readonly CertRecord[], today: string, options: CardOptions = {}): RunCard | null {
  const input = cardInputOf(records, options);
  return input ? certCard(input, today) : null;
}

/** 기록들 → 글쓰기 초안(카드 한 장 · 자동 제목). BoardWrite 가 이미 읽는 모양(lib/board/cert CertDraft) 그대로. */
export function certDraftOf(records: readonly CertRecord[], today: string, options: CardOptions = {}): CertDraft | null {
  const card = certCardOf(records, today, options);
  if (!card) return null;
  const title = cardsAutoTitle([card]);
  return { cards: [card], title, autoTitle: title, day: card.date, kinds: [...new Set(card.items.map((item) => item.kind))] };
}

/** 묶을 기록 고르기(칩 ✓): 고른 id 만 · 처음엔 다 켜짐. 다 끄면 빈 목록. */
export function pickRecords<T extends CertRecord>(records: readonly T[], off: ReadonlySet<string>): T[] {
  return records.filter((record) => !off.has(record.id));
}

/** 칩 글: `러닝 5.2km` · `근력 30분`(자동 제목과 같은 표기 · 날짜 빼고) */
export function recordChipText(record: CertRecord): string {
  return autoTitle({ date: "", items: [{ kind: record.kind, label: labelOf(record), km: kmOf(record) || null, sec: Math.round(record.sec) }] });
}

// ── 오늘 칩(§63-4 다: "오늘 운동 인증" · 그날 밤 12시까지 · ✕ 하면 안 뜸 · 알림 없음) ──
/** 오늘 인증할 기록(없으면 빈 목록 = 칩 없음). 날이 바뀌면 today 가 바뀌어 저절로 사라져요. */
export function todayCertRecords<T extends CertRecord>(records: readonly T[], today: string, dismissedDay: string | null): T[] {
  if (dismissedDay === today) return [];
  return sameDayRecords(records, today);
}

// ── 기기 기록(robom:log:v1 · lib/records/quick) → CertRecord ──
const FEELING: Record<NonNullable<DeviceRun["feeling"]>, Feel> = { easy: "easy", right: "good", hard: "hard" };

/** 기기 기록 한 줄 → 카드용 기록. 심박 · 오르막 · 파일 지문은 옮기지 않아요. */
export function fromDeviceRun(run: DeviceRun): CertRecord {
  const kind: ItemKind = run.kind === "strength" ? "strength" : run.kind === "walk" ? "walk" : "run";
  const laps = run.splits?.map((split) => split.sec) ?? null;
  return {
    id: run.id,
    date: run.date,
    kind,
    label: run.workout?.title ?? null,
    km: kind === "strength" ? null : run.km,
    sec: run.sec,
    cadence: run.cadence ?? null,
    laps,
    feel: run.feeling ? FEELING[run.feeling] : null,
  };
}

// ── 카드 그림 저장(§63-3 라: 사이트 PC = 내려받기 · 폰 = 공유 창(파일)) ──
export type SaveNav = { canShare?: (data: { files: unknown[] }) => boolean; share?: unknown } | null | undefined;

/**
 * 저장 길: 폰(손가락 화면)이고 그림 파일 공유가 되면 "share"(공유 창), 아니면 "download"(내려받기).
 * PC 브라우저는 공유가 돼도 내려받기(§63-3 라). canShare 가 던지면 내려받기.
 */
export function cardSaveWay(nav: SaveNav, file: unknown, phone: boolean): "share" | "download" {
  if (!phone || !nav || typeof nav.share !== "function" || typeof nav.canShare !== "function") return "download";
  try {
    return nav.canShare({ files: [file] }) ? "share" : "download";
  } catch {
    return "download";
  }
}

/** 그림 파일 이름: robom-YYYY-MM-DD.png(날짜만 · 사람 · 장소 없음) */
export function cardFileName(date: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? `robom-${date}.png` : "robom.png";
}
