"use client";
// 근력 부품(근력 · 프로그램 부품 방): 목록 · 한 줄 · 상세. 루틴 값은 api.gymGroups 것만 쓰고 여기서 계산하지 않아요.
// 줄 · 단추 · 카드 모양은 러닝과 같은 것(parts.css · run.css)을 쓰고, 근력에만 있는 것만 gym.css 에 있어요.
//   ＋ 는 오늘(PC 는 폰)에 담기, 담긴 것은 체크(누르면 빼기). 달력 단추(PC · 태블릿)나 ＋ 길게 누르기(모바일)로 날을 골라 담아요.
//   맨 아래 [헬스 기록] 줄은 지금 숨겨 뒀어요(GYM_LOG_ON). 켜면 있던 헬스 화면(components/train/GymTab)이 나오고, 그 모양(app/train/train.css)은 gym.css 가 불러요.
import { lazy, Suspense, useEffect, useId, useRef, useState, type MouseEvent, type PointerEvent, type Ref } from "react";
import { Glyph, IconCalendar, IconCheck, IconChevronDown } from "@/components/icons";
import type { GymItem, TrainWeekApi } from "@/lib/train-week/types";
import { useDragState, useGrab } from "../drag";
import { dayLabel, DayPicker, IconPlus, Stepper, type Layout } from "./run";

type Base = { api: TrainWeekApi; layout: Layout };
const HOLD_MS = 480;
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

/** 줄 끝 동그란 단추: ＋ 담기 / ✓ 담김(누르면 빼기). onHold 를 주면 길게 눌러 날 고르기. */
export function AddMark({ inside, name, place, onToggle, onHold, ref }: { inside: boolean; name: string; place: string; onToggle: () => void; onHold?: () => void; ref?: Ref<HTMLButtonElement> }) {
  const timer = useRef(0);
  const held = useRef(false);
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const hold = onHold && {
    onPointerDown: (event: PointerEvent) => { if (event.button) return; held.current = false; stop(); timer.current = window.setTimeout(() => { held.current = true; onHold(); }, HOLD_MS); },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (event: MouseEvent) => event.preventDefault(),
  };
  return (
    <button type="button" className="tw-add" ref={ref} data-nodrag="" data-in={inside || undefined} aria-label={`${name} ${place}에${inside ? "서 빼기" : " 담기"}`} {...hold} onClick={() => { if (held.current) held.current = false; else onToggle(); }}>
      {inside ? <IconCheck size={20} strokeWidth={2.8} /> : <IconPlus />}
    </button>
  );
}

/** 줄의 달력 단추(날 고르기 열고 닫기). */
export function DayMark({ name, open, onClick, ref }: { name: string; open: boolean; onClick: () => void; ref?: Ref<HTMLButtonElement> }) {
  return <button type="button" className="tw-row-cal" ref={ref} data-nodrag="" aria-expanded={open} aria-label={`${name} 날 고르기`} onClick={onClick}><IconCalendar size={21} /></button>;
}

/** 근력 한 줄(이름 · 동작과 세트 수 · 분 · 달력 단추 · [＋]). target 을 주면 그날에 담아요(달력의 고르기 판 · 줄 전체가 단추). */
export function GymRow({ api, layout, item, target, onPut }: Base & { item: GymItem; target?: string; onPut?: () => void }) {
  const [days, setDays] = useState(false);
  const back = useRef<HTMLButtonElement>(null);
  const { active } = useDragState();
  const payload = { kind: "gym" as const, item };
  const grab = useGrab(target ? null : payload);
  const inside = api.isIn(payload, target ?? api.today);
  const dot = <i className="tw-dot tw-gym-dot" />;
  const text = <><b>{item.name}</b><span>{item.moves.length}동작 · {item.sets}세트</span></>;
  const min = <span className="tw-min"><b className="tw-num">{item.min}</b>분</span>;
  if (target) {
    return (
      <button type="button" className="tw-row tw-row-pick" data-part="gym-row" data-layout={layout} data-in={inside || undefined} aria-label={`${item.name} ${item.min}분, ${inside ? "담김" : "담기"}`} onClick={() => { if (!inside) api.put(payload, target); onPut?.(); }}>
        {dot}<span className="tw-row-t">{text}</span>{min}{inside && <IconCheck size={18} strokeWidth={2.8} className="tw-row-ok" />}
      </button>
    );
  }
  const phone = layout === "mobile";
  const on = !phone && api.selected?.kind === "gym" && api.selected.item.id === item.id;
  const dragged = active?.kind === "gym" && !active.from && active.item.id === item.id;
  const close = () => { setDays(false); back.current?.focus({ preventScroll: true }); };
  return (
    <div className="tw-row-box">
      <div className="tw-row" data-part="gym-row" data-layout={layout} data-on={on || undefined} data-dragged={dragged || undefined} {...grab}>
        {dot}
        <button type="button" className="tw-row-t" aria-current={on || undefined} onClick={() => api.select(payload)}>{text}</button>
        {min}
        {!phone && <DayMark ref={back} name={item.name} open={days} onClick={() => setDays(!days)} />}
        <AddMark ref={phone ? back : undefined} inside={inside} name={item.name} place={placeOf(layout)} onToggle={() => toggleGym(api, item, api.today)} onHold={phone ? () => setDays(true) : undefined} />
      </div>
      {days && <DayPicker api={api} payload={payload} onDone={close} />}
    </div>
  );
}

