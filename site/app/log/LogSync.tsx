"use client";
// 기록(⑱-7 판 Sync · ⑱-15 배치): 이 기기의 기록 = 수기 · 파일 · 타이머 · 앱. 겹친 타이머 + 워치는 카드 하나(⌚).
// 폰: 위 칩 줄 + 카드 목록, 자세히는 아래 시트 / 태블릿 세로: 카드 2~3열 + 시트 / 가로 · PC: 목록 60 : 자세히 40.
// 기록 5개 전에는 분석 자리에 도장 판. 못 한 날 빨간 표시 · "실패" 글은 없어요(⑱-2).
// [오늘은 쉬기]: 오늘 기록이 없을 때만. 쉬는 날도 이어 간 주에 한 것으로 쳐요(activeStreak).
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { IconChevronRight, IconDownload, IconShare, IconTrash } from "@/components/icons";
import { IconRobom, IconWatch } from "@/components/log/LogIcons";
import { levelChanged, useDeviceLog, useDevicePlan, useMyRecord } from "@/components/log/sync-store";
import { useRestDays, type RestWhere } from "@/components/log/rest-store";
import { Button, Card, EmptyState, Sheet, Skeleton, ToggleChip } from "@/components/ui/ds";
import { toast } from "@/components/ui";
import { FEEL_NAME } from "@/lib/blocks/types";
import { formatDay, todayInKorea } from "@/lib/dates";
import { clockText } from "@/lib/insights/format";
import { answerMatch } from "@/lib/records/match";
import { chooseWatchDistance, keepApart, mergeLog, type LogCard } from "@/lib/records/merge";
import { markAsked, saveRelevelMemory } from "@/lib/records/relevel";
import { putRecords, removeRun, type DeviceRun } from "@/lib/records/quick";
import { logStreak, restCard } from "@/lib/records/rest";
import { readMe, saveMe } from "@/lib/me-values";
import {
  bigTime, CHIP_LABEL, chipOf, chipsFor, filterCards, kmText, matchQuestion, mergeButtons, monthCells, monthSummary,
  cardRecordIds, paceText, planBlockOn, planDateOf, planLines, recordCard, showStampBoard, sourceOf, stampLadder, type KindChip, type RecordCard,
} from "@/lib/records/screen";
import { minutesText, saveSettings } from "@/lib/train-week/settings";
import { markDone, writePlan, type StoredPlan } from "@/lib/plan-store/store";
import { LogImport } from "./LogImport";
import { LogShare } from "./LogShare";

const WIDE = "(min-width: 1024px)";
const SOURCE_NAME = { manual: "손으로 적음", timer: "로봄 타이머", watch: "워치", file: "파일", merged: "타이머 + 워치" } as const;
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const noSubscribe = () => () => {};

