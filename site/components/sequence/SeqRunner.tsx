"use client";
// 차례대로 진행 화면(⑱-16 · ⑱-17): 전체 화면 겹침. 모양은 12/11 타이머 시안(⑲-9 판 Go · ⑳-2 판 Theme, 테마 5가지) 그대로예요(12/20).
// 상태는 lib/sequence 상태 기계 하나, 시계는 Date.now. 시작은 3 · 2 · 1 · START, 시계는 START 부터 가요.
// 위 이름 · 순서 → 가운데(달리기: 트랙 + 큰 숫자 / 동작: 고리) → 아래 동그란 단추 셋. 할 것 사이는 넘어가기 창.
// 탭 숨김 = 저절로 멈춤(돌아오면 이어짐) · 닫기 · 새로 고침 = 멈춘 자리 기기 저장. 진동 없음.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { toast } from "@/components/ui";
import { GLYPH_PATHS, type GlyphName } from "@/components/icons";
import { useBackClose } from "@/lib/back-close";
import type { Feel } from "@/lib/blocks/types";
import type { DeviceRun } from "@/lib/records/quick";
import { todayInKorea } from "@/lib/dates";
import { themeVars, useRunLook } from "@/lib/run-theme";
import { clearSeq, continueToday, recordWorkout, saveSeq, shouldAutoResume, step, summarize, view as seqView, type SeqBlock, type SeqCue, type SeqEvent, type SeqState, type StepResult } from "@/lib/sequence";
import { BlockList, DoneBody, GapBody, GapPaused, MoveBody, Ready, RunBody, type ReadyChips } from "./bodies";
import { Countdown } from "./Countdown";
import { KitActions, type KitRunCtx } from "./KitActions";
import { cardRunOf, markTodayDone, setRunFeel } from "./record";
import { blockProgress, clock, countdownShow, cueBeep, cueSpeech, dotRow, emOf, gapModel, isMoveBlock, METRO_BPM, phaseTone, readyModel, runNumbers, zoneOf, type PlanRow } from "./screen";
import { shareCard } from "./share";
import { beep, hush, keepAwake, metronome, say, unlock } from "./sound";
import { ThemePicker } from "./ThemePicker";
import "./sequence.css";

const SOUND_KEY = "robom:seq-sound";
const TICK_MS = 250;
/** 구간이 바뀔 때 온 화면으로 알리는 시간 · 손대지 않으면 숫자만 남기는 시간 · 잠금을 푸는 길게 누르기. */
const FLASH_MS = 1300;
const DIM_MS = 10_000;
const HOLD_MS = 700;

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

/** kit = 이 기기의 자리 · 도구 · 수준([다른 동작으로] · [쉬운 걸로]) · rowsOf = 시작 전 펼친 줄의 글(없으면 차례에서 만듦) · chips = 자리 · 도구 칩. */
type Props = { initial: SeqState; onClose: () => void; kit?: KitRunCtx | null; rowsOf?: (blockId: string) => PlanRow[] | undefined; chips?: ReadyChips | null };
type Flash = { id: number; name: string; sub: string };

