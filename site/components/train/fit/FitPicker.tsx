"use client";
// 훈련 › 러닝 · 걷기 고르기(⑱-1 판 Fit · ⑱-15 ㄹ "훈련 고르기"). 수준은 페이스만, 고르는 것은 종류 × 오늘 쓸 시간.
//   위: 수준 칩(위 왼쪽) · 달리기 | 걷기 · [오늘 N분] → 걷기 빠르기 3 / 걷뛰 비율 칩 · km/h
//   폰: 시간 칩 한 줄(가로 밀기) → 종류 카드(세로) → [오늘 N분] 하단바 위 고정 · 자세히는 아래 시트
//   태블릿 세로: 표(첫 칸 붙잡고 가로 밀기) · 자세히는 아래 시트 / 태블릿 가로(1024~1439): 표 + 오른쪽 자세히(60:40)
//   PC 1440~1679: 표가 본문을 다 쓰고, 칸을 누르면 자세히가 오른쪽 서랍(304)으로 떠요. 서랍이 열리면 표는 서랍 폭만큼 비켜요.
//   넓은 PC 1680~: 표가 본문을 다 쓰고, 자세히는 훈련 화면 곁칸(304) 위쪽에 늘 보여요(TrainScreen 이 준 자리에 createPortal · 아래는 내 폰 미리보기).
//   첫걸음 ~ 입문은 쉬운 화면이 기본(EasyView). 넣기는 lib/blocks/store 로 그날 블록 줄에 저장(기기 먼저).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Modal, buttonClass, toast } from "@/components/ui";
import { useMemberView } from "@/components/auth/member";
import { useBackClose } from "@/lib/back-close";
import { IconChevronDown, IconClose } from "@/components/icons";
import { dayLines, readDays, writeDays, type Days, type Edit } from "@/lib/blocks/store";
import { BLOCK_COLOR, RUN_KIND_NAME, TIME_CELLS, WALK_KIND_NAME, WALK_SPEED_NAME, easyScreenDefault, isFirstStep, type Block, type BlockWorkout, type FitLevel, type WalkKind } from "@/lib/blocks/types";
import {
  WALKRUN_RATIOS, WALK_SPEEDS, addStrengthToDay, addWorkoutToDay, buildGrid, customMin, dayChoices, defaultRatio, fitTitle, gridCell, levelChip, nameLines, pacesFor, resolveLevel, tableLabel, usualMinutes,
  type FitKind, type FitMode, type GridCell,
} from "@/lib/fit";
import { saveMe, type MeValues } from "@/lib/me-values";
import { saveDisplayPrefs, useDisplayPrefs } from "@/lib/prefs/display";
import { useToday } from "@/lib/use-today";
import { newMainId, stillIn } from "../phone/phone-list";
import { useTrainPhone } from "../phone/TrainPhone";
import { TrackArt } from "../TrackArt";
import { EasyView } from "./EasyView";
import { FamousRow } from "./FamousRow";
import { FitDetail } from "./FitDetail";
import { useDays, useFitView, useLogRuns, useMe, useWide } from "./hooks";
import { LevelSheet } from "./LevelSheet";
import { QuickSheet, type QuickAdd } from "./QuickSheet";
import { SETTLE_MS, SETTLE_START, settleStep, tableSwipe } from "./table-end";
import "./fit.css";

/** 고른 것. stamp = 고른 때의 수준 · 달리기/걷기(바뀌면 버림). */
type Sel = ({ at: "cell"; mode: FitMode; kind: FitKind; min: number } | { at: "block"; key: string; block: Block }) & { stamp?: string };
type Time = number | "custom";
const CUSTOM_START = 45;
/** 넣은 때(누른 순간에만 부름). */
const clock = () => Date.now();
const DAY_NAME = ["오늘", "내일", "모레"];
const HEADING = { side: "fp-detail-title", sheet: "fp-sheet-title", drawer: "fp-drawer-title", col: "fp-col-title" } as const;
/** 1440~1679: 자세히는 서랍(fit.css 와 같은 경계). */
const DRAWER_QUERY = "(min-width: 1440px) and (max-width: 1679px)";

