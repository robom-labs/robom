"use client";
// 차례대로 진행 화면(⑱-16 · ⑱-17 · ⑱-5 · 판 Move ①): 전체 화면 겹침. 상태는 lib/sequence 상태 기계 하나, 시계는 Date.now.
// 위 블록 점 줄 → 가운데(달리기: 트랙 + 큰 숫자 / 동작: 큰 타이머 + 세트 점 + 동작) → 아래 단추. 블록 사이는 넘어가기 창.
// 탭 숨김 = 저절로 멈춤(돌아오면 이어짐) · 닫기 · 새로 고침 = 멈춘 자리 기기 저장. 진동 없음.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { RobomMascot } from "@/components/brand/RobomLogo";
import { TrackArt } from "@/components/train/TrackArt";
import { toast } from "@/components/ui";
import { useBackClose } from "@/lib/back-close";
import { BLOCK_COLOR, FEEL_NAME, type BlockKind, type Feel } from "@/lib/blocks/types";
import type { DeviceRun } from "@/lib/records/quick";
import { todayInKorea } from "@/lib/dates";
import { clearSeq, continueToday, recordWorkout, saveSeq, shouldAutoResume, step, summarize, view as seqView, type SeqCue, type SeqEvent, type SeqState, type StepResult } from "@/lib/sequence";
import { moveLook } from "./moves";
import { cardRunOf, setRunFeel } from "./record";
import { BLOCK_SHORT, bigLayers, clock, cueBeep, cueSpeech, dotRow, gapModel, GO_BEAT_MS, GO_START_MS, isMoveBlock, METRO_BPM, moveNumbers, phaseTone, runNumbers, blockProgress, stepsOf, summaryValue, needsGo, type GoBeat } from "./screen";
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

type Props = { initial: SeqState; onClose: () => void };

