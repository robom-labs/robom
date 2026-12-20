// 차례대로 진행 화면(⑱-16 · ⑱-17 · ⑱-5)이 읽는 모양 — 순수 함수만(시험이 바로 부름). 소리 · 화면 코드는 없어요.
import { BLOCK_COLOR, type BlockKind, type Feel, type RunKind } from "@/lib/blocks/types";
import type { Step, StepKind } from "@/lib/plan-engine/steps";
import type { Zone } from "@/lib/run-theme";
import type { SeqBlock, SeqCue, SeqPhase, SeqView } from "@/lib/sequence";
import { paceSplit } from "@/lib/train-week/item";
import { codeOf, type TrackCode } from "@/components/train/track-geometry";

/** 위 점 줄 · 넘어가기 창에 쓰는 짧은 이름. */
export const BLOCK_SHORT: Record<BlockKind, string> = { warmup: "준비", run: "러닝", walk: "걷기", drill: "드릴", strength: "근력", cooldown: "마무리", rest: "쉬기" };
/** 점 줄에 이름까지 넣는 블록 수(넘으면 점만). */
export const DOT_LABEL_MAX = 5;
/** 큰 카운트다운: 끝 10초. */
export const COUNTDOWN_SEC = 10;
/** 케이던스 소리 기본값(spm, ⑱-5). */
export const METRO_BPM = 180;

export const isMoveBlock = (kind: BlockKind) => kind !== "run" && kind !== "walk";

/** 초 → "0:18" · "1:03:16". */
export function clock(sec: number) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
}

