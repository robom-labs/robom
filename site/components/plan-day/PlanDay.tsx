"use client";
// 내 플랜 판(⑱-3 · ⑱-4 · ⑱-16 · ⑱-18): 넣고 · 옮기고 · 순서 바꾸기. 끌어 놓기는 #188 부품 하나(DragBoard)로 서랍 · 주간 판 · 블록 줄 · 폰 미리보기가 같이 돌아요.
//   PC 1440+   : 왼쪽 서랍 · 가운데 주간 판(+ 고른 날 블록 줄) · 오른쪽 내 폰 미리보기
//   태블릿 가로 : 주간 판 + 폰 미리보기 2단, 서랍은 왼쪽에서 밀려 나옴
//   태블릿 세로 : 주간 판(위) · 고른 날 블록 줄(아래), 서랍은 아래 시트
//   폰         : 날짜 칩 줄(색 점 = 훈련 수) → 고른 날 블록 줄 → 아래 ＋(서랍 시트). 폰 웹에는 미리보기 없음.
// 저장 단추 없음: 놓을 때마다 이 기기(blocks store)에 저장. 서버 맞추기는 서버 방 몫이라 "이 기기에 저장됨"만 사실대로 보여요.
// 앱 웹뷰 안이면 오늘 줄이 바뀔 때 robom:day 를 보내요(앱 방 부탁).
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { DragBoard, type ChangeInfo } from "@/components/drag";
import { IconChevronLeft, IconChevronRight, IconClose } from "@/components/icons";
import { Modal, toast } from "@/components/ui";
import { Sheet } from "@/components/ui/ds";
import { moveById } from "@/data/moves";
import { useBackClose } from "@/lib/back-close";
import { sendDayToApp, toDayMessage } from "@/lib/blocks/bridge";
import { copyWeek, dayLines, readDays, saveDay, undoDays, weekDates, writeDays, type Days, type Edit, type EditFail } from "@/lib/blocks/store";
import type { Block, FitLevel } from "@/lib/blocks/types";
import { addDaysIso, weekSunday } from "@/lib/dates";
import { toFitLevel } from "@/lib/fit/level";
import { levelFromRecord } from "@/lib/plan-engine/levels";
import { ME_STORAGE_KEY, parseMe } from "@/lib/me-values";
import {
  acceptBlock, addBlock, applyDrag, AUTO_MODES, autoOf, boardLists, dayCount, dropProgram, firstKey, fitDay, insertSaved, parseKey, parsePrefs,
  programMoveOk, readPrefsRaw, seedWeek, setBlockMin, setBlockSets, setMoveOrder, writePrefs, type AutoMode,
} from "@/lib/plan-day";
import { clearPlan } from "@/lib/plan-store";
import { DayLine, type LineActions } from "./DayLine";
import { Drawer, moveOf, moveSides, type AddRequest } from "./Drawer";
import { dayLabel, fullName, kindColor } from "./parts";
import { PhonePreview, type SaveState } from "./PhonePreview";
import { reducedMotion, useDayPrefs, useDays, useLayout, useStoredPlan, useToday, type Layout } from "./stores";
import { SLOT_NAME, WeekBoard } from "./WeekBoard";
// plan-day.css 는 쪽(app/plan · app/train)이 불러요. 부품 둘(PlanDay · TrainPhone)이 같이 부르면 CSS 만 든 조각이 생겨 404 가 나요(tests/css-chunk).


const REFUSAL: Partial<Record<EditFail, string>> = {
  "day-full": "하루 2줄까지",
  "program-week": "플랜 훈련은 같은 주 안에서만",
  "empty-week": "지난주가 비어 있어요",
  "no-saved": "저장한 하루를 찾을 수 없어요",
  "no-block": "찾을 수 없어요",
  "no-line": "놓을 곳이 아니에요",
};

const moveInfo = (id: string) => {
  const move = moveById(id);
  return move ? { name: move.name, sides: move.dose.perSide } : undefined;
};