export function SeqRunner({ initial, onClose }: Props) {
  const [state, setState] = useState(initial);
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
  // 시작 카운트다운(화면만): 달리기 · 걷기 블록을 눌러 시작할 때 3 · 2 · 1 · START! 뒤에 블록을 시작해요.
  const [go, setGo] = useState<{ beat: GoBeat; title: string; fire: () => void } | null>(null);
  const goTimers = useRef<number[]>([]);
  const goCancel = useRef<HTMLButtonElement>(null);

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

  /** 카운트다운 그만(닫기 · 멈춤 · 탭 숨김 · ✕). 블록은 시작하지 않아요. */
  const stopGo = useCallback(() => {
    for (const id of goTimers.current) window.clearTimeout(id);
    goTimers.current = [];
    setGo(null);
  }, []);
  /** 3 · 2 · 1 · START! 를 보이고(소리가 켜져 있으면 박자마다 삑 한 번) 끝나면 fire. */
  const startGo = (title: string, fire: () => void) => {
    unlock();
    stopGo();
    const show = (beat: GoBeat) => {
      setGo({ beat, title, fire });
      if (soundRef.current) beep(beat === 0 ? "start" : "tick");
    };
    show(3);
    goTimers.current = [
      window.setTimeout(() => show(2), GO_BEAT_MS),
      window.setTimeout(() => show(1), 2 * GO_BEAT_MS),
      window.setTimeout(() => show(0), 3 * GO_BEAT_MS),
      window.setTimeout(() => { goTimers.current = []; setGo(null); fire(); }, 3 * GO_BEAT_MS + GO_START_MS),
    ];
  };
  useEffect(() => {
    const timers = goTimers;
    return () => { for (const id of timers.current) window.clearTimeout(id); };
  }, []);
  const goOn = go !== null;
  // 카운트다운이 뜨면 ✕ 에, 끝나면(취소 · 시작) 다시 화면에 초점.
  useEffect(() => (goOn ? goCancel.current : dialog.current)?.focus(), [goOn]);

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

  // 저장: 끝나면 기록(한 번) · 아니면 멈춘 자리.
  useEffect(() => {
    if (state.status === "done") {
      if (recorded.current) return;
      recorded.current = true;
      stopMetro.current?.();
      stopMetro.current = null;
      const result = recordWorkout(summarize(state));
      setRecord(result?.run ?? null);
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
        stopGo();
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
  }, [send, stopGo]);

  useEffect(() => dialog.current?.focus(), []);

  /** 닫기(✕ · 뒤로 · 나중에): 가는 중이면 멈추고 자리 저장. */
  const close = useCallback(() => {
    stopGo();
    const s = stateRef.current;
    if (s.status === "block" || s.status === "gap") {
      const result = step(s, { type: "pause", now: Date.now(), by: "user" });
      stateRef.current = result.state;
      saveSeq(result.state, Date.now());
    }
    onClose();
  }, [onClose, stopGo]);
  useBackClose(true, close);
  useBackClose(listOpen, () => setListOpen(false));

  const v = seqView(state, now);
  const total = state.blocks.length;
  const dots = dotRow(v.dots, state.at);
  const block = v.block ?? (state.at >= 0 ? state.blocks[state.at] : null);
  const tone = state.status === "gap" || (state.status === "paused" && state.paused?.from === "gap") ? phaseTone(v.gap?.nextBlock ?? null, null) : state.status === "ready" ? phaseTone(state.blocks[0] ?? null, null) : phaseTone(block, v.phase);
  const layers = bigLayers(v, reduced, go?.beat ?? null);
  const doneInPhase = v.phase ? v.phase.sec - v.left : 0;

  const start = () => {
    unlock();
    const first = stateRef.current.blocks[0];
    if (needsGo(first?.kind)) startGo(first.title, () => stateRef.current.status === "ready" && act("start"));
    else act("start");
  };
  /** 넘어가기 창 [시작]: 달리기 · 걷기로 가면 카운트다운 뒤에. */
  const goNext = () => {
    unlock();
    const next = v.gap?.nextBlock;
    if (next && needsGo(next.kind)) startGo(next.title, () => stateRef.current.status === "gap" && act("go"));
    else act("go");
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

  const headTitle = state.status === "done" ? "오늘 운동 끝" : state.status === "ready" ? "오늘 운동" : v.gap ? "넘어가기" : block ? block.title : state.title;
  const headSub = state.status === "block" || (state.status === "paused" && state.paused?.from === "block") ? `${state.at + 1}/${total} 블록 · 남은 ${v.minLeft}분` : state.status === "ready" ? `블록 ${total}개 · ${v.minLeft}분` : null;

  return (
    <div ref={dialog} className="sq" data-tone={tone} data-status={state.status} role="dialog" aria-modal="true" aria-labelledby="sq-title" tabIndex={-1} data-go={goOn || undefined} onKeyDown={(event) => event.key === "Escape" && (goOn ? stopGo() : listOpen ? setListOpen(false) : close())}>
      <div className="sq-frame" inert={goOn}>
        <div className="sq-main">
          <header className="sq-top">
            <button type="button" className="sq-dots" data-labels={dots.labels || undefined} aria-label={`블록 줄 보기 · ${dots.label}`} aria-expanded={listOpen} onClick={() => setListOpen(true)}>
              {dots.items.map((dot) => (
                <span key={dot.id} className="sq-dot" data-state={dot.state} data-color={dot.color}>
                  {dots.labels && <span className="sq-dot-t">{dot.state === "done" ? "✓ " : ""}{dot.short}</span>}
                </span>
              ))}
            </button>
            <div className="sq-head">
              <div className="sq-head-t">
                <h2 id="sq-title">{headTitle}</h2>
                {headSub && <p className="sq-head-s">{headSub}</p>}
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

          {layers.body && state.status === "ready" && <Ready state={state} onStart={start} />}
          {layers.body && state.status === "block" && block && v.phase && (isMoveBlock(block.kind) ? <MoveBody v={v} block={block} phaseIndex={state.phase} /> : <RunBody v={v} block={block} phaseIndex={state.phase} now={blockProgress(block, state.phase, doneInPhase)} reduced={reduced} />)}
          {layers.body && state.status === "gap" && v.gap && <GapBody v={v} total={total} onAuto={(on) => send({ type: "setAuto", on, now: Date.now() })} />}
          {layers.body && state.status === "paused" && <PauseBody state={state} v={v} />}
          {state.status === "done" && <DoneBody state={state} record={record} feel={feel} onFeel={(value) => { setFeel(value); if (record) setRunFeel(record.id, value); }} />}

          <footer className="sq-ctrl">
            {state.status === "block" && block && (
              <>
                <div className="sq-row3">
                  <button type="button" className="sq-cbtn" onClick={() => act("prevPhase")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 6l-8 6 8 6M7 6v12" /></svg><span>이전</span></button>
                  <button type="button" className="sq-cbtn sq-cbtn--main" onClick={() => send({ type: "pause", now: Date.now(), by: "user" })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12" /></svg><span>멈춤</span></button>
                  <button type="button" className="sq-cbtn" aria-label={isMoveBlock(block.kind) ? "다음" : "이 구간 건너뛰기"} onClick={() => act("skipPhase")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6l8 6-8 6M17 6v12" /></svg><span>{isMoveBlock(block.kind) ? "다음" : "건너뛰기"}</span></button>
                </div>
                <div className="sq-row2">
                  <button type="button" className="sq-btn sq-btn--ghost" onClick={() => act("again")}>한 번 더</button>
                  <button type="button" className="sq-btn sq-btn--ghost" onClick={() => act("endBlock")}>이 블록 끝내기</button>
                </div>
              </>
            )}
            {state.status === "gap" && v.gap && (
              <>
                <button type="button" className="sq-btn sq-btn--primary" onClick={goNext}>▶ {gapModel(v.gap, total).primary}</button>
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
        <aside className="sq-side" aria-label="블록 줄">
          <BlockList state={state} onMove={(from, to) => send({ type: "reorder", from, to, now: Date.now() })} />
        </aside>
      </div>

      {layers.count !== null && <div className="sq-count" aria-hidden="true" key={layers.count}>{layers.count}</div>}

      {go && (
        <div className="sq-go" data-beat={go.beat} data-still={reduced || undefined} role="group" aria-label="시작 카운트다운">
          <div className="sq-go-top">
            <button ref={goCancel} type="button" className="sq-ibtn" aria-label="카운트다운 취소" onClick={stopGo}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            <b className="sq-go-title">{go.title}</b>
          </div>
          {go.beat > 0 && <div className="sq-go-ring" aria-hidden="true" key={`r${go.beat}`} />}
          <b className="sq-go-n" data-start={go.beat === 0 || undefined} key={go.beat} aria-hidden="true"><span>{go.beat === 0 ? "START!" : go.beat}</span></b>
          <p className="sr-only" aria-live="assertive">{go.beat === 0 ? "시작" : go.beat}</p>
          <div className="sq-go-line" aria-hidden="true" />
          <div className="sq-go-runner" data-beat={go.beat} aria-hidden="true"><RobomMascot height={119} /></div>
          <button type="button" className="sq-go-now" onClick={() => { const fire = go.fire; stopGo(); fire(); }}>바로 시작</button>
        </div>
      )}

      {listOpen && (
        <div className="sq-sheet-wrap" onClick={(event) => event.target === event.currentTarget && setListOpen(false)}>
          <section className="sq-sheet" role="dialog" aria-modal="true" aria-labelledby="sq-list-title">
            <div className="sq-sheet-head">
              <h3 id="sq-list-title">블록 줄</h3>
              <button type="button" className="sq-ibtn" aria-label="블록 줄 닫기" onClick={() => setListOpen(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            </div>
            <BlockList state={state} onMove={(from, to) => send({ type: "reorder", from, to, now: Date.now() })} />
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

function Ready({ state, onStart }: { state: SeqState; onStart: () => void }) {
  return (
    <div className="sq-body sq-ready">
      <ol className="sq-plan">
        {state.blocks.map((block, index) => (
          <li key={block.id} data-color={dotColor(block.kind)}>
            <span className="sq-plan-no">{index + 1}</span>
            <span className="sq-plan-t">{block.title}</span>
            <span className="sq-plan-m">{block.min}분</span>
          </li>
        ))}
      </ol>
      <button type="button" className="sq-btn sq-btn--primary sq-btn--big" onClick={onStart}>▶ 시작</button>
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

function MoveBody({ v, block, phaseIndex }: { v: ReturnType<typeof seqView>; block: SeqState["blocks"][number]; phaseIndex: number }) {
  const nums = moveNumbers(v, block, phaseIndex);
  const phase = v.phase!;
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
          <span className="sq-big">{nums.big}{nums.unit && <small>{nums.unit}</small>}</span>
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
          <div className="sq-track sq-track--gap"><TrackArt steps={stepsOf(next)} mode="mini" w={220} mid={`${next.min}분`} /></div>
        )}
        {gap.mustPress && <p className="sq-must">{next.kind === "run" || next.kind === "walk" ? "밖으로 나갈 준비가 되면 시작" : "집에 돌아오면 시작"}</p>}
      </section>
      {gap.autoToggle && (
        <label className="sq-switch">
          <span>집 안 블록은 저절로</span>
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
          <div><dt>블록</dt><dd>{Math.max(1, state.at + 1)}/{state.blocks.length}</dd></div>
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
      <p className="sq-done-sub">블록 {sum.blocks.length}개 · {clock(sum.sec)}</p>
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