const kindName = (mode: FitMode, kind: FitKind) => (mode === "walk" ? WALK_KIND_NAME[kind as WalkKind] : RUN_KIND_NAME[kind as keyof typeof RUN_KIND_NAME]);
const cellKey = (mode: FitMode, kind: FitKind, min: number) => `${mode}:${kind}:${min}`;
const blockOf = (workout: BlockWorkout, title = fitTitle(workout)): Block => ({ id: "", kind: workout.mode === "walk" ? "walk" : "run", title, min: workout.min, workout });

export function FitPicker() {
  const me = useMe();
  const days = useDays();
  const runs = useLogRuns();
  const today = useToday();
  const prefs = useDisplayPrefs();
  const guest = useMemberView().status !== "member";
  const [view, setView] = useFitView();
  const wide = useWide("(min-width: 1024px)");
  const phone = useTrainPhone();
  const band = useWide(DRAWER_QUERY);
  /** 늘 보이는 오른쪽 자세히(1024~1439 옆 칸 · 1680~ 곁칸). */
  const side = wide && !band;
  /** 1680~ 곁칸의 자세히 자리(있으면 자세히는 거기에만). */
  const slot = phone.slot;

  const mine = resolveLevel(me);
  const level: FitLevel = view.browse ?? mine ?? 5;
  const paces = useMemo(() => pacesFor(level, me), [level, me]);
  const usual = useMemo(() => usualMinutes(runs, today), [runs, today]);
  const mode = view.mode;
  const speed = view.speed;
  const ratio = view.ratio ?? defaultRatio(level, "walkrun");
  const speedUnit = prefs.pace === "speed";
  const mile = prefs.unit === "mile";
  const easy = view.screen === "easy" || (view.screen == null && view.browse == null && mine != null && easyScreenDefault(mine));

  const [time, setTime] = useState<Time | null>(null);
  const [custom, setCustom] = useState(CUSTOM_START);
  const [picked, setPicked] = useState<Sel | null>(null);
  const [sheet, setSheet] = useState<"detail" | "level" | "quick" | null>(null);
  // 넣은 것(id): 폰 그림 · 플랜에서 빼면 카드가 다시 [+ 넣기]로 돌아와요.
  const [added, setAdded] = useState<{ key: string; date: string; id: string | null } | null>(null);
  const [drawer, setDrawer] = useState(false);
  /** 서랍을 연 칸(닫으면 초점이 돌아갈 곳). */
  const opener = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const shownTime: Time = time ?? usual;
  const shownMin = shownTime === "custom" ? custom : shownTime;

  // 오늘 플랜 종류(★): 오늘 블록 줄의 첫 달리기 · 걷기 → 손님 미리 보기(예시 러너의 오늘 롱런).
  const todayLines = dayLines(days, today);
  const todayBlocks = todayLines.flatMap((line) => line.blocks);
  const planKind: FitKind | null = todayBlocks.find((block) => block.workout && !block.suggested)?.workout?.kind ?? (guest ? "lsd" : null);

  const input = { level, mode, speed, paces, ratio, planKind };
  const stamp = `${level}:${mode}`;
  const sel = picked && picked.stamp === stamp ? picked : null;
  const setSel = (next: Sel | null) => { setPicked(next && { ...next, stamp }); if (!next) setDrawer(false); };
  const grid = buildGrid({ ...input, mins: [...TIME_CELLS, custom] });
  const cols = [...TIME_CELLS, custom];
  const colIndex = (t: Time) => (t === "custom" ? cols.length - 1 : cols.indexOf(t));
  const hasWalkrun = mode === "run" && grid.some((row) => row.kind === "walkrun" || row.kind === "walkrunLong");

  // 고른 것(없으면 ★ 줄 또는 첫 줄 · 평소 시간).
  const fallback: Sel | null = grid.length ? { at: "cell", mode: (grid.find((row) => row.star) ?? grid[0]).mode, kind: (grid.find((row) => row.star) ?? grid[0]).kind, min: shownMin } : null;
  const current = sel ?? fallback;
  const detail = (() => {
    if (!current) return null;
    if (current.at === "block") return current.block.workout ? { key: current.key, workout: current.block.workout, title: current.block.title, star: false, block: current.block } : null;
    const cell = gridCell(input, { mode: current.mode, kind: current.kind }, current.min);
    const at = cell.ok ? cell : gridCell(input, { mode: current.mode, kind: current.kind }, cell.near);
    if (!at.workout) return null;
    return { key: cellKey(current.mode, current.kind, at.min), workout: at.workout, title: fitTitle(at.workout), star: planKind === current.kind, block: blockOf(at.workout) };
  })();

  // 서랍(1440~1679): 칸을 누르면 열림 · 다른 칸을 누르면 내용만 바뀜 · ✕ · Esc · 뒤로 로 닫힘(초점은 연 칸으로).
  const drawerShown = band && drawer && !easy && sel != null && detail != null;
  const closeDrawer = useCallback(() => {
    setDrawer(false);
    if (opener.current?.isConnected) opener.current.focus();
  }, []);
  useBackClose(drawerShown, closeDrawer);
  useEffect(() => {
    if (!drawerShown) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (event.target instanceof Element && event.target.closest("dialog")) return; // 다른 창(시트)의 Esc
      closeDrawer();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerShown, closeDrawer]);
  const showDetail = (from: HTMLElement) => {
    if (!wide) setSheet("detail");
    else if (band) { opener.current = from; setDrawer(true); }
  };

  const pickCell = (row: { mode: FitMode; kind: FitKind }, cell: GridCell, column: Time, from: HTMLElement) => {
    if (!cell.ok) {
      // 범위 밖: 가장 가까운 시간으로.
      const near = cell.near;
      if ((TIME_CELLS as readonly number[]).includes(near)) setTime(near);
      else { setCustom(near); setTime("custom"); }
      setSel({ at: "cell", mode: row.mode, kind: row.kind, min: near });
    } else {
      setTime(column);
      setSel({ at: "cell", mode: row.mode, kind: row.kind, min: cell.min });
    }
    showDetail(from);
  };

  const save = (before: Days, edit: Edit, key: string, date: string, title: string, from: Element | null = null) => {
    if (!edit.ok) { toast(edit.reason === "day-full" ? "그날은 운동이 2개로 꽉 찼어요" : "넣지 못했어요"); return false; }
    if (!writeDays(edit.days)) { phone.failed(); toast("이 브라우저에 저장이 막혀 있어요"); return false; }
    setAdded({ key, date, id: newMainId(before, edit.days) });
    phone.landed(from, date);
    toast(`${title} · ${DAY_NAME[dayChoices(today).indexOf(date)] ?? date}에 넣었어요`);
    return true;
  };
  const addBlock = (block: Block, key: string, date: string, from?: Element | null) => {
    const before = readDays();
    return save(before, addWorkoutToDay(before, block, date, clock()), key, date, block.title, from);
  };
  const addQuick = ({ option, strength }: QuickAdd) => {
    const before = readDays();
    let edit = addWorkoutToDay(before, option.workout, today, clock());
    if (edit.ok && strength) {
      const more = addStrengthToDay(edit.days, today, clock());
      if (more.ok) edit = { ok: true, days: { ...more.days, undo: edit.days.undo } };
    }
    if (save(before, edit, cellKey(option.mode, option.kind, option.min), today, fitTitle(option.workout))) setSheet(null);
  };
  const saveLevel = (next: MeValues) => {
    saveMe(next);
    setView({ browse: null, screen: null });
    setSheet(null);
  };

  const chip = levelChip(level, me);
  const detailNode = (where: keyof typeof HEADING) => detail && (
    <FitDetail
      key={detail.key}
      workout={detail.workout}
      title={detail.title}
      star={detail.star}
      paces={paces}
      breath={isFirstStep(level)}
      speedUnit={speedUnit}
      mile={mile}
      days={dayChoices(today)}
      addedOn={added?.key === detail.key && stillIn(days, added.id) ? added.date : null}
      onAdd={(date, from) => addBlock(detail.block, detail.key, date, from)}
      headingId={HEADING[where]}
      hideTitle={where !== "side"}
    />
  );

  const todayButton = (variant: "primary" | "secondary") => (
    <button type="button" className={buttonClass({ variant, className: "fp-today" })} onClick={() => setSheet("quick")}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M13 2 4 14h7l-1 8 9-12h-7z" /></svg>
      오늘 <span className="num">{shownMin}</span>분
    </button>
  );

  return (
    <div className="fp" data-easy={easy || undefined} data-drawer={drawerShown || undefined}>
      <div className="fp-top">
        <button type="button" className="fp-level" onClick={() => setSheet("level")} aria-haspopup="dialog">
          {/* 아직 안 골랐으면 "예시"(중급 표) · 누르면 고르기 */}
          <span className="fp-lv-k">{view.browse != null ? "구경" : mine == null ? "예시" : "내 수준"}</span>
          <b>{chip.name}</b>{chip.tenK && <span className="fp-lv-r num">10K {chip.tenK}</span>}
          <IconChevronDown size={16} />
        </button>
        {view.browse != null && <button type="button" className="ui-chip" onClick={() => setView({ browse: null })}>내 수준으로</button>}
        <div className="ui-seg fp-mode" role="group" aria-label="달리기 · 걷기">
          {(["run", "walk"] as const).map((value) => <button key={value} type="button" aria-pressed={mode === value} onClick={() => setView({ mode: value })}>{value === "run" ? "달리기" : "걷기"}</button>)}
        </div>
        {/* 하나뿐인 [오늘 N분]: 폰은 하단바 위 고정, 태블릿부터는 이 줄 오른쪽. 오른쪽 자세히가 늘 보이는 폭에서는 보조(주 버튼은 자세히의 넣기). */}
        {!easy && <div className="fp-dock">{todayButton(side ? "secondary" : "primary")}</div>}
      </div>

      <div className="fp-opts">
        {mode === "walk" && (
          <div className="fp-chiprow" role="group" aria-label="걷기 빠르기">
            {WALK_SPEEDS.map((value) => <button key={value} type="button" className="ui-chip" aria-pressed={speed === value} onClick={() => setView({ speed: value })}>{WALK_SPEED_NAME[value]}</button>)}
          </div>
        )}
        {hasWalkrun && !easy && (
          <div className="fp-chiprow" role="group" aria-label="걷뛰 비율">
            {WALKRUN_RATIOS.map((item) => <button key={item.id} type="button" className="ui-chip" aria-pressed={ratio === item.id} onClick={() => setView({ ratio: item.id })}>{item.label}</button>)}
          </div>
        )}
        <button type="button" className="ui-chip fp-kmh" aria-pressed={speedUnit} onClick={() => saveDisplayPrefs({ ...prefs, pace: speedUnit ? "per" : "speed" })}>{`${mile ? "mph" : "km/h"} 로 보기`}</button>
        {mine != null && easyScreenDefault(mine) && !easy && <button type="button" className="ui-chip" onClick={() => setView({ screen: "easy" })}>쉬운 화면</button>}
        {!easy && <div className="fp-optstep"><span>직접</span><Stepper value={custom} onChange={(value) => { setCustom(value); setTime("custom"); setSel(null); }} small /></div>}
      </div>

      {todayBlocks.length > 0 && (
        <section className="fp-todayline" aria-label="오늘 넣은 운동">
          <span className="fp-tl-k">오늘</span>
          {/* 넘치면 옆으로 미는 줄 — 키보드로도 닿게(axe scrollable-region-focusable) */}
          <ol tabIndex={0} aria-label={`오늘 넣은 운동 ${todayBlocks.length}개`}>
            {todayBlocks.map((block) => (
              <li key={block.id} data-suggested={block.suggested || undefined} data-c={BLOCK_COLOR[block.kind]}>
                {block.workout ? <TrackArt size="chip" steps={block.workout.steps} paces={paces} still label={block.title} /> : <i aria-hidden="true" />}
                <span>{block.title}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {easy ? (
        <EasyView
          level={level}
          min={shownMin}
          mode={mode}
          speed={speed}
          planKind={planKind}
          paces={paces}
          speedUnit={speedUnit}
          mile={mile}
          onAdd={(workout, from) => addBlock(blockOf(workout), cellKey(workout.mode, workout.kind, workout.min), today, from)}
          onQuick={() => setSheet("quick")}
          onProgram={(block) => { setSel({ at: "block", key: `program:${block.program?.id}`, block: { ...block, title: block.title } }); setSheet("detail"); }}
          onAll={() => setView({ screen: "all" })}
        />
      ) : (
        <div className="fp-body">
          <div className="fp-pick">
            {/* 폰: 시간 칩 한 줄 + 종류 카드 */}
            <div className="fp-times" role="group" aria-label="오늘 쓸 시간">
              {TIME_CELLS.map((min) => (
                <button key={min} type="button" className="ui-chip" aria-pressed={shownTime === min} data-usual={min === usual || undefined} onClick={() => { setTime(min); setSel(null); }}>
                  {min === 90 ? "90분+" : `${min}분`}
                </button>
              ))}
              <button type="button" className="ui-chip" aria-pressed={shownTime === "custom"} onClick={() => { setTime("custom"); setSel(null); }}>직접</button>
            </div>
            {shownTime === "custom" && <div className="fp-phonestep"><Stepper value={custom} onChange={(value) => { setCustom(value); setSel(null); }} /></div>}
            <ul className="fp-cards">
              {grid.map((row) => {
                const cell = row.cells[colIndex(shownTime)];
                const on = detail?.key === cellKey(row.mode, row.kind, cell.ok ? cell.min : cell.near) && sel != null;
                return (
                  <li key={`${row.mode}:${row.kind}`}>
                    <button type="button" className="fp-card" data-off={!cell.ok || undefined} aria-pressed={on} onClick={(event) => pickCell(row, cell, shownTime, event.currentTarget)}>
                      <CellArt cell={cell} paces={paces} label={kindName(row.mode, row.kind)} />
                      <span className="fp-card-t">
                        <b>{row.star && <span className="fp-star" aria-label="오늘 플랜">★</span>}{kindName(row.mode, row.kind)}</b>
                        <small>{cell.label}</small>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* 태블릿 · PC: 종류 × 시간 표 */}
            <div className="fp-tablebox" ref={watchTableOverflow}>
            <div className="fp-tablewrap" tabIndex={0} role="region" aria-label="종류 × 시간 표">
              <table className="fp-table">
                <thead>
                  <tr>
                    <th scope="col" className="fp-corner"><span className="sr-only">종류</span></th>
                    {TIME_CELLS.map((min) => (
                      <th key={min} scope="col" data-on={shownTime === min || undefined}>
                        <button type="button" className="fp-colbtn" aria-pressed={shownTime === min} onClick={() => { setTime(min); setSel(null); }}>
                          <span className="num">{min}</span><span>분{min === 90 ? "+" : ""}</span>{min === usual && <span className="fp-usual">평소</span>}
                        </button>
                      </th>
                    ))}
                    <th scope="col" data-on={shownTime === "custom" || undefined} className="fp-customcol">
                      <Stepper value={custom} onChange={(value) => { setCustom(value); setTime("custom"); setSel(null); }} small />
                      {/* PC(1024+): 표가 다 보이게 칸이 좁아 늘이고 줄이기는 위 줄(.fp-optstep)로, 여기는 고르기만 */}
                      <button type="button" className="fp-colbtn fp-cbtn" aria-pressed={shownTime === "custom"} onClick={() => { setTime("custom"); setSel(null); }}>
                        <span className="num">{custom}</span><span>분</span><small className="fp-cbtn-k">직접</small>
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {grid.map((row) => (
                    <tr key={`${row.mode}:${row.kind}`}>
                      <th scope="row"><span className="fp-rowh">{row.star && <span className="fp-star" aria-label="오늘 플랜">★</span>}<RowName name={kindName(row.mode, row.kind)} /></span></th>
                      {row.cells.map((cell, index) => {
                        const column: Time = index === cols.length - 1 ? "custom" : cols[index];
                        const on = sel != null && sel.at === "cell" && sel.kind === row.kind && sel.mode === row.mode && cell.ok && sel.min === cell.min && column === shownTime;
                        return (
                          <td key={index} data-on={column === shownTime || undefined}>
                            <button type="button" className="fp-cell" data-off={!cell.ok || undefined} aria-pressed={on} aria-label={`${kindName(row.mode, row.kind)} ${cell.min}분 · ${cell.label}`} onClick={(event) => pickCell(row, cell, column, event.currentTarget)}>
                              <CellArt cell={cell} paces={paces} inTable />
                              <small>{tableLabel(cell.label)}</small>
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* 밀기 힌트: 실제로 넘칠 때만(data-overflow) · 끝까지 밀면 사라짐(data-end). */}
            <span className="fp-swipe" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" focusable="false"><path d="m9 6 6 6-6 6" /></svg>
            </span>
            </div>

            <FamousRow level={level} paces={paces} picked={current?.at === "block" ? current.key.replace(/^named:/, "") : null} onPick={(workout, title, from) => { setSel({ at: "block", key: `named:${workout.ref}`, block: blockOf(workout, title) }); showDetail(from); }} />
          </div>
          {!slot && <aside className="fp-side" aria-labelledby={HEADING.side}>{detailNode("side")}</aside>}
        </div>
      )}

      {drawerShown && (
        <div className="fp-drawer" role="dialog" aria-labelledby={HEADING.drawer}>
          <div className="fp-drawer-head">
            <h2 id={HEADING.drawer}>{detail.title}</h2>
            <button ref={closeRef} type="button" className="fp-drawer-x" onClick={closeDrawer} aria-label="닫기" title="닫기"><IconClose size={20} /></button>
          </div>
          {detailNode("drawer")}
        </div>
      )}

      {/* 1680~: 곁칸 위쪽(서랍과 같은 304 모양 · .fp 를 함께 달아 고르기 글자 · 단추 규칙을 그대로 받음) */}
      {slot && !easy && detail && createPortal(
        <aside className="fp fp-col" aria-labelledby={HEADING.col}>
          <div className="fp-col-head"><h2 id={HEADING.col}>{detail.title}</h2></div>
          {detailNode("col")}
        </aside>,
        slot,
      )}

      {sheet === "detail" && detail && (
        <Modal open onClose={() => setSheet(null)} title={detail.title} labelledBy="fp-sheet-title" className="fp-sheet fp-dsheet" wide>
          {detailNode("sheet")}
        </Modal>
      )}
      {sheet === "level" && <LevelSheet open onClose={() => setSheet(null)} me={me} mine={mine} onSave={saveLevel} onBrowse={(value) => { setView({ browse: value === mine ? null : value }); setSheet(null); }} />}
      {sheet === "quick" && <QuickSheet open onClose={() => setSheet(null)} start={shownMin} level={level} mode={mode} speed={speed} planKind={planKind} paces={paces} onAdd={addQuick} />}
    </div>
  );
}

/** 표 상자가 넘치는지 재서 data-overflow · data-end 를 켜고 끈다(상태 없이 · 관찰 콜백 안에서만). React 19 ref 정리 함수.
 *  끝까지 밀었는지는 scroll 이벤트 한 번에만 맡기지 않아요(webkit 에서 마지막 밀기 뒤 힌트가 남던 것 · e2e-page-train "끝까지 밀면 힌트 없음"):
 *  scroll · scrollend · 그다음 그림 한 장(rAF) · 밀기가 멈출 때까지 시계(settle — scrollend 없는 webkit) ·
 *  표 끝 칸이 보이게 된 때(IntersectionObserver) · 크기 바뀜(ResizeObserver) 모두에서 그때의 실제 자리로 다시 재요(판정 = table-end.ts).
 *  scroll 은 상자(box)에서 잡는 단계(capture)로 들어요 — 안쪽 표 칸이 새로 그려져도 놓치지 않게. 잴 때마다 안쪽 칸을 새로 찾아요. */
function watchTableOverflow(box: HTMLDivElement | null) {
  const first = box?.querySelector<HTMLElement>(".fp-tablewrap");
  if (!box || !first) return;
  const measure = () => {
    const wrap = box.querySelector<HTMLElement>(".fp-tablewrap");
    if (!wrap) return;
    const table = wrap.querySelector("table");
    const view = wrap.getBoundingClientRect();
    const viewRight = view.left + wrap.clientLeft + wrap.clientWidth;
    const state = tableSwipe({
      scrollLeft: wrap.scrollLeft, clientWidth: wrap.clientWidth, scrollWidth: wrap.scrollWidth,
      tableRight: table ? table.getBoundingClientRect().right : viewRight, viewRight,
    });
    box.dataset.overflow = String(state.over);
    box.dataset.end = String(state.end);
  };
  let frame = 0;
  let timer = 0;
  let settle = SETTLE_START;
  // 밀기가 멈출 때까지: 시계로 다시 재고, 같은 자리가 연달아 보이면 멈춤(table-end.ts settleStep).
  const settleTick = () => {
    measure();
    const step = settleStep(settle, box.querySelector<HTMLElement>(".fp-tablewrap")?.scrollLeft ?? 0);
    settle = step;
    timer = step.done ? 0 : window.setTimeout(settleTick, SETTLE_MS);
  };
  // 밀 때: 바로 한 번 + 다음 그림에서 한 번 더 + 멈출 때까지 시계(이벤트가 마지막 자리보다 먼저 오거나 마지막 자리에서 안 와도 끝 자리로 끝남).
  const onScroll = () => {
    measure();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
    window.clearTimeout(timer);
    settle = SETTLE_START;
    timer = window.setTimeout(settleTick, SETTLE_MS);
  };
  const sizes = new ResizeObserver(measure);
  sizes.observe(first);
  const firstTable = first.querySelector("table");
  if (firstTable) sizes.observe(firstTable);
  // 표의 마지막 열 머리가 상자 안에 들어오거나 나갈 때(scroll 이벤트와 따로 도는 길).
  const lastHead = firstTable?.querySelector("thead th:last-child");
  const ends = new IntersectionObserver(measure, { root: first, threshold: [0, 0.5, 1] });
  if (lastHead) ends.observe(lastHead);
  const listen = { passive: true, capture: true } as const;
  box.addEventListener("scroll", onScroll, listen);
  box.addEventListener("scrollend", measure, listen);
  return () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    sizes.disconnect();
    ends.disconnect();
    box.removeEventListener("scroll", onScroll, listen);
    box.removeEventListener("scrollend", measure, listen);
  };
}

/** 표 칸(inTable)은 시간이 열 머리에 있어 그림 가운데 "N분"을 빼요(PC 에서 그림이 작아져도 글자가 작아지지 않게). */
function CellArt({ cell, paces, label, inTable }: { cell: GridCell; paces: ReturnType<typeof pacesFor>; label?: string; inTable?: boolean }) {
  if (!cell.workout) return <span className="fp-ghost" aria-hidden="true" />;
  return <TrackArt size="card" steps={cell.workout.steps} paces={paces} mid={inTable ? "" : `${cell.min}분`} still label={label ? `${label} ${cell.min}분` : undefined} />;
}

/** 줄 머리 종류 이름: 빈칸이 있으면 두 덩이(PC 좁은 칸에서 두 줄, 그 밖엔 한 줄). */
function RowName({ name }: { name: string }) {
  const parts = nameLines(name);
  if (parts.length === 1) return <>{name}</>;
  return <><span className="fp-rn">{parts[0]}</span> <span className="fp-rn">{parts[1]}</span></>;
}

function Stepper({ value, onChange, small }: { value: number; onChange: (value: number) => void; small?: boolean }) {
  return (
    <div className={`fp-stepper${small ? " fp-stepper--small" : ""}`} role="group" aria-label="직접 · 5분 단위">
      <button type="button" onClick={() => onChange(customMin(value - 5))} aria-label="5분 줄이기" disabled={value <= 15}>−</button>
      <b className="num">{value}<small>분</small></b>
      <button type="button" onClick={() => onChange(customMin(value + 5))} aria-label="5분 늘리기" disabled={value >= 240}>+</button>
    </div>
  );
}
