"use client";
// 초보 길 한 화면(판 Easy ①②③ · MASTER_PLAN_V2 ⑱-2 · ⑱-9): 수준 고르기 그림 → 쉬운 화면 "오늘 이거 하나" → 따라 하기 타이머 → 끝난 뒤 느낌 한 번 → 러닝 여권 도장(components/passport).
// 단계는 주소를 바꾸지 않고 이 화면 안에서 바뀐다(정적 배포). 첫 화면 그림 버튼은 /start/?from=walk|walkrun|run30 으로 들어온다.
// 기록은 기기에만(first-steps.ts). 회원 계정으로 옮기기는 기록 방(⑱-7)의 수기 기록 창구가 들어오면 같은 자료로.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { RobomMascot } from "@/components/brand/RobomLogo";
import { IconCheck, IconChevronLeft, IconClose, IconPlay } from "@/components/icons";
import { TrackArt } from "@/components/train/TrackArt";
import { A } from "@/components/ui";
import { Button, Celebrate, claimBigCelebration } from "@/components/ui/ds";
import { newClock, pauseClock, clockSec, resumeClock, runPhases, startClock, timerAt, type Clock } from "@/lib/train-timer";
import { paceOf, paceSetFor10k } from "@/lib/plan-engine/paces";
import { FinishDay } from "@/components/passport/FinishDay";
import { RunningPassport } from "@/components/passport/RunningPassport";
import { giveStamp, stampsFromRun } from "@/components/passport/stamps";
import { finishResult } from "@/lib/fit/finish";
import { subscribeQueryNav } from "@/lib/query-nav";
import { Face } from "./Faces";
import { BREATH, EASY_EVENT, FEELS, PICKS, PROGRAMS, dayOf, daysOf, pickOf, progressOf, readEasy, runMinDone, writeEasy, type EasyState, type Feel, type Session, type StartPick } from "./first-steps";
import "./easy.css";

// 초보 길 페이스는 숫자를 보여 주지 않는다(숨 기준). 타이머 길이는 분으로 정해져 페이스와 상관없다.
const PACES = paceSetFor10k(75 * 60);
const PACE_OF = paceOf(PACES);

let cache: EasyState | null | undefined;
const subscribe = (onChange: () => void) => {
  const run = () => { cache = undefined; onChange(); };
  window.addEventListener(EASY_EVENT, run);
  window.addEventListener("storage", run);
  return () => { window.removeEventListener(EASY_EVENT, run); window.removeEventListener("storage", run); };
};
const snapshot = () => (cache === undefined ? (cache = readEasy()) : cache);
const serverSnapshot = () => undefined as EasyState | null | undefined;

function useEasy() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}

/** ?from= 을 읽는다. 같은 쪽 ? 만 다른 뒤로 · 앞으로는 틀(layout)이 robom:query-nav 로 알려 준다(#279 · lib/query-nav). */
const subscribeSearch = (onChange: () => void) => subscribeQueryNav(() => onChange());

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

function WeekDots({ done }: { done: number }) {
  return (
    <span className="ez-week" aria-label={`이번 주 ${done}/2`}>
      이번 주<i data-on={done > 0 || undefined} /><i data-on={done > 1 || undefined} />
    </span>
  );
}

