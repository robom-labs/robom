"use client";
// 시안 2판 TrainE(휴대폰 「훈련 만들기」): 이름(연필) · 큰 고리(분) · 구간 줄(점 · 이름 · 양 · 페이스 · ×) · 반복(− N번 +) · [구간 더하기] · [저장].
// 구간을 누르거나 더하면 아래 판: 종류(질주 · 회복 · 이지런 · 템포런) · 거리 | 시간 · − 값 + · [확인].
import { useEffect, useState } from "react";
import { IconChevronLeft, IconClose } from "@/components/icons";
import { IconPlus } from "../parts/run";
import { myRunName, partAmount } from "@/lib/train-week/mine";
import { MY_PART_KINDS, MY_PART_NAME, type MyPart, type MyRun } from "@/lib/train-week/settings";
import type { TrainWeekApi } from "@/lib/train-week/types";
import { BottomSheet } from "./BottomSheet";
import { Track } from "./PlanV3";

const DOT: Record<MyPart["kind"], string> = { fast: "var(--t-interval)", rest: "var(--trk-gap)", easy: "var(--t-easy)", tempo: "var(--t-tempo)" };
const START: MyPart[] = [{ kind: "fast", m: 400 }, { kind: "rest", sec: 120 }];
const newId = () => `my-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function BuildV3({ api, onBack, onSaved }: { api: TrainWeekApi; onBack: () => void; onSaved: (run: MyRun) => void }) {
  const [parts, setParts] = useState<MyPart[]>(START);
  const [reps, setReps] = useState(6);
  const [name, setName] = useState<string | null>(null);
  const [edit, setEdit] = useState<number | "new" | null>(null);
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, []);
  const shownName = name ?? myRunName({ parts, reps });
  const item = api.previewMine({ parts, reps, name: shownName });
  const paceOf = (part: MyPart) => (part.kind === "fast" || part.kind === "tempo" ? (api.previewMine({ parts: [part], reps: 1, name: "" })?.pace ?? "").replace(/\/(km|mi)$/, "") : "");
  const save = () => {
    const run: MyRun = { id: newId(), name: shownName.trim() || "내 훈련", parts, reps };
    if (api.saveMine(run)) onSaved(run);
  };
  return (
    <div className="t3d t3b">
      <div className="t3d-head">
        <button type="button" className="twm-back twm-back--icon" data-twm-first="" onClick={onBack} aria-label="러닝 목록으로"><IconChevronLeft size={22} /></button>
        <h1 className="t3d-title">훈련 만들기</h1>
      </div>
      <label className="t3b-name">
        <span className="sr-only">훈련 이름</span>
        <input value={shownName} maxLength={30} onChange={(event) => setName(event.target.value)} />
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" /></svg>
      </label>
      <div className="t3d-ring">{item && <Track tone={item.tone} item={item} w={320} big label={<><b className="num">{item.min}</b><small>분</small></>} />}</div>
      <div className="t3b-card">
        <ol className="t3b-parts" aria-label="구간">
          {parts.map((part, at) => (
            <li key={at}>
              <button type="button" className="t3b-part" onClick={() => setEdit(at)} aria-label={`${MY_PART_NAME[part.kind]} ${partAmount(part)}, 바꾸기`}>
                <i style={{ background: DOT[part.kind] }} aria-hidden="true" />
                <b>{MY_PART_NAME[part.kind]}</b>
                <span className="num">{partAmount(part)}</span>
                <span className="num t3b-pace">{paceOf(part)}</span>
              </button>
              <button type="button" className="t3b-x" aria-label={`${MY_PART_NAME[part.kind]} 빼기`} disabled={parts.length <= 1} onClick={() => setParts(parts.filter((_, index) => index !== at))}><IconClose size={18} /></button>
            </li>
          ))}
        </ol>
        <div className="t3b-reps">
          <b>반복</b>
          <button type="button" aria-label="반복 줄이기" disabled={reps <= 1} onClick={() => setReps(reps - 1)}>−</button>
          <span><b className="num">{reps}</b>번</span>
          <button type="button" aria-label="반복 늘리기" disabled={reps >= 30} onClick={() => setReps(reps + 1)}>+</button>
        </div>
      </div>
      <button type="button" className="t3b-add" disabled={parts.length >= 8} onClick={() => setEdit("new")}><IconPlus size={18} />구간 더하기</button>
      <div className="t3d-dock"><button type="button" className="t3d-go t3g-wide" disabled={!item} onClick={save}>저장</button></div>
      {edit !== null && (
        <PartSheet
          part={edit === "new" ? { kind: "easy", sec: 300 } : parts[edit]}
          onClose={() => setEdit(null)}
          onDone={(part) => { setParts(edit === "new" ? [...parts, part] : parts.map((old, index) => (index === edit ? part : old))); setEdit(null); }}
        />
      )}
    </div>
  );
}

function PartSheet({ part, onClose, onDone }: { part: MyPart; onClose: () => void; onDone: (part: MyPart) => void }) {
  const [kind, setKind] = useState(part.kind);
  const [by, setBy] = useState<"m" | "sec">(part.m ? "m" : "sec");
  const [m, setM] = useState(part.m ?? 400);
  const [sec, setSec] = useState(part.sec ?? 120);
  const stepM = (dir: number) => setM((now) => Math.max(100, Math.min(42_000, now + dir * (now >= 2000 ? 500 : 100))));
  const stepSec = (dir: number) => setSec((now) => Math.max(30, Math.min(3 * 3600, now + dir * (now >= 600 ? 60 : 30))));
  const value = by === "m" ? partAmount({ kind, m }) : partAmount({ kind, sec });
  return (
    <BottomSheet title="구간" onClose={onClose}>
      <div className="t3b-sheet">
        <div className="t3g-chips t3g-chips--round" role="group" aria-label="구간 종류">
          {MY_PART_KINDS.map((key) => <button key={key} type="button" aria-pressed={kind === key} onClick={() => setKind(key)}>{MY_PART_NAME[key]}</button>)}
        </div>
        <div className="t3b-seg" role="group" aria-label="거리 또는 시간">
          <button type="button" aria-pressed={by === "m"} onClick={() => setBy("m")}>거리</button>
          <button type="button" aria-pressed={by === "sec"} onClick={() => setBy("sec")}>시간</button>
        </div>
        <div className="t3p-len">
          <button type="button" className="t3p-len-b" aria-label="줄이기" onClick={() => (by === "m" ? stepM(-1) : stepSec(-1))}>−</button>
          <b className="num t3b-val" role="status">{value.replace(/(m|km)$/, "")}<small>{/km$/.test(value) ? "km" : /m$/.test(value) ? "m" : ""}</small></b>
          <button type="button" className="t3p-len-b" aria-label="늘리기" onClick={() => (by === "m" ? stepM(1) : stepSec(1))}>+</button>
        </div>
        <button type="button" className="t3p-len-ok" onClick={() => onDone(by === "m" ? { kind, m } : { kind, sec })}>확인</button>
      </div>
    </BottomSheet>
  );
}
