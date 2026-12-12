"use client";
// 수준 칩을 누르면 여는 시트(⑱-1 · ⑱-2): 그림 답 5개(아직 · 1~5분 · 10~20분 · 30분 넘게 · 10K 기록)로 바꾸기 → 내 값(기기)에 수준만 저장.
// 아래는 다른 수준 구경(저장하지 않음 · 표만 그 수준으로).
import { useState } from "react";
import { Modal, buttonClass } from "@/components/ui";
import { FIT_LEVEL_NAME, FIT_LEVELS, type FitLevel } from "@/lib/blocks/types";
import { RUN_ANSWERS, fitKinds, fitToTime, levelFromAnswer, type RunAnswer } from "@/lib/fit";
import type { MeValues } from "@/lib/me-values";
import { formatTime, parseTime } from "@/lib/plan-engine/paces";
import { TrackArt } from "../TrackArt";

/** 답마다 그림 = 그 수준 첫 종류 20분 트랙(칩 크기). */
const pictureOf = (level: FitLevel) => {
  const choice = fitKinds(level)[0];
  return fitToTime({ mode: choice.mode, kind: choice.kind, min: 20, level }).steps;
};

export function LevelSheet({ open, onClose, me, mine, onSave, onBrowse }: { open: boolean; onClose: () => void; me: MeValues; mine: FitLevel | null; onSave: (next: MeValues) => void; onBrowse: (level: FitLevel) => void }) {
  const [record, setRecord] = useState(() => (me.race && me.race.km === 10 ? formatTime(me.race.sec) : ""));
  const [askRecord, setAskRecord] = useState(false);
  const sec = parseTime(record);
  const bad = record !== "" && (sec == null || sec < 25 * 60 || sec > 150 * 60);
  const pick = (answer: RunAnswer) => {
    if (answer === "record10k") { setAskRecord(true); return; }
    onSave({ ...me, fitLevel: levelFromAnswer(answer) });
  };
  const saveRecord = () => {
    if (sec == null || bad) return;
    onSave({ ...me, race: { km: 10, sec }, fitLevel: levelFromAnswer("record10k", { km: 10, sec }) });
  };
  return (
    <Modal open={open} onClose={onClose} title="쉬지 않고 얼마나?" labelledBy="fp-level-title" className="fp-sheet" wide>
      <ul className="fp-answers">
        {RUN_ANSWERS.map((answer) => {
          const level = answer.level ?? 3;
          const on = answer.level != null ? mine === answer.level : askRecord;
          return (
            <li key={answer.id}>
              <button type="button" className="fp-answer" aria-pressed={on} onClick={() => pick(answer.id)}>
                <TrackArt size="chip" steps={pictureOf(answer.level ?? 5)} label={answer.label} still />
                <b>{answer.id === "record10k" ? "10K 기록" : answer.label}</b>
                {answer.level != null && level < 3 && <small>{FIT_LEVEL_NAME[answer.level].split(" · ")[0]}</small>}
              </button>
            </li>
          );
        })}
      </ul>
      {askRecord && (
        <div className="fp-record">
          <label className="fp-rec-l">
            <span>10K</span>
            <input className="ui-input num" inputMode="numeric" placeholder="55:00" aria-label="10K 기록 분:초" value={record} onChange={(event) => setRecord(event.target.value)} aria-invalid={bad || undefined} />
          </label>
          <button type="button" className={buttonClass({ variant: "primary" })} disabled={sec == null || bad} onClick={saveRecord}>저장</button>
          {bad && <p className="fp-err" data-copy="error">25:00 ~ 2:30:00</p>}
        </div>
      )}
      <h3 className="fp-h3">다른 수준 구경</h3>
      <div className="fp-browse" role="group" aria-label="다른 수준 구경">
        {FIT_LEVELS.map((level) => (
          <button key={level} type="button" className="ui-chip" aria-pressed={level === mine} onClick={() => onBrowse(level)}>{FIT_LEVEL_NAME[level].split(" · ")[0]}</button>
        ))}
      </div>
    </Modal>
  );
}
