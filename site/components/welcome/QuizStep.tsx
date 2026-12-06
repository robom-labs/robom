"use client";
// ③ 질문 3개(보드 PcWelcome 3, MASTER_PLAN §15-3): 목표 1~3개 · 지금 실력 · 주 몇 번+요일. 질문마다 "쓰는 곳" 칩. PC는 한 화면에 세 묶음, 폰은 한 문항씩(위에 1/3).
// 고르는 즉시 브라우저 초안에 저장(robom:welcome-draft:v1:<user id>), "다음"에서 서버(save_welcome_quiz)에 저장하고 휴대폰 안내로.
// 플랜은 여기서 만들지 않는다(§39): 오늘 첫 방문의 "플랜 고르기"에서 원하는 사람만. 사진 대신 손으로 그린 그림을 쓴다.
import { useState } from "react";
import { IconArrowRight } from "@/components/icons";
import { Button } from "@/components/ui";
import { findRegion } from "@/data/regions";
import { GOALS, LEVELS, MAX_GOALS, QUIZ_USES, WEEKDAYS, daysFeedback, quizComplete, type GoalKey, type LevelKey } from "@/data/welcome-plan";
import { saveQuizAnswers } from "@/lib/auth";
import { useRegion } from "@/lib/region-store";
import { useWelcome } from "./context";

export type QuizRace = { id: string; name: string; date: string; sido: string };

const GOAL_ART: Record<GoalKey, React.ReactNode> = {
  finish: <path d="M14 46h52M22 46V20l14 6-14 6M52 46l-6-22h10l6 22" />,
  record: <><circle cx="40" cy="34" r="14" /><path d="M40 34l7-6M40 16v-4M35 12h10" /></>,
  health: <path d="M40 48s-16-9-16-20a9 9 0 0 1 16-5 9 9 0 0 1 16 5c0 11-16 20-16 20z" />,
  diet: <><path d="M26 42c4-12 24-12 28 0" /><path d="M40 20v12M34 26h12" /></>,
  race: <><path d="M22 48V16M22 18h26l-5 7 5 7H22" /><path d="M54 48l4-14 4 14" /></>,
};

