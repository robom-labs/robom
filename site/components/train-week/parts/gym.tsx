"use client";
// 근력 부품(근력 · 프로그램 부품 방): 목록 · 한 줄 · 상세. 루틴 값은 api.gymGroups 것만 쓰고 여기서 계산하지 않아요.
//   ＋ 는 오늘(PC 는 폰)에 담기, 담긴 것은 체크(누르면 빼기). 달력 단추(PC · 태블릿)나 ＋ 길게 누르기(모바일)로 날을 골라 담아요.
//   맨 아래 [헬스 기록]을 펼치면 있던 헬스 화면(components/train/GymTab)이 그대로 나와요. 그 모양은 쪽이 부르는 app/train/train.css 것이에요.
import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { Glyph, IconCalendar, IconCheck, IconChevronDown } from "@/components/icons";
import type { GymItem, TrainWeekApi } from "@/lib/train-week/types";
import { useDragState, useGrab } from "../drag";
import { DayPicker, Stepper, type Layout } from "./run";

type Base = { api: TrainWeekApi; layout: Layout };
const HOLD_MS = 450;
const GymTab = lazy(() => import("@/components/train/GymTab").then((mod) => ({ default: mod.GymTab })));

/** PC 는 옆에 폰이 서 있어 "폰", 태블릿 · 모바일은 "오늘". */
export const placeOf = (layout: Layout) => (layout === "pc" ? "폰" : "오늘");

/** 그날 이미 든 근력의 자리(없으면 null). 빼기는 이 자리로 해요. */
function spotOf(api: TrainWeekApi, id: string, date: string) {
  const today = date === api.today ? api.todayView.gyms.find((gym) => gym.id === id) : undefined;
  if (today) return { date, blockId: today.blockId };
  const cells = [...api.weeks.flatMap((week) => week.cells), ...api.strip];
  const gym = cells.find((cell) => cell.date === date)?.gyms.find((item) => item.id === id);
  return gym ? { date, blockId: gym.blockId } : null;
}
export function toggleGym(api: TrainWeekApi, item: GymItem, date: string) {
  const from = spotOf(api, item.id, date);
  if (from) api.takeOut({ kind: "gym", item, from });
  else api.put({ kind: "gym", item }, date);
}

export function PlusMark({ size = 22 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>;
}

/** 줄 끝 동그란 단추: ＋ 담기 / ✓ 담김(누르면 빼기). onHold 를 주면 길게 눌러 날 고르기. */
export function AddMark({ inside, name, place, onToggle, onHold }: { inside: boolean; name: string; place: string; onToggle: () => void; onHold?: () => void }) {
  const timer = useRef(0);
  const held = useRef(false);
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className="tw-gym-add"
      data-nodrag=""
      data-in={inside || undefined}
      aria-label={inside ? `${name} ${place}에서 빼기` : `${name} ${place}에 담기`}
      onPointerDown={onHold && (() => { held.current = false; stop(); timer.current = window.setTimeout(() => { held.current = true; onHold(); }, HOLD_MS); })}
      onPointerUp={onHold && stop}
      onPointerLeave={onHold && stop}
      onPointerCancel={onHold && stop}
      onContextMenu={onHold && ((event) => event.preventDefault())}
      onClick={() => { if (held.current) { held.current = false; return; } onToggle(); }}
    >
      {inside ? <IconCheck size={20} strokeWidth={2.8} /> : <PlusMark />}
    </button>
  );
}

/** 달력 단추(날 고르기 열고 닫기). */
export function DayMark({ name, open, onClick, big }: { name: string; open: boolean; onClick: () => void; big?: boolean }) {
  return <button type="button" className="tw-gym-cal" data-nodrag="" data-big={big || undefined} aria-expanded={open} aria-label={`${name} 날 고르기`} onClick={onClick}><IconCalendar size={21} /></button>;
}

/** 근력 한 줄(이름 · 분 · 어디에 좋은지 · [＋] · 달력 단추). target 을 주면 그날에 담아요(달력의 고르기 판 · 줄 전체가 단추). */
export function GymRow({ api, layout, item, target, onPut }: Base & { item: GymItem; target?: string; onPut?: () => void }) {
  const [days, setDays] = useState(false);
  const { active } = useDragState();
  const payload = { kind: "gym" as const, item };
  const grab = useGrab(target ? null : payload);
  const inside = api.isIn(payload, target ?? api.today);
  const words = <span className="tw-gym-words"><b>{item.name}</b><span>{item.use}</span></span>;
  const min = <span className="tw-gym-min"><b className="num">{item.min}</b>분</span>;
  if (target) {
    return (
      <button type="button" className="tw-gym-pick" data-layout={layout} aria-pressed={inside} onClick={() => { toggleGym(api, item, target); onPut?.(); }}>
        <i className="tw-gym-dot" />{words}{min}{inside && <IconCheck size={18} strokeWidth={2.8} />}
      </button>
    );
  }
  const picked = api.selected?.kind === "gym" && api.selected.item.id === item.id;
  const dim = active?.kind === "gym" && !active.from && active.item.id === item.id;
  return (
    <div className="tw-gym-item">
      <div className="tw-gym-row" data-layout={layout} data-on={picked || (layout === "mobile" && inside) || undefined} data-dim={dim || undefined} {...grab}>
        <i className="tw-gym-dot" />
        <button type="button" className="tw-gym-open" aria-current={picked || undefined} onClick={() => api.select(payload)}>{words}</button>
        {min}
        {layout !== "mobile" && <DayMark name={item.name} open={days} onClick={() => setDays(!days)} />}
        <AddMark inside={inside} name={item.name} place={placeOf(layout)} onToggle={() => { toggleGym(api, item, api.today); onPut?.(); }} onHold={layout === "mobile" ? () => setDays(true) : undefined} />
      </div>
      {days && <DayPicker api={api} payload={payload} onDone={() => { setDays(false); onPut?.(); }} />}
    </div>
  );
}

