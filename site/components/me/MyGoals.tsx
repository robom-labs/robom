"use client";
// 내 목표 줄(MASTER_PLAN §15-3): 목표 1~3개 · 지금 실력 · 주 몇 번+요일. "바꾸기"로 창을 열어 고치고 저장한다.
// 가입 질문과 같은 답을 쓴다(data/me-goals.ts). 창 안 주 버튼은 "저장" 하나.
import { useState } from "react";
import { Modal, toast } from "@/components/ui";
import { GOAL_OPTIONS, GOAL_USES, LEVEL_OPTIONS, MAX_DAYS, MAX_GOALS, MIN_DAYS, MONTH_KM_MAX, MONTH_KM_MIN, PREVIEW_ANSWERS, WEEKDAYS, daysLabel, goalsLabel, goalsValid, levelLabel, parseMonthKm, sameGoals, type GoalAnswers, type GoalKey } from "@/data/me-goals";

/** 요일 버튼은 일요일부터(§48 1절). 저장 번호는 그대로(월 = 0 … 일 = 6). */
const SUN_FIRST = [6, 0, 1, 2, 3, 4, 5];
import { usePreviewClock } from "@/lib/use-preview-clock";
import { saveGoals, useGoalBackendForSession, useGoals } from "./goal-store";

export function MyGoals() {
  useGoalBackendForSession();
  // 저장한 답이 없으면 예시 러너의 가입 답 — 요일은 미리 보기 시계로 민 요일(플랜 달력과 같은 요일).
  const stored = useGoals();
  const shift = usePreviewClock().offset % 7;
  const answers = stored === PREVIEW_ANSWERS && shift ? { ...stored, days: stored.days.map((day) => (day + shift) % 7).sort((a, b) => a - b) } : stored;
  const [draft, setDraft] = useState<GoalAnswers | null>(null);
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  const [open, setOpen] = useState(false);
  const [kmText, setKmText] = useState<string | null>(null);
  const edit = draft ?? answers;
  const changed = draft !== null && !sameGoals(draft, answers);
  const kmBad = kmText !== null && kmText.trim() !== "" && parseMonthKm(kmText) === null;
  const valid = goalsValid(edit) && !kmBad;

  const toggleGoal = (key: GoalKey) => {
    const has = edit.goals.includes(key);
    if (!has && edit.goals.length >= MAX_GOALS) return;
    const goals = has ? edit.goals.filter((item) => item !== key) : GOAL_OPTIONS.map((item) => item.key).filter((item) => item === key || edit.goals.includes(item));
    setDraft({ ...edit, goals, raceId: goals.includes("race") ? edit.raceId : null });
  };
  const toggleDay = (day: number) => {
    const has = edit.days.includes(day);
    if (!has && edit.days.length >= MAX_DAYS) return;
    setDraft({ ...edit, days: has ? edit.days.filter((item) => item !== day) : [...edit.days, day].sort((a, b) => a - b) });
  };
  const close = () => { setDraft(null); setKmText(null); setState("idle"); };
  const save = async () => {
    if (!valid || !changed) return;
    setState("saving");
    const ok = await saveGoals(edit);
    if (!ok) { setState("error"); return; }
    toast("내 목표 저장 완료");
    close();
    setOpen(false);
  };
  return (
    <>
      <div className="me-mg">
        <dl>
          <div><dt>목표</dt><dd>{goalsLabel(answers.goals) || "선택 전"}</dd></div>
          <div><dt>지금 실력</dt><dd>{levelLabel(answers.level) || "선택 전"}</dd></div>
          <div><dt>달리는 날</dt><dd>{answers.days.length ? daysLabel(answers.days) : "선택 전"}</dd></div>
          <div><dt>한 달 거리</dt><dd>{answers.monthKm ? `${answers.monthKm}km` : "정하지 않음"}</dd></div>
        </dl>
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm me-mg-edit" onClick={() => setOpen(true)} aria-haspopup="dialog">목표 바꾸기</button>
      </div>
      <Modal open={open} onClose={() => { close(); setOpen(false); }} title="내 목표 바꾸기" labelledBy="me-mg-title" wide>
        <div className="me-mg-form">
          <fieldset>
            <legend><b>목표</b><span className="me-mg-n">{edit.goals.length} / {MAX_GOALS}</span><small className="me-mg-use">{GOAL_USES.goals}</small></legend>
            <div className="me-mg-opts">
              {GOAL_OPTIONS.map((item) => {
                const on = edit.goals.includes(item.key);
                return (
                  <button key={item.key} type="button" className="me-mg-opt" aria-pressed={on} disabled={!on && edit.goals.length >= MAX_GOALS} onClick={() => toggleGoal(item.key)}>
                    <b>{item.title}</b><small>{item.sub}</small>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend><b>지금 실력</b><small className="me-mg-use">{GOAL_USES.level}</small></legend>
            <div className="me-mg-opts me-mg-opts--4">
              {LEVEL_OPTIONS.map((item) => (
                <button key={item.key} type="button" className="me-mg-opt" aria-pressed={edit.level === item.key} onClick={() => setDraft({ ...edit, level: item.key })}>
                  <b>{item.title}</b><small>{item.sub}</small>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend><b>달리는 날</b><span className="me-mg-n">주 {edit.days.length}회</span><small className="me-mg-use">{GOAL_USES.days}</small></legend>
            <div className="me-mg-week">
              {SUN_FIRST.map((day) => (
                <button key={day} type="button" className="me-mg-day" data-dow={day === 6 ? "sun" : day === 5 ? "sat" : undefined} aria-pressed={edit.days.includes(day)} disabled={!edit.days.includes(day) && edit.days.length >= MAX_DAYS} onClick={() => toggleDay(day)}>{WEEKDAYS[day]}</button>
              ))}
            </div>
            {edit.days.length < MIN_DAYS && <p className="me-mg-err" role="alert">{MIN_DAYS}일 이상 선택</p>}
          </fieldset>
          <fieldset>
            <legend><b>한 달 거리 목표</b><small className="me-mg-use">→ 기록 화면 월 목표 · 비워 두어도 돼요</small></legend>
            <label className="me-mg-km">
              <input type="number" inputMode="numeric" min={MONTH_KM_MIN} max={MONTH_KM_MAX} step={1} placeholder="예: 100" aria-label="한 달 거리 목표(km)"
                value={kmText ?? (edit.monthKm ?? "")}
                onChange={(event) => { setKmText(event.target.value); setDraft({ ...edit, monthKm: parseMonthKm(event.target.value) }); }} />
              <span>km</span>
            </label>
            {kmBad && <p className="me-mg-err" role="alert">{MONTH_KM_MIN}~{MONTH_KM_MAX}km 사이로 적어 주세요</p>}
          </fieldset>
          {edit.goals.length === 0 && <p className="me-mg-err" role="alert">목표 1개 이상 선택</p>}
          {state === "error" && <p className="me-mg-err" role="alert">저장 실패 · 다시 시도</p>}
          <div className="me-mg-acts">
            <button type="button" className="ui-btn ui-btn--secondary" onClick={() => { close(); setOpen(false); }}>취소</button>
            <button type="button" className="ui-btn ui-btn--primary" disabled={!valid || !changed || state === "saving"} onClick={() => void save()}>{state === "saving" ? "저장 중" : "저장"}</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