// ── ① 수준 고르기: 길 그림 한 장 ──
function Pick({ initial, onDone }: { initial: StartPick; onDone: (pick: StartPick) => void }) {
  const [pick, setPick] = useState<StartPick>(initial);
  const chosen = PICKS.find((item) => item.id === pick)!;
  return (
    <section className="ez-pick" aria-labelledby="ez-pick-title">
      <h1 id="ez-pick-title" className="ez-pick-title">쉬지 않고 달릴 수 있는 시간</h1>
      <div className="ez-road">
        <svg className="ez-road-art" viewBox="0 0 100 500" preserveAspectRatio="none" aria-hidden="true">
          <path className="ez-road-bed" d="M28 10 C28 70, 72 70, 72 110 S28 170, 28 210 S72 270, 72 310 S28 370, 28 410 S72 470, 72 495" />
          <path className="ez-road-line" d="M28 10 C28 70, 72 70, 72 110 S28 170, 28 210 S72 270, 72 310 S28 370, 28 410 S72 470, 72 495" />
        </svg>
        <div className="ez-stops" role="radiogroup" aria-labelledby="ez-pick-title">
          {PICKS.map((item, index) => {
            const on = item.id === pick;
            const steps: Session["steps"] = item.id === "walk" ? PROGRAMS.walk.sessions[0].steps : item.id === "walkrun" ? PROGRAMS.walkrun.sessions[0].steps : item.id === "run30" ? PROGRAMS.run30.sessions[0].steps : PROGRAMS.easy.sessions[0].steps;
            return (
              <div key={item.id} className="ez-stop" data-side={index % 2 ? "right" : "left"} data-on={on || undefined}>
                <button type="button" role="radio" aria-checked={on} className="ez-stop-btn" onClick={() => setPick(item.id)}>
                  <span className="ez-stop-art" aria-hidden="true"><TrackArt steps={steps} mode="mini" w={64} still /></span>
                  <span className="ez-stop-tx">
                    <b>{item.can}</b>
                    <span><i className="ez-tag" data-step={item.id}>{item.step}</i>{item.id !== "record" && item.name}</span>
                  </span>
                </button>
                <span className="ez-stop-pin" aria-hidden="true">{on && <RobomMascot height={40} />}</span>
              </div>
            );
          })}
        </div>
      </div>
      {pick === "record"
        ? <Button variant="primary" size="lg" block href="/plan/" className="ez-go">내 기록대로 플랜 만들기</Button>
        : <Button variant="primary" size="lg" block className="ez-go" onClick={() => onDone(pick)}>{chosen.name}로 시작</Button>}
    </section>
  );
}

// ── 따라 하기 타이머(웹에서 바로) ──
function Run({ session, onEnd, onCancel }: { session: Session; onEnd: (sec: number) => void; onCancel: () => void }) {
  const phases = useMemo(() => runPhases(session.steps, PACE_OF), [session]);
  const [clock, setClock] = useState<Clock>(() => startClock(newClock(), Date.now()));
  const [now, setNow] = useState(() => Date.now());
  const ended = useRef(false);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    let lock: WakeLockSentinel | null = null;
    // 화면 꺼짐 막기(되는 브라우저만).
    if ("wakeLock" in navigator) navigator.wakeLock.request("screen").then((value) => { lock = value; }).catch(() => {});
    return () => { window.clearInterval(id); void lock?.release().catch(() => {}); };
  }, []);
  const sec = clockSec(clock, now);
  const view = timerAt(phases, sec);
  const paused = clock.pausedAt !== null;
  useEffect(() => {
    if (view.finished && !ended.current) { ended.current = true; onEnd(Math.round(view.total)); }
  }, [view.finished, view.total, onEnd]);
  const walk = view.phase?.kind === "walk";
  return (
    <section className="ez-run" data-walk={walk || undefined} aria-labelledby="ez-run-title">
      <h1 id="ez-run-title" className="sr-only">{session.name}</h1>
      <p className="ez-run-now" aria-live="polite">{view.phase ? (walk ? "걷기" : "달리기") : ""}{view.phase && view.phase.reps > 1 && <span className="num"> {view.phase.rep}/{view.phase.reps}</span>}</p>
      <p className="ez-run-left num">{mmss(view.left)}</p>
      <TrackArt steps={session.steps} paces={PACES} mode="live" w={300} now={view.total ? view.elapsed / view.total : 0} mid={mmss(view.total - view.elapsed)} sub={view.next ? `다음 ${view.next.kind === "walk" ? "걷기" : "달리기"}` : "마지막"} className="ez-run-art" />
      <div className="ez-run-btns">
        <Button variant="secondary" size="lg" onClick={() => setClock((value) => (paused ? resumeClock(value, Date.now()) : pauseClock(value, Date.now())))} icon={paused ? <IconPlay size={18} /> : undefined}>{paused ? "다시" : "잠깐 멈춤"}</Button>
        <Button variant="secondary" size="lg" onClick={() => { if (sec < 30) onCancel(); else { ended.current = true; onEnd(Math.round(sec)); } }}>{sec < 30 ? "그만" : "여기까지"}</Button>
      </div>
    </section>
  );
}

