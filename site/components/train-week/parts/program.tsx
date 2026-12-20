"use client";
// 프로그램 부품(근력 · 프로그램 부품 방): 고르기 · 미리 보기 · 등록한 뒤. 주별 훈련과 km 는 api.program 값만 보여요.
//   트랙 한 바퀴 = 프로그램 전체. 한 주가 한 구간이고 동그란 핀이 주 번호, 지금 주는 코랄 핀이에요(계산은 components/train/track-geometry).
import { useId, useRef, useState, type CSSProperties } from "react";
import { A, toast } from "@/components/ui";
import { Glyph } from "@/components/icons";
import { LANES, stadium } from "@/components/train/track-geometry";
import type { DistKey, Payload, ProgramView, ProgramWeek, RunItem, Tone, TrainWeekApi } from "@/lib/train-week/types";
import { useUnits } from "@/lib/prefs/display";
import { useDragState, useGrab } from "../drag";
import { AddMark, DayMark, placeOf, toggleGym } from "./gym";
import { DayPicker, type Layout } from "./run";

type Base = { api: TrainWeekApi; layout: Layout };
type LapWeek = ProgramView["lap"][number];
type HeadRef = (node: HTMLElement | null) => void;
const DIST: readonly { key: DistKey; name: string }[] = [{ key: "5k", name: "5K" }, { key: "10k", name: "10K" }, { key: "half", name: "하프" }, { key: "full", name: "풀코스" }];
const distName = (key: DistKey) => DIST.find((item) => item.key === key)!.name;
const md = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
/** "2km × 2" · "질주 6회"가 줄 끝에서 갈라지지 않게. */
const tied = (name: string) => name.replace(/ × /g, "\u00a0×\u00a0").replace(/ (\d+회)/g, "\u00a0$1");
const lastDay = (weeks: readonly ProgramWeek[]) => weeks.at(-1)?.days.at(-1)?.date ?? "";
const toneVars = (tone: Tone) => ({ "--tone": `var(--t-${tone})`, "--tone-ink": `var(--t-${tone}-ink)`, "--tone-tint": `var(--t-${tone}-tint)` }) as CSSProperties;

// ── 트랙 한 바퀴 ──
/** 단계 색 → 채우는 줄 수(힘들수록 두껍고 높게). 훈련 트랙 그림(TrackArt)과 같은 셈. */
const LANES_OF: Record<Tone, number> = { easy: 2, lsd: 2, strength: 2, tempo: 3, race: 3, interval: 4, rest: 1 };
const STEP = 3.2;
const f1 = (n: number) => n.toFixed(1);

