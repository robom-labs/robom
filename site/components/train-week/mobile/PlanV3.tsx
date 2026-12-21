"use client";
// 내 플랜(모바일, 시안 2판 TrainA): 이번 주 → 오늘 카드(트랙 고리 · 분 · 이름 · [시작]) → 남은 날 한 줄씩(월요일부터) → 다음 주(접힘).
// 빈 날 ＋ → 고르기 판(여덟 칸). 넣으면 아래에 「○○를 넣었어요 되돌리기」.
// 훈련 줄을 누르면(시안 2판 TrainB) 판: 옮기기 · 바꾸기 · 빼기 · 자세히. 옮기는 중에는 날마다 놓을 자리가 되고 아래 「○○ 옮기는 중 취소」.
import { useEffect, useState } from "react";
import { IconCheck } from "@/components/icons";
import { A } from "@/components/ui/A";
import type { DayCell, RunItem, TagKey, Tone, TrainWeekApi } from "@/lib/train-week/types";
import { codeOf, segments, stadium, type TrackCode } from "@/components/train/track-geometry";
import { paceOf, paceSetFor10k } from "@/lib/plan-engine/paces";
import type { Step } from "@/lib/plan-engine/steps";
import { BottomSheet } from "./BottomSheet";
import { gymOf } from "./model";

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const day = (date: string) => { const [y, m, d] = date.split("-").map(Number); return new Date(y, m - 1, d); };

/** 트랙 고리(경기장 모양). big = 오늘 카드. */
const PACES = paceOf(paceSetFor10k(55 * 60));
export const SEG_COLOR: Record<TrackCode, string> = {
  w: "var(--trk-warm)", c: "var(--trk-cool)", e: "var(--t-easy)", l: "var(--trk-long)", t: "var(--t-tempo)", i: "var(--t-interval)", f: "var(--t-interval)",
  j: "var(--trk-gap)", k: "var(--trk-gap)", x: "var(--trk-gap)", r: "var(--t-race)", R: "var(--t-race)",
};
/** 구간 줄의 점 색 = 고리의 그 구간 색(시안 TrainC). */
export const stepDot = (item: Pick<RunItem, "steps">, n: number) => {
  const step = item.steps[n - 1];
  if (!step) return "var(--trk-gap)";
  const calm = item.steps.every((each) => each.kind === "recovery" || each.kind === "jog" || each.kind === "warmup" || each.kind === "cooldown");
  return calm ? "var(--trk-cool)" : SEG_COLOR[codeOf(step.kind, step.effort as number)];
};
/** 시안 2판 트랙 고리: 한 바퀴 = 훈련 하나, 구간마다 시간만큼 색(아래 가운데에서 출발). 회복주는 하늘색 한 바퀴, 언덕은 올리브 + 산 줄. */
function StepRing({ steps, w, h, sw, big, hill }: { steps: readonly Step[]; w: number; h: number; sw: number; big: boolean; hill: boolean }) {
  const { segs } = segments(steps, PACES);
  const R0 = (h - sw) / 2;
  const geo = stadium(w / 2, h / 2, Math.max(0, w - sw - 2 * R0), R0);
  const calm = segs.every((seg) => seg.code === "j" || seg.code === "w" || seg.code === "c");
  const gap = segs.length > 1 ? (big ? 0.008 : 0.012) : 0;
  return (
    <>
      <rect x={sw / 2} y={sw / 2} width={w - sw} height={h - sw} rx={R0} fill={big ? "var(--t-easy-tint)" : "var(--c-surface)"} stroke="none" />
      {segs.map((seg, index) => {
        const a = seg.t0 + gap / 2;
        const b = Math.max(a + 0.004, seg.t1 - gap / 2);
        const color = calm ? "var(--trk-cool)" : hill && (seg.code === "i" || seg.code === "f") ? "var(--trk-hill)" : SEG_COLOR[seg.code];
        const long = seg.code === "l";
        return <path key={index} d={geo.arc(a, b, R0)} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="butt" strokeDasharray={long ? `${w * 0.1} ${w * 0.035}` : undefined} />;
      })}
      {hill && <path d={`M${w * 0.3} ${h * 0.62} L${w * 0.42} ${h * 0.4} L${w * 0.52} ${h * 0.55} L${w * 0.6} ${h * 0.38} L${w * 0.7} ${h * 0.62}`} fill="none" stroke="var(--trk-hill-line)" strokeWidth={big ? 3 : 1.4} strokeLinejoin="round" />}
    </>
  );
}

