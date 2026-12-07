"use client";
// 훈련 › 식단 (보드 PcTrain 식단·Diet, 간단하게): 롱런 날 하루 먹을 것 → 이번 주 흐름 · 오른쪽에 회복 기준과 대회 전 탄수 채우기(프리미엄).
import { useState } from "react";
import { CARB_LOAD, DIET_WEIGHT_KG, LONG_RUN_DAY, RECOVERY_BASICS, weekFocus } from "@/data/train-diet";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { previewRunner } from "@/data/preview-runner";
import { useMemberView } from "@/components/auth/member";

export function DietTab() {
  const clock = usePreviewClock();
  const [alt, setAlt] = useState<Record<string, number>>({});
  const meals = LONG_RUN_DAY.meals.map((meal) => {
    const index = (alt[meal.id] ?? 0) % meal.options.length;
    return { meal, option: meal.options[index], index };
  });
  const kcal = meals.reduce((sum, item) => sum + item.option.kcal, 0);
  const carbKcal = meals.reduce((sum, item) => sum + (item.option.kcal * item.option.carb) / 100, 0);
  const race = previewRunner.myRace;
  const member = useMemberView().status === "member";

  return (
    <div className="tr-diet">
      <div className="tr-gym-main">
        <section className="ui-card" aria-labelledby="tr-day-title">
          <div className="tr-dsec-head">
            <h2 id="tr-day-title" className="tr-h">{LONG_RUN_DAY.title} <em>탄수 챙기기</em></h2>
            <span className="tr-small">달리기 {LONG_RUN_DAY.run} · 모두 약 <b className="num">{kcal.toLocaleString("ko-KR")}</b>kcal · 탄수 약 <b className="num">{Math.round((carbKcal / kcal) * 100)}</b>%</span>
          </div>
          <ol className="tr-meals">
            {meals.map(({ meal, option, index }) => (
              <li key={meal.id} data-tone={meal.tone}>
                <span className="tr-meal-at"><small>오후</small><span className="num">{meal.at}</span></span>
                <div className="tr-meal-body">
                  <p className="tr-meal-k"><b>{meal.name}</b><span>{meal.when}</span></p>
                  <p className="tr-meal-items">{option.items.join(" · ")}</p>
                  <p className="tr-small">약 {option.kcal}kcal · 탄수 {option.carb}%</p>
                </div>
                {meal.options.length > 1 && <button type="button" className="tr-swap" onClick={() => setAlt({ ...alt, [meal.id]: index + 1 })} aria-label={`${meal.name} 다른 메뉴 보기 (${index + 1}/${meal.options.length})`}>다른 메뉴 <small className="num">{index + 1}/{meal.options.length}</small></button>}
              </li>
            ))}
          </ol>
        </section>

        <section className="ui-card" aria-labelledby="tr-wf-title">
          <div className="tr-dsec-head"><h2 id="tr-wf-title" className="tr-h">이번 주 식단 흐름</h2><span className="tr-small">플랜 기준</span></div>
          <ol className="tr-wflow">
            {weekFocus(clock).map((day) => (
              <li key={day.day} data-today={day.today || undefined}>
                <b>{day.today ? "오늘" : day.day}</b><small title={day.title}>{day.short}</small><span data-f={day.focus}>{day.focus}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <aside className="tr-diet-side">
        <section className="ui-card" aria-labelledby="tr-rc-title">
          <div className="tr-dsec-head"><h2 id="tr-rc-title" className="tr-h">회복 기준</h2><span className="tr-small">{DIET_WEIGHT_KG}kg 기준</span></div>
          <ul className="tr-rcv">
            {RECOVERY_BASICS.map((item) => <li key={item.name}><small>{item.name} · {item.when}</small><b><span className="num">{item.value}</span>{item.unit}</b></li>)}
          </ul>
        </section>
        <section className="ui-card" aria-labelledby="tr-cl-title">
          <div className="tr-dsec-head"><h2 id="tr-cl-title" className="tr-h">대회 3일 전부터 탄수 채우기</h2><span className="ui-pchip">프리미엄</span></div>
          <p className="tr-small">{member ? "내 대회 · 내 몸무게에 맞춘 양" : `${race.name} ${race.distance} · 내 몸무게에 맞춘 양`}</p>
          <ul className="tr-carb">
            {CARB_LOAD.map((item) => <li key={item.label}><b>{item.label}</b><span>{item.note}</span><span className="tr-blur-s tr-carb-v" aria-hidden="true">{`탄수 ${item.grams}g`}</span></li>)}
          </ul>
        </section>
      </aside>
    </div>
  );
}
