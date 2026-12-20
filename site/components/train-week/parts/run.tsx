"use client";
// 러닝 부품: 기록 한 줄 · 탭 · 러닝 목록 · 훈련 상세 · 날 고르기(러닝 부품 방).
// 값 · 저장 · 계산은 모두 api(useTrainWeek)가 해요. 여기서는 그리고, 누르면 api 의 함수만 불러요.
// 끌기로 되는 일(담기 · 옮기기)은 ＋ 와 달력 단추로도 같은 일을 해요. 모바일 목록 줄은 달력 단추 대신 ＋ 를 길게 눌러요.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { IconCalendar, IconCheck, IconChevronDown, IconChevronRight, IconClock, IconRoute } from "@/components/icons";
import { TrackArt } from "@/components/train/TrackArt";
import { codeOf } from "@/components/train/track-geometry";
import { SUNDAY_FIRST } from "@/lib/dates";
import type { DayCell, DistKey, Payload, RecordView, RunItem, StepRow, Tab, TrainWeekApi } from "@/lib/train-week/types";
import { useDragState, useGrab } from "../drag";

export type Layout = "pc" | "tablet" | "mobile";
type Base = { api: TrainWeekApi; layout: Layout };
type From = Extract<Payload, { kind: "run" }>["from"];

const DISTS: readonly { key: DistKey; name: string }[] = [{ key: "5k", name: "5K" }, { key: "10k", name: "10K" }, { key: "half", name: "하프" }, { key: "full", name: "풀코스" }];
const TABS: readonly { key: Tab; name: string }[] = [{ key: "plan", name: "내 플랜" }, { key: "run", name: "러닝" }, { key: "gym", name: "근력" }, { key: "program", name: "프로그램" }];
/** 담는 곳 이름: PC 는 옆에 폰이 서 있고, 태블릿 · 모바일은 아래 오늘 띠예요. */
const WHERE: Record<Layout, string> = { pc: "폰", tablet: "오늘", mobile: "오늘" };
const LONG_PRESS = 480;

const weekdayOf = (date: string) => new Date(`${date}T00:00:00`).getDay();
/** "2026-12-23" → "수 12/23" */
const dayLabel = (date: string) => `${SUNDAY_FIRST[weekdayOf(date)]} ${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;
const spoken = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일 ${SUNDAY_FIRST[weekdayOf(date)]}요일`;
/** 기록 꼬리표 "10K 52분" · "한 번에 10분" */
const fitText = (record: RecordView) => `${record.mode === "rec" ? record.distName : "한 번에"} ${record.nowText}`;
const paceLine = (item: RunItem) => (item.pace ? `${item.effort} · ${item.pace}` : item.effort);
/** 이름에 적힌 분과 모두 더한 분이 다른 훈련("10분 지속주" = 모두 30분) */
const isWhole = (item: RunItem) => { const named = /^(\d+)분/.exec(item.name); return !!named && Number(named[1]) !== item.min; };
const allCells = (api: TrainWeekApi): readonly DayCell[] => [...api.strip, ...api.weeks.flatMap((week) => week.cells)];

/** 그날에 든 이 훈련을 꺼낼 때 쓰는 자리(없으면 undefined). 오늘은 폰에서 고른 쪽(내 훈련표 · 프로그램)을 봐요. */
export function runFrom(api: TrainWeekApi, item: RunItem, date: string): From {
  if (date === api.today && api.todayView.side === "program" && api.todayView.run?.key === item.key) return "program-today";
  const cell = allCells(api).find((each) => each.date === date);
  const block = cell && [cell.run, ...cell.extra].find((each) => each?.item.key === item.key);
  return block ? { date, blockId: block.blockId } : undefined;
}

