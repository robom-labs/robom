"use client";
// 진행 화면 가운데(⑳-2 판 Theme · ⑲-9 판 Go). 상태가 바뀌어도 트랙 · 큰 숫자 · 아래 단추의 자리는 그대로예요.
// 색은 테마 변수(--rt-*, lib/run-theme)로만, 크기는 칸에 맞춰 저절로(컨테이너 단위) — 작은 폰에서도 눕혀도 숫자가 잘리지 않게.
import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { RobomMascot } from "@/components/brand/RobomLogo";
import { KitChips } from "@/components/kit/KitChips";
import { TrackArt } from "@/components/train/TrackArt";
import { FEEL_NAME, type Feel } from "@/lib/blocks/types";
import type { KitSetup } from "@/lib/kit";
import { summarize, type SeqBlock, type SeqState, type SeqView } from "@/lib/sequence";
import type { SwapPhase } from "@/lib/sequence/swap";
import { moveLook } from "./moves";
import { blockColor, BLOCK_SHORT, clock, emOf, gapModel, isMoveBlock, moveNumbers, planRows, runNumbers, stepsOf, summaryValue, type Cell, type PlanRow } from "./screen";

/** 시작 전 근력 줄을 펼쳤을 때 자리 · 도구 칩(ids = 칩으로 동작을 다시 고를 수 있는 줄). */
export type ReadyChips = { ids: readonly string[]; setup: KitSetup & { today: boolean }; onToggle: (which: "floor" | "band") => void };

/** 주인공 숫자. 글 너비(em)를 CSS 에 넘겨 칸에 꽉 차게. 바뀐 글자만 0.12초에 굴러요. pop = 끝 10초(1초마다 쿵). */
export function Hero({ text, unit, label, pop, live }: { text: string; unit?: string | null; label: string; pop?: boolean; live?: boolean }) {
  const size = { "--n": emOf(text) + (unit ? 0.36 * [...unit].length : 0) } as CSSProperties;
  return (
    <div className="sq-hero" role={live ? "timer" : undefined} aria-label={live ? label : undefined}>
      {!live && <span className="sr-only">{label}</span>}
      <span key={pop ? text : "n"} className={pop ? "sq-hero-n sq-count" : "sq-hero-n"} style={size} aria-hidden="true">
        {[...text].map((ch, index) => <span key={`${text.length - index}${ch}`} className="sq-d">{ch}</span>)}
        {unit && <small>{unit}</small>}
      </span>
    </div>
  );
}

