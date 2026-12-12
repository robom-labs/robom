"use client";
// 훈련 › 근력(21-W1 · REVISION §64-7 · 시안 Kit ⑧): 맨 위 칩 2(자리 · 도구) + 부위 칩 + 분 칩 → 그 조합으로 짠 동작 줄 · [↻] · [따라 하기].
// PC · 태블릿은 오른쪽 근육 지도에 그날 동작의 근육이 빛나요. 손님 기본 = 서서만 · 맨몸. 막는 창 없음(처음엔 칩 테두리만 빛남).
// 동작 목록은 날짜 씨앗이라 브라우저에서만 그려요(굽는 날 ≠ 보는 날). 자리 · 도구 · 동작 id 는 주소 · 서버로 안 나가요(§64-8).
/* eslint-disable @next/next/no-img-element -- 정적 배포라 이미지 최적화 런타임이 없다. 미리 줄여 둔 webp 를 그대로 쓴다. */
import { useEffect, useMemo, useState } from "react";
import { SeqRunner } from "@/components/sequence/SeqRunner";
import { moveOf } from "@/components/sequence/moves";
import { unlock } from "@/components/sequence/sound";
import { MoveFigure } from "@/components/moves/MoveFigure";
import { buttonClass } from "@/components/ui";
import { Skeleton } from "@/components/ui/ds";
import { moveById } from "@/data/moves";
import { KIT_DATA, KIT_MOVES, KIT_ROUTINES } from "@/lib/blocks/kit-data";
import { MUSCLES, muscleImg, type Muscle } from "@/data/train-gym";
import { picksOf, setupFor, type KitSetup } from "@/lib/kit";
import { newSequence, type SeqState } from "@/lib/sequence";
import { KitIcon } from "./KitIcon";
import { KitPreview } from "./KitPreview";
import { FOCUS_CHIPS, MINUTE_CHIPS, itemDose, musclesOfList, strengthDay, type DayBuilt, type SiteFocus, type SiteMinutes } from "./model";
import { useMemberLevel } from "./member-level";
import { SetupChips } from "./SetupChips";
import { pruneKitStrength, rememberKitStrength, toggleKit, useKitSetup, useKitToday, useStrengthRecent } from "./store";
import "./kit.css";

const musclesOf = (id: string) => moveById(id)?.muscles;
const nameOf = (id: string) => moveById(id)?.name ?? id;
type Open = "warmup" | "cooldown" | null;
/** 따라 하기(21-P2 진행 화면 · [다른 동작으로] · [쉬운 걸로]) 한 번: 시작 상태 + 미리보기 목록 + 그때 자리 · 도구. */
type Run = { seq: SeqState; built: DayBuilt[]; setup: KitSetup & { today: boolean } };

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
  const [running, setRunning] = useState<Run | null>(null);
  const [open, setOpen] = useState<Open>(null);
  const { setup } = view;

  // 회원이면 서버 fit_level(읽기만 · 메모리), 손님 · 값 없음 = 입문(3).
  // 회원은 값을 최대 400ms 기다려요(pending 동안 목록 자리만 뼈대). 늦으면 3 으로 그리고 뒤에 온 값으로 다시 그리지 않아요.
  const { level, pending } = useMemberLevel();
  const recent = useStrengthRecent(date);
  // 3일 넘은 최근 목록은 탭을 열 때 지워요(저장만 · 화면 값은 위 hook 이 다시 읽음).
  useEffect(() => { if (date) pruneKitStrength(date); }, [date]);
  const day = useMemo(
    () => (date && !pending ? strengthDay({ data: KIT_DATA, moves: KIT_MOVES, routines: KIT_ROUTINES, setup, focus, minutes, date, reroll, recent, level }) : null),
    [date, pending, setup, focus, minutes, reroll, recent, level],
  );
  const routine = day?.routine ?? null;
  const around = day ? { warmup: day.built.find((block) => block.kind === "warmup"), cooldown: day.built.find((block) => block.kind === "cooldown") } : null;
  const items = routine?.items ?? [];
  const glow = musclesOfList(items.map((item) => item.move), musclesOf) as Muscle[];

  // [따라 하기] = 준비(제자리 · 서서 맨몸) → 근력 → 마무리. 21-P2 따라 하기 화면([다른 동작으로] · [쉬운 걸로] · 시작 전 미리보기 칩).
  const start = (made: NonNullable<typeof day>, at: string, now: KitSetup & { today: boolean }) =>
    setRunning({ seq: newSequence(made.line, { day: at, now: Date.now(), moveOf }), built: made.built, setup: now });
  const follow = () => {
    if (!day || !date || !items.length) return;
    unlock();
    rememberKitStrength(date, day.routine.template, picksOf(day.routine.items));
    start(day, date, { ...setup, today: view.today });
  };
  // 시작 전 미리보기 칩: 오늘만 바꾸고 그 조합으로 다시 짜요(탭 목록도 같이 바뀜).
  const toggle = (which: "floor" | "band") => {
    if (!date) return;
    const result = toggleKit(which, date);
    const now = setupFor(result.state, date);
    const made = strengthDay({ data: KIT_DATA, moves: KIT_MOVES, routines: KIT_ROUTINES, setup: now, focus, minutes, date, reroll, recent, level });
    rememberKitStrength(date, made.routine.template, picksOf(made.routine.items));
    start(made, date, { ...now, today: true });
  };
  const side = open && around ? around[open] ?? null : null;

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
        {pending ? <Skeleton lines={5} height={240} label="내 수준 불러오는 중" /> : <ol className="kt-list" aria-label="동작" aria-busy={!routine || undefined} data-setup={`${setup.floor ? "floor" : "stand"}-${setup.band ? "band" : "none"}`}>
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
        </ol>}
        <MuscleMap keys={glow} />
      </div>
      {around?.warmup && around.cooldown && routine && (
        <div className="kt-blocks">
          <ol className="kt-blocks-row" aria-label="블록 줄">
            <li><button type="button" className="ui-chip kt-pick kt-block" data-k="warmup" aria-expanded={open === "warmup"} aria-controls="kt-easy" onClick={() => setOpen(open === "warmup" ? null : "warmup")}>준비 <b className="num">{around.warmup.minutes}</b>분</button></li>
            <li><span className="kt-block kt-block--now" data-k="strength">근력 <b className="num">{routine.minutes}</b>분</span></li>
            <li><button type="button" className="ui-chip kt-pick kt-block" data-k="cooldown" aria-expanded={open === "cooldown"} aria-controls="kt-easy" onClick={() => setOpen(open === "cooldown" ? null : "cooldown")}>마무리 <b className="num">{around.cooldown.minutes}</b>분</button></li>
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
      <a className="kt-gym" href="/train/#gym">헬스 기록</a>
      {running && (
        <SeqRunner
          key={running.seq.id + running.built.map((block) => block.items.map((item) => item.move).join()).join("|")}
          initial={running.seq}
          onClose={() => setRunning(null)}
          kit={{ setup: running.setup, level }}
          preview={<KitPreview built={running.built} setup={running.setup} chips onToggle={toggle} dark />}
        />
      )}
    </section>
  );
}
