"use client";
// 훈련 › 근력(21-W1 · REVISION §64-7 · 시안 Kit ⑧): 맨 위 칩 2(자리 · 도구) + 부위 칩 + 분 칩 → 그 조합으로 짠 동작 줄 · [↻] · [따라 하기].
// PC · 태블릿은 오른쪽 근육 지도에 그날 동작의 근육이 빛나요. 손님 기본 = 서서만 · 맨몸. 막는 창 없음(처음엔 칩 테두리만 빛남).
// 동작 목록은 날짜 씨앗이라 브라우저에서만 그려요(굽는 날 ≠ 보는 날). 자리 · 도구 · 동작 id 는 주소 · 서버로 안 나가요(§64-8).
/* eslint-disable @next/next/no-img-element -- 정적 배포라 이미지 최적화 런타임이 없다. 미리 줄여 둔 webp 를 그대로 쓴다. */
import { useMemo, useState } from "react";
import { SeqRunner } from "@/components/sequence/SeqRunner";
import { moveOf } from "@/components/sequence/moves";
import { unlock } from "@/components/sequence/sound";
import { MoveFigure } from "@/components/moves/MoveFigure";
import { buttonClass } from "@/components/ui";
import { moveById } from "@/data/moves";
import { KIT_MOVES, KIT_ROUTINES } from "@/data/moves/kit-data";
import { MUSCLES, muscleImg, type Muscle } from "@/data/train-gym";
import type { KitItem } from "@/lib/kit";
import { newSequence, type SeqState } from "@/lib/sequence";
import { KitIcon } from "./KitIcon";
import { FOCUS_CHIPS, MINUTE_CHIPS, easyAround, itemDose, musclesOfList, strengthList, type SiteFocus, type SiteMinutes } from "./model";
import { SetupChips } from "./SetupChips";
import { useKitSetup, useKitToday } from "./store";
import "./kit.css";

const musclesOf = (id: string) => moveById(id)?.muscles;
const nameOf = (id: string) => moveById(id)?.name ?? id;
const minOf = (seconds: number) => Math.max(1, Math.round(seconds / 60));
const refsOf = (items: readonly KitItem[]) => items.map((item) => ({ moveId: item.move, reps: item.reps, sec: item.sec ?? item.m, sets: item.sets, restSec: item.restSec ?? 0 }));
type Open = "warmup" | "cooldown" | null;