function Lap({ weeks, layout, onPick }: { weeks: readonly LapWeek[]; layout: Layout; onPick?: (n: number) => void }) {
  const clip = useId();
  const [w, h] = layout === "mobile" ? [346, 214] : [412, 244];
  const Wd = w - 2 * Math.round(w * 0.045);
  const Ro = Wd * 0.3;
  const S = Wd - 2 * Ro;
  const th = Ro * 0.42;
  const Ri = Ro - th;
  const lw = th / LANES;
  const cx = w / 2;
  const cy = 70 + Ro * 0.5;
  const { pt, arc, L } = stadium(cx, 0, S, Ri + th / 2);
  const ring = (R: number) => `${arc(0, 1, R)}z`;
  const flat = (dy: number) => `translate(0 ${f1(cy + dy)}) scale(1 .5)`;
  const outR = Ro + 9;
  const inR = Ri - 5;
  const many = weeks.length;
  const r = many > 12 ? 12 : many > 8 ? 13 : 15;
  const every = many > 18 ? 2 : 1;
  const list = weeks.map((week, index) => {
    const t0 = index / many;
    const t1 = (index + 1) / many;
    const lanes = LANES_OF[week.tone];
    const R = Ri + (lanes * lw) / 2;
    const foot = pt(t0 + 6 / L, R);
    return { ...week, t0, t1: t1 - 3 / L, lanes, R, back: pt((t0 + t1) / 2, R).y, x: foot.x, y: cy + foot.y * 0.5 - lanes * STEP, pin: index % every === 0 || week.now || index === many - 1 };
  });
  const now = list.find((item) => item.now);
  const stripe = (S + 2 * inR) / 20;
  const flagY = cy + outR * 0.5 + 2;
  return (
    <figure className="tw-prog-lap" data-part="program-lap" role="img" aria-label={now ? `${many}주 가운데 ${now.n}주 차` : `${many}주`}>
      <svg viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <defs><clipPath id={clip}><path d={ring(inR)} /></clipPath></defs>
        <path className="tw-prog-shade" d={ring(outR)} transform={flat(28)} />
        <path className="tw-prog-slab" d={ring(outR)} transform={flat(13)} />
        <g transform={flat(0)}>
          <path className="tw-prog-rim" d={ring(outR)} />
          <path className="tw-prog-ground" d={ring(Ri + th / 2)} strokeWidth={f1(th)} />
          <path className="tw-prog-grass" d={ring(inR)} />
          <g clipPath={`url(#${clip})`}>{Array.from({ length: 10 }, (_, i) => <rect key={i} className="tw-prog-stripe" x={f1(cx - S / 2 - inR + i * 2 * stripe)} y={f1(-inR)} width={f1(stripe)} height={f1(2 * inR)} />)}</g>
          {[1, 2, 3].map((i) => <path key={i} className="tw-prog-lane" d={ring(Ri + i * lw)} />)}
          {([[cx - S * 0.28, outR - 4.5, 0], [cx + S * 0.28, outR - 4.5, 0], [cx + S / 2 + outR - 4.5, 0, -90], [cx - S / 2 - outR + 4.5, 0, 90]] as const).map(([x, y, turn], i) => (
            <path key={i} className="tw-prog-way" d="M-5 -6L3 0L-5 6" transform={`translate(${f1(x)} ${f1(y)}) rotate(${turn})`} />
          ))}
        </g>
        {[...list].sort((a, b) => a.back - b.back).map((item) => {
          const d = arc(item.t0, item.t1, item.R);
          const sw = f1(item.lanes * lw - 1.2);
          return (
            <g key={item.n} className="tw-prog-block" style={toneVars(item.tone)} onClick={onPick && (() => onPick(item.n))}>
              {Array.from({ length: item.lanes }, (_, j) => <path key={j} className="tw-prog-side" d={d} strokeWidth={sw} transform={flat(-j * STEP)} />)}
              <path className="tw-prog-top" d={d} strokeWidth={sw} transform={flat(-item.lanes * STEP)} />
            </g>
          );
        })}
        <g className="tw-prog-flag">
          <path d={`M${cx} ${f1(flagY)}V${f1(flagY - 34)}`} strokeWidth={2.4} strokeLinecap="round" />
          <rect x={cx + 1.2} y={f1(flagY - 34)} width={18} height={12} strokeWidth={1.6} />
          {[[0, 0], [12, 0], [6, 4], [0, 8], [12, 8]].map(([x, y]) => <rect key={`${x}${y}`} className="tw-prog-check" x={cx + 1.2 + x} y={f1(flagY - 34 + y)} width={6} height={4} />)}
        </g>
        {list.filter((item) => item.pin).sort((a, b) => a.y - b.y).map((item) => (
          <g key={item.n} className="tw-prog-pin" data-now={item.now || undefined} onClick={onPick && (() => onPick(item.n))}>
            <path d={`M${f1(item.x)} ${f1(item.y - 1)}V${f1(item.y - 24)}`} strokeWidth={2.5} strokeLinecap="round" />
            {item.now && <circle className="tw-prog-halo" cx={f1(item.x)} cy={f1(item.y - 21 - r)} r={r + 4} />}
            <circle cx={f1(item.x)} cy={f1(item.y - 21 - r)} r={r} strokeWidth={2} />
            <text x={f1(item.x)} y={f1(item.y - 21 - r + r * 0.4)} textAnchor="middle" fontSize={r + 2}>{item.n}</text>
          </g>
        ))}
      </svg>
    </figure>
  );
}