export function SeqRunner({ initial, onClose, kit, rowsOf, chips }: Props) {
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
  const [sheet, setSheet] = useState<"list" | "theme" | null>(null);
  /** 3 · 2 · 1 · START 를 세는 중(끝나면 할 일). */
  const [cd, setCd] = useState<"start" | "go" | null>(null);
  const [lockOn, setLockOn] = useState(false);
  const [dark, setDark] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const { theme, dim } = useRunLook();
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
    const was = stateRef.current;
    if (result.state === was) return;
    stateRef.current = result.state;
    const next = result.state;
    if (next.status !== "block") {
      setLockOn(false);
      setFlash(null);
    } else if (was.status === "block" && next.at === was.at && next.phase !== was.phase && !isMoveBlock(next.blocks[next.at].kind)) {
      // 달리다가 구간이 바뀌면 온 화면으로 한 번(1.3초). 손댄 것(건너뛰기)도 같아요.
      const block = next.blocks[next.at];
      const nums = runNumbers({ phase: block.phases[next.phase], left: block.phases[next.phase].sec, nextPhase: null }, block, next.phase);
      setFlash({ id: at, name: nums.name, sub: [nums.rep, nums.goal ?? nums.big].filter(Boolean).join(" · ") });
    }
    setState(result.state);
    setNow(at);
    play(result.cues);
  }, [play]);
  const send = useCallback((event: SeqEvent) => apply(step(stateRef.current, event), event.now), [apply]);
  const act = useCallback((type: Exclude<SeqEvent["type"], "reorder" | "distance" | "setAuto" | "pause">) => send({ type, now: Date.now() } as SeqEvent), [send]);

  // 시계: 가는 동안 0.25초마다 세요.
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
        setCd(null);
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
  const locked = lockOn && state.status === "block";
  useBackClose(true, close);
  useBackClose(sheet !== null, () => setSheet(null));
  useBackClose(locked, () => setLockOn(false));
  useBackClose(cd !== null, () => setCd(null));

  // 화면 위 주소 줄 색도 테마 바탕으로(휴대폰 브라우저). 닫으면 되돌려요.
  useEffect(() => {
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const before = metas.map((meta) => meta.content);
    for (const meta of metas) meta.content = theme.top;
    return () => metas.forEach((meta, index) => { meta.content = before[index]; });
  }, [theme.top]);

  useEffect(() => {
    if (!flash) return undefined;
    const id = window.setTimeout(() => setFlash(null), FLASH_MS);
    return () => window.clearTimeout(id);
  }, [flash]);

  const v = seqView(state, now);
  const total = state.blocks.length;
  const dots = dotRow(v.dots, state.at);
  const block = v.block ?? (state.at >= 0 ? state.blocks[state.at] : null);
  const gapNext = v.gap?.nextBlock ?? null;
  const tone = gapNext ? phaseTone(gapNext, null) : state.status === "ready" ? phaseTone(state.blocks[0] ?? null, null) : phaseTone(block, v.phase);
  const zone = gapNext ? zoneOf(gapNext, null) : state.status === "block" || state.status === "paused" ? zoneOf(block, v.phase) : null;
  const running = state.status === "block" && block !== null && v.phase !== null;
  const onRun = running && !isMoveBlock(block.kind);
  const pop = running ? countdownShow(v, reduced) : null;
  const after: SeqBlock | null = state.blocks.find((_, index) => index > state.at && state.runs[index].state === "todo") ?? null;
  const progress = block && v.phase ? blockProgress(block, state.phase, v.phase.sec - v.left) : 0;

  // 숫자만 남기기(테마 시트에서 켠 사람만): 달리는 중 10초 동안 손대지 않으면. 누르면 돌아와요.
  const mayDim = dim && onRun && sheet === null;
  useEffect(() => {
    if (!mayDim || dark) return undefined;
    let id = window.setTimeout(() => setDark(true), DIM_MS);
    const again = () => {
      window.clearTimeout(id);
      id = window.setTimeout(() => setDark(true), DIM_MS);
    };
    window.addEventListener("pointerdown", again);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("pointerdown", again);
    };
  }, [mayDim, dark]);

  const count = (to: "start" | "go") => {
    unlock();
    setCd(to);
  };
  /** 넘어가기 → 시작: 달리기 · 걷기 앞에서만 3 · 2 · 1 을 세요. 집 안 운동은 바로. */
  const go = () => {
    if (gapNext && !isMoveBlock(gapNext.kind)) count("go");
    else {
      unlock();
      act("go");
    }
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
  const share = async () => {
    if (!record) return;
    const way = await shareCard(cardRunOf(record, state.title), theme);
    if (way === "save") toast("공유 카드를 그림으로 저장했어요");
    else if (way === "fail") toast("공유 카드를 만들지 못했어요");
  };

  const plan = readyModel(state);
  const move = (from: number, to: number) => send({ type: "reorder", from, to, now: Date.now() });
  const elapsed = state.runs.reduce((sum, run) => sum + run.sec, 0);
  const title = state.status === "done" ? state.title : state.status === "ready" ? plan.title : state.status === "gap" && v.gap ? gapModel(v.gap, total).doneTitle ?? "넘어가기" : gapNext ? gapNext.title : block ? block.title : state.title;
  const lastOne = after === null;

  return (
    <div ref={dialog} className="sq" style={themeVars(theme)} data-run-theme={theme.id} data-tone={tone} data-zone={zone ?? undefined} data-status={state.status} data-cd={cd ?? undefined} data-metro={(v.metronome && sound) || undefined} role="dialog" aria-modal="true" aria-labelledby="sq-title" tabIndex={-1} onKeyDown={(event) => event.key === "Escape" && (sheet ? setSheet(null) : cd ? setCd(null) : locked ? setLockOn(false) : close())}>
      <div className="sq-glow" aria-hidden="true" />
      {onRun && !reduced && <div className="sq-lines" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>}
      <div className="sq-main">
        <header className="sq-top" inert={locked}>
          {running ? <span className="sq-zicon" aria-hidden="true"><BlockIcon block={block} /></span> : <IconButton label={state.status === "done" ? "닫기" : "닫기 · 나중에 이어 하기"} onClick={close}><path d="M6 6l12 12M18 6L6 18" /></IconButton>}
          <h2 id="sq-title" hidden={state.status === "done"}>{state.status === "gap" && <span className="sq-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>}<span>{title}</span></h2>
          {running && v.metronome && sound && <span className="sq-beat" aria-label={`케이던스 ${METRO_BPM}`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={NOTE} /></svg>{METRO_BPM}</span>}
          {(state.status === "ready" || (running && !onRun)) && <IconButton label={sound ? "소리 끄기" : "소리 켜기"} pressed={sound} onClick={toggleSound}><SoundPath on={sound} /></IconButton>}
          {(state.status === "ready" || state.status === "paused") && <button type="button" className="sq-theme" onClick={() => setSheet("theme")}><i aria-hidden="true" />테마</button>}
          {running && <button type="button" className="sq-order" aria-label={`순서 보기 · ${dots.label}`} aria-expanded={sheet === "list"} onClick={() => setSheet("list")}><b>{state.at + 1}/{total}</b></button>}
          {state.status === "gap" && <span className="sq-past"><span className="sr-only">지난 시간 </span>{clock(elapsed)}</span>}
          {state.status === "done" && <Link className="sq-theme sq-log" href="/log/">기록 보기</Link>}
        </header>

        {state.status === "ready" && <Ready state={state} min={plan.min} run={plan.run} rowsOf={rowsOf} chips={chips} onMove={move} />}
        {(running || (state.status === "paused" && v.phase && block)) && block && v.phase && (
          isMoveBlock(block.kind)
            ? <MoveBody v={v} block={block} phaseIndex={state.phase} next={after} paused={!running} pop={pop} actions={kit ? <KitActions state={state} kit={kit} onChange={(result) => apply(result, Date.now())} /> : undefined} />
            : <RunBody v={v} block={block} phaseIndex={state.phase} now={progress} at={now} next={after} still={reduced} paused={!running} pop={pop} onSkip={running && !locked ? () => act("skipPhase") : undefined} />
        )}
        {state.status === "gap" && v.gap && <GapBody v={v} total={total} onAuto={(on) => send({ type: "setAuto", on, now: Date.now() })} />}
        {state.status === "paused" && v.gap && <GapPaused v={v} />}
        {state.status === "done" && <DoneBody state={state} saved={record !== null} feel={feel} confetti={reduced ? null : theme.confetti} onFeel={(value) => { setFeel(value); if (record) setRunFeel(record.id, value); }} />}

        <footer className="sq-ctrl">
          {/* 시작 단추는 넘겨 보는 칸 밖(아래 고정): 순서가 길어도 늘 보여요. */}
          {state.status === "ready" && <button type="button" className="sq-btn sq-btn--main" onClick={() => count("start")}>▶ 시작</button>}
          {running && (locked ? <HoldButton onDone={() => setLockOn(false)} /> : (
            <div className="sq-round">
              <RoundButton label="잠금" onClick={() => setLockOn(true)}><path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z" /></RoundButton>
              <RoundButton main label="멈춤" onClick={() => send({ type: "pause", now: Date.now(), by: "user" })}><path d="M9 6v12M15 6v12" /></RoundButton>
              {onRun
                ? <RoundButton label={sound ? "소리" : "소리 꺼짐"} aria={sound ? "소리 끄기" : "소리 켜기"} onClick={toggleSound}>{sound ? <path d={NOTE} /> : <SoundPath on={false} />}</RoundButton>
                : <RoundButton label="다음" onClick={() => act("skipPhase")}><path d="M7 6l8 6-8 6zM18 6v12" /></RoundButton>}
            </div>
          ))}
          {state.status === "gap" && v.gap && (
            <>
              <button type="button" className="sq-btn sq-btn--main" onClick={go}>▶ {gapModel(v.gap, total).primary}</button>
              <div className="sq-row3">
                <button type="button" className="sq-btn" onClick={() => act("moreRest")}>30초 더 쉬기</button>
                <button type="button" className="sq-btn" onClick={() => act("skipNext")}>건너뛰기</button>
                <button type="button" className="sq-btn" onClick={() => act("stop")}>여기까지</button>
              </div>
            </>
          )}
          {state.status === "paused" && (
            <div className="sq-round">
              <RoundButton stop label="여기까지" aria="여기까지 저장" onClick={() => act("stop")}><path d="M7 7h10v10H7z" /></RoundButton>
              <RoundButton main label={zone ? "이어 달리기" : "이어 하기"} aria="이어 하기" onClick={resume}><path d="M8 5.5l11 6.5-11 6.5z" /></RoundButton>
              {v.gap || lastOne ? <span /> : <RoundButton label="다음으로" aria={`${block?.title ?? ""} 끝내고 다음으로`} onClick={() => act("endBlock")}><path d="M7 6l8 6-8 6zM18 6v12" /></RoundButton>}
            </div>
          )}
          {state.status === "done" && (
            <div className={record ? "sq-row2" : undefined}>
              {record && <button type="button" className="sq-btn sq-btn--big" onClick={() => void share()}>공유</button>}
              <button type="button" className="sq-btn sq-btn--main" onClick={close}>확인</button>
            </div>
          )}
        </footer>
      </div>

      {flash && running && !dark && (
        <div className="sq-flash" key={flash.id} data-still={reduced || undefined} aria-hidden="true">
          <i /><i /><i /><i />
          <b style={{ "--n": emOf(flash.name) } as CSSProperties}>{flash.name}</b>
          <span>{flash.sub}</span>
        </div>
      )}

      {dark && mayDim && (
        <button type="button" className="sq-dark" aria-label={`화면 밝히기 · 남은 시간 ${clock(v.left)}`} onClick={() => setDark(false)}>
          <b style={{ "--n": emOf(clock(v.left)) } as CSSProperties}>{clock(v.left)}</b>
          <span><i style={{ transform: `scaleX(${progress.toFixed(3)})` }} /></span>
        </button>
      )}

      {cd && <Countdown title={cd === "go" && gapNext ? gapNext.title : plan.title} sound={sound} reduced={reduced} onGo={() => act(cd)} onEnd={() => setCd(null)} onCancel={() => setCd(null)} />}

      {sheet && (
        <Sheet title={sheet === "list" ? "순서" : "테마"} onClose={() => setSheet(null)}>
          {sheet === "theme" && <ThemePicker />}
          {sheet === "list" && (
            <>
              <BlockList state={state} onMove={move} />
              {running && (
                <div className="sq-row3">
                  <button type="button" className="sq-btn" onClick={() => act("prevPhase")}>이전</button>
                  <button type="button" className="sq-btn" onClick={() => { act("again"); setSheet(null); }}>한 번 더</button>
                  <button type="button" className="sq-btn" aria-label={lastOne ? undefined : `${block.title} 끝내고 다음으로`} onClick={() => { setSheet(null); act("endBlock"); }}>{lastOne ? "끝내기" : "다음으로"}</button>
                </div>
              )}
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}

const NOTE = "M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z";
const STRETCH = "M12 6a2 2 0 1 0 0-.01M5 8.5l7 3 7-3M12 11.5V16M12 16l-4 5M12 16l4 5";
const TRAIN_GLYPH: Record<NonNullable<SeqBlock["train"]>, GlyphName> = { easy: "easy", walkrun: "easy", tempo: "tempo", interval: "interval", lsd: "lsd", walkrunLong: "lsd", recovery: "rest", race: "race" };
function BlockIcon({ block }: { block: SeqBlock }) {
  const run = !isMoveBlock(block.kind);
  return <svg viewBox="0 0 24 24"><path d={block.kind === "strength" ? GLYPH_PATHS.strength : run ? GLYPH_PATHS[block.kind === "walk" ? "shoes" : TRAIN_GLYPH[block.train ?? "easy"]] : STRETCH} /></svg>;
}

const SoundPath = ({ on }: { on: boolean }) => <><path d="M4 10h4l5-4v12l-5-4H4z" />{on ? <path d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11" /> : <path d="M16 9l5 6M21 9l-5 6" />}</>;

function IconButton({ label, pressed, onClick, children }: { label: string; pressed?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" className="sq-ibtn" aria-label={label} aria-pressed={pressed} onClick={onClick}><svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg></button>;
}

/** 아래 동그란 단추: 가운데 80 · 양옆 56. 이름은 세 개가 같은 줄에. */
function RoundButton({ label, aria, main, stop, onClick, children }: { label: string; aria?: string; main?: boolean; stop?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="sq-cbtn" data-main={main || undefined} data-stop={stop || undefined} aria-label={aria} onClick={onClick}>
      <span className="sq-cbtn-i"><svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg></span>
      <span className="sq-cbtn-l">{label}</span>
    </button>
  );
}

/** 잠금 풀기: 0.7초 길게. 글자판 · 화면 읽기에서는 한 번 누르면 풀려요. */
function HoldButton({ onDone }: { onDone: () => void }) {
  const timer = useRef(0);
  const [held, setHeld] = useState(false);
  const stop = () => {
    window.clearTimeout(timer.current);
    setHeld(false);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className="sq-cbtn sq-hold"
      data-main
      data-held={held || undefined}
      onPointerDown={() => {
        setHeld(true);
        timer.current = window.setTimeout(onDone, HOLD_MS);
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => event.detail === 0 && onDone()}
    >
      <span className="sq-cbtn-i"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z" /></svg></span>
      <span className="sq-cbtn-l">길게 눌러 풀기</span>
    </button>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const closer = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    closer.current?.focus();
    return () => before?.focus?.();
  }, []);
  return (
    <div className="sq-sheet-wrap" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <section className="sq-sheet" role="dialog" aria-modal="true" aria-labelledby="sq-sheet-title">
        <div className="sq-sheet-head">
          <h3 id="sq-sheet-title">{title}</h3>
          <button ref={closer} type="button" className="sq-ibtn" aria-label={`${title} 닫기`} onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
        {children}
      </section>
    </div>
  );
}