export function LogSync() {
  const runs = useDeviceLog();
  const plan = useDevicePlan();
  const my = useMyRecord();
  const rest = useRestDays();
  const [chip, setChip] = useState<KindChip>("all");
  const [picked, setPicked] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [importing, setImporting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [undo, setUndo] = useState<DeviceRun[] | null>(null);
  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo(null), 5000);
    return () => window.clearTimeout(timer);
  }, [undo]);
  const today = useSyncExternalStore(noSubscribe, todayInKorea, () => null);

  const cards = useMemo(() => (runs ? mergeLog(runs) : []), [runs]);
  const shown = useMemo(() => filterCards(cards, chip), [cards, chip]);
  const chips = useMemo(() => chipsFor(cards.map((card) => card.run)), [cards]);
  const selected = shown.find((card) => card.run.id === picked) ?? shown[0] ?? null;

  if (!runs || plan === undefined || !my || !today) {
    return (
      <div className="lgs">
        <header className="lgs-head"><h1>기록</h1></header>
        <Skeleton lines={4} height={240} label="기록 읽는 중" />
      </div>
    );
  }

  const restDays = rest.dates ?? [];
  const streakWeeks = logStreak(runs, restDays, today).weeks;
  const block = planBlockOn(plan, today);
  const ask = matchQuestion(runs, planLines(plan, today));
  const mine = recordCard(runs, today, my.view, my.memory);
  const empty = cards.length === 0;

  const open = (card: LogCard) => {
    setPicked(card.run.id);
    if (!window.matchMedia(WIDE).matches) setSheet(true);
  };
  const share = () => {
    setSheet(false);
    setSharing(true);
  };
  /** [지우기]: 기기 기록에서 바로 빼고 5초 동안 [되돌리기]. 묶인 카드는 타이머 · 워치 둘 다. */
  const remove = (card: LogCard) => {
    const ids = new Set(cardRecordIds(card));
    const gone = runs.filter((run) => ids.has(run.id));
    for (const id of ids) removeRun(id);
    setSheet(false);
    setPicked(null);
    setUndo(gone);
  };
  const restore = () => {
    if (undo) putRecords(undo);
    setUndo(null);
  };

  return (
    <div className="lgs" data-empty={empty || undefined}>
      <header className="lgs-head">
        <h1>기록</h1>
        {!empty && (
          <div className="lgs-head-act">
            <Button variant="secondary" icon={<IconDownload size={18} />} onClick={() => setImporting(true)}>불러오기</Button>
            <Button variant="primary" href="/log/new/">+ 기록</Button>
          </div>
        )}
      </header>

      {block && <PlanDone title={block.title} min={block.min} />}
      {ask && <MatchAsk ask={ask} plan={plan} />}
      {rest.dates && <RestToday key={today} today={today} state={restCard(runs, restDays, today)} onRest={rest.rest} onUndo={rest.unrest} />}

      {empty ? (
        <Card className="lgs-empty">
          <EmptyState
            title="아직 기록이 없어요"
            text="걷기 · 달리기 · 근력"
            action={(
              <div className="lgs-empty-act">
                <Button variant="primary" size="lg" href="/log/new/">+ 기록</Button>
                <Button variant="secondary" size="lg" icon={<IconDownload size={18} />} onClick={() => setImporting(true)}>파일 불러오기</Button>
                <Button variant="secondary" size="lg" icon={<IconRobom size={18} />} href="/get/runningbom/">앱으로 달리기</Button>
              </div>
            )}
          />
        </Card>
      ) : (
        <>
          <div className="lgs-chips" role="group" aria-label="종류">
            {chips.map((item) => (
              <ToggleChip key={item.key} className="lgs-chip" pressed={chip === item.key} onChange={() => setChip(item.key)}>
                {item.label}<span className="lgs-chip-n">{item.count}</span>
              </ToggleChip>
            ))}
          </div>
          <div className="lgs-body">
            <ul className="lgs-list" aria-label="기록 목록">
              {shown.map((card) => (
                <li key={card.run.id}>
                  <RunCard card={card} on={selected?.run.id === card.run.id} onOpen={() => open(card)} />
                </li>
              ))}
            </ul>
            <aside className="lgs-side" aria-label="고른 기록">
              {selected && <Detail card={selected} onShare={share} onRemove={() => remove(selected)} />}
            </aside>
          </div>
        </>
      )}

      {mine.result.count > 0 && <RecordBox card={mine} today={today} />}

      <section className="lgs-ana" aria-labelledby="lgs-ana-title">
        {showStampBoard(runs.length) ? <StampBoard runs={runs} /> : <MonthBox runs={runs} today={today} weeks={streakWeeks} />}
      </section>

      <LogImport open={importing} onClose={() => setImporting(false)} />
      <Sheet open={sheet && !!selected} onClose={() => setSheet(false)} title={selected ? `${CHIP_LABEL[chipOf(selected.run)]} · ${formatDay(selected.run.date)}` : "기록"} className="lgs-sheet">
        {selected && <Detail card={selected} inSheet onShare={share} onRemove={() => remove(selected)} />}
      </Sheet>
      {selected && sharing && <LogShare key={selected.run.id} run={selected.run} kind={CHIP_LABEL[chipOf(selected.run)]} open={sharing} onClose={() => setSharing(false)} />}
      {undo && (
        <div className="lgs-undo" role="status">
          <span>지웠어요</span>
          <Button variant="text" onClick={restore}>되돌리기</Button>
        </div>
      )}
    </div>
  );
}