export function Track({ tone, w = 44, big = false, label, item }: { tone: Tone; w?: number; big?: boolean; label?: React.ReactNode; /** 있으면 구간대로 나눈 고리(시안 2판) */ item?: Pick<RunItem, "steps" | "tag"> | null }) {
  const h = Math.round(w * 0.5);
  const sw = big ? Math.max(7, Math.round(w * 0.077)) : 3.4;
  const dash = tone === "interval" ? `${w * 0.09} ${w * 0.05}` : tone === "tempo" || tone === "lsd" ? `${w * 0.16} ${w * 0.04}` : undefined;
  if (tone === "strength") {
    return (
      <span className="t3-gym" data-big={big || undefined} style={{ width: w, height: h }} aria-hidden="true">
        {big && label != null && <span className="t3-track-in">{label}</span>}
        <svg width={big ? h * 0.36 : h * 0.8} height={big ? h * 0.36 : h * 0.8} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10" /></svg>
      </span>
    );
  }
  return (
    <span className="t3-track" style={{ width: w, height: h }} aria-hidden="true">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        {item?.steps.length ? <StepRing steps={item.steps} w={w} h={h} sw={sw} big={big} hill={item.tag === "hl"} /> :
        <rect x={sw / 2} y={sw / 2} width={w - sw} height={h - sw} rx={(h - sw) / 2} fill={big ? `var(--t-${tone}-tint)` : "none"} stroke={`var(--t-${tone})`} strokeWidth={sw} strokeDasharray={dash} />}
        <path d={`M${w / 2} ${h - sw * 1.1} V${h}`} stroke="var(--navy)" strokeWidth={big ? 3 : 1.6} />
      </svg>
      {label != null && <span className="t3-track-in">{label}</span>}
    </span>
  );
}

/** 오늘 주(월~일)와 다음 주. 값은 일요일부터 두 주씩 와요. */
function mondayWeeks(api: TrainWeekApi) {
  const [a, b] = api.weeks;
  if (!a) return { now: [] as DayCell[], next: [] as DayCell[] };
  const sunday = a.cells[0]?.isToday;
  if (sunday) return { now: [a.cells[0]], next: [...a.cells.slice(1), ...(b ? [b.cells[0]] : [])] };
  return { now: [...a.cells.slice(1), ...(b ? [b.cells[0]] : [])], next: b ? b.cells.slice(1) : [] };
}

const amount = (cell: DayCell) => {
  const run = cell.run?.item;
  if (run && run.km && (run.tone === "lsd" || run.tone === "easy") && run.km >= 8) return `${Math.round(run.km)}km`;
  return `${cell.min}분`;
};
const toneOf = (cell: DayCell): Tone => cell.run?.item.tone ?? (cell.gyms.length ? "strength" : "rest");
/** 줄 이름은 짧은 이름(이지런 · 템포런 · 롱런 …). 분은 오른쪽 양에. */
const nameOf = (cell: DayCell) => cell.run?.item.tagName || cell.run?.item.name || (cell.gyms.length ? "근력" : "");

const batchim = (word: string) => { const code = word.charCodeAt(word.length - 1) - 0xac00; return code >= 0 && code <= 11171 && code % 28 !== 0; };
const objOf = (word: string) => `${word}${batchim(word) ? "을" : "를"}`;