function Cells({ cells, onSkip }: { cells: readonly Cell[]; onSkip?: () => void }) {
  return (
    <div className="sq-pair">
      {cells.map((cell) => {
        const inner = (
          <>
            <span className="sq-pair-l">{cell.label}{cell.skip && onSkip && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l8 6-8 6zM18 6v12" /></svg>}</span>
            <b className="sq-pair-v" style={{ "--n": emOf(cell.value) } as CSSProperties}>{cell.value}</b>
          </>
        );
        return cell.skip && onSkip
          ? <button key={cell.label} type="button" className="sq-pair-c" aria-label={`이 구간 건너뛰기 · 다음 ${cell.value}`} onClick={onSkip}>{inner}</button>
          : <div key={cell.label} className="sq-pair-c">{inner}</div>;
      })}
    </div>
  );
}

/** 달리기 · 걷기: 트랙(가운데 구간 칩) → 남은 시간 → 작은 칸 둘. 멈추면 같은 자리에서 색만 빠져요. */
export function RunBody({ v, block, phaseIndex, now, at, next, still, paused, pop, onSkip }: { v: SeqView; block: SeqBlock; phaseIndex: number; now: number; at: number; next: SeqBlock | null; still: boolean; paused?: boolean; pop: number | null; onSkip?: () => void }) {
  const steps = useMemo(() => stepsOf(block), [block]);
  const nums = runNumbers(v, block, phaseIndex, { next: next?.kind ?? null, now: at });
  const named = `${nums.name}${nums.rep ? ` ${nums.rep}` : ""}`;
  return (
    <div className="sq-body sq-run">
      <div className="sq-track sq-track--live">
        <TrackArt steps={steps} mode="live" w={330} now={now} still={still || paused} label={`${block.title} 트랙 · ${named}`} />
        <span className="sq-tag"><i aria-hidden="true" />{nums.name}{nums.rep && <b>{nums.rep}</b>}</span>
      </div>
      <p className="sq-hero-l">{paused ? "멈춤" : nums.goal ? `${nums.goal} · 남은 시간` : "남은 시간"}</p>
      <Hero text={pop === null ? nums.big : String(pop)} pop={pop !== null} live label={`남은 시간 ${nums.big}`} />
      <Cells cells={nums.cells} onSkip={onSkip} />
    </div>
  );
}

/** 동작(준비 · 근력 · 마무리): 이름 → 고리(남은 시간 또는 횟수) → 다음 동작. 쉬는 동안은 이어서 할 동작 이름이 보여요. */
export function MoveBody({ v, block, phaseIndex, next, paused, pop, actions }: { v: SeqView; block: SeqBlock; phaseIndex: number; next: SeqBlock | null; paused?: boolean; pop: number | null; actions?: ReactNode }) {
  const nums = moveNumbers(v, block, phaseIndex);
  const phase = v.phase!;
  const was = phase.type === "work" ? (phase as SwapPhase).was : undefined;
  const muscles = (phase.moveId ? moveLook(phase.moveId)?.muscles : undefined) ?? [];
  const r = 48.4;
  const len = 2 * Math.PI * r;
  const under = [phase.type === "rest" ? nums.up : null, nums.set, nums.unit ? nums.timer : null].filter(Boolean).join(" · ");
  const label = phase.type === "rest" ? "쉬는 시간" : nums.unit ? "횟수" : "남은 시간";
  const after = nums.next ?? (next ? { name: next.title, dose: `${next.min}분` } : null);
  return (
    <div className="sq-body sq-move">
      <div className="sq-move-name">
        <h3>{nums.name}</h3>
        {nums.side && <span className="sq-side-chip">{nums.side}</span>}
        {muscles.length > 0 && <p className="sq-muscles">{muscles.join(" · ")}</p>}
      </div>
      <div className="sq-ring-box">
        <div className="sq-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle className="sq-ring-bg" cx="50" cy="50" r={r} />
            <circle className="sq-ring-fg" cx="50" cy="50" r={r} strokeDasharray={`${(len * (1 - v.ratio)).toFixed(1)} ${len.toFixed(1)}`} />
          </svg>
          <div className="sq-ring-t">
            <span className="sq-ring-l">{paused ? "멈춤" : label}</span>
            <Hero text={pop === null || nums.unit ? nums.big : String(pop)} unit={nums.unit} pop={pop !== null && !nums.unit} live label={`${label} ${nums.big}${nums.unit ?? ""}`} />
            <span className="sq-ring-s">{was && nums.unit ? <s>{was}회</s> : null}{under}</span>
          </div>
        </div>
      </div>
      {actions !== undefined && <div className="sq-acts">{phase.type === "work" && !paused ? actions : null}</div>}
      <p className="sq-next">
        <span className="sq-next-l">다음</span>
        <span className="sq-next-n">{after?.name ?? "끝"}</span>
        {after && <b className="sq-next-d">{after.dose}</b>}
      </p>
    </div>
  );
}

/** 넘어가기: 다음 할 것 한 장 + (집 안끼리면) 저절로 세기. 달리기 · 걷기 앞뒤는 꼭 눌러야 해요. */
export function GapBody({ v, total, onAuto }: { v: SeqView; total: number; onAuto: (on: boolean) => void }) {
  const gap = gapModel(v.gap!, total);
  const next = v.gap!.nextBlock;
  const count = gap.countdown !== null ? { text: String(gap.countdown), label: "초 뒤 저절로 시작" } : gap.restLeft !== null ? { text: clock(gap.restLeft), label: "더 쉬는 중" } : null;
  const rows = useMemo(() => (isMoveBlock(next.kind) ? planRows(next) : []), [next]);
  return (
    <div className="sq-body sq-gap">
      <section className="sq-next-card">
        <p className="sq-next-head"><span className="sq-no">다음 {gap.nextNo}</span><span className="sq-next-title">{gap.nextTitle}</span></p>
        {isMoveBlock(next.kind) ? (
          <ul className="sq-next-moves">
            {rows.slice(0, 5).map((row) => <li key={row.key}><span>{(row.moveId && moveLook(row.moveId)?.name) || row.name}</span><b>{row.amount}</b></li>)}
            {rows.length > 5 && <li><span>그 밖에 {rows.length - 5}개</span></li>}
          </ul>
        ) : (
          <div className="sq-track sq-track--gap">
            <TrackArt steps={stepsOf(next)} mode="live" w={330} still label={`${next.title} 트랙`} />
            <span className="sq-track-min"><b>{next.min}</b>분</span>
          </div>
        )}
        {gap.mustPress && <p className="sq-must">{next.kind === "run" || next.kind === "walk" ? "밖으로 나갈 준비가 되면 시작" : "집에 돌아오면 시작"}</p>}
      </section>
      {count && (
        <div className="sq-gap-count" aria-live="polite">
          <b>{count.text}</b>
          <span>{count.label}</span>
        </div>
      )}
      {gap.autoToggle && (
        <label className="sq-switch">
          <span>집 안 운동은 저절로</span>
          <input type="checkbox" role="switch" checked={v.gap!.auto} onChange={(event) => onAuto(event.target.checked)} />
        </label>
      )}
    </div>
  );
}

/** 넘어가기에서 멈췄을 때: 같은 자리에 남은 분 · 다음 할 것. */
export function GapPaused({ v }: { v: SeqView }) {
  const next = v.gap!.nextBlock;
  const run = !isMoveBlock(next.kind);
  return (
    <div className="sq-body sq-run">
      {run ? <div className="sq-track sq-track--live"><TrackArt steps={stepsOf(next)} mode="live" w={330} now={0} still label={`${next.title} 트랙`} /><span className="sq-tag"><i aria-hidden="true" />{next.title}</span></div> : <div className="sq-track sq-track--none"><RobomMascot height={120} /></div>}
      <p className="sq-hero-l">멈춤</p>
      <Hero text={String(v.minLeft)} unit="분" label={`남은 시간 ${v.minLeft}분`} />
      <Cells cells={[{ label: "남은 운동", value: `${v.dots.filter((dot) => dot.state === "todo").length}개` }, { label: "다음", value: BLOCK_SHORT[next.kind] }]} />
    </div>
  );
}

/** 시작 전: 트랙(러닝이 있으면 · 없으면 고리) → 순서 줄. 줄을 누르면 그 줄의 동작 · 구간이 펼쳐지고, 순서는 ↑↓ 로. [▶ 시작]은 아래 단추 줄(sq-ctrl)에 있어요. */
export function Ready({ state, min, run, rowsOf, chips, onMove }: { state: SeqState; min: number; run: SeqBlock | null; rowsOf?: (blockId: string) => PlanRow[] | undefined; chips?: ReadyChips | null; onMove: (from: number, to: number) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const steps = useMemo(() => (run ? stepsOf(run) : []), [run]);
  const last = state.blocks.length - 1;
  return (
    <div className="sq-body sq-ready">
      {run ? (
        <div className="sq-track sq-track--ready">
          <TrackArt steps={steps} mode="live" w={330} still label={`${run.title} 트랙`} />
          <span className="sq-track-min"><b>{run.min}</b>분</span>
        </div>
      ) : (
        <div className="sq-track sq-track--ring">
          <span className="sq-track-min"><b>{min}</b>분</span>
        </div>
      )}
      <p className="sq-plan-h"><span>순서</span><b>{min}<small>분</small></b></p>
      <ol className="sq-plan" aria-label="순서">
        {state.blocks.map((block, index) => {
          const shown = open === block.id;
          const more = `sq-more-${index}`;
          return (
            <li key={block.id} data-color={blockColor(block)} data-kind={block.kind} data-open={shown || undefined}>
              <button type="button" className="sq-plan-b" aria-expanded={shown} aria-controls={shown ? more : undefined} onClick={() => setOpen(shown ? null : block.id)}>
                <span className="sq-plan-no">{index + 1}</span>
                <span className="sq-plan-t">{block.title}</span>
                <span className="sq-plan-m">{block.min}<small>분</small></span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
              </button>
              {shown && (
                <div className="sq-plan-more" id={more}>
                  {chips?.ids.includes(block.id) && <KitChips setup={chips.setup} onToggle={chips.onToggle} dark />}
                  <ul>
                    {(rowsOf?.(block.id) ?? planRows(block)).map((row) => <li key={row.key} data-move={row.moveId}><span>{row.name}{row.sub && <small>{row.sub}</small>}</span><b>{row.amount}</b></li>)}
                  </ul>
                  {last > 0 && (
                    <span className="sq-plan-acts">
                      <button type="button" className="sq-ibtn" aria-label={`${block.title} 위로`} disabled={index === 0} onClick={() => onMove(index, index - 1)}>↑</button>
                      <button type="button" className="sq-ibtn" aria-label={`${block.title} 아래로`} disabled={index === last} onClick={() => onMove(index, index + 1)}>↓</button>
                    </span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** 끝: 로봄 러너 → "오늘 운동 끝!" → 다 채운 트랙과 운동한 시간 → 한 것 → 느낌. 거리는 재지 않아 "쯤"으로만. */
export function DoneBody({ state, saved, feel, confetti, onFeel }: { state: SeqState; saved: boolean; feel: Feel | null; confetti: readonly string[] | null; onFeel: (feel: Feel) => void }) {
  const sum = useMemo(() => summarize(state), [state]);
  const run = state.blocks.find((block) => !isMoveBlock(block.kind));
  return (
    <div className="sq-body sq-done-body">
      {confetti && <div className="sq-confetti" aria-hidden="true">{Array.from({ length: 22 }, (_, index) => <i key={index} style={{ "--c": confetti[index % confetti.length], "--x": `${(index * 37 + 5) % 100}%`, "--d": `${(index * 7) % 10}`, "--r": `${(index * 53) % 180}deg` } as CSSProperties} />)}</div>}
      <RobomMascot height={112} alt="로봄 러너" className="sq-cheer" />
      <p className="sq-done-t">오늘 운동 끝!</p>
      <div className={run ? "sq-track sq-track--done" : "sq-track sq-track--ring"}>
        {run && <TrackArt steps={stepsOf(run)} mode="live" w={330} still label="다 채운 트랙" />}
        <span className="sq-track-min"><b style={{ "--n": emOf(clock(sum.sec)) } as CSSProperties}>{clock(sum.sec)}</b></span>
      </div>
      {saved && <p className="sq-chip--ok"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>기록에 저장됨</p>}
      <ol className="sq-sum">
        {sum.blocks.map((item) => {
          const value = summaryValue(item);
          return (
            <li key={item.id} data-color={blockColor(state.blocks.find((block) => block.id === item.id) ?? item)}>
              <span className="sq-sum-t">{item.title}{item.partial && <small> 일부</small>}</span>
              <span className="sq-sum-v">{value.value}<small>{value.unit}</small></span>
            </li>
          );
        })}
      </ol>
      <div className="sq-feel" role="group" aria-label="오늘 느낌">
        {(["easy", "right", "hard"] as Feel[]).map((item) => (
          <button key={item} type="button" className="sq-btn" aria-pressed={feel === item} onClick={() => onFeel(item)}>{FEEL_NAME[item]}</button>
        ))}
      </div>
    </div>
  );
}

/** 순서 시트 안의 줄: 남은 것은 ↑↓ 로 옮겨요. */
export function BlockList({ state, onMove }: { state: SeqState; onMove: (from: number, to: number) => void }) {
  const movable = (index: number) => index > state.at && state.runs[index].state === "todo";
  return (
    <ol className="sq-list">
      {state.blocks.map((block, index) => {
        const run = state.runs[index];
        return (
          <li key={block.id} data-state={run.state} data-color={blockColor(block)}>
            <span className="sq-plan-no">{run.state === "done" ? "✓" : index + 1}</span>
            <span className="sq-list-t">{block.title}<small>{block.min}분</small></span>
            {movable(index) && (
              <span className="sq-list-acts">
                <button type="button" className="sq-ibtn" aria-label={`${block.title} 위로`} disabled={!movable(index - 1)} onClick={() => onMove(index, index - 1)}>↑</button>
                <button type="button" className="sq-ibtn" aria-label={`${block.title} 아래로`} disabled={index + 1 >= state.blocks.length} onClick={() => onMove(index, index + 1)}>↓</button>
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