function PlanDone({ title, min }: { title: string; min: number }) {
  return (
    <Card as="section" className="lgs-plan" aria-labelledby="lgs-plan-title">
      <div className="lgs-plan-tx">
        <h2 id="lgs-plan-title">오늘 훈련</h2>
        <p><b>{title}</b><span>{min}분</span></p>
      </div>
      <Button variant="secondary" href="/log/new/?from=plan">했어요</Button>
    </Card>
  );
}

/** [오늘은 쉬기] → "오늘은 쉬는 날이에요" + 5초 [되돌리기]. 서버 · 기기 어디에도 못 적으면 됐다고 하지 않아요. */
function RestToday({ today, state, onRest, onUndo }: {
  today: string;
  state: ReturnType<typeof restCard>;
  onRest: (date: string) => Promise<RestWhere | null>;
  onUndo: (date: string, where: RestWhere) => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  const [undo, setUndo] = useState<RestWhere | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo(null), 5000);
    return () => window.clearTimeout(timer);
  }, [undo]);
  if (state === "hidden") return null;
  const take = async () => {
    setBusy(true);
    setNote(null);
    const where = await onRest(today);
    setBusy(false);
    if (where) setUndo(where);
    else setNote("지금은 쉬기를 적지 못했어요. 잠시 뒤 다시 눌러 주세요.");
  };
  const back = async () => {
    if (!undo) return;
    setBusy(true);
    const ok = await onUndo(today, undo);
    setBusy(false);
    setUndo(null);
    if (!ok) setNote("되돌리지 못했어요. 잠시 뒤 다시 해 주세요.");
  };
  return (
    <Card as="section" className="lgs-rest" aria-labelledby="lgs-rest-title">
      {state === "resting" ? (
        <div className="lgs-rest-row">
          <h2 id="lgs-rest-title">오늘은 쉬는 날이에요</h2>
          {undo && <Button variant="secondary" busy={busy} onClick={back}>되돌리기</Button>}
        </div>
      ) : (
        <div className="lgs-rest-row">
          <div className="lgs-rest-tx">
            <h2 id="lgs-rest-title">오늘 쉬어도 괜찮아요</h2>
            <p>쉬는 날도 이어 가기에 들어가요</p>
          </div>
          <Button variant="secondary" busy={busy} onClick={take}>오늘은 쉬기</Button>
        </div>
      )}
      {note && <p className="lgs-rest-note" role="status">{note}</p>}
    </Card>
  );
}

function MatchAsk({ ask, plan }: { ask: NonNullable<ReturnType<typeof matchQuestion>>; plan: StoredPlan | null }) {
  const [busy, setBusy] = useState(false);
  const answer = (yes: boolean) => {
    setBusy(true);
    answerMatch(ask.run.id, yes ? ask.candidate.block.id : null);
    const date = planDateOf(ask.candidate.block.id);
    if (yes && plan && date) writePlan(markDone(plan, date, ask.run.id));
    setBusy(false);
  };
  return (
    <Card as="section" className="lgs-ask" aria-labelledby="lgs-ask-title">
      <h2 id="lgs-ask-title">이 훈련 했어요?</h2>
      <p className="lgs-ask-what"><b>{ask.candidate.block.title}</b><span>{formatDay(ask.run.date)} · {ask.candidate.block.min}분</span></p>
      <div className="lgs-two">
        <Button variant="secondary" busy={busy} onClick={() => answer(false)}>아니요</Button>
        <Button variant="secondary" busy={busy} onClick={() => answer(true)}>네, 했어요</Button>
      </div>
    </Card>
  );
}

function SourceIcon({ card }: { card: LogCard }) {
  const source = sourceOf(card);
  // 숨은 글(sr-only) 대신 aria-label: 숨은 글 네모가 날짜 글자와 겹친다고 잡혀서요.
  if (source === "merged" || source === "watch") return <span className="lgs-src" role="img" aria-label={SOURCE_NAME[source]} title={SOURCE_NAME[source]}><IconWatch size={16} /></span>;
  return null;
}