// ── ③ 끝난 뒤 느낌 한 번 ──
function Done({ state, session, sec, onSave, onClose }: { state: EasyState; session: Session; sec: number; onSave: (feel: Feel, km?: number) => void; onClose: () => void }) {
  const [feel, setFeel] = useState<Feel>("good");
  const goal = session.goalKm;
  const [km, setKm] = useState(goal ?? 0);
  const result = goal ? finishResult(goal, km) : null;
  const [burst] = useState(() => claimBigCelebration());
  const today = dayOf(new Date());
  const weekDone = Math.min(2, progressOf(state, today).weekDone + 1);
  return (
    <section className="ez-done" aria-labelledby="ez-done-title">
      <Celebrate run big={burst} />
      <button type="button" className="ez-x" aria-label="닫기" onClick={onClose}><IconClose size={20} /></button>
      <span className="ez-done-art" aria-hidden="true"><RobomMascot height={120} /></span>
      <h1 id="ez-done-title" className="ez-done-title">{result ? (result.finished ? `${result.label}!` : result.label) : `${session.name} 끝!`}</h1>
      <p className="ez-done-week"><WeekDots done={weekDone} />{weekDone >= 2 && <b>다 했어요</b>}</p>
      <p className="ez-done-time"><span>시간</span><b className="num">{mmss(sec)}</b></p>
      {goal && (
        <div className="ez-km" role="group" aria-label="간 거리">
          <button type="button" className="ez-km-btn" aria-label="0.5km 줄이기" onClick={() => setKm((value) => Math.max(0, Math.round((value - 0.5) * 10) / 10))}>−</button>
          <p className="ez-km-now"><b className="num">{km.toFixed(1)}</b><span>km</span></p>
          <button type="button" className="ez-km-btn" aria-label="0.5km 늘리기" disabled={km >= goal} onClick={() => setKm((value) => Math.min(goal, Math.round((value + 0.5) * 10) / 10))}>+</button>
        </div>
      )}
      <fieldset className="ez-feel">
        <legend className="ez-h2">오늘 어땠어요?</legend>
        <div>
          {FEELS.map((item) => (
            <button key={item.id} type="button" className="ez-feel-btn" aria-pressed={feel === item.id} onClick={() => setFeel(item.id)}>
              <Face kind={item.id} size={44} />
              <span>{item.name}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <p className="ez-done-next"><span>다음</span><b>{feel === "hard" || (result && !result.finished) ? session.name : nextName(state)}</b><i>{result && !result.finished ? "다음 주 다시" : feel === "hard" ? "한 번 더" : "계획대로"}</i></p>
      <Button variant="primary" size="lg" block onClick={() => onSave(feel, goal ? km : undefined)}>저장</Button>
    </section>
  );
}

function nextName(state: EasyState) {
  const today = dayOf(new Date());
  const after = { ...state, log: [...state.log, { day: today, kind: "done" as const }] };
  return progressOf(after, today).session?.name ?? "";
}

// ── ② 쉬운 화면: 오늘 이거 하나 ──
function Today({ state, onStart, onRepick }: { state: EasyState; onStart: () => void; onRepick: () => void }) {
  const today = dayOf(new Date());
  const progress = progressOf(state, today);
  const { program, session } = progress;
  if (!program || !session) return null;
  const update = (patch: Partial<EasyState>) => writeEasy({ ...state, ...patch });
  const rest = progress.doneToday || progress.later;
  return (
    <section className="ez-card ez-today" aria-labelledby="ez-today-title">
      <div className="ez-today-head">
        <h1 id="ez-today-title" className="ez-prog">{program.name}{program.weeks > 0 && <span className="num"> {program.weeks}주</span>}{program.weeks > 0 && <i className="ez-wk">{progress.week}주차</i>}</h1>
        <button type="button" className="ez-repick" onClick={onRepick}><IconChevronLeft size={16} />다시 고르기</button>
      </div>
      <div className="ez-one">
        <p className="ez-one-head"><b>{progress.doneToday ? "오늘 끝" : "오늘 이거 하나"}</b><WeekDots done={progress.weekDone} /></p>
        {session.goalKm ? <FinishDay goalKm={session.goalKm} className="ez-one-finish" /> : (
          <>
            <TrackArt steps={session.steps} paces={PACES} mode="big" w={420} noPins className="ez-one-art" />
            <p className="ez-one-name">{session.walk ? "걷기" : session.name.split(" ")[0]} <b className="num">{session.min}</b><span>분</span></p>
            <ul className="ez-one-parts">{partsOf(session).map((part) => <li key={part.name} data-kind={part.kind}><i aria-hidden="true" />{part.name}</li>)}</ul>
          </>
        )}
        <ul className="ez-breath" aria-label="숨">
          {BREATH.map((item, index) => (
            <li key={item.id} data-on={index === 0 || undefined}><Face kind={item.id} size={36} /><span>{item.name}</span></li>
          ))}
        </ul>
      </div>
      {progress.finished && <p className="ez-fin"><IconCheck size={18} />{program.name} 끝, 다시 고르기</p>}
      <div className="ez-today-btns">
        {!rest && <Button variant="secondary" size="md" onClick={() => update({ log: [...state.log, { day: today, kind: "rest" }] })}>오늘은 쉬기</Button>}
        {!rest && <Button variant="secondary" size="md" onClick={() => update({ later: today })}>다른 날로</Button>}
        {progress.later && !progress.doneToday && <Button variant="secondary" size="md" onClick={() => update({ later: undefined })}>그래도 하기</Button>}
      </div>
      {!rest && <Button variant="primary" size="lg" block icon={<IconPlay size={18} />} className="ez-start" onClick={onStart}>시작</Button>}
    </section>
  );
}

/** 이름표 줄: "달리기 1분 · 걷기 2분 · × 7"(숫자 · 이름만). */
function partsOf(session: Session) {
  if (session.walk) return [{ kind: "walk", name: `걷기 ${session.min}분` }];
  const out: { kind: string; name: string }[] = [];
  for (const step of session.steps) {
    if (step.kind === "walk" && !step.reps) out.push({ kind: "walk", name: `걷기 ${step.min}분` });
    else {
      out.push({ kind: "run", name: `달리기 ${step.min}분` });
      if (step.rest) out.push({ kind: "walk", name: `걷기 ${step.rest.min}분` });
      if (step.reps && step.reps > 1) out.push({ kind: "reps", name: `× ${step.reps}` });
    }
  }
  return out.filter((part, index, all) => all.findIndex((item) => item.name === part.name) === index);
}

type View = { at: "pick" } | { at: "today" } | { at: "run" } | { at: "done"; sec: number };

export function StartFlow() {
  const state = useEasy();
  const [view, setView] = useState<View | null>(null);
  const search = useSyncExternalStore(subscribeSearch, () => window.location.search, () => "");
  const [dropFrom, setDropFrom] = useState(false);
  const from = dropFrom ? null : pickOf(new URLSearchParams(search).get("from"));
  const at: View = view ?? (state === undefined ? { at: "today" } : state && !from ? { at: "today" } : { at: "pick" });
  const today = dayOf(new Date());
  const progress = state ? progressOf(state, today) : null;
  const session = progress?.session ?? null;
  const end = useCallback((sec: number) => setView({ at: "done", sec }), []);

  // 붙기 전(서버가 만든 쪽)에도 고를 것을 그대로 보인다: 전에는 빈 화면이라 검색 로봇과 느린 폰이 아무것도 못 봤다(546)
  if (state === undefined) return <Pick initial="walkrun" onDone={() => {}} />;

  if (at.at === "pick" || !state || state.pick === "record") {
    return (
      <Pick
        initial={from ?? state?.pick ?? "walkrun"}
        onDone={(pick) => {
          writeEasy(state && state.pick === pick ? state : { pick, startedDay: today, log: state?.log ?? [] });
          setDropFrom(true);
          window.history.replaceState(null, "", "/start/");
          setView({ at: "today" });
        }}
      />
    );
  }
  if (at.at === "run" && session) return <Run session={session} onEnd={end} onCancel={() => setView({ at: "today" })} />;
  if (at.at === "done" && session) {
    return (
      <Done
        state={state}
        session={session}
        sec={at.sec}
        onClose={() => setView({ at: "today" })}
        onSave={(feel, km) => {
          const runMin = runMinDone(session, at.sec);
          const finish = session.goalKm && km != null ? finishResult(session.goalKm, km) : null;
          const ran = { day: today, walk: session.walk || undefined, runMin, km };
          for (const id of stampsFromRun(ran)) giveStamp(id, today, ran.km);
          if (finish) giveStamp(finish.stamp, today, finish.km, session.goalKm);
          writeEasy({ ...state, later: undefined, log: [...state.log, { kind: "done", sec: at.sec, feel, session: progress?.index, hold: feel === "hard" || (finish ? !finish.finished : false) || undefined, ...ran }] });
          setView({ at: "today" });
        }}
      />
    );
  }
  return (
    <div className="ez-grid">
      <Today state={state} onStart={() => setView({ at: "run" })} onRepick={() => setView({ at: "pick" })} />
      <RunningPassport days={daysOf(state.log)} />
      <p className="ez-more"><A href="/train/">훈련</A><A href="/tools/">러닝 도구</A></p>
    </div>
  );
}
