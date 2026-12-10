"use client";
// ③ 질문 4개(대개편 10 · OVERHAUL ③ "질문은 4개만"): ① 목표 1~3개 ② 지금 실력 ③ 주 몇 번 ④ 무슨 요일(③에서 고른 횟수로 미리 채움).
// PC·태블릿은 한 화면에 네 묶음, 폰은 한 문항씩(위에 "질문 1/4", 아래 버튼 하나).
// 고르는 즉시 브라우저 초안에 저장(robom:welcome-draft:v1:<user id>), "다음"에서 서버(save_welcome_quiz)에 저장하고 휴대폰 안내로.
// 답은 components/welcome/answers.ts 한 창구로 플랜 엔진·오늘이 읽는다. 플랜은 여기서 만들지 않는다(§39).
// "다음"이 꺼져 있으면 옆에 왜 꺼졌는지 한 줄. 질문 옆 "→ 쓰는 곳"은 누르는 것처럼 보이지 않게 글자만.
import { useState } from "react";
import { IconArrowRight } from "@/components/icons";
import { Button } from "@/components/ui/ds";
import { findRegion } from "@/data/regions";
import { GOALS, LEVELS, MAX_GOALS, WEEKDAYS, daysFeedback, quizComplete, type GoalKey, type LevelKey } from "@/data/welcome-plan";
import { saveQuizAnswers } from "@/lib/auth";
import { useUnits } from "@/lib/prefs/display";
import { useRegion } from "@/lib/region-store";
import { COUNT_CHOICES, MAX_RUN_DAYS, MIN_RUN_DAYS, QUESTION_USES, daysForCount, levelNote, quizReason } from "./answers";
import { useWelcome } from "./context";

export type QuizRace = { id: string; name: string; date: string; sido: string };

// 목표 칸 사진(§57). 사진은 장소 사진(한국관광공사·위키미디어, 출처는 /places/photo-credits/)에서 골라 400×300 으로 줄였다.
const GOAL_PHOTO: Record<GoalKey, string> = {
  finish: "/welcome/goal-finish.webp",
  record: "/welcome/goal-record.webp",
  health: "/welcome/goal-health.webp",
  diet: "/welcome/goal-diet.webp",
  race: "/welcome/goal-race.webp",
};