export function PlanV3({ api, onPick, start = true }: { api: TrainWeekApi; onPick: (date: string, replace?: boolean) => void; /** 시작(타이머)은 휴대폰에서만: 태블릿은 false */ start?: boolean }) {
  const [open, setOpen] = useState(false);
  const [act, setAct] = useState<DayCell | null>(null);
  const [moving, setMoving] = useState<DayCell | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [size, setSize] = useState<DayCell | null>(null);
  useEffect(() => { if (!note) return; const id = window.setTimeout(() => setNote(null), 6000); return () => window.clearTimeout(id); }, [note]);
  const detail = (cell: DayCell) => (cell.run ? api.select({ kind: "run", item: cell.run.item, date: cell.date }) : cell.gyms[0] && api.select({ kind: "gym", item: gymOf(api, cell.gyms[0]), date: cell.date }));
  const drop = (to: DayCell) => {
    if (!moving) return;
    if (to.date !== moving.date) { api.moveDay(moving.date, to.date); setNote(`${objOf(nameOf(moving))} 옮겼어요`); }
    setMoving(null);
  };
  const rowProps = { api, onPick, onAct: setAct, moving: moving?.date ?? null, onDrop: drop };
  const { now, next } = mondayWeeks(api);
  const today = now.find((cell) => cell.isToday) ?? null;
  const rest = now.filter((cell) => !cell.isToday);
  const view = api.todayView;
  const week = api.weeks[0];
  return (
    <section className="t3p" aria-label="이번 주">
      {api.missed.length > 0 && !moving && (
        <>
          <p className="t3p-cap">지난주</p>
          <ol className="t3p-days" aria-label="지난주 못 한 훈련">
            {api.missed.map((miss) => {
              const d = day(miss.date);
              const name = miss.item.tagName || miss.item.name;
              return (
                <li key={miss.date} className="t3p-row t3p-miss" data-date={miss.date}>
                  <span className="t3p-date"><b>{DAYS[d.getDay()]}</b><span>{d.getDate()}</span></span>
                  <Track tone={miss.item.tone} item={miss.item} />
                  <b className="t3p-name">{name}</b>
                  {miss.to && <button type="button" className="t3p-late" aria-label={`${d.getMonth() + 1}월 ${d.getDate()}일 ${name}, ${miss.toName}로 옮기기`} onClick={() => { api.moveDay(miss.date, miss.to!); setNote(`${objOf(name)} ${miss.toName}로 옮겼어요`); }}>{miss.toName}로</button>}
                </li>
              );
            })}
          </ol>
        </>
      )}
      <p className="t3p-cap">이번 주</p>
      {week?.canFill && <button type="button" className="t3p-fill" onClick={() => api.fillWeek(week.sunday)}>내 기록에 맞게 채우기</button>}
      {today && (
        <div className="t3p-today" data-date={today.date}>
          <p className="t3p-today-d"><b>오늘</b> {DAYS[day(today.date).getDay()]} {day(today.date).getDate()}</p>
          {today.empty ? (
            <button type="button" className="t3p-today-add" onClick={() => onPick(today.date)}><span className="t3p-plus" aria-hidden="true">+</span>오늘 훈련 넣기</button>
          ) : (
            <div className="t3p-today-in">
              <button type="button" className="t3p-ring" onClick={() => today.run ? setSize(today) : today.gyms[0] && api.select({ kind: "gym", item: gymOf(api, today.gyms[0]), date: today.date })} aria-label={today.run ? `${nameOf(today)} ${today.min}분, 길이 바꾸기` : `${nameOf(today)} ${today.min}분 자세히`}>
                <Track tone={toneOf(today)} item={today.run?.item} w={156} big label={<><b className="num">{today.min}</b><small>분</small></>} />
              </button>
              <div className="t3p-today-r">
                <button type="button" className="t3p-today-n" onClick={() => detail(today)}>{nameOf(today)}{today.gyms.length > 0 && today.run ? <small> + 근력</small> : null}</button>
                {!start ? null : view.done
                  ? <span className="t3p-done"><IconCheck size={18} strokeWidth={2.6} />완료</span>
                  : <A className="t3p-go" href={view.startHref}><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" /></svg>시작</A>}
              </div>
            </div>
          )}
        </div>
      )}
      <ol className="t3p-days" data-moving={moving ? "" : undefined}>{rest.map((cell) => <Row key={cell.date} cell={cell} {...rowProps} />)}</ol>
      {next.length > 0 && (
        <>
          <button type="button" className="t3p-next" aria-expanded={open} onClick={() => setOpen(!open)}>
            <span>다음 주</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : undefined }}><path d="M6 9l6 6 6-6" /></svg>
          </button>
          {(open || moving) && <ol className="t3p-days" data-moving={moving ? "" : undefined}>{next.map((cell) => <Row key={cell.date} cell={cell} {...rowProps} />)}</ol>}
        </>
      )}
      {act && (
        <BottomSheet title={nameOf(act)} lead={<Track tone={toneOf(act)} item={act.run?.item} w={44} />} sub={`${DAYS[day(act.date).getDay()]} ${day(act.date).getDate()}`} onClose={() => setAct(null)} anchor={act.date}>
          <ul className="t3p-acts">
            {act.canEdit && <li><button type="button" onClick={() => { setMoving(act); setAct(null); setOpen(true); }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 4v16M4.5 7.5L8 4l3.5 3.5M16 20V4M12.5 16.5L16 20l3.5-3.5" /></svg>옮기기</button></li>}
            {act.canEdit && <li><button type="button" onClick={() => { const date = act.date; setAct(null); onPick(date, true); }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /></svg>바꾸기</button></li>}
            {act.canEdit && <li><button type="button" onClick={() => { api.clearDay(act.date); setNote(`${objOf(nameOf(act))} 뺐어요`); setAct(null); }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" /></svg>빼기</button></li>}
            <li><button type="button" onClick={() => { const cell = act; setAct(null); detail(cell); }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.8v.1" /></svg>자세히</button></li>
          </ul>
        </BottomSheet>
      )}
      {size?.run && <LengthSheet api={api} cell={size} onClose={() => setSize(null)} onDone={(text) => { setSize(null); setNote(text); }} />}
      {moving && (
        <div className="t3p-toast" role="status"><span>{`${nameOf(moving)} 옮기는 중`}</span><button type="button" onClick={() => setMoving(null)}>취소</button></div>
      )}
      {!moving && note && (
        <div className="t3p-toast" role="status"><span>{note}</span><button type="button" onClick={() => { api.undo(); setNote(null); }}>되돌리기</button></div>
      )}
    </section>
  );
}

function Row({ cell, onPick, onAct, moving, onDrop }: { api: TrainWeekApi; cell: DayCell; onPick: (date: string, replace?: boolean) => void; onAct: (cell: DayCell) => void; moving: string | null; onDrop: (cell: DayCell) => void }) {
  const d = day(cell.date);
  const date = <span className="t3p-date"><b>{DAYS[d.getDay()]}</b><span>{d.getDate()}</span></span>;
  if (moving && cell.canEdit) {
    return (
      <li className="t3p-row" data-date={cell.date} data-drop={cell.date === moving ? "from" : cell.empty ? "empty" : "busy"}>
        <button type="button" className="t3p-row-in" onClick={() => onDrop(cell)} aria-label={`${d.getMonth() + 1}월 ${d.getDate()}일로 옮기기`}>
          {date}
          {cell.empty ? <><span className="t3p-rest">쉼</span><span className="t3p-drop-plus" aria-hidden="true">+</span></> : <><Track tone={toneOf(cell)} item={cell.run?.item} /><b className="t3p-name">{nameOf(cell)}</b><span className="t3p-amt">{amount(cell)}</span></>}
        </button>
      </li>
    );
  }
  if (cell.empty) {
    return (
      <li className="t3p-row" data-date={cell.date} data-tw-drop={cell.date} data-past={cell.isPast || undefined}>
        {date}
        <span className="t3p-rest">{cell.log || (cell.state === "done" ? "완료" : "쉼")}</span>
        {cell.canEdit && <button type="button" className="t3p-add" onClick={() => onPick(cell.date)} aria-label={`${d.getMonth() + 1}월 ${d.getDate()}일 훈련 넣기`}>+</button>}
      </li>
    );
  }
  return (
    <li className="t3p-row" data-date={cell.date} data-tw-drop={cell.date} data-past={cell.isPast || undefined}>
      <button type="button" className="t3p-row-in" onClick={() => onAct(cell)}>
        {date}
        <Track tone={toneOf(cell)} item={cell.run?.item} />
        <b className="t3p-name">{nameOf(cell)}{cell.run && cell.gyms.length > 0 ? <small> + 근력</small> : null}</b>
        {cell.state === "done" ? <span className="t3p-ok"><IconCheck size={16} strokeWidth={2.6} /></span> : <span className="t3p-amt">{amount(cell)}</span>}
      </button>
    </li>
  );
}

/** 길이(시안 2판 TrainB): − 고리(분) + → [확인]. 같은 종류를 그 분에 맞춘 러닝으로 바꿔요(되돌리기 한 번). */
function LengthSheet({ api, cell, onClose, onDone }: { api: TrainWeekApi; cell: DayCell; onClose: () => void; onDone: (note: string) => void }) {
  const base = cell.run!.item;
  const [want, setWant] = useState(base.min);
  const item = want === base.min ? base : api.runFor(base.tag, want) ?? base;
  const d = day(cell.date);
  const step = (by: number) => setWant((now) => Math.max(10, Math.min(180, now + by)));
  return (
    <BottomSheet title={base.tagName || base.name} sub={`${DAYS[d.getDay()]} ${d.getDate()}`} onClose={onClose} anchor={cell.date}>
      <div className="t3p-len">
        <button type="button" className="t3p-len-b" aria-label="5분 줄이기" disabled={want <= 10} onClick={() => step(-5)}>−</button>
        <Track tone={item.tone} item={item} w={200} big label={<><b className="num">{item.min}</b><small>분</small></>} />
        <button type="button" className="t3p-len-b" aria-label="5분 늘리기" disabled={want >= 180} onClick={() => step(5)}>+</button>
      </div>
      <p className="sr-only" role="status">{`${item.min}분`}</p>
      <button type="button" className="t3p-len-ok" onClick={() => { if (item.min === base.min && item.name === base.name) { onClose(); return; } if (api.swapDay(cell.date, item)) onDone(`${item.min}분으로 바꿨어요`); else onClose(); }}>확인</button>
    </BottomSheet>
  );
}

/** 빈 날 ＋ → 여덟 칸(러닝 종류 + 근력 + 쉼). 근력은 근력 목록으로. */
export function PickTiles({ api, date, onClose, onGym, onPut, replace = false }: { api: TrainWeekApi; date: string; onClose: () => void; onGym: () => void; onPut: (name: string) => void; replace?: boolean }) {
  const d = day(date);
  const seen = new Set<string>();
  // 시안 2판 TrainA: 이지런 · 롱런 · 템포런 · 인터벌 · 언덕 훈련 · 회복주(내 수준에 맞춘 것 먼저, 없으면 라이브러리에서)
  const pool = [...api.menu, ...api.kinds, ...api.library];
  const order: TagKey[] = ["jog", "ls", "tp", "iv", "hl", "rc"];
  const runs = [...order.map((tag) => pool.find((item) => item.tag === tag)).filter((item): item is RunItem => Boolean(item)),
    ...pool.filter((item) => !order.includes(item.tag))]
    .filter((item) => { const key = item.tagName || item.name; if (seen.has(key)) return false; seen.add(key); return true; }).slice(0, 6);
  return (
    <BottomSheet title={`${DAYS[d.getDay()]}요일 ${d.getDate()}`} onClose={onClose} anchor={date}>
      <div className="t3p-tiles">
        {runs.map((item) => (
          <button key={item.key} type="button" className="t3p-tile" onClick={() => { if (replace ? api.swapDay(date, item) : api.put({ kind: "run", item }, date)) onPut(item.tagName || item.name); onClose(); }}>
            <Track tone={item.tone} item={item} w={40} /><span>{item.tagName || item.name}</span>
          </button>
        ))}
        <button type="button" className="t3p-tile" onClick={onGym}><Track tone="strength" w={40} /><span>근력</span></button>
        <button type="button" className="t3p-tile" onClick={onClose}>
          <span className="t3p-moon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg></span><span>쉼</span>
        </button>
      </div>
    </BottomSheet>
  );
}
