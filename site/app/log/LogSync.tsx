"use client";
// 기록(⑱-7 판 Sync · ⑱-15 배치): 이 기기의 기록 = 수기 · 파일 · 타이머 · 앱. 겹친 타이머 + 워치는 카드 하나(⌚).
// 폰: 위 칩 줄 + 카드 목록, 자세히는 아래 시트 / 태블릿 세로: 카드 2~3열 + 시트 / 가로 · PC: 목록 60 : 자세히 40.
// 기록 5개 전에는 분석 자리에 도장 판. 못 한 날 빨간 표시 · "실패" 글은 없어요(⑱-2).
// [오늘은 쉬기]: 오늘 기록이 없을 때만. 쉬는 날도 이어 간 주에 한 것으로 쳐요(activeStreak).
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { IconDownload, IconShare, IconTrash } from "@/components/icons";
import { IconRobom, IconWatch } from "@/components/log/LogIcons";
import { levelChanged, useDeviceLog, useDevicePlan, useMyRecord } from "@/components/log/sync-store";
import { useRestDays, type RestWhere } from "@/components/log/rest-store";
import { Button, Card, EmptyState, Sheet, Skeleton } from "@/components/ui/ds";
import { toast } from "@/components/ui";
import { FEEL_NAME } from "@/lib/blocks/types";
import { formatDay, todayInKorea } from "@/lib/dates";
import { clockText } from "@/lib/insights/format";
import { answerMatch } from "@/lib/records/match";
import { chooseWatchDistance, keepApart, mergeLog, type LogCard } from "@/lib/records/merge";
import { markAsked, saveRelevelMemory } from "@/lib/records/relevel";
import { putRecords, removeRun, type DeviceRun } from "@/lib/records/quick";
import { restCard } from "@/lib/records/rest";
import { readMe, saveMe } from "@/lib/me-values";
import {
  bigTime, CHIP_LABEL, chipOf, filterCards, kmText, matchQuestion, mergeButtons,
  cardRecordIds, paceText, planBlockOn, planDateOf, planLines, recordCard, showStampBoard, sourceOf, stampLadder, type KindChip, type RecordCard,
} from "@/lib/records/screen";
import { minutesText, saveSettings } from "@/lib/train-week/settings";
import { markDone, writePlan, type StoredPlan } from "@/lib/plan-store/store";
import { LogImport } from "./LogImport";
import { LogShare } from "./LogShare";
import { YearPoster } from "./YearPoster";
import { LogMonth, LogSeg } from "./LogV3";

const WIDE = "(min-width: 1024px)";
const SOURCE_NAME = { manual: "손으로 적음", timer: "로봄 타이머", watch: "워치", file: "파일", merged: "타이머 + 워치" } as const;
const noSubscribe = () => () => {};

export function LogSync() {
  const runs = useDeviceLog();
  const plan = useDevicePlan();
  const my = useMyRecord();
  const rest = useRestDays();
  const chip: KindChip = "all";
  const [picked, setPicked] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  const [importing, setImporting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [undo, setUndo] = useState<DeviceRun[] | null>(null);
  // 시안 2판: [달린 날 | 최고 기록].
  const [view, setView] = useState<"days" | "best">("days");
  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo(null), 5000);
    return () => window.clearTimeout(timer);
  }, [undo]);
  const today = useSyncExternalStore(noSubscribe, todayInKorea, () => null);

  const cards = useMemo(() => (runs ? mergeLog(runs) : []), [runs]);
  const shown = useMemo(() => filterCards(cards, chip), [cards, chip]);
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
          <LogSeg on={view} onChange={setView} />
          <div className="lgs-body" hidden={view !== "days"}>
            <LogMonth cards={cards} today={today} onOpen={open} />
            <aside className="lgs-side" aria-label="고른 기록">
              {selected && <Detail card={selected} onShare={share} onRemove={() => remove(selected)} />}
            </aside>
          </div>
        </>
      )}

      {(empty || view === "best") && mine.result.count > 0 && <RecordBox card={mine} today={today} />}
      {!empty && view === "best" && mine.result.count === 0 && <p className="l3-none">달리기 기록이 쌓이면 최고 기록이 보여요</p>}
      {!empty && view === "best" && <YearPoster runs={runs} today={today} />}

      {showStampBoard(runs.length) && (
        <section className="lgs-ana" aria-labelledby="lgs-ana-title">
          <StampBoard runs={runs} />
        </section>
      )}

      <LogImport open={importing} onClose={() => setImporting(false)} />
      <Sheet open={sheet && !!selected} onClose={() => setSheet(false)} title={selected ? formatDay(selected.run.date) : "기록"} className="lgs-sheet">
        {selected && <Detail card={selected} inSheet onShare={share} onRemove={() => remove(selected)} />}
      </Sheet>
      {selected && sharing && <LogShare key={selected.run.id} run={selected.run} kind={CHIP_LABEL[chipOf(selected.run)]} open={sharing} onClose={() => setSharing(false)} />}
      {undo && (
        <div className="lgs-undo t3p-toast" role="status">
          <span>기록을 지웠어요</span>
          <button type="button" onClick={restore}>되돌리기</button>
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



function Detail({ card, inSheet = false, onShare, onRemove }: { card: LogCard; inSheet?: boolean; onShare: () => void; onRemove: () => void }) {
  const run = card.run;
  const chip = chipOf(run);
  const buttons = mergeButtons(card);
  const pace = paceText(run);
  const stats: [string, string][] = [];
  // 시안 2판 LogA: 거리가 있으면 큰 숫자 = km, 옆에 시간 · 페이스.
  if (run.km > 0) stats.push(["시간", bigTime(run.sec)]);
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
      <p className="l3-kind" data-kind={chip}><i aria-hidden="true" />{CHIP_LABEL[chip]}</p>
      {run.km > 0 ? <p className="l3-big"><b className="num">{run.km.toFixed(1)}</b><span>km</span></p> : <p className="lgs-detail-big">{bigTime(run.sec)}</p>}
      {stats.length > 0 && (
        <dl className="lgs-stats">
          {stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      )}
      {run.splits && run.splits.length > 1 && (() => {
        const fast = Math.min(...run.splits.map((split) => split.sec));
        return (
          <>
            <h3 className="l3-lab">km마다</h3>
            <ol className="l3-splits">
              {run.splits.map((split, index) => <li key={index} data-fast={split.sec === fast || undefined}><small>{index + 1}</small>{`${Math.floor(split.sec / 60)}:${String(Math.round(split.sec % 60)).padStart(2, "0")}`}</li>)}
            </ol>
          </>
        );
      })()}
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