/** 헬스 기록 한 줄. 펼치면 있던 헬스 화면 그대로. */
function OldGym() {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="tw-gym-log">
      <button type="button" className="tw-gym-logbar" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        <Glyph name="strength" size={20} /><b>헬스 기록</b><IconChevronDown size={18} />
      </button>
      {open && (
        <div className="tr tw-gym-old" id={id}>
          <Suspense fallback={<p className="tw-gym-wait" role="status" aria-label="헬스 기록 여는 중" />}><GymTab /></Suspense>
        </div>
      )}
    </div>
  );
}

/** 근력 목록 전체: '한 번에 − 10분 +' · 달리기 전 / 달린 뒤 / 쉬는 날 / 보강 · 맨 아래 헬스 기록 한 줄. */
export function GymPanel({ api, layout }: Base) {
  return (
    <section className="tw-gym" data-layout={layout} aria-label="근력">
      <div className="tw-gym-head">
        <h2>한 번에</h2>
        <Stepper label="근력 시간" value={`${api.gymMin}분`} onDown={() => api.stepGymMin(-1)} onUp={() => api.stepGymMin(1)} canDown={api.gymMin > 10} canUp={api.gymMin < 20} />
      </div>
      {api.gymGroups.map((group) => group.items.length > 0 && (
        <section key={group.key} className="tw-gym-group" aria-label={group.name}>
          <h3>{group.name}</h3>
          <ul>{group.items.map((item) => <li key={item.id}><GymRow api={api} layout={layout} item={item} /></li>)}</ul>
        </section>
      ))}
      <OldGym />
    </section>
  );
}

function Stat({ name, value, unit }: { name: string; value: number; unit: string }) {
  return <div><dt>{name}</dt><dd><b className="num">{value}</b>{unit}</dd></div>;
}

/** 근력 상세: 시간 · 동작 · 세트 숫자 셋 + 동작 칸 + 큰 단추 · 날 고르기. 사람 그림 없음. 흰 카드까지 여기서 그려요. */
export function GymDetail({ api, layout, item }: Base & { item: GymItem }) {
  const [days, setDays] = useState(false);
  const payload = { kind: "gym" as const, item };
  const grab = useGrab(payload);
  const inside = api.isIn(payload, api.today);
  const place = placeOf(layout);
  const when = api.gymGroups.find((group) => group.key === item.group)?.name;
  return (
    <article className="tw-gym-detail" data-layout={layout} aria-label={item.name}>
      <p className="tw-gym-tags">{when && <span data-kind="when">{when}</span>}{item.use && <span>{item.use}</span>}</p>
      <h2>{item.name}</h2>
      <dl className="tw-gym-stats">
        <Stat name="시간" value={item.min} unit="분" />
        <Stat name="동작" value={item.moves.length} unit="개" />
        <Stat name="세트" value={item.sets} unit="세트" />
      </dl>
      <ol className="tw-gym-moves" {...grab}>
        {item.moves.map((move) => (
          <li key={`${move.n}-${move.moveId}`}>
            <span className="tw-gym-no num" aria-hidden="true">{move.n}</span>
            <b>{move.name}</b>
            {move.tip && <small>{move.tip}</small>}
            <span className="tw-gym-amount"><b>{move.amount}</b>{move.sets > 1 && <span>× {move.sets}</span>}</span>
          </li>
        ))}
      </ol>
      <div className="tw-gym-do">
        <button type="button" className="tw-gym-put" data-in={inside || undefined} aria-pressed={inside} onClick={() => toggleGym(api, item, api.today)}>
          {inside ? <IconCheck size={20} strokeWidth={2.8} /> : <PlusMark size={20} />}{place}에 {inside ? "담김" : "담기"}
        </button>
        <DayMark name={item.name} open={days} onClick={() => setDays(!days)} big />
      </div>
      {days && <DayPicker api={api} payload={payload} onDone={() => setDays(false)} />}
    </article>
  );
}
