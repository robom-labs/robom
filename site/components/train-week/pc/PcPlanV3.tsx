"use client";
// 내 플랜(PC, 시안 2판 PcB): 위 [탭 · 달 ‹ ›] → 월요일부터 한 달 달력(담는 두 주 = 날짜 · 점 · 이름 · 양, 나머지 = 달린 거리) → 아래 끌어 넣는 칩 줄.
// 오른쪽은 고른 날 상세(큰 고리 · 순서 줄 · [바꾸기] [빼기]) + 프로그램 카드. 칸의 ＋ · 끌기 · × 는 PcCell 그대로.
import { useEffect, useRef, useState } from "react";
import type { DayCell, Payload, RunItem, TagKey, TrainWeekApi } from "@/lib/train-week/types";
import { useDeviceLog } from "@/components/log/sync-store";
import { addDaysIso } from "@/lib/dates";
import { kindOf } from "@/lib/records/quick";
import { useGrab } from "../drag";
import { Track } from "../mobile/PlanV3";
import { PcCell } from "./PcCell";
import { Ic } from "./icons";
import { findGym } from "./payload";
import { PcPicker } from "./PcPicker";

const DAYS = ["월", "화", "수", "목", "금", "토", "일"];

type Slot = { date: string; cell: DayCell | null };
const mondayOf = (iso: string) => addDaysIso(iso, -((new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7));

/** 한 달을 월요일부터 여러 줄로(시안 2판 PcB). 훈련을 담는 두 주는 그 칸(DayCell) 그대로, 나머지 날은 날짜 · 달린 거리만 보임. */
export function monthSlots(cells: readonly DayCell[], today: string): Slot[][] {
  const at = new Map(cells.map((cell) => [cell.date, cell]));
  const month = (cells[0]?.date ?? today).slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const last = [end, cells.at(-1)?.date ?? end].sort().at(-1)!;
  const rows: Slot[][] = [];
  for (let day = mondayOf(`${month}-01`); day <= last; day = addDaysIso(day, 7)) rows.push(Array.from({ length: 7 }, (_, n) => { const date = addDaysIso(day, n); return { date, cell: at.get(date) ?? null }; }));
  return rows;
}

export function PcPlanV3({ api, day, onDay, pick, setPick }: { api: TrainWeekApi; day: string | null; onDay: (date: string) => void; /** ＋ · 오른쪽 [바꾸기]로 고르기 판을 연 날 */ pick: string | null; setPick: (next: string | null | ((prev: string | null) => string | null)) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const cells = api.weeks.flatMap((week) => week.cells);
  const rows = monthSlots(cells, api.today);
  const first = cells[0]?.date ?? api.today;
  const runs = useDeviceLog();
  const kmOn = new Map<string, number>();
  for (const run of runs ?? []) if (kindOf(run) === "run") kmOn.set(run.date, (kmOn.get(run.date) ?? 0) + run.km);
  const closePick = () => {
    const at = pick;
    setPick(null);
    // 판을 닫으면 초점은 그날 ＋ 로(키보드로 쓰는 사람이 길을 잃지 않게).
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(`[data-tw-drop="${at}"] button[aria-expanded]`)?.focus());
  };
  const month = Number(first.slice(5, 7));
  const fill = api.weeks.find((week) => week.canFill);
  useEffect(() => { if (pick) box.current?.querySelector(".twp-pick")?.scrollIntoView({ block: "nearest" }); }, [pick]);
  return (
    <div ref={box} className="tp3">
      <div className="tp3-bar">
        <h2 className="tp3-month">{`${month}월`}</h2>
        <button type="button" className="twp-round" aria-label="한 주 앞으로" disabled={!api.canPrevWeek} onClick={() => api.shiftWeek(-1)}><Ic name="left" /></button>
        <button type="button" className="twp-round" aria-label="한 주 뒤로" disabled={api.weekOffset >= 0} onClick={() => api.shiftWeek(1)}><Ic name="right" /></button>
        {fill?.canCopy && <button type="button" className="twp-btn tp3-copy" onClick={() => api.copyLastWeek(fill.sunday)}>{fill.copyName}</button>}
        {fill && <button type="button" className="twp-btn twp-btn--navy tp3-fill" onClick={() => api.fillWeek(fill.sunday)}>내 기록에 맞게 채우기</button>}
      </div>
      <div className="tp3-head" aria-hidden="true">{DAYS.map((name) => <span key={name}>{name}</span>)}</div>
      {rows.map((row) => {
        const column = row.findIndex(({ cell }) => cell?.date === pick && cell.canEdit);
        return (
          <section key={row[0].date} className="tp3-row" data-quiet={!row.some(({ cell }) => cell) || undefined} aria-label={`${Number(row[0].date.slice(5, 7))}월 ${Number(row[0].date.slice(8))}일부터 한 주`}>
            <div className="twp-days">
              {row.map(({ date, cell }) => cell ? (
                <PcCell key={date} api={api} cell={cell} on={day === date} picking={pick === date} onPick={() => onDay(date)} onAdd={() => setPick((prev) => (prev === date ? null : date))} />
              ) : (
                <div key={date} className="tp3-out" data-run={kmOn.has(date) || undefined} data-other={date.slice(0, 7) !== first.slice(0, 7) || undefined}>
                  <span className="num">{Number(date.slice(8))}</span>
                  {kmOn.has(date) && <><i aria-hidden="true" /><b className="num">{kmOn.get(date)! > 0 ? `${Math.round(kmOn.get(date)! * 10) / 10}km` : "달림"}</b></>}
                </div>
              ))}
            </div>
            {column >= 0 && <PcPicker key={pick} api={api} cell={row[column].cell!} column={column} onClose={closePick} />}
          </section>
        );
      })}
      <ChipRail api={api} />
      {api.canUndo && <div className="t3p-toast tp3-toast" role="status"><span>바꿨어요</span><button type="button" onClick={api.undo}>되돌리기</button></div>}
    </div>
  );
}

/** 아래 칩 줄: 훈련 종류마다 하나 + 근력. 칸으로 끌어 넣어요(누르면 오른쪽에 상세). */
function ChipRail({ api }: { api: TrainWeekApi }) {
  const seen = new Set<TagKey>();
  const runs: RunItem[] = [];
  for (const item of [...api.menu, ...api.kinds, ...api.library]) { if (seen.has(item.tag)) continue; seen.add(item.tag); runs.push(item); }
  const gym = api.gymGroups.find((group) => group.key === "rest")?.items[0] ?? api.gymGroups[0]?.items[0] ?? null;
  const name = (item: RunItem) => api.families.find((family) => family.key === item.tag)?.name ?? item.tagName;
  return (
    <div className="tp3-rail" role="group" aria-label="끌어서 넣기">
      {runs.map((item) => <RailChip key={item.tag} payload={{ kind: "run", item }} tone={item.tone} label={name(item)} onPick={() => api.select({ kind: "run", item, date: null })} />)}
      {gym && <RailChip payload={{ kind: "gym", item: gym }} tone="strength" label="근력" onPick={() => api.select({ kind: "gym", item: gym })} />}
    </div>
  );
}
function RailChip({ payload, tone, label, onPick }: { payload: Payload; tone: string; label: string; onPick: () => void }) {
  const grab = useGrab(payload);
  return (
    <button type="button" className="tp3-chip" {...grab} onClick={onPick}>
      <svg width="8" height="14" viewBox="0 0 8 14" aria-hidden="true" className="tp3-grip"><g fill="currentColor"><circle cx="2" cy="2" r="1.2" /><circle cx="6" cy="2" r="1.2" /><circle cx="2" cy="7" r="1.2" /><circle cx="6" cy="7" r="1.2" /><circle cx="2" cy="12" r="1.2" /><circle cx="6" cy="12" r="1.2" /></g></svg>
      <i style={{ background: `var(--t-${tone})` }} aria-hidden="true" />{label}
    </button>
  );
}

/** 오른쪽: 고른 날(없으면 오늘 · 첫 훈련 날) 상세 + 프로그램 카드. */
export function PcSideV3({ api, day, onChange, onDay }: { api: TrainWeekApi; day: string | null; onChange: (date: string) => void; /** 옮긴 뒤 그날을 골라 둠 */ onDay?: (date: string) => void }) {
  const [move, setMove] = useState<string | null>(null);
  const cells = api.weeks.flatMap((week) => week.cells);
  const cell = cells.find((each) => each.date === day && !each.empty)
    ?? cells.find((each) => each.isToday && !each.empty)
    ?? cells.find((each) => !each.isPast && !each.empty)
    ?? null;
  const picked = api.selected;
  const run = picked?.kind === "run" ? picked.item : cell?.run?.item ?? null;
  const gym = picked?.kind === "gym" ? picked.item : !run && cell ? findGym(api, cell.gyms[0]?.id ?? null) : null;
  const date = picked ? null : cell?.date ?? null;
  const [y, m, d] = (date ?? api.today).split("-").map(Number);
  const when = date ? `${m}월 ${d}일 ${["일", "월", "화", "수", "목", "금", "토"][new Date(y, m - 1, d).getDay()]}요일` : "훈련 보기";
  const on = api.program.on;
  return (
    <aside className="tp3-side" aria-label="고른 날">
      {(run || gym) && (
        <section className="tp3-card tp3-det">
          <p className="tp3-when">{when}</p>
          <h2>{run ? run.tagName || run.name : gym?.name}</h2>
          <div className="tp3-ring">
            <Track tone={run ? run.tone : "strength"} w={300} big label={<><b className="num">{run ? run.min : gym?.min}</b><small>분</small></>} />
          </div>
          {run && (
            <ol className="t3d-rows">
              {run.rows.map((row) => (
                <li key={row.n}><i style={{ background: `var(--t-${row.tone})` }} aria-hidden="true" /><b>{row.label}</b>{row.sub && <small>{row.sub}</small>}<span className="num">{row.pace || row.effort}</span></li>
              ))}
            </ol>
          )}
          {gym && <ol className="t3d-rows">{gym.moves.map((move, index) => <li key={index}><i style={{ background: "var(--t-strength)" }} aria-hidden="true" /><b>{move.name}</b><span className="num">{move.amount}</span></li>)}</ol>}
          {date && cell?.canEdit && (
            <div className="tp3-acts">
              <button type="button" onClick={() => onChange(date)}><Ic name="edit" size={16} />바꾸기</button>
              <button type="button" onClick={() => api.clearDay(date)}><Ic name="trash" size={16} />빼기</button>
            </div>
          )}
          {/* 끌기 없이(키보드) 옮기기: 작은 글자 단추 → 날 고르기 */}
          {date && cell?.canEdit && (
            <div className="tp3-move">
              <button type="button" className="tp3-move-btn" aria-expanded={move === date} onClick={() => setMove(move === date ? null : date)}>다른 날로 옮기기</button>
              {move === date && (
                <div className="tp3-move-days" role="group" aria-label="옮길 날">
                  {api.dayChoices.filter((choice) => choice.date !== date).map((choice) => (
                    <button key={choice.date} type="button" onClick={() => { api.moveDay(date, choice.date); setMove(null); onDay?.(choice.date); }}>{`${choice.name} ${Number(choice.date.slice(5, 7))}/${Number(choice.date.slice(8))}로 옮기기`}</button>
                  ))}
                </div>
              )}
            </div>
          )}
          {!date && run && (
            <div className="tp3-acts">
              <button type="button" onClick={() => { if (!api.isIn({ kind: "run", item: run }, api.today)) api.put({ kind: "run", item: run }, api.today); }}>오늘에 넣기</button>
            </div>
          )}
        </section>
      )}
      <button type="button" className="tp3-card tp3-prog" onClick={() => api.setTab("program")}>
        <span className="tp3-cap">프로그램</span>
        {on ? (<><b>{on.title}</b><small>{`${on.now}주째`}</small></>) : (<><b>프로그램 고르기</b><small>5km부터 풀코스까지</small></>)}
        <Ic name="right" />
      </button>
    </aside>
  );
}
