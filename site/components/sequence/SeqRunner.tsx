"use client";
// 차례대로 진행 화면(⑱-16 · ⑱-17 · ⑱-5 · 판 Move ①): 전체 화면 겹침. 상태는 lib/sequence 상태 기계 하나, 시계는 Date.now.
// 위 블록 점 줄 → 가운데(달리기: 트랙 + 큰 숫자 / 동작: 큰 타이머 + 세트 점 + 동작) → 아래 단추. 블록 사이는 넘어가기 창.
// 탭 숨김 = 저절로 멈춤(돌아오면 이어짐) · 닫기 · 새로 고침 = 멈춘 자리 기기 저장. 진동 없음.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { RobomMascot } from "@/components/brand/RobomLogo";
import { KitChips } from "@/components/kit/KitChips";
import { TrackArt } from "@/components/train/TrackArt";
import { toast } from "@/components/ui";
import { useBackClose } from "@/lib/back-close";
import { BLOCK_COLOR, FEEL_NAME, type BlockKind, type Feel } from "@/lib/blocks/types";
import type { DeviceRun } from "@/lib/records/quick";
import { todayInKorea } from "@/lib/dates";
import type { KitSetup } from "@/lib/kit";
import { clearSeq, continueToday, recordWorkout, saveSeq, shouldAutoResume, step, summarize, view as seqView, type SeqCue, type SeqEvent, type SeqState, type StepResult } from "@/lib/sequence";
import type { SwapPhase } from "@/lib/sequence/swap";
import { KitActions, type KitRunCtx } from "./KitActions";
import { moveLook } from "./moves";
import { cardRunOf, markTodayDone, setRunFeel } from "./record";
import { BLOCK_SHORT, clock, countdownShow, cueBeep, cueSpeech, dotRow, gapModel, isMoveBlock, METRO_BPM, moveNumbers, phaseTone, planRows, readyModel, runNumbers, blockProgress, stepsOf, summaryValue, type PlanRow } from "./screen";
import { shareCard } from "./share";
import { beep, hush, keepAwake, metronome, say, unlock } from "./sound";
import "./sequence.css";

const SOUND_KEY = "robom:seq-sound";
const TICK_MS = 250;

const readSound = () => {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
};

const reducedQuery = "(prefers-reduced-motion: reduce)";
function useReduced() {
  return useSyncExternalStore(
    (callback) => {
      const media = window.matchMedia?.(reducedQuery);
      media?.addEventListener?.("change", callback);
      return () => media?.removeEventListener?.("change", callback);
    },
    () => window.matchMedia?.(reducedQuery).matches ?? false,
    () => false,
  );
}

/** kit = 이 기기의 자리 · 도구 · 수준([다른 동작으로] · [쉬운 걸로]) · rowsOf = 시작 전 펼친 줄의 글(없으면 차례에서 만듦) · chips = 자리 · 도구 칩 · openId = 처음부터 펼칠 줄. */
type Props = { initial: SeqState; onClose: () => void; kit?: KitRunCtx | null; rowsOf?: (blockId: string) => PlanRow[] | undefined; chips?: ReadyChips | null; openId?: string };
/** 시작 전 근력 줄을 펼쳤을 때 자리 · 도구 칩(ids = 칩으로 동작을 다시 고를 수 있는 줄). */
type ReadyChips = { ids: readonly string[]; setup: KitSetup & { today: boolean }; onToggle: (which: "floor" | "band", blockId: string) => void };

