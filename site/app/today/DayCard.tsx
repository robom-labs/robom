"use client";
// 오늘 훈련 카드(⑱-3 · ⑱-16 · 판 `Day` 웹 오늘 화면): 블록 줄 ① ② ③ + 블록마다 [했어요] + 큰 [시작](?run=<줄 id> → SequenceHost 진행 화면).
// 오늘 할 것은 훈련 화면의 폰 · 타이머와 같은 한 줄(lib/train-week/today composeToday: 준비 운동 → 러닝 → 근력 → 마무리).
// [시작]은 휴대폰에서만(타이머가 거기서만 열려요). 태블릿 · PC 는 보고 [했어요]만.
// 비어 있으면 초보 바로 넣기 3개, 대회 날이면 대회 블록 + 흐린 준비 · 마무리 제안(저장한 대회 줄 그대로).
import { useMemo, useSyncExternalStore, type ReactNode } from "react";
import { A, toast } from "@/components/ui";
import { Button } from "@/components/ui/ds";
import { getRace } from "@/data/races";
import { BLOCK_COLOR, lineMinutes, type BlockLine } from "@/lib/blocks/types";
import { SETUP_STORAGE_KEY, subscribeKit } from "@/lib/blocks/kit-store";
import { acceptSuggested, dayLines, DAYS_STORAGE_KEY, parseDays, subscribeDays, writeDays } from "@/lib/blocks/store";
import { ME_STORAGE_KEY, subscribeMe } from "@/lib/me-values";
import { PLAN_STORAGE_KEY, subscribePlan } from "@/lib/plan-store";
import { readSettingsRaw, subscribeSettings } from "@/lib/train-week/settings";
import { composeToday } from "@/lib/train-week/today";
import { usePhone } from "@/lib/use-phone";
import { weekday } from "@/lib/dates";
import { useMyRace, useMyRaceDistance } from "@/lib/race-prefs";
import { blockLabel, DONE_EVENT, DONE_STORAGE_KEY, fitStored, hasToDo, parseDone, QUICK_PICKS, quickLine, quickTitle, raceKm, raceLine, toggleDone, toggleRest, writeDone } from "./day-model";

/** "오늘 N분" 칩이 맞추는 분(판 `Day`). */
const TODAY_MIN = 30;
const SLOT_NAME = { am: "아침", pm: "저녁" } as const;

