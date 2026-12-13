// 차례대로 진행 화면(⑱-16 · ⑱-17 · ⑱-5)이 읽는 모양 — 순수 함수만(시험이 바로 부름). 소리 · 화면 코드는 없어요.
import { BLOCK_COLOR, type BlockKind, type Feel } from "@/lib/blocks/types";
import type { Step, StepKind } from "@/lib/plan-engine/steps";
import type { SeqBlock, SeqCue, SeqPhase, SeqView } from "@/lib/sequence";

/** 위 점 줄 · 넘어가기 창에 쓰는 짧은 이름. */
export const BLOCK_SHORT: Record<BlockKind, string> = { warmup: "준비", run: "달리기", walk: "걷기", drill: "드릴", strength: "근력", cooldown: "마무리", rest: "쉬기" };
/** 점 줄에 이름까지 넣는 블록 수(넘으면 점만). */
export const DOT_LABEL_MAX = 5;
/** 큰 카운트다운: 끝 10초. */
export const COUNTDOWN_SEC = 10;
/** 메트로놈 기본 박자(⑱-5). */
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

export type Dot = { id: string; kind: BlockKind; short: string; title: string; state: "todo" | "now" | "done" | "skipped"; color: string };
/** 위 점 줄(●●○○). 블록이 많으면 이름 없이 점만. */
export function dotRow(dots: SeqView["dots"], nowIndex: number) {
  const items: Dot[] = dots.map((dot, index) => ({ ...dot, short: BLOCK_SHORT[dot.kind], color: BLOCK_COLOR[dot.kind], state: index === nowIndex && dot.state === "todo" ? "now" : dot.state }));
  const done = items.filter((item) => item.state === "done").length;
  return { labels: items.length <= DOT_LABEL_MAX, items, done, total: items.length, label: `블록 ${items.length}개 중 ${done}개 끝` };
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

// ── 시작 카운트다운(19-C4 "Go" · 고리 규칙 63-5 가) ──
/** 3 · 2 · 1 은 1초씩, START! 는 0.7초. 블록 시간은 START! 가 끝난 뒤에 흘러요. */
export const GO_BEAT_MS = 1000;
export const GO_START_MS = 700;
/** 3 · 2 · 1 · 0(= START!) */
export type GoBeat = 3 | 2 | 1 | 0;
/** 누른 뒤 지난 시간 → 지금 박자. 다 끝났으면 null(그때 블록을 시작해요). */
export function goBeat(elapsedMs: number): GoBeat | null {
  const ms = Math.max(0, elapsedMs);
  if (ms < 3 * GO_BEAT_MS) return (3 - Math.floor(ms / GO_BEAT_MS)) as GoBeat;
  return ms < 3 * GO_BEAT_MS + GO_START_MS ? 0 : null;
}
/** 카운트다운은 눌러서 달리기 · 걷기 블록에 들어갈 때만. */
export const needsGo = (kind: BlockKind | null | undefined) => kind === "run" || kind === "walk";

/** 글자 잉크 비율(시안 Go-meas.json inkRatio): 글자 크기 대비 잉크 높이 · 위아래 치우침 · 옆 치우침 · START! 폭. */
export const GO_INK = { H: 0.709, DY: 0.0526, DX: 0.0255, ST_W: 2.4545 } as const;
/**
 * 카운트다운 치수(px). 고리 하나 = 지름 min(폭 92%, 높이 48%) · 가운데 높이 42% · 3 · 2 · 1 내내 그대로.
 * 숫자 잉크 높이 = 고리 지름의 76% → 글자 크기 = 잉크 ÷ INK_H. 글자 칸을 dx · dy 만큼 옮기면 잉크가 고리 한가운데에 와요.
 * START! 글자 폭 = 화면 폭 90%. sequence.css 의 .sq-go 가 같은 식을 cqw · cqh 로 써요.
 */
export function countdownSizes(w: number, h: number) {
  const ring = Math.min(w * 0.92, h * 0.48);
  const ink = ring * 0.76;
  const digit = ink / GO_INK.H;
  const start = (w * 0.9) / GO_INK.ST_W;
  return { ring, cx: w / 2, cy: h * 0.42, ink, digit, dx: -digit * GO_INK.DX, dy: -digit * GO_INK.DY, start, startDy: -start * GO_INK.DY };
}

/**
 * 화면에 큰 숫자는 하나만(화면에 숫자 둘 0): 시작 카운트다운이 보이면 끝 10초 숫자(.sq-count)와
 * 본문(달리기 시계 · 넘어가기 숫자 · 멈춤 시계)을 그리지 않아요.
 */
export function bigLayers(view: Pick<SeqView, "status" | "phase" | "left">, reduced: boolean, go: GoBeat | null) {
  if (go !== null) return { go, count: null, body: false };
  return { go: null, count: countdownShow(view, reduced), body: true };
}

export type Tone = "easy" | "tempo" | "fast" | "rest" | "walk" | BlockKind;
const FAST: readonly StepKind[] = ["interval", "repeat", "stride", "hill", "race"];
const TEMPO: readonly StepKind[] = ["tempo", "marathon"];
/** 화면 바탕 색 이름: 달리기는 구간 종류(준비 초록 → 빠르게 빨강 → 쉬기 파랑), 동작 블록은 블록 색 · 쉬는 차례는 파랑. */
export function phaseTone(block: Pick<SeqBlock, "kind"> | null, phase: Pick<SeqPhase, "type" | "kind"> | null): Tone {
  if (!block) return "rest";
  if (!phase) return block.kind;
  if (phase.type === "rest") return "rest";
  if (block.kind === "walk") return "walk";
  if (block.kind === "run") {
    const kind = phase.kind;
    if (kind && FAST.includes(kind)) return "fast";
    if (kind && TEMPO.includes(kind)) return "tempo";
    if (kind === "walk" || kind === "jog" || kind === "recovery") return "rest";
    return "easy";
  }
  return block.kind;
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

/** 달리기 · 걷기 블록: 큰 숫자 하나 + 작은 숫자 둘. */
export function runNumbers(view: Pick<SeqView, "phase" | "left" | "nextPhase">, block: Pick<SeqBlock, "phases">, phaseIndex: number) {
  const phase = view.phase;
  const after = block.phases.slice(phaseIndex + 1).reduce((sum, item) => sum + item.sec, 0);
  return {
    big: clock(view.left),
    sub: phase ? `${phase.name}${phase.reps > 1 ? ` ${phase.rep}/${phase.reps}` : ""}` : "",
    small: [
      { label: "다음", value: view.nextPhase ? `${view.nextPhase.name} ${spokenTime(view.nextPhase.sec)}` : "블록 끝" },
      { label: "블록 남은", value: clock(view.left + after) },
    ],
  };
}

/** 동작 블록: 큰 타이머(남은 초 또는 횟수) · 세트 점 · 다음 동작. */
export function moveNumbers(view: Pick<SeqView, "phase" | "left">, block: Pick<SeqBlock, "phases">, phaseIndex: number) {
  const phase = view.phase;
  const count = phase?.type === "work" && phase.count ? phase.count : null;
  const next = block.phases.slice(phaseIndex + 1).find((item) => item.type === "work" && (item.name !== phase?.name || phase?.type === "rest"));
  return {
    big: count ? String(count) : clock(view.left),
    unit: count ? "회" : null,
    timer: clock(view.left),
    sets: phase ? Array.from({ length: phase.reps }, (_, index) => (index + 1 < phase.rep ? "done" : index + 1 === phase.rep ? "now" : "todo")) : [],
    side: phase?.side === "left" ? "왼쪽" : phase?.side === "right" ? "오른쪽" : null,
    next: next ? { name: next.name, dose: next.count ? `${next.count}회` : spokenTime(next.sec), moveId: next.moveId } : null,
  };
}

/** 소리 cue → 음성 글(없으면 null). 예비 안내라 짧게. */
export function cueSpeech(cue: SeqCue): string | null {
  switch (cue.type) {
    case "block":
      return null; // 블록 첫 차례(phase) 가 이름을 말해요
    case "phase": {
      const phase = cue.phase;
      if (phase.type === "rest") return phase.kind ? `${phase.name}, ${spokenTime(phase.sec)}` : `쉬기 ${spokenTime(phase.sec)}`;
      if (phase.count) return `${phase.name}, ${phase.count}번${phase.side === "left" ? ", 왼쪽부터" : ""}`;
      if (phase.m && phase.kind && FAST.includes(phase.kind)) return `${phase.name}, ${phase.m}미터`;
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
      const next = cue.next ? `다음은 ${cue.next.title} ${spokenTime(cue.next.min * 60)}.` : "";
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