function MuscleMap({ keys }: { keys: readonly string[] }) {
  const on = MUSCLES.filter((item) => keys.includes(item.key));
  return (
    <div className="kt-map" aria-hidden="true">
      {(["front", "back"] as const).map((view) => (
        <div key={view} className="kt-map-body">
          <img src={muscleImg(view)} alt="" width={800} height={800} loading="lazy" decoding="async" />
          {on.filter((item) => item.view === view).map((item) => (
            <span key={item.key} className="kt-map-glow" data-m={item.key} style={{ left: `${item.dot[0]}%`, top: `${item.dot[1]}%` }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function StrengthTab() {
  const date = useKitToday();
  const view = useKitSetup(date);
  const [focus, setFocus] = useState<SiteFocus>("full");
  const [minutes, setMinutes] = useState<SiteMinutes>(15);
  const [reroll, setReroll] = useState(0);
  const [running, setRunning] = useState<SeqState | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const { setup } = view;

  const routine = useMemo(
    () => (date ? strengthList({ moves: KIT_MOVES, routines: KIT_ROUTINES, setup, focus, minutes, date, reroll }) : null),
    [date, setup, focus, minutes, reroll],
  );
  const around = useMemo(() => (date ? easyAround({ moves: KIT_MOVES, routines: KIT_ROUTINES, minutes, date }) : null), [date, minutes]);
  const items = routine?.items ?? [];
  const glow = musclesOfList(items.map((item) => item.move), musclesOf) as Muscle[];

  // [따라 하기] = 준비(제자리 · 서서 맨몸) → 근력 → 마무리(서서 늘이기). 이 기기 안 진행 화면(⑱-16)으로 바로.
  const follow = () => {
    if (!routine || !around || !date || !items.length) return;
    unlock();
    const blocks = [
      { id: "kit-warmup", kind: "warmup" as const, title: "준비", min: minOf(around.warmup.seconds), moves: refsOf(around.warmup.items) },
      { id: "kit-strength", kind: "strength" as const, title: "근력", min: minOf(routine.seconds), moves: refsOf(items) },
      { id: "kit-cooldown", kind: "cooldown" as const, title: "마무리", min: minOf(around.cooldown.seconds), moves: refsOf(around.cooldown.items) },
    ];
    setRunning(newSequence({ id: `kit-${date}`, date, blocks, name: `근력 ${minutes}분` }, { day: date, now: Date.now(), moveOf }));
  };
  const side = open && around ? around[open] : null;

  return (
    <section className="ui-card kt" aria-labelledby="kt-title">
      <div className="kt-head">
        <h2 id="kt-title" className="kt-title">근력</h2>
        <div className="kt-acts">
          <button type="button" className={buttonClass({ variant: "secondary", size: "sm", className: "kt-reroll" })} onClick={() => setReroll(reroll + 1)} disabled={!routine} aria-label="다시 뽑기">
            <KitIcon kind="reroll" size={18} /><span className="kt-reroll-t">다시 뽑기</span>
          </button>
          <button type="button" className={buttonClass({ variant: "primary", size: "sm", className: "kt-follow kt-follow--top" })} onClick={follow} disabled={!items.length}>
            <KitIcon kind="play" size={15} />따라 하기
          </button>
        </div>
      </div>

      <div className="kt-chips">
        <SetupChips view={view} date={date} />
        <div className="kt-row" role="group" aria-label="부위">
          {FOCUS_CHIPS.map((chip) => (
            <button key={chip.value} type="button" className="ui-chip kt-pick" aria-pressed={chip.value === focus} onClick={() => { setFocus(chip.value); setReroll(0); }}>{chip.label}</button>
          ))}
        </div>
        <div className="kt-row" role="group" aria-label="분">
          {MINUTE_CHIPS.map((value) => (
            <button key={value} type="button" className="ui-chip kt-pick kt-min" aria-pressed={value === minutes} onClick={() => { setMinutes(value); setReroll(0); }}><b className="num">{value}</b> 분</button>
          ))}
        </div>
      </div>

      <div className="kt-body">
        <ol className="kt-list" aria-label="동작" aria-busy={!routine || undefined} data-setup={`${setup.floor ? "floor" : "stand"}-${setup.band ? "band" : "none"}`}>
          {items.map((item, index) => {
            const name = nameOf(item.move);
            return (
              <li key={`${index}-${item.move}`} className="kt-item" data-move={item.move}>
                <span className="kt-figs" aria-hidden="true">
                  <MoveFigure id={item.move} cut={0} decorative lite />
                  <MoveFigure id={item.move} cut={1} decorative lite className="kt-fig2" />
                </span>
                <span className="kt-item-t"><b>{name}</b><small className="num">{itemDose(item)}</small></span>
                {item.aid && <KitIcon kind="aid" size={18} label="짚어도 됨" className="kt-aid" />}
              </li>
            );
          })}
        </ol>
        <MuscleMap keys={glow} />
      </div>
      {around && routine && (
        <div className="kt-blocks">
          <ol className="kt-blocks-row" aria-label="블록 줄">
            <li><button type="button" className="ui-chip kt-pick kt-block" data-k="warmup" aria-expanded={open === "warmup"} aria-controls="kt-easy" onClick={() => setOpen(open === "warmup" ? null : "warmup")}>준비 <b className="num">{minOf(around.warmup.seconds)}</b>분</button></li>
            <li><span className="kt-block kt-block--now" data-k="strength">근력 <b className="num">{minOf(routine.seconds)}</b>분</span></li>
            <li><button type="button" className="ui-chip kt-pick kt-block" data-k="cooldown" aria-expanded={open === "cooldown"} aria-controls="kt-easy" onClick={() => setOpen(open === "cooldown" ? null : "cooldown")}>마무리 <b className="num">{minOf(around.cooldown.seconds)}</b>분</button></li>
          </ol>
          {side && (
            <ul className="kt-easy" id="kt-easy" data-k={open ?? undefined} aria-label={open === "warmup" ? "준비" : "마무리"}>
              {side.items.map((item, index) => <li key={`${index}-${item.move}`} data-move={item.move}>{nameOf(item.move)}<small className="num">{itemDose(item)}</small></li>)}
            </ul>
          )}
        </div>
      )}
      <p className="kt-stop"><KitIcon kind="stop" />아프면 멈춤</p>
      <button type="button" className={buttonClass({ variant: "primary", block: true, className: "kt-follow kt-follow--bottom" })} onClick={follow} disabled={!items.length}>
        <KitIcon kind="play" size={15} />따라 하기
      </button>
      {running && <SeqRunner key={running.id} initial={running} onClose={() => setRunning(null)} />}
    </section>
  );
}