const readKey = (key: string) => () => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
const readDaysRaw = readKey(DAYS_STORAGE_KEY);
const readDoneRaw = readKey(DONE_STORAGE_KEY);
// 오늘 할 것이 읽는 다섯 가지(훈련표 · 훈련 화면 설정 · 프로그램 · 내 기록 · 근력의 자리와 도구) 가운데 하나라도 바뀌면 다시 만들어요.
const readMeRaw = readKey(ME_STORAGE_KEY);
const readPlanRaw = readKey(PLAN_STORAGE_KEY);
const readSetupRaw = readKey(SETUP_STORAGE_KEY);
const readTodayKey = () => [readDaysRaw(), readSettingsRaw(), readPlanRaw(), readMeRaw(), readSetupRaw()].join("\n");
const subscribeToday = (callback: () => void) => {
  const stops = [subscribeDays(callback), subscribeSettings(callback), subscribePlan(callback), subscribeMe(callback), subscribeKit(callback)];
  return () => stops.forEach((stop) => stop());
};
const subscribeDone = (callback: () => void) => {
  const onStorage = (event: StorageEvent) => { if (event.key === null || event.key === DONE_STORAGE_KEY) callback(); };
  window.addEventListener(DONE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  window.addEventListener("robom:forget", callback); // 로그아웃 뒤 같은 탭에서도 빈 표시로
  return () => { window.removeEventListener(DONE_EVENT, callback); window.removeEventListener("storage", onStorage); window.removeEventListener("robom:forget", callback); };
};

const runHref = (lineId: string) => `/today/?run=${encodeURIComponent(lineId)}`;

/** lead: 카드 맨 위에 둘 한 줄(오늘 화면 폰 — 예시 플랜의 오늘 훈련). quiet = 할 블록 줄이 있음(그 줄 [시작]이 주 버튼). */
export function DayCard({ todayIso, lead }: { todayIso: string; lead?: (quiet: boolean) => ReactNode }) {
  const daysRaw = useSyncExternalStore(subscribeDays, readDaysRaw, () => undefined);
  const doneRaw = useSyncExternalStore(subscribeDone, readDoneRaw, () => undefined);
  const days = useMemo(() => (daysRaw === undefined ? null : parseDays(daysRaw)), [daysRaw]);
  const done = useMemo(() => parseDone(doneRaw ?? null, todayIso), [doneRaw, todayIso]);
  const todayKey = useSyncExternalStore(subscribeToday, readTodayKey, () => undefined);
  const composed = useMemo(() => (todayKey === undefined ? null : composeToday(todayIso)), [todayKey, todayIso]);

  // 대회 날(내 대회의 날짜가 오늘): 대회 블록이 주인공, 준비 · 마무리는 흐리게 제안만 · "오늘 N분"으로 줄이지 않음.
  const myRaceId = useMyRace();
  const myRace = myRaceId ? getRace(myRaceId) : null;
  const distance = useMyRaceDistance(myRaceId);
  const raceDay = myRace && myRace.date?.slice(0, 10) === todayIso ? myRace : null;
  const raceLabel = raceDay ? distance ?? raceDay.distances[0]?.label ?? null : null;
  const km = raceKm(raceLabel);
  // 대회 날에 저장한 줄이 있으면 그 줄 그대로(준비 · 마무리는 제안만), 나머지는 오늘 할 것 한 줄.
  const stored = days && raceDay ? dayLines(days, todayIso) : [];
  const lines = stored.length > 0 ? stored : composed ? [composed] : [];
  const total = lines.reduce((sum, line) => sum + lineMinutes(line), 0);
  const fitted = days && !raceDay && composed && total !== TODAY_MIN && hasToDo(composed, done.ids) ? fitStored(days, composed, TODAY_MIN) : null;

  const save = (next: NonNullable<typeof days>) => {
    if (!writeDays(next)) toast("이 기기에 저장하지 못했어요");
  };
  /** 새 줄을 넣고 바로 진행 화면으로(제안 · 대회 줄). */
  const addAndStart = (line: BlockLine) => {
    if (!days) return;
    if (!writeDays({ ...days, lines: [...days.lines, line] })) { toast("이 기기에 저장하지 못했어요"); return; }
    window.location.assign(runHref(line.id));
  };
  const addLine = (line: BlockLine) => {
    if (days) save({ ...days, lines: [...days.lines, line] });
  };
  const fitToday = () => {
    const now = Date.now();
    if (days && fitted) save({ ...days, lines: fitted.map((line) => (line.date === todayIso ? { ...line, updatedAt: now } : line)), undo: { lines: days.lines, gone: days.gone, at: now, what: "reorder" } });
  };
  const accept = (blockId: string) => {
    if (!days) return;
    const edit = acceptSuggested(days, blockId, Date.now());
    if (edit.ok) save(edit.days);
  };
  const markDone = (blockId: string) => { if (!writeDone(toggleDone(done, blockId))) toast("이 기기에 저장하지 못했어요"); };

  const phone = usePhone();
  const day = `${weekday(todayIso)} ${+todayIso.slice(5, 7)}/${+todayIso.slice(8, 10)}`;
  return (
    <section className="ui-card td-day" aria-labelledby="td-day-title" data-race={raceDay ? true : undefined}>
      <div className="td-day-hd">
        <h2 id="td-day-title" className="ui-card-title">{raceDay ? "대회 날" : "오늘 훈련"}</h2>
        <span className="ui-meta">{day}{total > 0 && <> · <b className="num">{total}</b>분</>}</span>
        {fitted && (
          <button type="button" className="td-day-fit" onClick={fitToday}>⚡ 오늘 {TODAY_MIN}분</button>
        )}
      </div>
      {lead?.(!done.rest && (lines.some((line) => hasToDo(line, done.ids)) || (lines.length === 0 && Boolean(raceDay && km))))}
      {raceDay && <p className="td-day-race"><A href={`/races/${raceDay.id}/`}>{raceDay.name}</A>{raceLabel && <span>{raceLabel}</span>}</p>}

      {days === null ? (
        <div className="td-day-wait" role="status" aria-busy="true"><span className="sr-only">오늘 훈련 불러오는 중</span><i /><i /><i /></div>
      ) : done.rest ? (
        <div className="td-day-rest">
          <p><b>오늘은 쉬어요</b></p>
          <button type="button" className="td-day-link" onClick={() => writeDone(toggleRest(done))}>되돌리기</button>
        </div>
      ) : lines.length > 0 ? (
        lines.map((line) => <Line key={line.id} line={line} done={done.ids} many={lines.length > 1} onDone={markDone} onAccept={accept} />)
      ) : raceDay && km ? (
        <Line line={raceLine({ date: todayIso, now: 0, km, label: raceLabel ?? "" })} done={[]} many={false} preview onStart={() => { const line = raceLine({ date: todayIso, now: Date.now(), km, label: raceLabel ?? "" }); if (phone) addAndStart(line); else addLine(line); }} />
      ) : (
        <ul className="td-day-quick" aria-label="오늘 바로 넣기">
          {QUICK_PICKS.map((pick) => (
            <li key={pick}><button type="button" onClick={() => addLine(quickLine(pick, todayIso, Date.now()))}><span aria-hidden="true">＋</span>{quickTitle(pick)}</button></li>
          ))}
        </ul>
      )}

      {!done.rest && (
        <div className="td-day-foot">
          <Button variant="secondary" href="/train/">＋ 넣기</Button>
          {!raceDay && <Button variant="secondary" onClick={() => writeDone(toggleRest(done))}>오늘은 쉬기</Button>}
        </div>
      )}
    </section>
  );
}

/** 블록 줄 하나: ① ② ③ + 큰 [시작]. preview 면 아직 저장 안 한 제안 줄(시작을 누를 때 저장). */
function Line({ line, done, many, preview = false, onDone, onAccept, onStart }: { line: BlockLine; done: readonly string[]; many: boolean; preview?: boolean; onDone?: (id: string) => void; onAccept?: (id: string) => void; onStart?: () => void }) {
  // 제안 블록은 번호 없이(＋), 나머지만 ① ② ③.
  const numbers = line.blocks.reduce<number[]>((list, block) => [...list, (list.at(-1) ?? 0) + (block.suggested ? 0 : 1)], []);
  const todo = hasToDo(line, done);
  const phone = usePhone();
  return (
    <div className="td-day-line">
      {many && line.slot && <p className="td-day-slot">{SLOT_NAME[line.slot]}</p>}
      <ol className="td-day-blocks">
        {line.blocks.map((block, index) => {
          const finished = done.includes(block.id);
          return (
            <li key={block.id} data-color={BLOCK_COLOR[block.kind]} data-suggested={block.suggested || undefined} data-done={finished || undefined}>
              <span className="td-day-no" aria-hidden="true">{block.suggested ? "＋" : finished ? "✓" : numbers[index]}</span>
              <span className="td-day-t"><b>{blockLabel(block)}</b><small><span className="num">{block.min}</span>분</small></span>
              {block.suggested ? (
                !preview && onAccept && <button type="button" className="td-day-act" onClick={() => onAccept(block.id)} aria-label={`${blockLabel(block)} 넣기`}>넣기</button>
              ) : !preview && onDone && (
                <button type="button" className="td-day-act" aria-pressed={finished} onClick={() => onDone(block.id)} aria-label={`${blockLabel(block)} ${finished ? "끝냄 되돌리기" : "했어요"}`}>{finished ? "끝냄" : "했어요"}</button>
              )}
            </li>
          );
        })}
      </ol>
      {todo && (preview && onStart
        ? <Button variant="primary" size="lg" block className="td-day-go" onClick={onStart}>{phone ? "▶ 시작" : "넣기"}</Button>
        : phone && <Button variant="primary" size="lg" block className="td-day-go" href={runHref(line.id)}>▶ 시작</Button>)}
    </div>
  );
}