/** 헬스 기록 줄을 보일지. 있던 헬스 화면은 예시 진행 값("3주차 A · 25분 · 진행 중")을 내 기록처럼 그려서,
    실제로 적고 저장하는 칸이 생길 때까지 숨겨 둬요(12/20). 켤 때는 예시 값을 먼저 빼요. */
const GYM_LOG_ON: boolean = false;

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
    <section className="tw-gym" data-part="gym-panel" data-layout={layout} aria-label="근력">
      <div className="tw-gym-head">
        <h2 className="tw-h">한 번에</h2>
        <Stepper label="근력 시간" value={`${api.gymMin}분`} onDown={() => api.stepGymMin(-1)} onUp={() => api.stepGymMin(1)} canDown={api.gymMin > 10} canUp={api.gymMin < 20} />
      </div>
      {api.gymGroups.map((group) => group.items.length > 0 && (
        <section key={group.key} className="tw-gym-group" aria-label={group.name}>
          <h3>{group.name}</h3>
          <ul>{group.items.map((item) => <li key={item.id}><GymRow api={api} layout={layout} item={item} /></li>)}</ul>
        </section>
      ))}
      {GYM_LOG_ON && <OldGym />}
    </section>
  );
}

function Stat({ name, value, unit }: { name: string; value: number; unit: string }) {
  return <div><dt>{name}</dt><dd><b className="tw-num">{value}</b>{unit}</dd></div>;
}

/** 근력 상세: 시간 · 동작 · 세트 숫자 셋 + 동작 칸 + 큰 단추 · 날 고르기. 사람 그림 없음. 카드 바탕까지 여기서 그려요. */
export function GymDetail({ api, layout, item, date }: Base & { item: GymItem; /** 달력에서 연 날(러닝 상세처럼 "목 12/24") */ date?: string }) {
  const [days, setDays] = useState(false);
  const cal = useRef<HTMLButtonElement>(null);
  const payload = { kind: "gym" as const, item };
  const grab = useGrab(payload);
  const inside = api.isIn(payload, api.today);
  const place = placeOf(layout);
  const when = api.gymGroups.find((group) => group.key === item.group)?.name;
  const toggle = () => toggleGym(api, item, api.today);
  return (
    <article className="tw-card tw-gym-detail" data-part="gym-detail" data-layout={layout}>
      {date && <span className="tw-lab tw-det-day">{dayLabel(date)}</span>}
      <div className="tw-det-tags">{when && <span className="tw-tag tw-gym-when">{when}</span>}{item.use && <span className="tw-tag" data-line="">{item.use}</span>}</div>
      <h2 className="tw-det-name">{item.name}</h2>
      <dl className="tw-gym-stats">
        <Stat name="시간" value={item.min} unit="분" />
        <Stat name="동작" value={item.moves.length} unit="개" />
        <Stat name="세트" value={item.sets} unit="세트" />
      </dl>
      <ol className="tw-gym-moves" {...grab}>
        {item.moves.map((move) => (
          <li key={`${move.n}-${move.moveId}`}>
            <span className="tw-gym-no tw-num" aria-hidden="true">{move.n}</span>
            <b>{move.name}</b>
            {move.tip && <small>{move.tip}</small>}
            <span className="tw-gym-amount"><b>{move.amount}</b>{move.sets > 1 && <span>× {move.sets}</span>}</span>
          </li>
        ))}
      </ol>
      <div className="tw-cta">
        <div className="tw-cta-row">
          {inside
            ? <button type="button" className="tw-go" data-in="" aria-label={`${place}에 담김, 빼기`} onClick={toggle}><IconCheck size={20} strokeWidth={2.8} />{place}에 담김</button>
            : <button type="button" className="tw-go" onClick={toggle}><IconPlus size={20} />{place}에 담기</button>}
          <button type="button" className="tw-cta-cal" ref={cal} aria-label="날 고르기" aria-expanded={days} onClick={() => setDays(!days)}><IconCalendar size={22} /></button>
        </div>
        {days && <DayPicker api={api} payload={payload} onDone={() => { setDays(false); cal.current?.focus({ preventScroll: true }); }} />}
      </div>
    </article>
  );
}