/** 등록한 프로그램의 트랙 한 바퀴(주마다 한 구간 · 주 번호 핀 · 지금 주 코랄). */
export function ProgramLap({ api, layout }: Base) {
  return <Lap weeks={api.program.lap} layout={layout} onPick={api.setProgramWeek} />;
}

/** 단계마다 몇 주인지: 기초 3주 · 스피드 2주 … */
function Phases({ weeks }: { weeks: readonly ProgramWeek[] }) {
  const list: { key: string; name: string; tone: Tone; n: number }[] = [];
  for (const week of weeks) {
    const hit = list.find((item) => item.key === week.phase);
    if (hit) hit.n += 1;
    else list.push({ key: week.phase, name: week.phaseName, tone: week.tone, n: 1 });
  }
  return <ul className="tw-prog-phases">{list.map((item) => <li key={item.key} style={toneVars(item.tone)}><i className="tw-dot tw-prog-dot" />{item.name} <b>{item.n}주</b></li>)}</ul>;
}

// ── 주 한 줄 ──
/** 그 주의 가장 힘든 훈련 하나. */
function mainRun(week: ProgramWeek): RunItem | null {
  const runs = week.days.flatMap((day) => (day.run ? [day.run] : []));
  const top = Math.max(0, ...runs.map((run) => run.effortN));
  const hard = runs.filter((run) => run.effortN === top);
  return hard.length ? hard.reduce((a, b) => (b.min > a.min ? b : a)) : null;
}