function LevelRing({ index }: { index: number }) {
  const length = 2 * Math.PI * 10;
  const part = [0.08, 0.3, 0.62, 1][index];
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="wc-ring">
      <circle className="wc-ring-bg" cx="14" cy="14" r="10" fill="none" strokeWidth="3.5" />
      <circle className="wc-ring-fg" data-top={index === 3 || undefined} cx="14" cy="14" r="10" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${length * part} ${length}`} transform="rotate(-90 14 14)" />
    </svg>
  );
}

/** 폰 화면 수: ① · ② · ③④(횟수와 요일은 한 화면). */
const LAST = 2;

export function QuizStep({ races }: { races: QuizRace[] }) {
  const { backend, draft, setDraft, goNext, markSaved } = useWelcome();
  const units = useUnits();
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const answers = draft.answers;
  const siteRegion = useRegion();
  const region = findRegion(draft.regionKey) ?? siteRegion;
  const [focus, setFocus] = useState(0); // 폰에서 보이는 화면(0 = ①, 1 = ②, 2 = ③④)
  const nearRaces = [...races.filter((race) => race.sido === region.sido), ...races.filter((race) => race.sido !== region.sido)].slice(0, 4);

  const update = (patch: Partial<typeof answers>) => setDraft((prev) => ({ ...prev, answers: { ...prev.answers, ...patch } }));
  const toggleDay = (day: number) => {
    const on = answers.days.includes(day);
    if (!on && answers.days.length >= MAX_RUN_DAYS) return;
    update({ days: on ? answers.days.filter((item) => item !== day) : [...answers.days, day].sort((a, b) => a - b) });
  };
  const pickCount = (count: number) => { if (answers.days.length !== count) update({ days: daysForCount(count) }); };
  const goals = GOALS.filter((item) => answers.goals.includes(item.key));
  const level = LEVELS.find((item) => item.key === answers.level);
  const toggleGoal = (key: GoalKey) => {
    const on = answers.goals.includes(key);
    if (!on && answers.goals.length >= MAX_GOALS) return;
    const next = on ? answers.goals.filter((item) => item !== key) : [...answers.goals, key];
    update({ goals: next, raceId: next.includes("race") ? answers.raceId ?? null : null });
  };
  const complete = quizComplete(answers);
  const reason = quizReason(answers);
  // 폰: 지금 문항에 답이 있어야 "다음 질문"이 켜진다. 꺼져 있으면 이유 한 줄.
  const focusReason = quizReason(answers, focus);
  const daysInOrder = units.weekdays.map((name) => ({ name, day: WEEKDAYS.indexOf(name as (typeof WEEKDAYS)[number]) }));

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
      <h1 id="wc-h">네 가지만 알려 주세요</h1>
      <p className="wc-why">나중에 내 정보에서 바꿀 수 있어요</p>
      <p className="wc-qcount">질문 <b className="num">{focus === LAST ? "3·4" : focus + 1}</b> / 4</p>

      <fieldset className="wc-q" data-focus={focus === 0 || undefined}>
        <legend><span className="wc-qn">1</span>어떤 러너가 되고 싶어요?<span className="wc-use">{QUESTION_USES[0]}</span></legend>
        <p className="wc-fb" aria-live="polite">{goals.length ? `${goals.map((item) => item.use).join(" · ")}` : `1~${MAX_GOALS}개 골라요`}</p>
        <div className="wc-goals">
          {GOALS.map((item) => (
            <button key={item.key} type="button" className="wc-goal" data-g={item.key} aria-pressed={answers.goals.includes(item.key)} aria-disabled={!answers.goals.includes(item.key) && answers.goals.length >= MAX_GOALS ? true : undefined} onClick={() => toggleGoal(item.key)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 이미지 런타임 없이 작은 고정 사진을 그대로 쓴다. */}
              <img src={GOAL_PHOTO[item.key]} alt="" width={400} height={300} decoding="async" />
              <b>{item.title}</b><small>{item.sub}</small>
            </button>
          ))}
        </div>
        {answers.goals.includes("race") && nearRaces.length > 0 && (
          <div className="wc-races" role="group" aria-label="준비할 대회">
            <small>{region.sido} 가까운 대회 · 골라도 되고 안 골라도 돼요</small>
            {nearRaces.map((race) => (
              <button key={race.id} type="button" className="wc-chip wc-chip--sm" aria-pressed={answers.raceId === race.id} onClick={() => update({ raceId: answers.raceId === race.id ? null : race.id })}>{race.name} · {race.date.slice(5).replace("-", "/")}</button>
            ))}
          </div>
        )}
      </fieldset>

      <fieldset className="wc-q" data-focus={focus === 1 || undefined}>
        <legend><span className="wc-qn">2</span>지금 얼마나 달려요?<span className="wc-use">{QUESTION_USES[1]}</span></legend>
        <p className="wc-fb" aria-live="polite">{level ? levelNote(level.key as LevelKey) : "하나 골라요"}</p>
        <div className="wc-levels">
          {LEVELS.map((item, index) => (
            <button key={item.key} type="button" className="wc-level" aria-pressed={answers.level === item.key} onClick={() => update({ level: item.key as LevelKey })}>
              <LevelRing index={index} /><b>{item.title}</b><small>{item.sub}</small>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="wc-q" data-focus={focus === 2 || undefined}>
        <legend><span className="wc-qn">3</span>일주일에 몇 번 달려요?<span className="wc-use">{QUESTION_USES[2]}</span></legend>
        <p className="wc-fb" aria-live="polite">{daysFeedback(answers.days)}</p>
        <div className="wc-counts" role="group" aria-label="일주일에 달리는 횟수">
          {COUNT_CHOICES.map((count) => (
            <button key={count} type="button" className="wc-count-btn" aria-pressed={answers.days.length === count} onClick={() => pickCount(count)}><b className="num">{count}</b>번</button>
          ))}
        </div>
      </fieldset>

      <fieldset className="wc-q" data-focus={focus === 2 || undefined} data-pair>
        <legend><span className="wc-qn">4</span>무슨 요일에 달려요?<span className="wc-use">{QUESTION_USES[3]}</span></legend>
        <p className="wc-fb">미리 골라 뒀어요 · 눌러서 바꿔요 ({MIN_RUN_DAYS}~{MAX_RUN_DAYS}일)</p>
        <div className="wc-week" role="group" aria-label="달리는 요일">
          {daysInOrder.map(({ name, day }) => (
            <button key={name} type="button" className="wc-day" data-sun={day === 6 || undefined} data-sat={day === 5 || undefined} aria-pressed={answers.days.includes(day)} aria-disabled={!answers.days.includes(day) && answers.days.length >= MAX_RUN_DAYS ? true : undefined} onClick={() => toggleDay(day)}>{name}</button>
          ))}
        </div>
      </fieldset>

      {status === "error" && <p className="wc-err" role="alert">저장하지 못했어요 · 다시 눌러 주세요</p>}
      <div className="wc-actions" data-last={focus === LAST || undefined}>
        <Button variant="primary" size="lg" className="wc-qnext" disabled={Boolean(focusReason)} aria-describedby={focusReason ? "wc-qneed" : undefined} onClick={() => setFocus(Math.min(LAST, focus + 1))} iconEnd={<IconArrowRight size={18} />}>다음 질문</Button>
        <Button variant="primary" size="lg" className="wc-save" disabled={!complete} busy={status === "saving"} aria-describedby={reason ? "wc-need" : undefined} onClick={() => void save()} iconEnd={status === "saving" ? undefined : <IconArrowRight size={18} />}>
          {status === "saving" ? "저장 중" : "다음"}
        </Button>
        {reason && <p className="wc-need wc-need--all" id="wc-need">{reason}</p>}
        {focusReason && <p className="wc-need wc-need--one" id="wc-qneed">{focusReason}</p>}
        {focus > 0 && <Button variant="text" size="sm" className="wc-qprev" onClick={() => setFocus(focus - 1)}>이전 질문</Button>}
      </div>
    </section>
  );
}