/** 초 → 말하기 좋은 길이("20분" · "30초" · "1분 30초"). */
export function spokenTime(sec: number) {
  const s = Math.max(1, Math.round(sec));
  if (s < 60) return `${s}초`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m}분 ${r}초` : `${m}분`;
}

/** 훈련 종류 → 색 이름(훈련 화면의 점과 같은 색: 이지런 초록 · 지속주 주황 · 인터벌 빨강 · LSD 파랑 · 회복런 회색 · 대회 금색). */
const TRAIN_TONE: Record<RunKind, RunTone> = { easy: "easy", walkrun: "easy", tempo: "tempo", interval: "fast", lsd: "lsd", walkrunLong: "lsd", recovery: "rest", race: "race" };
/** 블록 색: 달리기는 훈련 종류 색(걷기 = 이지런과 같은 초록), 나머지는 블록 색. */
export const blockColor = (block: { kind: BlockKind; train?: SeqBlock["train"] }) => (block.train && block.kind === "walk" ? "easy" : (block.train && block.kind === "run" && TRAIN_TONE[block.train]) || BLOCK_COLOR[block.kind]);

export type Dot = { id: string; kind: BlockKind; short: string; title: string; state: "todo" | "now" | "done" | "skipped"; color: string };
/** 위 점 줄(●●○○). 블록이 많으면 이름 없이 점만. */
export function dotRow(dots: SeqView["dots"], nowIndex: number) {
  const items: Dot[] = dots.map((dot, index) => ({ ...dot, short: BLOCK_SHORT[dot.kind], color: blockColor(dot), state: index === nowIndex && dot.state === "todo" ? "now" : dot.state }));
  const done = items.filter((item) => item.state === "done").length;
  return { labels: items.length <= DOT_LABEL_MAX, items, done, total: items.length, label: `${items.length}개 중 ${done}개 끝` };
}

/** 시작 전 화면: 오늘 할 것 이름(달리기 · 걷기 → 근력 → 줄 이름) · 전체 분(줄에 적힌 분의 합 = 폰 카드와 같은 수) · 큰 트랙에 그릴 것. */
export function readyModel(state: { title: string; blocks: readonly SeqBlock[] }) {
  const run = state.blocks.find((block) => !isMoveBlock(block.kind)) ?? null;
  const gyms = state.blocks.filter((block) => block.kind === "strength");
  const title = run?.title ?? (gyms.length ? `${gyms[0].title}${gyms.length > 1 ? ` 외 ${gyms.length - 1}` : ""}` : state.title);
  return { title, min: state.blocks.reduce((sum, block) => sum + block.min, 0), run };
}

/** 순서 줄을 펼쳤을 때 한 줄: 이름 · 작은 글 · 값(횟수 · 시간 · 페이스). */
export type PlanRow = { key: number; name: string; sub?: string; amount: string; moveId?: string };
/** 순서 줄을 누르면 펼치는 것: 동작(또는 달리기 구간) 하나에 한 줄. */
export function planRows(block: Pick<SeqBlock, "phases">): PlanRow[] {
  const rows = new Map<number, PlanRow>();
  for (const phase of block.phases) {
    if (rows.has(phase.group)) continue;
    rows.set(phase.group, { key: phase.group, name: phase.name, amount: `${phase.side ? "좌우 " : ""}${phase.count ? `${phase.count}회` : spokenTime(phase.sec)}${phase.reps > 1 ? ` × ${phase.reps}` : ""}`, ...(phase.moveId ? { moveId: phase.moveId } : {}) });
  }
  return [...rows.values()];
}

export type GapAction = "go" | "moreRest" | "skipNext" | "stop";
/** 넘어가기 창: 단추 · 저절로 세기 · 눌러야 하는 까닭. */
export function gapModel(gap: NonNullable<SeqView["gap"]>, total: number) {
  const next = gap.nextBlock;
  const done = gap.doneBlock;
  const outdoor = (kind?: BlockKind) => kind === "run" || kind === "walk";
  // 달리기 · 걷기로 갈 때와 그 바로 뒤는 꼭 눌러야(상태 기계 규칙 그대로). 토글은 집 안끼리일 때만 보여요.
  const mustPress = outdoor(next.kind) || outdoor(done?.kind);
  return {
    doneTitle: done ? `${done.title} 끝` : null,
    nextTitle: next.title,
    nextKind: next.kind,
    nextMin: next.min,
    nextNo: `${gap.next + 1}/${total}`,
    countdown: gap.auto ? gap.countdown : null,
    restLeft: gap.restLeft,
    mustPress,
    autoToggle: !mustPress,
    locate: gap.locate,
    actions: ["go", "moreRest", "skipNext", "stop"] as GapAction[],
    primary: gap.auto && gap.countdown !== null ? "바로 시작" : "시작",
  };
}

/** 끝 10초 큰 카운트다운: 보일 숫자(없으면 null). 움직임 줄이기면 색만 바뀌니 없음. */
export function countdownShow(view: Pick<SeqView, "status" | "phase" | "left">, reduced: boolean) {
  if (reduced || view.status !== "block" || !view.phase) return null;
  if (view.phase.sec <= COUNTDOWN_SEC || view.left > COUNTDOWN_SEC || view.left < 1) return null;
  return view.left;
}

type RunTone = "easy" | "tempo" | "fast" | "lsd" | "race" | "rest";
export type Tone = RunTone | "walk" | BlockKind;
/** 구간 종류 → 색 이름(훈련 화면의 훈련 순서 줄과 같은 색). 없는 종류 = 초록. */
const STEP_TONE: Partial<Record<StepKind, RunTone>> = { interval: "fast", repeat: "fast", stride: "fast", hill: "fast", tempo: "tempo", race: "race", marathon: "race", long: "lsd", recovery: "rest", jog: "rest", walk: "rest" };
/** 화면 바탕 색 이름: 달리기는 구간 종류(준비 초록 → 빠르게 빨강 → 쉬기 회색), 동작 블록은 블록 색 · 쉬는 차례는 회색. 넘어가기 창은 다음 블록의 색. */
export function phaseTone(block: Pick<SeqBlock, "kind" | "train"> | null, phase: Pick<SeqPhase, "type" | "kind"> | null): Tone {
  if (!block) return "rest";
  if (!phase) return (block.kind === "run" && block.train && TRAIN_TONE[block.train]) || block.kind;
  if (phase.type === "rest") return "rest";
  if (block.kind === "walk") return "walk";
  if (block.kind === "run") return (phase.kind && STEP_TONE[phase.kind]) || "easy";
  return block.kind;
}

/** 트랙 구간 글자 → 테마의 구간 색(시안 ⑳-2 LETTER_ZONE). */
const CODE_ZONE: Record<TrackCode, Zone> = { w: "green", e: "green", c: "green", l: "blue", j: "blue", t: "orange", i: "red", f: "red", k: "teal", r: "gold", R: "gold", x: "gray" };
const TRAIN_ZONE: Record<RunKind, Zone> = { easy: "green", walkrun: "green", tempo: "orange", interval: "red", lsd: "blue", walkrunLong: "blue", recovery: "blue", race: "gold" };
/** 위쪽 빛 · 트랙 · 칩에 쓰는 구간 색. 동작(근력 · 준비 · 마무리)은 빛 없이 테마의 고리 색이라 null. */
export function zoneOf(block: Pick<SeqBlock, "kind" | "train"> | null, phase: Pick<SeqPhase, "kind" | "effort"> | null): Zone | null {
  if (!block || isMoveBlock(block.kind)) return null;
  if (phase?.kind) return CODE_ZONE[codeOf(phase.kind, phase.effort ?? 1)];
  return block.kind === "walk" ? "teal" : (block.train && TRAIN_ZONE[block.train]) || "green";
}

/** 숫자 글꼴에서 글 너비(글자 크기의 몇 배인지). 큰 숫자를 칸에 꽉 차게 맞출 때 써요(Barlow Condensed 기울임 · 숫자 폭 같음). */
export function emOf(text: string) {
  let em = 0.05;
  for (const ch of text) em += /\d/.test(ch) ? 0.482 : ch === ":" ? 0.266 : ch === "." ? 0.216 : ch === " " ? 0.2 : /[가-힣]/.test(ch) ? 0.95 : 0.5;
  return Math.round(em * 1000) / 1000;
}

/** 블록 안 지난 비율(트랙 위 점 자리). */
export function blockProgress(block: Pick<SeqBlock, "phases">, phaseIndex: number, doneInPhase: number) {
  const total = block.phases.reduce((sum, phase) => sum + phase.sec, 0);
  if (total <= 0) return 0;
  const before = block.phases.slice(0, phaseIndex).reduce((sum, phase) => sum + phase.sec, 0);
  return Math.min(1, Math.max(0, (before + doneInPhase) / total));
}

/** 차례 → 트랙 그림의 구간(시간 기준). 저장된 이어 하기에도 그림을 그릴 수 있게. */
export function stepsOf(block: Pick<SeqBlock, "phases">): Step[] {
  return block.phases.map((phase) => ({ kind: phase.kind ?? (phase.type === "rest" ? "walk" : "easy"), min: phase.sec / 60, effort: phase.effort ?? 1 }));
}

export type Cell = { label: string; value: string; skip?: boolean };
/**
 * 달리기 · 걷기 블록: 큰 숫자 하나(남은 시간) + 작은 칸 둘.
 * 왼쪽 = 맞출 페이스(기록이 있을 때) → 전체 남은 시간 → 지난 시간, 오른쪽 = 다음(누르면 건너뛰기) → 끝나는 시각.
 * 웹은 거리를 재지 않아서 지금 페이스 · 거리는 적지 않아요.
 */
export function runNumbers(view: Pick<SeqView, "phase" | "left" | "nextPhase">, block: Pick<SeqBlock, "phases">, phaseIndex: number, after: { next?: BlockKind | null; now?: number } = {}) {
  const phase = view.phase;
  const rest = block.phases.slice(phaseIndex + 1).reduce((sum, item) => sum + item.sec, 0);
  const total = block.phases.reduce((sum, item) => sum + item.sec, 0);
  const many = block.phases.length > 1;
  const pace = phase?.pace ? paceSplit(phase.pace) : null;
  const left: Cell = pace ? { label: `목표 페이스 ${pace.unit}`, value: pace.value } : many ? { label: "전체 남은 시간", value: clock(view.left + rest) } : { label: "지난 시간", value: clock(total - rest - view.left) };
  const next = view.nextPhase ? `${view.nextPhase.name} ${view.nextPhase.goal ?? clock(view.nextPhase.sec)}` : after.next ? BLOCK_SHORT[after.next] : null;
  const right: Cell = next ? { label: "다음", value: next, skip: true } : { label: "끝나는 시각", value: new Date((after.now ?? 0) + (view.left + rest) * 1000).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Seoul" }) };
  return { big: clock(view.left), name: phase?.name ?? "", rep: phase && phase.reps > 1 ? `${phase.rep}/${phase.reps}` : null, goal: phase?.goal ?? null, cells: [left, right] };
}

/** 동작 블록: 큰 타이머(남은 초 또는 횟수) · 세트 · 다음 동작. 쉬는 동안은 이어서 할 동작(up)을 먼저 보여요. */
export function moveNumbers(view: Pick<SeqView, "phase" | "left">, block: Pick<SeqBlock, "phases">, phaseIndex: number) {
  const phase = view.phase;
  const count = phase?.type === "work" && phase.count ? phase.count : null;
  const dose = (item: SeqPhase) => (item.count ? `${item.count}회` : spokenTime(item.sec));
  const later = block.phases.slice(phaseIndex + 1);
  const upAt = phase?.type === "rest" ? later.findIndex((item) => item.type === "work") : -1;
  const up = upAt >= 0 ? later[upAt] : null;
  const shown = up ?? phase;
  const next = later.slice(upAt + 1).find((item) => item.type === "work" && item.name !== shown?.name);
  return {
    big: count ? String(count) : clock(view.left),
    unit: count ? "회" : null,
    timer: clock(view.left),
    name: shown?.name ?? "",
    up: up ? dose(up) : null,
    sets: shown ? Array.from({ length: shown.reps }, (_, index) => (index + 1 < shown.rep ? "done" : index + 1 === shown.rep ? "now" : "todo")) : [],
    set: shown && shown.reps > 1 ? `${shown.rep}/${shown.reps}세트` : null,
    side: shown?.side === "left" ? "왼쪽" : shown?.side === "right" ? "오른쪽" : null,
    next: next ? { name: next.name, dose: `${dose(next)}${next.reps > 1 ? ` × ${next.reps}` : ""}`, moveId: next.moveId } : null,
  };
}

/** 거리 글 → 말("400m" → "400미터" · "1km" → "1킬로미터"). */
const spokenGoal = (goal: string) => goal.replace(/km$/, "킬로미터").replace(/mi$/, "마일").replace(/m$/, "미터");
/** 다음 블록 말: 이름에 같은 분이 있으면 한 번만("30분 이지런"), 다른 분이면 "전체"를 붙여요("10분 지속주, 전체 30분"). */
const spokenBlock = (block: { title: string; min: number }) => (block.title.includes(`${block.min}분`) ? block.title : /\d분/.test(block.title) ? `${block.title}, 전체 ${spokenTime(block.min * 60)}` : `${block.title} ${spokenTime(block.min * 60)}`);

/** 소리 cue → 음성 글(없으면 null). 예비 안내라 짧게. */
export function cueSpeech(cue: SeqCue): string | null {
  switch (cue.type) {
    case "block":
      return null; // 블록 첫 차례(phase) 가 이름을 말해요
    case "phase": {
      const phase = cue.phase;
      if (phase.type === "rest") return phase.kind ? `${phase.name}, ${spokenTime(phase.sec)}` : `쉬기 ${spokenTime(phase.sec)}`;
      if (phase.count) return `${phase.name}, ${phase.count}번${phase.side === "left" ? ", 왼쪽부터" : ""}`;
      if (phase.goal) return `${phase.name}, ${spokenGoal(phase.goal)}`;
      return `${phase.name}, ${spokenTime(phase.sec)}${phase.side === "left" ? ", 왼쪽부터" : ""}`;
    }
    case "side":
      return "반대쪽";
    case "half":
      return "절반";
    case "count":
      return String(cue.n);
    case "nextUp":
      return `다음은 ${cue.name}`;
    case "blockEnd": {
      const next = cue.next ? `다음은 ${spokenBlock(cue.next)}.` : "";
      return `${cue.done ? `${cue.done.title} 끝. ` : ""}${next}`.trim() || null;
    }
    case "restEnd":
      return "쉬는 시간 끝";
    case "finish":
      return "오늘 운동 끝. 수고했어요.";
    default:
      return null;
  }
}

export type Beep = "start" | "tick" | "end";
/** 소리 cue → 효과음(코드로 만든 삑). */
export function cueBeep(cue: SeqCue): Beep | null {
  if (cue.type === "count") return "tick";
  if (cue.type === "phase" || cue.type === "side" || cue.type === "block") return "start";
  if (cue.type === "blockEnd" || cue.type === "finish" || cue.type === "restEnd") return "end";
  return null;
}

/** 이어 하기 카드 글(오늘 화면 · 훈련 화면 맨 위). */
export function resumeModel(card: { title: string; blocksLeft: { id: string; kind: BlockKind; title: string; min: number }[]; minLeft: number; at: { title: string; kind: BlockKind; phase: string; phaseIndex: number; sec: number } | null; day: string }, today: string, pausedAt: number | null, dayDiff: number) {
  const when = dayDiff <= 0 ? "오늘" : dayDiff === 1 ? "어제" : `${dayDiff}일 전`;
  const time = pausedAt === null ? "" : ` ${new Date(pausedAt).toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Seoul" })}`;
  const from = card.at ? `${card.at.phase}부터` : card.blocksLeft[0] ? `${card.blocksLeft[0].title}부터` : "";
  return {
    head: "이어 하기",
    when: `${when}${time} 멈춤`,
    dayChanged: card.day !== today,
    title: card.at?.title ?? card.blocksLeft[0]?.title ?? card.title,
    from,
    blocks: card.blocksLeft.length,
    min: card.minLeft,
    chips: card.blocksLeft.map((block) => ({ id: block.id, kind: block.kind, short: BLOCK_SHORT[block.kind] })),
  };
}

/** 느낌 한 번 → 기록의 feel(1 힘듦 ~ 5 가벼움). */
export const FEEL_SCORE: Record<Feel, 2 | 3 | 4> = { easy: 4, right: 3, hard: 2 };

/** 끝 화면 블록 줄 한 칸 값: 달리기 · 걷기는 km, 동작 블록은 세트, 나머지는 분. */
export function summaryValue(block: { kind: BlockKind; sec: number; m?: number; estimated?: boolean; sets?: number }) {
  if ((block.kind === "run" || block.kind === "walk") && block.m && block.m > 0) return { value: (block.m / 1000).toFixed(block.m < 10_000 ? 2 : 1), unit: block.estimated ? "km 쯤" : "km" };
  if (block.sets && block.sets > 0) return { value: String(block.sets), unit: "세트" };
  return { value: String(Math.max(1, Math.round(block.sec / 60))), unit: "분" };
}