export function SeqRunner({ initial, onClose, kit, rowsOf, chips, openId }: Props) {
  const [state, setState] = useState(initial);
  // 시작 전 칩으로 목록을 다시 만들면 부르는 쪽이 같은 진행 id 로 새 initial 을 넘겨요 → 화면을 새로 붙이지 않고 상태만 바꿔요
  // (새로 붙이면 소리 · 화면 꺼짐 막기 · 뒤로 칸 · 초점을 다시 만들어 칩 → 목록이 느려짐). 시작한 뒤에는 받지 않아요.
  const [given, setGiven] = useState(initial);
  if (given !== initial) {
    setGiven(initial);
    if (state.status === "ready") setState(initial);
  }
  const [now, setNow] = useState(() => Date.now());
  const [sound, setSound] = useState(readSound);
  const [listOpen, setListOpen] = useState(false);
  const [record, setRecord] = useState<DeviceRun | null>(null);
  const [feel, setFeel] = useState<Feel | null>(null);
  const reduced = useReduced();
  const stateRef = useRef(state);
  const soundRef = useRef(sound);
  const stopMetro = useRef<(() => void) | null>(null);
  const recorded = useRef(false);
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    soundRef.current = sound;
    if (!sound) {
      stopMetro.current?.();
      stopMetro.current = null;
      hush();
    } else if (stateRef.current.metro && !stopMetro.current) stopMetro.current = metronome(METRO_BPM);
  }, [sound]);

  const play = useCallback((cues: SeqCue[]) => {
    for (const cue of cues) {
      if (cue.type === "metronome") {
        stopMetro.current?.();
        stopMetro.current = cue.on && soundRef.current ? metronome(METRO_BPM) : null;
        continue;
      }
      if (!soundRef.current) continue;
      const kind = cueBeep(cue);
      if (kind) beep(kind);
      const text = cueSpeech(cue);
      if (text) say(text);
    }
  }, []);

  const apply = useCallback((result: StepResult, at: number) => {
    if (result.state === stateRef.current) return;
    stateRef.current = result.state;
    setState(result.state);
    setNow(at);
    play(result.cues);
  }, [play]);
  const send = useCallback((event: SeqEvent) => apply(step(stateRef.current, event), event.now), [apply]);
  const act = useCallback((type: Exclude<SeqEvent["type"], "reorder" | "distance" | "setAuto" | "pause">) => send({ type, now: Date.now() } as SeqEvent), [send]);

  // 시계: 가는 동안 0.25초마다 센다.
  useEffect(() => {
    const id = window.setInterval(() => {
      const at = Date.now();
      const status = stateRef.current.status;
      if (status === "block" || status === "gap") send({ type: "tick", now: at });
      setNow(at);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [send]);

  // 위에서 받은 시작 전 상태도 단추 · 시계가 보게 해요(apply 로 바뀐 값은 apply 가 이미 넣음).
  useEffect(() => {
    if (state === given) stateRef.current = state;
  }, [state, given]);

  // 저장: 끝나면 기록(한 번) · 아니면 멈춘 자리.
  useEffect(() => {
    if (state.status === "done") {
      if (recorded.current) return;
      recorded.current = true;
      stopMetro.current?.();
      stopMetro.current = null;
      const result = recordWorkout(summarize(state));
      setRecord(result?.run ?? null);
      markTodayDone(state, result?.run?.id);
      clearSeq();
      return;
    }
    saveSeq(state, Date.now());
  }, [state]);

  // 탭 숨김 · 닫기 · 새로 고침: 멈춤(끊김) → 돌아오면 이어짐. 화면 꺼짐 막기.
  useEffect(() => {
    let release: (() => void) | null = null;
    let alive = true;
    const awake = () => void keepAwake().then((done) => (alive ? (release?.(), (release = done)) : done()));
    awake();
    const onVisible = () => {
      const at = Date.now();
      if (document.visibilityState === "hidden") {
        send({ type: "pause", now: at, by: "interrupt" });
        return;
      }
      awake();
      if (shouldAutoResume(stateRef.current)) send({ type: "resume", now: at });
    };
    const onHide = () => saveSeq(stateRef.current, Date.now());
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pagehide", onHide);
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      alive = false;
      release?.();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pagehide", onHide);
      root.style.overflow = overflow;
      stopMetro.current?.();
      stopMetro.current = null;
      hush();
    };
  }, [send]);

  useEffect(() => dialog.current?.focus(), []);

  /** 닫기(✕ · 뒤로 · 나중에): 가는 중이면 멈추고 자리 저장. */
  const close = useCallback(() => {
    const s = stateRef.current;
    if (s.status === "block" || s.status === "gap") {
      const result = step(s, { type: "pause", now: Date.now(), by: "user" });
      stateRef.current = result.state;
      saveSeq(result.state, Date.now());
    }
    onClose();
  }, [onClose]);
  useBackClose(true, close);
  useBackClose(listOpen, () => setListOpen(false));

  const v = seqView(state, now);
  const total = state.blocks.length;
  const dots = dotRow(v.dots, state.at);
  const block = v.block ?? (state.at >= 0 ? state.blocks[state.at] : null);
  const tone = state.status === "gap" || (state.status === "paused" && state.paused?.from === "gap") ? phaseTone(v.gap?.nextBlock ?? null, null) : state.status === "ready" ? phaseTone(state.blocks[0] ?? null, null) : phaseTone(block, v.phase);
  const big = countdownShow(v, reduced);
  const doneInPhase = v.phase ? v.phase.sec - v.left : 0;

  const start = () => {
    unlock();
    act("start");
  };
  const toggleSound = () => {
    unlock();
    const next = !sound;
    setSound(next);
    try {
      window.localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {
      /* 저장 못 함 */
    }
  };
  /** 이어 하기: 날이 바뀌었으면 오늘로 옮겨 이어요(기록 날짜는 처음 시작한 날). */
  const resume = () => {
    unlock();
    const at = Date.now();
    const today = todayInKorea();
    if (stateRef.current.day !== today) apply(continueToday(stateRef.current, today, at), at);
    else send({ type: "resume", now: at });
  };

  const plan = readyModel(state);
  const lastOne = state.runs.every((run, index) => index === state.at || run.state !== "todo");
  const move = (from: number, to: number) => send({ type: "reorder", from, to, now: Date.now() });

  const headTitle = state.status === "done" ? "오늘 운동 끝" : state.status === "ready" ? plan.title : v.gap ? "넘어가기" : block ? block.title : state.title;
  const headSub = state.status === "block" || (state.status === "paused" && state.paused?.from === "block") ? `${state.at + 1}/${total} · ${v.minLeft}분 남음` : null;

  return (
    <div ref={dialog} className="sq" data-tone={tone} data-status={state.status} role="dialog" aria-modal="true" aria-labelledby="sq-title" tabIndex={-1} onKeyDown={(event) => event.key === "Escape" && (listOpen ? setListOpen(false) : close())}>
      <div className="sq-frame">
        <div className="sq-main">
          <header className="sq-top">
            {state.status !== "ready" && (
              <button type="button" className="sq-dots" data-labels={dots.labels || undefined} aria-label={`순서 보기 · ${dots.label}`} aria-expanded={listOpen} onClick={() => setListOpen(true)}>
                {dots.items.map((dot) => (
                  <span key={dot.id} className="sq-dot" data-state={dot.state} data-color={dot.color}>
                    {dots.labels && <span className="sq-dot-t">{dot.state === "done" ? "✓ " : ""}{dot.short}</span>}
                  </span>
                ))}
              </button>
            )}
            <div className="sq-head">
              <div className="sq-head-t">
                <h2 id="sq-title">{headTitle}</h2>
                {state.status === "ready" ? <p className="sq-head-min">{plan.min}<small>분</small></p> : headSub && <p className="sq-head-s">{headSub}</p>}
              </div>
              {state.status !== "done" && (
                <button type="button" className="sq-ibtn" aria-pressed={sound} aria-label={sound ? "소리 끄기" : "소리 켜기"} onClick={toggleSound}>
                  <SoundIcon on={sound} />
                </button>
              )}
              <button type="button" className="sq-ibtn" aria-label={state.status === "done" ? "닫기" : "닫기 · 나중에 이어 하기"} onClick={close}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>
          </header>

          {state.status === "ready" && <Ready state={state} run={plan.run} rowsOf={rowsOf} chips={chips} openId={openId} onMove={move} />}
          {state.status === "block" && block && v.phase && (isMoveBlock(block.kind) ? <MoveBody v={v} block={block} phaseIndex={state.phase} actions={kit ? <KitActions state={state} kit={kit} onChange={(result) => apply(result, Date.now())} /> : null} /> : <RunBody v={v} block={block} phaseIndex={state.phase} now={blockProgress(block, state.phase, doneInPhase)} reduced={reduced} />)}
          {state.status === "gap" && v.gap && <GapBody v={v} total={total} onAuto={(on) => send({ type: "setAuto", on, now: Date.now() })} />}
          {state.status === "paused" && <PauseBody state={state} v={v} />}
          {state.status === "done" && <DoneBody state={state} record={record} feel={feel} onFeel={(value) => { setFeel(value); if (record) setRunFeel(record.id, value); }} />}

          <footer className="sq-ctrl">
            {/* 시작 단추는 넘겨 보는 칸 밖(아래 고정): 미리보기 목록이 길어도 늘 보여요. */}
            {state.status === "ready" && <button type="button" className="sq-btn sq-btn--primary sq-btn--big" onClick={start}>▶ 시작</button>}
            {state.status === "block" && block && (
              <>
                <div className="sq-row3">
                  <button type="button" className="sq-cbtn" onClick={() => act("prevPhase")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 6l-8 6 8 6M7 6v12" /></svg><span>이전</span></button>
                  <button type="button" className="sq-cbtn sq-cbtn--main" onClick={() => send({ type: "pause", now: Date.now(), by: "user" })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12" /></svg><span>멈춤</span></button>
                  <button type="button" className="sq-cbtn" aria-label={isMoveBlock(block.kind) ? "다음" : "이 구간 건너뛰기"} onClick={() => act("skipPhase")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6l8 6-8 6M17 6v12" /></svg><span>{isMoveBlock(block.kind) ? "다음" : "건너뛰기"}</span></button>
                </div>
                <div className="sq-row2">
                  <button type="button" className="sq-btn sq-btn--ghost" onClick={() => act("again")}>한 번 더</button>
                  <button type="button" className="sq-btn sq-btn--ghost" aria-label={lastOne ? undefined : `${block.title} 끝내고 다음으로`} onClick={() => act("endBlock")}>{lastOne ? "끝내기" : "다음으로"}</button>
                </div>
              </>
            )}
            {state.status === "gap" && v.gap && (
              <>
                <button type="button" className="sq-btn sq-btn--primary" onClick={() => { unlock(); act("go"); }}>▶ {gapModel(v.gap, total).primary}</button>
                <div className="sq-row3 sq-row3--small">
                  <button type="button" className="sq-btn sq-btn--ghost" onClick={() => act("moreRest")}>30초 더 쉬기</button>
                  <button type="button" className="sq-btn sq-btn--ghost" onClick={() => act("skipNext")}>건너뛰기</button>
                  <button type="button" className="sq-btn sq-btn--ghost" onClick={() => act("stop")}>여기까지</button>
                </div>
              </>
            )}
            {state.status === "paused" && (
              <>
                <button type="button" className="sq-btn sq-btn--primary" onClick={resume}>▶ 이어 하기</button>
                <div className="sq-row2">
                  <button type="button" className="sq-btn sq-btn--ghost" onClick={onClose}>나중에 이어 하기</button>
                  <button type="button" className="sq-btn sq-btn--ghost" onClick={() => act("stop")}>여기까지 저장</button>
                </div>
              </>
            )}
            {state.status === "done" && (
              <div className="sq-row2">
                <Link className="sq-btn sq-btn--ghost" href="/log/">기록 보기</Link>
                {record ? (
                  <button type="button" className="sq-btn sq-btn--primary" onClick={async () => { const way = await shareCard(cardRunOf(record, state.title)); if (way === "save") toast("공유 카드를 그림으로 저장했어요"); else if (way === "fail") toast("공유 카드를 만들지 못했어요"); }}>공유</button>
                ) : (
                  <button type="button" className="sq-btn sq-btn--primary" onClick={onClose}>닫기</button>
                )}
              </div>
            )}
          </footer>
        </div>
        {state.status !== "ready" && (
          <aside className="sq-side" aria-label="순서">
            <BlockList state={state} onMove={move} />
          </aside>
        )}
      </div>

      {big !== null && <div className="sq-count" aria-hidden="true" key={big}>{big}</div>}

      {listOpen && (
        <div className="sq-sheet-wrap" onClick={(event) => event.target === event.currentTarget && setListOpen(false)}>
          <section className="sq-sheet" role="dialog" aria-modal="true" aria-labelledby="sq-list-title">
            <div className="sq-sheet-head">
              <h3 id="sq-list-title">순서</h3>
              <button type="button" className="sq-ibtn" aria-label="순서 닫기" onClick={() => setListOpen(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            </div>
            <BlockList state={state} onMove={move} />
          </section>
        </div>
      )}
    </div>
  );
}

function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 10h4l5-4v12l-5-4H4z" />
      {on ? <path d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11" /> : <path d="M16 9l5 6M21 9l-5 6" />}
    </svg>
  );
}

/** 시작 전: 큰 트랙(러닝이 있으면) → 순서 줄. 줄을 누르면 그 줄의 동작 · 구간이 펼쳐지고, 순서는 ↑↓ 로. [▶ 시작]은 아래 단추 줄(sq-ctrl)에 있어요. */
function Ready({ state, run, rowsOf, chips, openId, onMove }: Pick<Props, "rowsOf" | "chips" | "openId"> & { state: SeqState; run: SeqState["blocks"][number] | null; onMove: (from: number, to: number) => void }) {
  const [open, setOpen] = useState<string | null>(openId ?? null);
  const steps = useMemo(() => (run ? stepsOf(run) : []), [run]);
  const last = state.blocks.length - 1;
  return (
    <div className="sq-body sq-ready">
      {run && <div className="sq-track sq-track--ready"><TrackArt steps={steps} mode="big" mid={`${run.min}분`} noPins label={`${run.title} 트랙`} /></div>}
      <ol className="sq-plan" aria-label="순서">
        {state.blocks.map((block, index) => {
          const shown = open === block.id;
          const more = `sq-more-${index}`;
          return (
            <li key={block.id} data-color={dotColor(block.kind)} data-kind={block.kind} data-open={shown || undefined}>
              <button type="button" className="sq-plan-b" aria-expanded={shown} aria-controls={shown ? more : undefined} onClick={() => setOpen(shown ? null : block.id)}>
                <span className="sq-plan-no">{index + 1}</span>
                <span className="sq-plan-t">{block.title}</span>
                <span className="sq-plan-m">{block.min}<small>분</small></span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
              </button>
              {last > 0 && (
                <span className="sq-plan-acts">
                  <button type="button" className="sq-ibtn" aria-label={`${block.title} 위로`} disabled={index === 0} onClick={() => onMove(index, index - 1)}>↑</button>
                  <button type="button" className="sq-ibtn" aria-label={`${block.title} 아래로`} disabled={index === last} onClick={() => onMove(index, index + 1)}>↓</button>
                </span>
              )}
              {shown && (
                <div className="sq-plan-more" id={more}>
                  {chips?.ids.includes(block.id) && <KitChips setup={chips.setup} onToggle={(which) => chips.onToggle(which, block.id)} dark />}
                  <ul>
                    {(rowsOf?.(block.id) ?? planRows(block)).map((row) => <li key={row.key} data-move={row.moveId}><span>{row.name}{row.sub && <small>{row.sub}</small>}</span><b>{row.amount}</b></li>)}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const dotColor = (kind: BlockKind) => BLOCK_COLOR[kind];

function RunBody({ v, block, phaseIndex, now, reduced }: { v: ReturnType<typeof seqView>; block: SeqState["blocks"][number]; phaseIndex: number; now: number; reduced: boolean }) {
  const steps = useMemo(() => stepsOf(block), [block]);
  const nums = runNumbers(v, block, phaseIndex);
  return (
    <div className="sq-body sq-run">
      <div className="sq-track">
        <TrackArt steps={steps} mode="live" w={300} now={now} mid={nums.big} sub={nums.sub} still={reduced} label={`${block.title} 트랙 · ${nums.sub} 남은 ${nums.big}`} />
      </div>
      <dl className="sq-small">
        {nums.small.map((item) => (
          <div key={item.label}>
            <dt>{item.label}</dt>
            <dd>{item.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function MoveBody({ v, block, phaseIndex, actions }: { v: ReturnType<typeof seqView>; block: SeqState["blocks"][number]; phaseIndex: number; actions?: ReactNode }) {
  const nums = moveNumbers(v, block, phaseIndex);
  const phase = v.phase!;
  const was = phase.type === "work" ? (phase as SwapPhase).was : undefined;
  const look = phase.moveId ? moveLook(phase.moveId) : undefined;
  const nextLook = nums.next?.moveId ? moveLook(nums.next.moveId) : undefined;
  const r = 46;
  const len = 2 * Math.PI * r;
  return (
    <div className="sq-body sq-move">
      <div className="sq-ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle className="sq-ring-bg" cx="50" cy="50" r={r} />
          <circle className="sq-ring-fg" cx="50" cy="50" r={r} strokeDasharray={`${(len * (1 - v.ratio)).toFixed(1)} ${len.toFixed(1)}`} />
        </svg>
        <div className="sq-ring-t">
          <span className="sq-ring-l">{phase.type === "rest" ? "쉬기" : nums.unit ? "횟수" : "남은 시간"}</span>
          <span className="sq-big">{was && nums.unit ? <s className="sq-was">{was}</s> : null}{nums.big}{nums.unit && <small>{nums.unit}</small>}</span>
          {nums.unit && <span className="sq-ring-l">{nums.timer}</span>}
        </div>
      </div>
      {nums.sets.length > 1 && (
        <ol className="sq-sets" aria-label={`세트 ${phase.rep}/${phase.reps}`}>
          {nums.sets.map((set, index) => <li key={index} data-state={set} />)}
        </ol>
      )}
      <div className="sq-move-name">
        <h3>{phase.type === "rest" ? "쉬기" : phase.name}</h3>
        {nums.side && <span className="sq-chip sq-chip--side">{nums.side}</span>}
      </div>
      {phase.type === "work" && actions}
      {phase.type === "work" && look && look.art.length > 0 && (
        <div className="sq-art">
          {look.art.slice(0, 2).map((src) => (
            // eslint-disable-next-line @next/next/no-img-element -- 정적 배포
            <img key={src} src={src} alt="" />
          ))}
        </div>
      )}
      {phase.type === "work" && look && look.muscles.length > 0 && (
        <ul className="sq-chips" aria-label="쓰는 근육">
          {look.muscles.map((name) => <li key={name} className="sq-chip">{name}</li>)}
        </ul>
      )}
      {nums.next && (
        <div className="sq-next">
          <span className="sq-next-l">다음</span>
          <span className="sq-next-n">{nextLook?.name ?? nums.next.name}</span>
          <span className="sq-next-d">{nums.next.dose}</span>
        </div>
      )}
    </div>
  );
}

function GapBody({ v, total, onAuto }: { v: ReturnType<typeof seqView>; total: number; onAuto: (on: boolean) => void }) {
  const gap = gapModel(v.gap!, total);
  const next = v.gap!.nextBlock;
  return (
    <div className="sq-body sq-gap">
      {gap.doneTitle && <p className="sq-done"><span className="sq-check" aria-hidden="true">✓</span>{gap.doneTitle}</p>}
      {gap.countdown !== null ? (
        <div className="sq-gap-count" aria-live="polite">
          <span className="sq-big">{gap.countdown}</span>
          <span className="sq-ring-l">초 뒤 저절로 시작</span>
        </div>
      ) : gap.restLeft !== null ? (
        <div className="sq-gap-count" aria-live="polite">
          <span className="sq-big">{clock(gap.restLeft)}</span>
          <span className="sq-ring-l">더 쉬는 중</span>
        </div>
      ) : null}
      <section className="sq-next-card" data-color={dotColor(next.kind)}>
        <p className="sq-next-head"><span className="sq-chip">다음 {gap.nextNo}</span><span className="sq-next-title">{gap.nextTitle}</span><span className="sq-next-min">{gap.nextMin}분</span></p>
        {isMoveBlock(next.kind) ? (
          <ul className="sq-chips">
            {[...new Set(next.phases.filter((phase) => phase.type === "work").map((phase) => moveLook(phase.moveId ?? "")?.name ?? phase.name))].slice(0, 4).map((name) => <li key={name} className="sq-chip">{name}</li>)}
          </ul>
        ) : (
          <div className="sq-track sq-track--gap"><TrackArt steps={stepsOf(next)} size="card" mid={`${next.min}분`} /></div>
        )}
        {gap.mustPress && <p className="sq-must">{next.kind === "run" || next.kind === "walk" ? "밖으로 나갈 준비가 되면 시작" : "집에 돌아오면 시작"}</p>}
      </section>
      {gap.autoToggle && (
        <label className="sq-switch">
          <span>집 안 운동은 저절로</span>
          <input type="checkbox" role="switch" checked={v.gap!.auto} onChange={(event) => onAuto(event.target.checked)} />
        </label>
      )}
    </div>
  );
}

function PauseBody({ state, v }: { state: SeqState; v: ReturnType<typeof seqView> }) {
  const block = state.at >= 0 ? state.blocks[state.at] : null;
  const fromGap = state.paused?.from === "gap";
  const nextBlock = fromGap ? v.gap?.nextBlock ?? null : null;
  return (
    <div className="sq-body sq-pause">
      <span className="sq-chip">⏸ 멈춤</span>
      <span className="sq-big">{fromGap ? `${v.minLeft}분` : clock(v.left)}</span>
      <section className="sq-saved">
        <p className="sq-chip sq-chip--ok">✓ 이 자리 저장됨</p>
        <p className="sq-saved-t">{fromGap ? `다음: ${nextBlock?.title ?? ""}` : `${block?.title ?? ""} · ${v.phase?.name ?? ""}`}</p>
        <dl className="sq-small">
          <div><dt>순서</dt><dd>{Math.max(1, state.at + 1)}/{state.blocks.length}</dd></div>
          <div><dt>남은 시간</dt><dd>{v.minLeft}분</dd></div>
        </dl>
      </section>
    </div>
  );
}

function DoneBody({ state, record, feel, onFeel }: { state: SeqState; record: DeviceRun | null; feel: Feel | null; onFeel: (feel: Feel) => void }) {
  const sum = useMemo(() => summarize(state), [state]);
  const run = state.blocks.find((block) => block.kind === "run" || block.kind === "walk");
  return (
    <div className="sq-body sq-done-body">
      {record && <p className="sq-chip sq-chip--ok">✓ 한 기록으로 저장됨</p>}
      <div className="sq-cheer">
        <RobomMascot height={72} alt="로봄 러너" />
        {run && <div className="sq-track sq-track--done"><TrackArt steps={stepsOf(run)} mode="live" w={220} now={1} still label="다 채운 트랙" /></div>}
      </div>
      <p className="sq-done-sub">{clock(sum.sec)}</p>
      <ol className="sq-sum">
        {sum.blocks.map((item) => {
          const value = summaryValue(item);
          return (
            <li key={item.id} data-color={dotColor(item.kind)}>
              <span className="sq-check" aria-hidden="true">✓</span>
              <span className="sq-sum-t">{item.title}<small>{BLOCK_SHORT[item.kind]} · {clock(item.sec)}{item.partial ? " · 일부" : ""}</small></span>
              <span className="sq-sum-v">{value.value}<small>{value.unit}</small></span>
            </li>
          );
        })}
      </ol>
      <div className="sq-feel" role="group" aria-label="오늘 느낌">
        {(["easy", "right", "hard"] as Feel[]).map((item) => (
          <button key={item} type="button" className="sq-btn sq-btn--ghost" aria-pressed={feel === item} onClick={() => onFeel(item)}>{FEEL_NAME[item]}</button>
        ))}
      </div>
    </div>
  );
}

function BlockList({ state, onMove }: { state: SeqState; onMove: (from: number, to: number) => void }) {
  const locked = state.at;
  const movable = (index: number) => index > locked && state.runs[index].state === "todo";
  return (
    <ol className="sq-list">
      {state.blocks.map((block, index) => {
        const run = state.runs[index];
        const can = movable(index);
        return (
          <li key={block.id} data-state={run.state} data-color={dotColor(block.kind)}>
            <span className="sq-list-no">{run.state === "done" ? "✓" : index + 1}</span>
            <span className="sq-list-t">{block.title}<small>{BLOCK_SHORT[block.kind]} · {block.min}분</small></span>
            {can && (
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