function WeekRow({ week, open, now, onOpen, days }: { week: ProgramWeek; open: boolean; now: boolean; onOpen: () => void; days: boolean }) {
  const main = mainRun(week);
  const { kmText } = useUnits();
  return (
    <li className="tw-prog-week" data-open={open || undefined} data-now={now || undefined} data-wide={(open && days) || undefined}>
      <button type="button" aria-expanded={days ? open : undefined} aria-current={now ? "step" : undefined} aria-label={`${week.n}주 차 ${week.phaseName} ${main?.name ?? ""}`} onClick={onOpen}>
        <span className="tw-prog-no tw-num">{week.n}</span>
        <span className="tw-prog-phase" style={toneVars(week.tone)}>{week.phaseName}</span>
        <b>{main ? tied(main.name) : "쉬는 주"}</b>
        <span className="tw-prog-km tw-num">{week.km > 0 ? kmText(week.km) : `${week.min}분`}</span>
      </button>
      {open && days && (
        <ul className="tw-prog-days">
          {week.days.flatMap((day) => [day.run, day.gym].flatMap((item) => item ? [{ day, item, tone: "tone" in item ? item.tone : ("strength" as const) }] : [])).map(({ day, item, tone }) => (
            <li key={`${day.date}-${tone}-${item.name}`} style={toneVars(tone)}><span>{day.dayName}</span><i className="tw-dot tw-prog-dot" /><b>{tied(item.name)}</b><span>{item.min}분</span></li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** 주 목록. 누르면 그 주가 펼쳐지고, 펼친 줄을 또 누르면 닫혀요. */
function Weeks({ weeks, now, pick, onPick }: { weeks: readonly ProgramWeek[]; now: number; pick: number; onPick: (n: number) => void }) {
  const [shut, setShut] = useState(0);
  return (
    <ol className="tw-prog-weeks">
      {weeks.map((week) => {
        const open = week.n === pick && shut !== week.n;
        return <WeekRow key={week.n} week={week} now={week.n === now} open={open} days={week.n !== now} onOpen={() => { setShut(open ? week.n : 0); onPick(week.n); }} />;
      })}
    </ol>
  );
}

// ── 근력 같이 ──
function GymSwitch({ api }: { api: TrainWeekApi }) {
  const on = api.program.gym;
  return <button type="button" role="switch" className="tw-prog-switch" aria-checked={on} aria-label="근력 같이" onClick={() => api.setProgramGym(!on)}>{on ? "켬" : "끔"}</button>;
}

// ── 고르기 ──
function Chooser({ api, weeks, editing, headRef, onRegister, onCancel }: { api: TrainWeekApi; weeks: readonly ProgramWeek[]; editing: boolean; headRef: HeadRef; onRegister: () => void; onCancel: () => void }) {
  const { draft } = api.program;
  const race = draft.period.kind === "race" ? draft.period : null;
  // 먼 대회는 남은 주를 다 쓰지 않고 알맞은 주 수로 짜요. 그래서 짠 값을 그대로 읽고, 나중에 시작하면 시작 날도 적어요.
  const long = draft.period.kind === "weeks" ? draft.period.weeks : weeks.length || (draft.race?.weeks ?? 0);
  const first = weeks[0]?.range.split(" ")[0] ?? "";
  const later = race && weeks.length > 0 && !weeks[0].days.some((day) => day.date <= api.today) ? `${first} 시작` : "";
  const end = race ? `대회 ${md(race.date)}` : weeks.length ? `${md(lastDay(weeks))}까지` : "";
  return (
    <section className="tw-card tw-prog-choose" aria-label="프로그램 고르기">
      <h2 ref={headRef} tabIndex={-1}>목표 거리</h2>
      <div className="tw-chips" role="group" aria-label="목표 거리">
        {DIST.map((item) => <button key={item.key} type="button" className="tw-chip" aria-pressed={draft.dist === item.key} onClick={() => api.setDraft({ dist: item.key })}>{item.name}</button>)}
      </div>
      <h2>기간</h2>
      <div className="tw-chips" role="group" aria-label="기간">
        {draft.race ? <button type="button" className="tw-chip" aria-pressed={!!race} onClick={() => api.setDraft({ race: true })}>대회 날짜</button> : <A href="/races/" className="tw-chip">대회 고르기</A>}
        {draft.weekChoices.map((n) => <button key={n} type="button" className="tw-chip" aria-pressed={!race && long === n} onClick={() => api.setDraft({ race: false, weeks: n })}>{n}주</button>)}
      </div>
      <div className="tw-prog-gym">
        <Glyph name="strength" size={20} />
        <span><b>근력 같이</b><small>주 2번</small></span>
        <GymSwitch api={api} />
      </div>
      <div className="tw-prog-name">
        <b>{distName(draft.dist)} {long}주</b>
        {race && <span>{race.name}</span>}
        <span>{[`주 ${api.record.perWeek}번`, later, end].filter(Boolean).join(" · ")}</span>
      </div>
      <div className="tw-prog-do">
        <p className="tw-prog-why" role="status">{draft.problem}</p>
        {!draft.problem && <button type="button" className="tw-go" onClick={onRegister}>{editing ? "바꾸기" : "등록"}</button>}
        {editing && <button type="button" className="tw-btn" onClick={onCancel}>취소</button>}
      </div>
    </section>
  );
}

// ── 이번 주 줄 ──
/** 오늘 폰에 든 이 러닝의 자리(빼기에 씀). */
function runSpot(api: TrainWeekApi, item: RunItem): { date: string; blockId: string } | "program-today" | undefined {
  if (api.todayView.run?.key !== item.key) return undefined;
  if (api.todayView.side === "program") return "program-today";
  const run = api.strip.find((cell) => cell.isToday)?.run;
  return run ? { date: api.today, blockId: run.blockId } : undefined;
}

function DoRow({ api, layout, day, payload }: Base & { day: ProgramWeek["days"][number]; payload: Payload }) {
  const [days, setDays] = useState(false);
  const wide = layout !== "mobile";
  const { active } = useDragState();
  const grab = useGrab(payload);
  const { item } = payload;
  const tone: Tone = payload.kind === "run" ? payload.item.tone : "strength";
  const run = payload.kind === "run" ? payload.item : null;
  const sub = run ? (run.effort && run.pace ? <><span className="tw-prog-effort">{run.effort} · </span>{run.pace}</> : run.effort || run.pace) : payload.kind === "gym" ? payload.item.use : "";
  // ✓ 와 빼기는 오늘 줄에서만. 다른 요일 줄은 이름이 같아도 다른 날 훈련이라 늘 ＋ 이고, 누르면 오늘에 담겨요.
  const same = api.isIn(payload, api.today);
  const inside = day.isToday && same;
  const toggle = () => {
    if (!day.isToday) { if (same) toast("이미 담겨 있어요"); else api.put(payload, api.today); return; }
    if (payload.kind === "gym") { toggleGym(api, payload.item, api.today); return; }
    const from = inside ? runSpot(api, payload.item) : undefined;
    if (from) api.takeOut({ ...payload, from });
    else api.put(payload, api.today);
  };
  const text = <><b>{tied(item.name)}</b><span>{sub}</span></>;
  const back = useRef<HTMLButtonElement>(null);
  const close = () => { setDays(false); back.current?.focus({ preventScroll: true }); };
  return (
    <li className="tw-row-box">
      <div className="tw-row tw-prog-row" data-layout={layout} data-dragged={(active?.item === item && !active.from) || undefined} style={toneVars(tone)} {...grab}>
        <span className="tw-prog-day" data-today={day.isToday || undefined}>{day.dayName}</span>
        <i className="tw-dot tw-prog-dot" />
        {wide ? <span className="tw-row-t">{text}</span> : <button type="button" className="tw-row-t" aria-expanded={days} aria-label={`${item.name} 날 고르기`} onClick={() => setDays(!days)}>{text}</button>}
        <span className="tw-min"><b className="tw-num">{item.min}</b>분</span>
        {wide && <DayMark ref={back} name={item.name} open={days} onClick={() => setDays(!days)} />}
        {payload.kind === "run" && day.done
          ? <span className="tw-prog-done">완료</span>
          : <AddMark ref={wide ? undefined : back} inside={inside} name={item.name} place={placeOf(layout)} onToggle={toggle} onHold={wide ? undefined : () => setDays(true)} />}
      </div>
      {days && <DayPicker api={api} payload={payload} onDone={close} />}
    </li>
  );
}

// ── 등록한 뒤 ──
function OnView({ api, layout, headRef, onOther, onStop }: Base & { headRef: HeadRef; onOther: () => void; onStop: () => void }) {
  const [ask, setAsk] = useState(false);
  const [asked, setAsked] = useState(false);
  const { on, weeks, gym } = api.program;
  if (!on) return null;
  const week = weeks.find((item) => item.n === on.now) ?? weeks[0];
  return (
    <>
      <section className="tw-card tw-prog-status" aria-label={on.title}>
        <div className="tw-prog-lapbox"><ProgramLap api={api} layout={layout} /><Phases weeks={weeks} /></div>
        <div className="tw-prog-info">
          <h2 className="tw-det-name" ref={headRef} tabIndex={-1}>{on.title}</h2>
          <dl>
            {on.now > 0
              ? <div><dt>지금</dt><dd>{on.now}주 차 <small>/ {on.weeks}주</small></dd></div>
              : <div><dt>시작</dt><dd>{week?.range.split(" ")[0]} <small>/ {on.weeks}주</small></dd></div>}
            {week && <div><dt>단계</dt><dd>{week.phaseName}</dd></div>}
            <div><dt>{on.raceDate ? "대회" : "마지막"}</dt><dd>{md(on.raceDate ?? lastDay(weeks))} <small data-left="">{on.leftDays > 0 ? `${on.leftDays}일` : "오늘"}</small></dd></div>
            <div><dt>근력</dt><dd>{gym ? "주 2번" : "없음"} <GymSwitch api={api} /></dd></div>
          </dl>
          {ask ? (
            <div key="ask" className="tw-prog-ask" role="group" aria-label="그만두기">
              <b>그만둘까요?</b>
              <button type="button" className="tw-btn" data-bad="" onClick={onStop}>그만두기</button>
              <button type="button" className="tw-btn" autoFocus onClick={() => { setAsk(false); setAsked(true); }}>취소</button>
            </div>
          ) : (
            <div key="acts" className="tw-prog-ask">
              <button type="button" className="tw-btn" onClick={onOther}>다른 프로그램</button>
              <button type="button" className="tw-btn" data-quiet="" autoFocus={asked} onClick={() => setAsk(true)}>그만두기</button>
            </div>
          )}
        </div>
      </section>
      <div className="tw-prog-two">
        {week && (
          <section aria-labelledby="tw-prog-this">
            <h2 className="tw-h" id="tw-prog-this">{on.now > 0 ? `이번 주 · ${on.now}주 차` : "첫 주"}</h2>
            <ul className="tw-prog-rows">
              {week.days.flatMap((day) => [
                day.run && <DoRow key={`${day.date}-run`} api={api} layout={layout} day={day} payload={{ kind: "run", item: day.run }} />,
                day.gym && <DoRow key={`${day.date}-gym`} api={api} layout={layout} day={day} payload={{ kind: "gym", item: day.gym }} />,
              ])}
            </ul>
          </section>
        )}
        <section aria-labelledby="tw-prog-all">
          <h2 className="tw-h" id="tw-prog-all">전체</h2>
          <Weeks weeks={weeks} now={on.now} pick={api.programWeek} onPick={api.setProgramWeek} />
        </section>
      </div>
    </>
  );
}

/** 프로그램 탭 전체: 등록 전 = 거리 · 기간 · 주별 미리 보기 · [등록] / 등록 뒤 = 트랙 한 바퀴 · 이번 주 줄 · 전체 보기 · 다른 프로그램 · 그만두기 · 근력 같이. */
export function ProgramPanel({ api, layout }: Base) {
  const [picked, setOther] = useState<boolean | null>(null);
  const [look, setLook] = useState(1);
  const focusHead = useRef(false);
  // 등록 · 바꾸기 · 그만두기로 화면이 바뀌면 새 화면의 제목으로 초점을 옮겨요.
  const headRef: HeadRef = (node) => { if (node && focusHead.current) { focusHead.current = false; node.focus(); } };
  const { program } = api;
  const other = picked ?? program.asked;
  // 등록한 뒤 다른 것을 고를 때 쓰는 미리 보기(값이 아직 없으면 고르기 칸만 보여요).
  const preview = program.preview ?? (program.on ? null : program);
  const weeks = preview?.weeks ?? [];
  // 등록한 것이 있을 때의 미리 보기는 주 수가 다를 수 있어 펼친 주를 따로 기억해요.
  const pick = program.on ? look : api.programWeek;
  const onPick = program.on ? setLook : api.setProgramWeek;
  if (program.on && !other) {
    return (
      <div className="tw-prog" data-part="program-panel" data-layout={layout}>
        <OnView api={api} layout={layout} headRef={headRef} onOther={() => { focusHead.current = true; setLook(1); setOther(true); }} onStop={() => { focusHead.current = true; api.stopProgram(); }} />
      </div>
    );
  }
  return (
    <div className="tw-prog" data-part="program-panel" data-layout={layout}>
      <div className="tw-prog-top2">
        <Chooser api={api} weeks={weeks} editing={!!program.on} headRef={headRef} onRegister={() => { focusHead.current = true; api.register(); setOther(false); }} onCancel={() => { focusHead.current = true; setOther(false); }} />
        {preview && weeks.length > 0 && (
          <section className="tw-card tw-prog-lapbox" aria-label="미리 보기">
            <Lap weeks={preview.lap.map((week) => ({ ...week, now: false }))} layout={layout} onPick={onPick} /><Phases weeks={weeks} />
          </section>
        )}
      </div>
      {weeks.length > 0 && <Weeks weeks={weeks} now={0} pick={pick} onPick={onPick} />}
    </div>
  );
}