function LevelRing({ index }: { index: number }) {
  const length = 2 * Math.PI * 10;
  const part = [0.08, 0.3, 0.62, 1][index];
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="wc-ring">
      <circle cx="14" cy="14" r="10" fill="none" stroke="#efe6df" strokeWidth="3.5" />
      <circle cx="14" cy="14" r="10" fill="none" stroke={index === 3 ? "#1d3047" : "#f35f46"} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${length * part} ${length}`} transform="rotate(-90 14 14)" />
    </svg>
  );
}

export function QuizStep({ races }: { races: QuizRace[] }) {
  const { backend, draft, setDraft, goNext, markSaved } = useWelcome();
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const answers = draft.answers;
  const siteRegion = useRegion();
  const region = findRegion(draft.regionKey) ?? siteRegion;
  const [focus, setFocus] = useState(0); // 폰에서 보이는 문항
  const nearRaces = [...races.filter((race) => race.sido === region.sido), ...races.filter((race) => race.sido !== region.sido)].slice(0, 4);

  const update = (patch: Partial<typeof answers>) => setDraft((prev) => ({ ...prev, answers: { ...prev.answers, ...patch } }));
  const toggleDay = (day: number) => update({ days: answers.days.includes(day) ? answers.days.filter((item) => item !== day) : [...answers.days, day].sort((a, b) => a - b) });
  const addDay = () => { const free = [0, 2, 4, 6, 1, 3, 5].find((day) => !answers.days.includes(day)); if (free !== undefined && answers.days.length < 6) toggleDay(free); };
  const dropDay = () => { if (answers.days.length > 2) update({ days: answers.days.slice(0, -1) }); };
  const goals = GOALS.filter((item) => answers.goals.includes(item.key));
  const level = LEVELS.find((item) => item.key === answers.level);
  const toggleGoal = (key: GoalKey) => {
    const on = answers.goals.includes(key);
    if (!on && answers.goals.length >= MAX_GOALS) return;
    const next = on ? answers.goals.filter((item) => item !== key) : [...answers.goals, key];
    update({ goals: next, raceId: next.includes("race") ? answers.raceId ?? null : null });
  };
  const complete = quizComplete(answers);

  async function save() {
    if (!backend || !complete) return;
    setStatus("saving");
    const error = await saveQuizAnswers(backend, answers);
    if (error) return setStatus("error");
    markSaved();
    goNext("quiz");
  }

  return (
    <section className="wc-step wc-quiz" aria-labelledby="wc-h">
      <h1 id="wc-h">세 가지만 알려 주세요</h1>
      <p className="wc-why">나중에 변경 가능</p>
      <p className="wc-qcount" aria-hidden="true"><b className="num">{focus + 1}</b>/3</p>

      <fieldset className="wc-q" data-focus={focus === 0 || undefined}>
        <legend><span className="wc-qn">1</span>어떤 러너가 되고 싶어요?<span className="wc-use">{QUIZ_USES[0]}</span></legend>
        <p className="wc-fb" aria-live="polite">{goals.length ? `${goals.map((item) => item.use).join(" · ")}` : `최대 ${MAX_GOALS}개`}</p>
        <div className="wc-goals">
          {GOALS.map((item) => (
            <button key={item.key} type="button" className="wc-goal" data-g={item.key} aria-pressed={answers.goals.includes(item.key)} aria-disabled={!answers.goals.includes(item.key) && answers.goals.length >= MAX_GOALS ? true : undefined} onClick={() => toggleGoal(item.key)}>
              <svg viewBox="0 0 80 60" aria-hidden="true">{GOAL_ART[item.key]}</svg>
              <b>{item.title}</b><small>{item.sub}</small>
            </button>
          ))}
        </div>
        {answers.goals.includes("race") && nearRaces.length > 0 && (
          <div className="wc-races" role="group" aria-label="준비할 대회">
            <small>{region.sido} 가까운 대회</small>
            {nearRaces.map((race) => (
              <button key={race.id} type="button" className="wc-chip wc-chip--sm" aria-pressed={answers.raceId === race.id} onClick={() => update({ raceId: race.id })}>{race.name} · {race.date.slice(5).replace("-", "/")}</button>
            ))}
          </div>
        )}
        <button type="button" className="wc-qnext" disabled={answers.goals.length === 0} onClick={() => setFocus(1)}>다음 질문<IconArrowRight size={16} /></button>
      </fieldset>

      <fieldset className="wc-q" data-focus={focus === 1 || undefined}>
        <legend><span className="wc-qn">2</span>지금 얼마나 달려요?<span className="wc-use">{QUIZ_USES[1]}</span></legend>
        <p className="wc-fb" aria-live="polite">{level ? level.use : "하나 선택"}</p>
        <div className="wc-levels">
          {LEVELS.map((item, index) => (
            <button key={item.key} type="button" className="wc-level" aria-pressed={answers.level === item.key} onClick={() => update({ level: item.key as LevelKey })}>
              <LevelRing index={index} /><b>{item.title}</b><small>{item.sub}</small>
            </button>
          ))}
        </div>
        <button type="button" className="wc-qnext" disabled={!answers.level} onClick={() => setFocus(2)}>다음 질문<IconArrowRight size={16} /></button>
      </fieldset>

      <fieldset className="wc-q" data-focus={focus === 2 || undefined}>
        <legend><span className="wc-qn">3</span>일주일에 몇 번, 무슨 요일에 달려요?<span className="wc-use">{QUIZ_USES[2]}</span></legend>
        <p className="wc-fb" aria-live="polite">{daysFeedback(answers.days)}</p>
        <div className="wc-days">
          <div className="wc-stepper">
            <button type="button" aria-label="하루 빼기" onClick={dropDay} disabled={answers.days.length <= 2}>−</button>
            <span><b className="num">{answers.days.length}</b>번</span>
            <button type="button" aria-label="하루 더하기" onClick={addDay} disabled={answers.days.length >= 6}>+</button>
          </div>
          <div className="wc-week" role="group" aria-label="달리는 요일">
            {WEEKDAYS.map((name, day) => <button key={name} type="button" className="wc-day" data-sun={day === 6 || undefined} aria-pressed={answers.days.includes(day)} onClick={() => toggleDay(day)}>{name}</button>)}
          </div>
        </div>
      </fieldset>

      {status === "error" && <p className="wc-err" role="alert">저장 실패 · 다시 시도</p>}
      <div className="wc-actions">
        <Button variant="primary" size="lg" disabled={!complete || status === "saving"} onClick={() => void save()}>
          {status === "saving" ? <><span className="au-spin" aria-hidden="true" />저장 중</> : <>다음<IconArrowRight size={18} /></>}
        </Button>
        {focus > 0 && <button type="button" className="wc-link wc-qprev" onClick={() => setFocus(focus - 1)}>이전 질문</button>}
      </div>
    </section>
  );
}