function RunCard({ card, on, onOpen }: { card: LogCard; on: boolean; onOpen: () => void }) {
  const run = card.run;
  const chip = chipOf(run);
  const pace = paceText(run);
  return (
    <button type="button" className="lgs-card" data-kind={chip} aria-pressed={on} onClick={onOpen}>
      <span className="lgs-card-top">
        <span className="lgs-dot" aria-hidden="true" />
        <span className="lgs-card-kind">{CHIP_LABEL[chip]}</span>
        <SourceIcon card={card} />
        <span className="lgs-card-day">{formatDay(run.date)}</span>
      </span>
      <span className="lgs-card-big">{bigTime(run.sec)}</span>
      <span className="lgs-card-sub">
        {run.km > 0 && <span>{kmText(run.km)}km</span>}
        {pace && <span>{pace}/km</span>}
        {run.strength && <span>{run.strength.moves}동작 · {run.strength.sets}세트</span>}
      </span>
      <IconChevronRight size={18} className="lgs-card-go" aria-hidden="true" />
    </button>
  );
}

function Detail({ card, inSheet = false, onShare, onRemove }: { card: LogCard; inSheet?: boolean; onShare: () => void; onRemove: () => void }) {
  const run = card.run;
  const chip = chipOf(run);
  const buttons = mergeButtons(card);
  const pace = paceText(run);
  const stats: [string, string][] = [];
  if (run.km > 0) stats.push(["거리", `${kmText(run.km)}km`]);
  if (pace) stats.push(["페이스", `${pace}/km`]);
  if (run.laps) stats.push(["바퀴", `${run.laps}바퀴`]);
  if (run.hrAvg) stats.push(["심박", `${run.hrAvg}`]);
  if (run.cadence) stats.push(["발걸음", `${run.cadence}`]);
  if (typeof run.elevGainM === "number" && run.elevGainM > 0) stats.push(["고도", `+${Math.round(run.elevGainM)}m`]);
  if (run.strength) stats.push(["동작", `${run.strength.moves}개 · ${run.strength.sets}세트`]);
  if (run.feeling) stats.push(["느낌", FEEL_NAME[run.feeling]]);
  return (
    <div className="lgs-detail" data-kind={chip}>
      {!inSheet && (
        <header className="lgs-detail-head">
          <h2>{CHIP_LABEL[chip]}</h2>
          <span>{formatDay(run.date)}</span>
        </header>
      )}
      <p className="lgs-detail-big">{bigTime(run.sec)}</p>
      {stats.length > 0 && (
        <dl className="lgs-stats">
          {stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      )}
      <ul className="lgs-from" aria-label="어디서 온 값">
        {card.merged && card.timer && card.watch ? (
          <>
            <li><IconRobom size={18} /><span>로봄 타이머</span><b>{card.timer.km > 0 ? `${kmText(card.timer.km)}km` : bigTime(card.timer.sec)}</b></li>
            <li><IconWatch size={18} /><span>{card.watch.origin === "file" || ["gpx", "tcx", "fit"].includes(card.watch.from) ? "파일" : "워치"}</span><b>{card.watch.km > 0 ? `${kmText(card.watch.km)}km` : bigTime(card.watch.sec)}</b></li>
          </>
        ) : (
          <li>{sourceOf(card) === "watch" ? <IconWatch size={18} /> : <IconRobom size={18} />}<span>{SOURCE_NAME[sourceOf(card)]}</span></li>
        )}
      </ul>
      {(buttons.watch !== "hidden" || buttons.apart) && (
        <div className="lgs-two">
          {buttons.watch === "offer" && <Button variant="secondary" onClick={() => chooseWatchDistance(card.run.id, true)}>워치 거리로</Button>}
          {buttons.watch === "on" && <Button variant="secondary" onClick={() => chooseWatchDistance(card.run.id, false)}>타이머 거리로</Button>}
          {buttons.apart && card.timer && card.watch && <Button variant="secondary" onClick={() => keepApart(card.timer!.id, card.watch!.id)}>따로 두기</Button>}
        </div>
      )}
      <div className="lgs-two lgs-acts">
        <Button variant="secondary" icon={<IconShare size={18} />} onClick={onShare}>공유 카드</Button>
        <Button variant="text" icon={<IconTrash size={18} />} onClick={onRemove}>지우기</Button>
      </div>
    </div>
  );
}

function RecordBox({ card, today }: { card: RecordCard; today: string }) {
  const { result, view, offer } = card;
  const answer = (yes: boolean) => {
    if (!offer) return;
    if (yes && !(saveMe({ ...readMe(), race: offer.race }) && saveSettings({ set: true }))) toast("저장하지 못했어요. 저장 공간을 확인해 주세요");
    saveRelevelMemory(markAsked(offer, today, yes ? "yes" : "no"));
    levelChanged();
  };
  const first = view.fresh
    ? { name: "가장 오래", value: result.nonstopMin ? minutesText(result.nonstopMin) : "–" }
    : { name: view.mode === "min" ? "쉬지 않고" : view.distName, value: view.nowText };
  return (
    <Card as="section" className="lgs-level" aria-labelledby="lgs-level-title">
      <header className="lgs-level-head">
        <h2 id="lgs-level-title">내 기록</h2>
        <span className="lgs-level-when">최근 6주</span>
      </header>
      <dl className="lgs-stats lgs-stats--3">
        <div><dt>{first.name}</dt><dd>{first.value}</dd></div>
        <div><dt>편한 페이스</dt><dd>{result.easyPace ? `${clockText(result.easyPace)}/km` : "–"}</dd></div>
        <div><dt>주간 거리</dt><dd>{result.weeklyKm}km</dd></div>
      </dl>
      {offer && (
        <div className="lgs-level-ask">
          <p>{offer.text}</p>
          <div className="lgs-two">
            <Button variant="secondary" onClick={() => answer(false)}>지금 그대로</Button>
            <Button variant="secondary" onClick={() => answer(true)}>{view.fresh ? "정할게요" : "바꿀게요"}</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function StampBoard({ runs }: { runs: Parameters<typeof stampLadder>[0] }) {
  const stamps = stampLadder(runs);
  return (
    <Card className="lgs-stamps">
      <h2 id="lgs-ana-title">도장</h2>
      <ol className="lgs-stamp-row">
        {stamps.map((stamp) => (
          <li key={stamp.key} className="lgs-stamp" data-got={stamp.got || undefined}>
            <span className="lgs-stamp-mark" aria-hidden="true">{stamp.got ? "✓" : ""}</span>
            <span className="lgs-stamp-label">{stamp.label}</span>
            <span className="sr-only">{stamp.got ? "받음" : "아직"}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function MonthBox({ runs, today, weeks }: { runs: Parameters<typeof monthCells>[0] & Parameters<typeof monthSummary>[0]; today: string; weeks: number }) {
  const key = today.slice(0, 7);
  const cells = monthCells(runs, key);
  const sum = monthSummary(runs, key);
  return (
    <Card className="lgs-month">
      <h2 id="lgs-ana-title">{Number(key.slice(5))}월</h2>
      <dl className="lgs-stats lgs-stats--3">
        <div><dt>움직인 날</dt><dd>{sum.days}일</dd></div>
        <div><dt>시간</dt><dd>{bigTime(sum.sec)}</dd></div>
        <div><dt>이어 간 주</dt><dd>{weeks}주</dd></div>
      </dl>
      <table className="lgs-cal">
        <caption className="sr-only">{Number(key.slice(5))}월 움직인 날</caption>
        <thead><tr>{WEEK.map((day) => <th key={day} scope="col">{day}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: Math.ceil(cells.length / 7) }, (_, row) => (
            <tr key={row}>
              {Array.from({ length: 7 }, (_, col) => {
                const cell = cells[row * 7 + col];
                // 움직인 날은 동그라미 하나가 "7일 달리기" 한 마디(role=img + aria-label). 숨은 글(sr-only)을 따로 두면
                // 숫자 가운데 맞춤이 흔들리고, 옆 칸 숨은 글끼리 자리가 겹쳐요.
                return <td key={col}>{cell && <span className="lgs-cal-day" data-kind={cell.chip ?? undefined} data-today={cell.date === today || undefined} {...(cell.chip ? { role: "img", "aria-label": `${cell.day}일 ${CHIP_LABEL[cell.chip]}` } : {})}>{cell.day}</span>}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