function useMeLevel(): FitLevel | null {
  const [raw, setRaw] = useState<string | null>(null);
  useEffect(() => {
    const read = () => { try { setRaw(window.localStorage.getItem(ME_STORAGE_KEY)); } catch { setRaw(null); } };
    read();
    window.addEventListener("robom:me", read);
    window.addEventListener("storage", read);
    window.addEventListener("robom:forget", read); // 로그아웃 뒤 같은 탭에서도 빈 값으로
    return () => { window.removeEventListener("robom:me", read); window.removeEventListener("storage", read); window.removeEventListener("robom:forget", read); };
  }, []);
  return useMemo(() => {
    const race = parseMe(raw).race;
    return race ? toFitLevel(levelFromRecord(race.km, race.sec)) : null;
  }, [raw]);
}

/** ＋ 넣기: 카드가 폰 그림 속으로 0.4초(움직임 줄이기면 없음). */
function fly(from: HTMLElement | null, to: HTMLElement | null) {
  if (!from || !to || reducedMotion() || typeof from.animate !== "function") return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const ghost = from.cloneNode(true) as HTMLElement;
  ghost.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  ghost.classList.add("pd-fly");
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  document.body.appendChild(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 3 - (a.top + a.height / 2);
  const anim = ghost.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.35)`, opacity: 0.15 }], { duration: 400, easing: "cubic-bezier(.2,.8,.2,1)" });
  const done = () => ghost.remove();
  anim.onfinish = done;
  window.setTimeout(done, 700);
}

export function PlanDay({ header }: { header: (meta: { planName: string | null; weekMin: number; onQuit: (() => void) | null }) => ReactNode }) {
  const today = useToday();
  const layout = useLayout();
  const days = useDays();
  const stored = useStoredPlan();
  const prefs = useDayPrefs();
  const meLevel = useMeLevel();
  const level: FitLevel | null = stored ? toFitLevel(stored.plan.level) : meLevel;
  const auto = autoOf(prefs, level);

  const [week, setWeek] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [save, setSave] = useState<SaveState>("idle");
  const [drawer, setDrawer] = useState(false);
  const [quitting, setQuitting] = useState(false);
  const [undo, setUndo] = useState<{ text: string; at: number } | null>(null);
  const phoneRef = useRef<HTMLDivElement>(null);

  const sunday = week ?? (today ? weekSunday(today) : "");
  const dates = useMemo(() => (sunday ? weekDates(sunday) : []), [sunday]);
  const pick = picked && dates.includes(picked) ? picked : today && dates.includes(today) ? today : dates[0] ?? "";

  // ── 저장 ──
  const write = useCallback((next: Days) => {
    const ok = writeDays(next);
    setSave(ok ? "saved" : "failed");
    if (!ok) toast("이 기기에 저장하지 못했어요");
    return ok;
  }, []);
  const apply = useCallback((result: Edit, said?: string) => {
    if (!result.ok) {
      if (result.reason !== "same") toast(REFUSAL[result.reason] ?? "할 수 없어요");
      return false;
    }
    const ok = write(result.days);
    if (ok && said) setUndo({ text: said, at: Date.now() });
    return ok;
  }, [write]);

  // 내 되돌리기 띠(끌기 밖에서 한 일: ＋ · 오늘 N분 · 블록 안 고치기 · 지난주처럼). 5초.
  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo((item) => (item === undo ? null : item)), Math.max(0, undo.at + 5000 - Date.now()));
    return () => window.clearTimeout(timer);
  }, [undo]);
  const runUndo = () => {
    const back = undoDays(readDays());
    setUndo(null);
    if (back) { write(back); toast("되돌렸어요"); }
  };

  // ── 플랜(기기 플랜 엔진) 세션을 보는 주 · 이번 주에 넣기(주마다 한 번) ──
  useEffect(() => {
    if (!today || !stored || !sunday) return;
    for (const sun of [...new Set([sunday, weekSunday(today)])]) {
      const current = parsePrefs(readPrefsRaw());
      const seeded = seedWeek(readDays(), stored, sun, current.seeded ?? null, Date.now(), auto, moveOf);
      if (!seeded) continue;
      writeDays(seeded.days);
      writePrefs({ ...current, seeded: seeded.seeded });
    }
  }, [today, stored, sunday, auto]);

  // ── 앱으로: 오늘 줄이 바뀌면 robom:day(앱 웹뷰 안에서만) ──
  const todayMsg = useMemo(() => (today ? toDayMessage(today, days.lines, moveInfo) : null), [days, today]);
  const sent = useRef<string | null>(null);
  useEffect(() => {
    if (!todayMsg?.ok || todayMsg.json === sent.current) return;
    if (sendDayToApp(todayMsg)) sent.current = todayMsg.json;
  }, [todayMsg]);

  // ── 끌어 놓기 목록 ──
  const { lists } = useMemo(() => boardLists(days, dates), [days, dates]);
  const order = useMemo(() => dates.map((date) => firstKey(days, date)), [days, dates]);
  const rule = useCallback((list: string) => ({
    max: 20,
    accepts: (item: Block, from: string) => {
      const a = parseKey(from)?.date;
      const b = parseKey(list)?.date;
      return !a || !b || programMoveOk(item, a, b);
    },
  }), []);
  const listLabel = useCallback((key: string) => {
    const parsed = parseKey(key);
    return parsed ? `${dayLabel(parsed.date)}${parsed.slot ? ` ${SLOT_NAME[parsed.slot]}` : ""}` : key;
  }, []);
  const onBoard = useCallback((_next: unknown, info: ChangeInfo<Block>) => {
    setUndo(null);
    const current = readDays();
    if (info.undo) {
      const back = undoDays(current);
      if (back) write(back);
      return;
    }
    const result = applyDrag(current, info.change, Date.now(), { auto, moveOf });
    if (!apply(result)) return;
    if (info.change.kind !== "remove") {
      const to = parseKey(info.change.to.list)?.date;
      if (to) setPicked(to);
    }
  }, [apply, auto, write]);

  // ── ＋ 넣기(고른 날 맨 앞 줄 끝) ──
  const onAdd = useCallback((req: AddRequest) => {
    if (!pick) return;
    const current = readDays();
    const key = firstKey(current, pick);
    const result = req.savedId ? insertSaved(current, req.savedId, key, undefined, Date.now()) : req.block ? addBlock(current, req.block, key, undefined, Date.now(), auto, moveOf) : null;
    if (!result) return;
    const name = req.block ? fullName(req.block) : "내 루틴";
    if (apply(result, `${dayLabel(pick)} · ${name} 넣었어요`)) fly(req.from, phoneRef.current);
  }, [apply, auto, pick]);

  const actions: LineActions = {
    open,
    setOpen,
    accept: (id) => apply(acceptBlock(readDays(), id, Date.now(), moveOf), "넣었어요"),
    setMin: (id, min) => apply(setBlockMin(readDays(), id, min, Date.now()), "시간을 바꿨어요"),
    setSets: (id, delta) => apply(setBlockSets(readDays(), id, delta, Date.now(), moveSides), "세트를 바꿨어요"),
    setOrder: (id, ids) => apply(setMoveOrder(readDays(), id, ids, Date.now())),
    fit: (lineId, min) => apply(fitDay(readDays(), lineId, min, Date.now()), `${min}분에 맞췄어요`),
    save: (lineId, name) => {
      const done = saveDay(readDays(), lineId, name, Date.now());
      if (!done.ok) { toast(REFUSAL[done.reason] ?? "저장할 블록이 없어요"); return; }
      if (write(done.days)) toast(`내 루틴에 저장: ${done.saved.name}`);
    },
  };

  const likeLastWeek = () => apply(copyWeek(readDays(), addDaysIso(sunday, -7), sunday, Date.now()), "지난주처럼 채웠어요");
  const setAuto = (mode: AutoMode) => writePrefs({ ...parsePrefs(readPrefsRaw()), auto: mode });
  const quit = () => {
    if (!stored) return;
    const cleared = clearPlan();
    const kept = write(dropProgram(readDays(), stored.id, Date.now()));
    const current = parsePrefs(readPrefsRaw());
    writePrefs({ ...current, seeded: undefined });
    setQuitting(false);
    toast(cleared && kept ? "플랜을 그만뒀어요" : "이 기기에서 지우지 못했어요");
  };

  const weekMin = dates.reduce((sum, date) => sum + dayLines(days, date).reduce((total, line) => total + line.blocks.filter((block) => !block.suggested).reduce((acc, block) => acc + block.min, 0), 0), 0);
  const head = header({ planName: stored?.plan.name ?? null, weekMin, onQuit: stored ? () => setQuitting(true) : null });

  if (!today || !layout) {
    return <>{head}<div className="pd-wait" aria-busy="true" aria-label="내 플랜 불러오는 중" /></>;
  }

  const fitLevel = level ?? 5;
  const drawerEl = (noDrag: boolean) => <Drawer level={fitLevel} mine={days.mine} onAdd={onAdd} pickedLabel={dayLabel(pick)} idBase={`pd-dr-${layout}`} noDrag={noDrag} />;
  const visible = 3;

  return (
    <>
      {head}
      <DragBoard<Block>
        lists={lists}
        onChange={onBoard}
        rule={rule}
        order={order}
        itemLabel={(block) => fullName(block)}
        listLabel={listLabel}
        className="pd"
        clone={(block, id) => { const copy = { ...structuredClone(block), id }; delete copy.program; delete copy.suggested; return copy; }}
      >
        <div className="pd-grid" data-layout={layout}>
          {layout === "pc" ? <aside className="pd-drawer" aria-label="넣을 훈련">{drawerEl(false)}</aside> : null}
          <div className="pd-center">
            <Toolbar layout={layout} dates={dates} onWeek={(n) => { setWeek(addDaysIso(sunday, n * 7)); setPicked(null); }} onLast={likeLastWeek} auto={auto} onAuto={setAuto} onDrawer={() => setDrawer(true)} drawerOpen={drawer} />
            {layout === "phone"
              ? <DateStrip days={days} dates={dates} today={today} picked={pick} onPick={setPicked} />
              : <WeekBoard days={days} dates={dates} today={today} picked={pick} visible={visible} onPick={(date, blockId) => { setPicked(date); if (blockId) setOpen(blockId); }} />}
            <DayLine days={days} date={pick} today={today} actions={actions} idBase={`pd-line-${layout}`} />
          </div>
          {layout === "pc" || layout === "wide" ? <PhonePreview ref={phoneRef} days={days} date={pick} today={today} save={save} /> : null}
        </div>
        {(layout === "wide" || layout === "tall") && drawer ? (
          <DrawerPanel side={layout === "wide" ? "left" : "bottom"} onClose={() => setDrawer(false)}>{drawerEl(false)}</DrawerPanel>
        ) : null}
        {layout === "phone" ? (
          <>
            <p className="pd-phone-sync" data-state={save} role="status">{save === "failed" ? "저장 못 했어요" : days.lines.length ? "이 기기에 저장됨" : ""}</p>
            <button type="button" className="pd-fab" onClick={() => setDrawer(true)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14" /></svg>
              넣기
            </button>
            <Sheet open={drawer} onClose={() => setDrawer(false)} title={`${dayLabel(pick)}에 넣기`} className="pd-sheet">{drawerEl(true)}</Sheet>
          </>
        ) : null}
      </DragBoard>
      <Modal open={quitting} onClose={() => setQuitting(false)} title="플랜 그만두기">
        <div className="pd-quit">
          <p className="ui-meta">{stored?.plan.name}</p>
          <div className="pd-quit-acts">
            <button type="button" className="ui-btn ui-btn--secondary" onClick={() => setQuitting(false)}>그대로 두기</button>
            <button type="button" className="ui-btn ui-btn--primary pd-quit-go" onClick={quit}>그만두기</button>
          </div>
        </div>
      </Modal>
      {undo && typeof document !== "undefined" ? createPortal(
        <div className="drag-undo pd-undo" role="status">
          <span className="drag-undo-text">{undo.text}</span>
          <button type="button" className="drag-undo-btn" onClick={runUndo}>되돌리기</button>
        </div>,
        document.body,
      ) : null}
    </>
  );
}

function Toolbar({ layout, dates, onWeek, onLast, auto, onAuto, onDrawer, drawerOpen }: { layout: Layout; dates: readonly string[]; onWeek: (n: number) => void; onLast: () => void; auto: AutoMode; onAuto: (mode: AutoMode) => void; onDrawer: () => void; drawerOpen: boolean }) {
  const from = dates[0];
  const to = dates[6];
  const range = from && to ? `${Number(from.slice(5, 7))}/${Number(from.slice(8, 10))}–${Number(to.slice(5, 7))}/${Number(to.slice(8, 10))}` : "";
  return (
    <div className="pd-bar">
      <div className="pd-weeknav" role="group" aria-label="주 넘기기">
        <button type="button" className="pd-icon" aria-label="지난주" onClick={() => onWeek(-1)}><IconChevronLeft size={20} /></button>
        <b className="num pd-range">{range}</b>
        <button type="button" className="pd-icon" aria-label="다음 주" onClick={() => onWeek(1)}><IconChevronRight size={20} /></button>
      </div>
      <button type="button" className="pd-btn" onClick={onLast}>지난주처럼</button>
      <div className="pd-auto" role="group" aria-label="달리기 앞뒤 준비 · 마무리">
        <span className="pd-auto-l">앞뒤</span>
        {AUTO_MODES.map((mode) => <button key={mode.id} type="button" className="pd-seg" aria-pressed={auto === mode.id} onClick={() => onAuto(mode.id)}>{mode.label}</button>)}
      </div>
      {layout === "wide" || layout === "tall" ? <button type="button" className="pd-btn pd-btn--drawer" aria-expanded={drawerOpen} onClick={onDrawer}>넣을 훈련</button> : null}
    </div>
  );
}

function DateStrip({ days, dates, today, picked, onPick }: { days: Days; dates: readonly string[]; today: string; picked: string; onPick: (date: string) => void }) {
  return (
    <ol className="pd-strip" aria-label="날짜">
      {dates.map((date) => {
        const lines = dayLines(days, date);
        const count = dayCount(lines);
        const kinds = lines.flatMap((line) => line.blocks.filter((block) => !block.suggested).map((block) => block.kind)).slice(0, 4);
        return (
          <li key={date}>
            <button type="button" className="pd-strip-d" aria-pressed={date === picked} data-today={date === today ? "" : undefined} aria-label={`${dayLabel(date)}${date === today ? " 오늘" : ""} · 훈련 ${count}개`} onClick={() => onPick(date)}>
              <span className="pd-strip-w">{dayLabel(date).split(" ")[0]}</span>
              <b className="num">{Number(date.slice(8, 10))}</b>
              <span className="pd-dots" aria-hidden="true">{kinds.map((kind, at) => <i key={at} data-blk={kindColor(kind)} />)}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function DrawerPanel({ side, onClose, children }: { side: "left" | "bottom"; onClose: () => void; children: ReactNode }) {
  useBackClose(true, onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <aside className="pd-panel" data-side={side} aria-label="넣을 훈련">
      <header className="pd-panel-h">
        <h2>넣을 훈련</h2>
        <button type="button" className="pd-icon" aria-label="닫기" onClick={onClose}><IconClose size={20} /></button>
      </header>
      {children}
    </aside>
  );
}