export function IconPlus({ size = 22, stroke = 2.6 }: { size?: number; stroke?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>;
}
function IconMinus({ size = 18 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.8} strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M5 12h14" /></svg>;
}

/** 자리에 맞춘 그릴 폭. 큰 그림을 줄여 넣으면 동그란 번호도 작아져서(12px 아래), 줄이는 대신 그 폭으로 다시 그려요.
 *  low = 높이도 정해진 자리(PC 폰). 그림 높이는 75 + 0.273 × 폭(TrackArt big)이고, 0.82 배까지는 번호가 12px 이상이에요. */
function useFit(w: number, low: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(w);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => {
      const { clientWidth, clientHeight } = node;
      if (!clientWidth) return;
      const most = low ? Math.min(clientWidth, (clientHeight / 0.82 - 75) / 0.273) : clientWidth;
      setFit(Math.max(140, Math.floor(Math.min(w, most) / 4) * 4));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, [w, low]);
  return [ref, fit] as const;
}

/** 트랙 그림 한 장. w 는 가장 넓을 때의 폭이고, 자리가 좁으면 자리에 맞춰 줄어요. */
export function Track({ item, w, quiet, low = false }: { item: RunItem; w: number; quiet?: boolean; low?: boolean }) {
  const [ref, fit] = useFit(w, low);
  return <div className="tw-track" ref={ref} style={{ maxWidth: w }} data-quiet={quiet || undefined}><TrackArt steps={item.steps} mode="big" w={fit} still={quiet} noPins={quiet} label={`${item.name} 트랙`} /></div>;
}

// ── − 값 + ──
/** 누르면 한 번, 누르고 있으면 이어서. */
function useRepeat(go: () => void, can: boolean) {
  const latest = useRef({ go, can });
  useEffect(() => { latest.current = { go, can }; });
  const timer = useRef<number | null>(null);
  const held = useRef(false);
  const stop = useCallback(() => { if (timer.current !== null) window.clearTimeout(timer.current); timer.current = null; }, []);
  useEffect(() => stop, [stop]);
  const drop = () => { stop(); held.current = false; };
  return {
    onPointerDown: (event: ReactPointerEvent) => {
      if (event.button) return;
      drop();
      const tick = () => {
        if (!latest.current.can) { stop(); return; }
        held.current = true;
        latest.current.go();
        timer.current = window.setTimeout(tick, 90);
      };
      timer.current = window.setTimeout(tick, 450);
    },
    onPointerUp: stop,
    onPointerLeave: drop,
    onPointerCancel: drop,
    onClick: () => { if (held.current) held.current = false; else if (can) go(); },
  };
}

/** − 값 + (분 · 횟수). 끝에 닿아도 초점은 남아요. */
export function Stepper({ label, value, onDown, onUp, canDown = true, canUp = true, size = "md" }: { label: string; value: string; onDown: () => void; onUp: () => void; canDown?: boolean; canUp?: boolean; size?: "md" | "lg" }) {
  const down = useRepeat(onDown, canDown);
  const up = useRepeat(onUp, canUp);
  return (
    <span className="tw-step" data-size={size} role="group" aria-label={label} data-nodrag="">
      <button type="button" aria-label={`${label} 줄이기`} aria-disabled={!canDown || undefined} {...down}><IconMinus /></button>
      <span className="tw-step-v" aria-live="polite">{value}</span>
      <button type="button" aria-label={`${label} 늘리기`} aria-disabled={!canUp || undefined} {...up}><IconPlus size={18} stroke={2.8} /></button>
    </span>
  );
}

// ── 내 기록 ──
/** 맨 위 기록 한 줄 + 펼친 고치기(api.recordOpen). 네 탭에서 모두 탭 줄 위.
 *  아직 안 정한 사람(fresh)에게는 시작 값을 자기 기록처럼 적지 않고, 펼친 칸을 [정하기]로 닫아요. */
export function RecordLine({ api, layout }: Base) {
  const { record, recordOpen, setRecord } = api;
  const isRec = record.mode === "rec";
  const unit = isRec ? "기록" : "한 번에 달리는 시간";
  const addGoal = () => setRecord({ goal: isRec ? Math.round(record.now * 0.96) : Math.max(30, record.now + 10) });
  return (
    <section className="tw-rec" data-layout={layout} data-open={recordOpen || undefined} aria-label="내 기록">
      <div className="tw-rec-line">
        {record.fresh ? <b className="tw-rec-v">내 기록</b> : (
          <>
            <span className="tw-rec-dist">{isRec ? record.distName : "한 번에"}</span>
            <span className="tw-rec-pair"><span className="tw-lab">지금</span><b className="tw-rec-v">{record.nowText}</b></span>
            {record.goal !== null && (
              <span className="tw-rec-pair"><IconChevronRight size={16} strokeWidth={2.4} className="tw-rec-to" /><span className="tw-lab">목표</span><b className="tw-rec-v" data-goal="">{record.goalText}</b></span>
            )}
            <span className="tw-rec-more">{record.gapText && <span className="tw-rec-gap">{record.gapText}</span>}<span className="tw-lab">주 {record.perWeek}번</span></span>
          </>
        )}
        <button type="button" className="tw-btn tw-rec-edit" aria-expanded={recordOpen} aria-controls="tw-rec-form" onClick={() => api.setRecordOpen(!recordOpen)}>{record.fresh ? "정하기" : recordOpen ? "닫기" : "고치기"}</button>
      </div>
      {recordOpen && (
        <div className="tw-rec-form" id="tw-rec-form">
          <div className="tw-rec-set">
            <div className="tw-seg" role="group" aria-label="무엇으로 맞출지">
              {([["rec", "기록"], ["min", "한 번에"]] as const).map(([mode, name]) => <button key={mode} type="button" aria-pressed={record.mode === mode} onClick={() => setRecord({ mode })}>{name}</button>)}
            </div>
            {isRec && (
              <div className="tw-chips" role="group" aria-label="거리">
                {DISTS.map((dist) => <button key={dist.key} type="button" className="tw-chip" aria-pressed={record.dist === dist.key} onClick={() => { if (record.dist !== dist.key) setRecord({ dist: dist.key }); }}>{dist.name}</button>)}
              </div>
            )}
          </div>
          <div className="tw-rec-set">
            <span className="tw-rec-field"><span className="tw-lab">지금</span><Stepper label={`지금 ${unit}`} value={record.nowText} onDown={() => api.stepNow(-1)} onUp={() => api.stepNow(1)} canDown={record.canNowDown} canUp={record.canNowUp} /></span>
            {record.goal !== null ? (
              <span className="tw-rec-field"><span className="tw-lab">목표</span><Stepper label={`목표 ${unit}`} value={record.goalText} onDown={() => api.stepGoal(-1)} onUp={() => api.stepGoal(1)} canDown={record.canGoalDown} canUp={record.canGoalUp} /><button type="button" className="tw-btn" onClick={() => setRecord({ goal: null })}>목표 빼기</button></span>
            ) : <button type="button" className="tw-btn" onClick={addGoal}>목표 넣기</button>}
            <span className="tw-rec-field"><span className="tw-lab">주</span><Stepper label="일주일에 달리는 횟수" value={`${record.perWeek}번`} onDown={() => setRecord({ perWeek: record.perWeek - 1 })} onUp={() => setRecord({ perWeek: record.perWeek + 1 })} canDown={record.perWeek > 2} canUp={record.perWeek < 6} /></span>
          </div>
          {record.mid !== null && <button type="button" className="tw-rec-mid" onClick={() => setRecord({ goal: record.mid })}>먼저 {record.midText}</button>}
        </div>
      )}
    </section>
  );
}

// ── 탭 ──
/** 탭 네 칸: 내 플랜 · 러닝 · 근력 · 프로그램. ← → 로 옮겨 다녀요. 판에는 aria-labelledby="tw-tab-run" 처럼 이어요. */
export function TrainTabs({ api, layout }: Base) {
  const box = useRef<HTMLDivElement>(null);
  const onKey = (event: KeyboardEvent) => {
    const at = TABS.findIndex((tab) => tab.key === api.tab);
    const to = event.key === "ArrowRight" ? (at + 1) % TABS.length : event.key === "ArrowLeft" ? (at + TABS.length - 1) % TABS.length : event.key === "Home" ? 0 : event.key === "End" ? TABS.length - 1 : -1;
    if (to < 0) return;
    event.preventDefault();
    api.setTab(TABS[to].key);
    box.current?.querySelectorAll<HTMLElement>("[role=tab]")[to]?.focus();
  };
  return (
    <div className="tw-tabs" data-layout={layout} role="tablist" aria-label="훈련" ref={box} onKeyDown={onKey}>
      {TABS.map((tab) => <button key={tab.key} type="button" role="tab" id={`tw-tab-${tab.key}`} aria-selected={api.tab === tab.key} tabIndex={api.tab === tab.key ? 0 : -1} onClick={() => api.setTab(tab.key)}>{tab.name}</button>)}
    </div>
  );
}

// ── 날 고르기 ──
/** 날 고르기(오늘부터 다음 주 토요일까지). 고르면 담고 onDone. 요일 자리를 맞춘 두 줄이에요. */
export function DayPicker({ api, payload, onDone }: { api: TrainWeekApi; payload: Payload; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { box.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true }); }, []);
  const cells = allCells(api);
  const weeks = [{ name: "이번 주", days: api.dayChoices.filter((day) => !day.nextWeek) }, { name: "다음 주", days: api.dayChoices.filter((day) => day.nextWeek) }];
  return (
    <div className="tw-days" ref={box} role="group" aria-label={`${payload.item.name} 넣을 날`} data-nodrag="" onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); onDone(); } }}>
      {weeks.filter((week) => week.days.length > 0).map((week) => (
        <div key={week.name} className="tw-days-week" role="group" aria-label={week.name}>
          <span className="tw-days-name">{week.name}</span>
          <div className="tw-days-row">
            {week.days.map((day) => {
              const cell = cells.find((each) => each.date === day.date);
              const inside = api.isIn(payload, day.date);
              const has = [cell?.run?.item.name, ...(cell?.gyms.map((gym) => gym.name) ?? [])].filter(Boolean).join(", ");
              return (
                <button key={day.date} type="button" className="tw-day" style={{ "--tw-col": weekdayOf(day.date) + 1 } as CSSProperties} data-today={day.isToday || undefined} aria-pressed={inside} aria-label={`${day.isToday ? "오늘, " : ""}${spoken(day.date)}${has ? `, ${has}` : ""}`} onClick={() => { if (!inside) api.put(payload, day.date); onDone(); }}>
                  <span>{day.isToday ? "오늘" : SUNDAY_FIRST[weekdayOf(day.date)]}</span>
                  <span className="tw-day-dots">{cell?.run && <i style={{ background: `var(--t-${cell.run.item.tone})` }} />}{!!cell?.gyms.length && <i style={{ background: "var(--t-strength)" }} />}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── 목록 한 줄 ──
/** 길게 누르기(모바일 ＋). 길게 눌린 뒤의 누르기 한 번은 없던 일로 해요. */
function useLongPress(run: () => void, on: boolean) {
  const timer = useRef<number | null>(null);
  const fired = useRef(false);
  const stop = useCallback(() => { if (timer.current !== null) window.clearTimeout(timer.current); timer.current = null; }, []);
  useEffect(() => stop, [stop]);
  const eaten = () => { const was = fired.current; fired.current = false; return was; };
  const props = on ? {
    onPointerDown: (event: ReactPointerEvent) => { if (event.button) return; stop(); fired.current = false; timer.current = window.setTimeout(() => { timer.current = null; fired.current = true; run(); }, LONG_PRESS); },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
  } : {};
  return { props, eaten };
}

function Minutes({ item }: { item: RunItem }) {
  return <span className="tw-min">{isWhole(item) && <small>전체</small>}<b className="tw-num">{item.lock || item.min}</b>분</span>;
}
/** 줄 아래 글: 세기 · 페이스. 오늘 시간이 모자란 훈련은 "60분부터". */
function RowText({ item }: { item: RunItem }) {
  return <><b>{item.name}</b><span>{item.lock > 0 ? <><em>{item.lock}분부터</em> · {item.effort}</> : paceLine(item)}</span></>;
}

/** 러닝 한 줄(이름 · 분 · 세기 · 페이스 · [＋] · 달력 단추). 끌 수 있어요. 달력의 고르기 판은 target 날짜를 줘서 그날에 담아요. */
export function RunRow({ api, item, layout, target, onPut }: Base & { item: RunItem; target?: string; onPut?: () => void }) {
  const [days, setDays] = useState(false);
  const back = useRef<HTMLButtonElement>(null);
  const payload: Payload = { kind: "run", item };
  const grab = useGrab(target ? null : payload);
  const { active } = useDragState();
  const long = useLongPress(() => setDays(true), layout === "mobile" && !target);
  const dot = <i className="tw-dot" style={{ background: `var(--t-${item.tone})` }} />;
  const text = <RowText item={item} />;

  if (target) {
    const inside = api.isIn(payload, target);
    return (
      <button type="button" className="tw-row tw-row-pick" data-layout={layout} data-in={inside || undefined} aria-label={`${item.name} ${item.lock || item.min}분, ${inside ? "담김" : "담기"}`} onClick={() => { if (!inside) api.put(payload, target); onPut?.(); }}>
        {dot}<span className="tw-row-t">{text}</span><Minutes item={item} />{inside && <IconCheck size={18} strokeWidth={2.8} className="tw-row-ok" />}
      </button>
    );
  }

  const where = WHERE[layout];
  const from = runFrom(api, item, api.today);
  const inside = from !== undefined || api.isIn(payload, api.today);
  const on = layout !== "mobile" && api.selected?.kind === "run" && api.selected.date === null && api.selected.item.key === item.key;
  const dragged = active?.kind === "run" && !active.from && active.item.key === item.key;
  const toggle = () => { if (long.eaten()) return; if (inside) api.takeOut({ kind: "run", item, from }); else api.put(payload, api.today); };
  const close = () => { setDays(false); back.current?.focus({ preventScroll: true }); };
  return (
    <div className="tw-row-box">
      <div className="tw-row" data-layout={layout} data-on={on || undefined} data-dragged={dragged || undefined} {...grab}>
        {dot}
        <button type="button" className="tw-row-t" aria-current={on || undefined} onClick={() => api.select({ kind: "run", item, date: null })}>{text}</button>
        <Minutes item={item} />
        {layout !== "mobile" && <button type="button" className="tw-row-cal" ref={back} data-nodrag="" aria-label={`${item.name} 날 고르기`} aria-expanded={days} onClick={() => setDays(!days)}><IconCalendar size={21} /></button>}
        <button type="button" className="tw-add" ref={layout === "mobile" ? back : undefined} data-nodrag="" data-in={inside || undefined} aria-label={`${item.name} ${where}에${inside ? "서 빼기" : " 담기"}`} {...long.props} onClick={toggle}>{inside ? <IconCheck size={20} strokeWidth={2.8} /> : <IconPlus />}</button>
      </div>
      {days && <DayPicker api={api} payload={payload} onDone={close} />}
    </div>
  );
}

/** 러닝 목록 전체: '오늘 − 30분 +' · 여섯 훈련 · 훈련 90(묶음 칩 · 더 보기). */
export function RunPanel({ api, layout }: Base) {
  const rest = api.libraryAll - api.library.length;
  return (
    <div className="tw-run" data-layout={layout}>
      <div className="tw-run-head"><h2 className="tw-h">오늘</h2><Stepper label="오늘 달릴 시간" value={`${api.runMin}분`} onDown={() => api.stepRunMin(-1)} onUp={() => api.stepRunMin(1)} canDown={api.canRunDown} canUp={api.canRunUp} /></div>
      <ul className="tw-run-list">{api.menu.map((item) => <li key={item.key}><RunRow api={api} layout={layout} item={item} /></li>)}</ul>
      <div className="tw-run-head" data-sub=""><h2 className="tw-h">훈련 90</h2><span className="tw-lab">{fitText(api.record)}</span></div>
      <div className="tw-chips" role="group" aria-label="훈련 묶음">{api.families.map((family) => <button key={family.key} type="button" className="tw-chip" aria-pressed={api.family === family.key} onClick={() => api.setFamily(family.key)}>{family.name}</button>)}</div>
      <ul className="tw-run-list">{api.library.map((item) => <li key={item.key}><RunRow api={api} layout={layout} item={item} /></li>)}</ul>
      {(rest > 0 || api.more) && <button type="button" className="tw-btn tw-run-more" aria-expanded={api.more} onClick={() => api.setMore(!api.more)}>{api.more ? "접기" : `더 보기 ${rest}`}<IconChevronDown size={18} /></button>}
    </div>
  );
}

// ── 훈련 상세 ──
/** 순서 줄: 트랙 그림의 동그란 번호와 같은 번호 · 같은 색(track-art.css 의 구간 색). */
/** 순서 줄(번호 · 이름 · 페이스). short(PC 폰)면 구간이 넷을 넘을 때 셋까지만 보이고 나머지는 "외 2". 낮은 창에서는 넷부터 둘만(run.css 가 고름). */
export function StepRows({ item, short }: { item: RunItem; short?: boolean }) {
  const rows = short && item.rows.length > 4 ? item.rows.slice(0, 3) : item.rows;
  const left = item.rows.length - rows.length;
  const bar = (row: StepRow) => { const step = item.steps[row.n - 1]; return step ? `ta-k-${codeOf(step.kind, step.effort)}` : undefined; };
  return (
    <ol className="tw-steps" data-many={(short && item.rows.length > 3) || undefined}>
      {rows.map((row) => (
        <li key={row.n}>
          <b className="tw-num tw-steps-n">{row.n}</b><i className={bar(row)} style={{ background: `var(--ta-c, var(--t-${row.tone}))` }} />
          <span className="tw-steps-t"><b>{row.label}</b>{row.sub && <span>{row.sub}</span>}</span>
          {row.pace ? <span className="tw-num tw-steps-p">{row.pace}</span> : row.effort && <span className="tw-lab">{row.effort}</span>}
        </li>
      ))}
      {left > 0 && <li className="tw-steps-left">외 {left}</li>}
      {short && item.rows.length > 3 && <li className="tw-steps-left" data-low="">외 {item.rows.length - 2}</li>}
    </ol>
  );
}

/** 훈련 상세: 큰 트랙 그림(동그란 번호) · 같은 번호의 순서 줄 · 큰 단추(오늘 담기 · 빼기) · 날 고르기. 카드 바탕까지 여기서 그려요. */
export function RunDetail({ api, item, layout, date = null }: Base & { item: RunItem; /** 달력 칸을 펼친 것이면 그날 */ date?: string | null }) {
  const [days, setDays] = useState(false);
  const cal = useRef<HTMLButtonElement>(null);
  const dayFrom = date ? runFrom(api, item, date) : undefined;
  const payload: Payload = dayFrom ? { kind: "run", item, from: dayFrom } : { kind: "run", item };
  const grab = useGrab(payload);
  const where = WHERE[layout];
  const todayFrom = runFrom(api, item, api.today);
  const inside = todayFrom !== undefined || api.isIn({ kind: "run", item }, api.today);
  const close = () => { setDays(false); cal.current?.focus({ preventScroll: true }); };
  const cell = date ? allCells(api).find((each) => each.date === date) : undefined;
  const locked = !!cell && (cell.state === "done" || (cell.isPast && cell.state !== "missed"));

  const head = (
    <div className="tw-det-head">
      {date && <span className="tw-lab tw-det-day">{dayLabel(date)}</span>}
      <div className="tw-det-tags"><span className="tw-tag" style={{ background: `var(--t-${item.tone}-tint)`, color: `var(--t-${item.tone}-ink)` }}>{item.tagName}</span><span className="tw-tag" data-line="">{fitText(api.record)}</span></div>
      <h2 className="tw-det-name">{item.name}</h2>
      <div className="tw-det-tags"><span className="tw-pill"><IconClock size={16} />{item.min}분</span>{item.dist && <span className="tw-pill"><IconRoute size={16} />{item.dist.value}{item.dist.unit}</span>}<span className="tw-pill">{item.effort}</span></div>
    </div>
  );
  const track = <div className="tw-det-track" {...grab}><Track item={item} w={layout === "mobile" ? 346 : 360} /></div>;
  const steps = <StepRows item={item} />;
  const picker = days && <DayPicker api={api} payload={payload} onDone={close} />;

  // 달력 칸을 펼친 것: 트랙 옆에 글, 오늘 것이 아니면 [오늘 하기], 다른 날로는 [옮기기].
  if (date) {
    const acts = !locked && dayFrom !== undefined && (
      <div className="tw-cta">
        <div className="tw-cta-row">
          {date !== api.today && <button type="button" className="tw-go" onClick={() => api.put(payload, api.today)}>오늘 하기</button>}
          <button type="button" className="tw-btn tw-cta-move" ref={cal} aria-expanded={days} onClick={() => setDays(!days)}><IconCalendar size={18} />옮기기</button>
        </div>
        {picker}
      </div>
    );
    return <article className="tw-det tw-card" data-layout={layout} data-day="">{track}<div className="tw-det-body">{head}{steps}{acts}</div></article>;
  }

  const cta = (
    <div className="tw-cta">
      <div className="tw-cta-row">
        {inside
          ? <button type="button" className="tw-go" data-in="" aria-label={`${where}에 담김, 빼기`} onClick={() => api.takeOut({ kind: "run", item, from: todayFrom })}><IconCheck size={20} strokeWidth={2.8} />{where}에 담김</button>
          : <button type="button" className="tw-go" onClick={() => api.put({ kind: "run", item }, api.today)}><IconPlus size={20} />{where}에 담기</button>}
        <button type="button" className="tw-cta-cal" ref={cal} aria-label="날 고르기" aria-expanded={days} onClick={() => setDays(!days)}><IconCalendar size={22} /></button>
      </div>
      {picker}
    </div>
  );
  if (layout === "mobile") return <article className="tw-det" data-layout={layout}><div className="tw-card tw-det-top">{head}{track}</div>{steps}{cta}</article>;
  return <article className="tw-det tw-card" data-layout={layout}>{head}{track}{steps}{cta}</article>;
}
