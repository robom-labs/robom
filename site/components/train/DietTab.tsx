"use client";
// 훈련 › 식단 (REVISION §50 8절, 보드 PcTrain25Diet): 이번 주 일~토 칸 → 고른 날의 하루 시간표(밥은 큰 줄, 간식은 들여 쓴 작은 줄)
// · 오른쪽에 그날 목표 · 회복 기준 · (대회가 14일 안일 때만) 대회 탄수 채우기(프리미엄) → 이번 주 장보기(목록 복사).
// 시각은 data/train-diet.ts 의 규칙으로 정한다. "달리기 시각" 칩을 바꾸면 시간표가 다시 계산된다(이 화면 안에서만).
// 22-P1(§65-1): 잠금이 꺼져 있으면(LOCKS_ON 거짓 · 지금) 탄수 채우기는 자물쇠 없이 날마다 g 까지 보여 준다(몸무게로 계산한 값).
import { useState } from "react";
import { IconLock } from "@/components/icons";
import { NoticeButton } from "@/components/shell";
import { buttonClass, toast } from "@/components/ui";
import { useMemberView } from "@/components/auth/member";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { previewRunner } from "@/data/preview-runner";
import { CARB_LOAD, CARB_LOAD_SHOW_DAYS, DEFAULT_RUN_AT, DIET_WEIGHT_KG, RECOVERY_BASICS, RUN_TIMES, clockText, dayGoal, dayRows, dietWeek, shoppingList, type DietDay } from "@/data/train-diet";
import { PREMIUM_NOTIFY_MESSAGE } from "@/lib/site";
import { LOCKS_ON } from "@/lib/unlock";

const DOW = ["일", "월", "화", "수", "목", "금", "토"];
const md = (iso: string) => `${+iso.slice(5, 7)}/${+iso.slice(8, 10)}`;

export function DietTab() {
  const clock = usePreviewClock();
  const member = useMemberView().status === "member";
  const week = dietWeek(clock, member);
  const todayIndex = Math.max(0, week.findIndex((day) => day.today));
  const [picked, setPicked] = useState<number | null>(null);
  const [runAtFor, setRunAtFor] = useState<Record<string, number>>({});
  const index = picked ?? todayIndex;
  const day = week[index];
  const runAtOf = (d: DietDay) => runAtFor[d.iso] ?? DEFAULT_RUN_AT;
  const runAt = runAtOf(day);
  const rows = dayRows(day, runAt);
  const goal = dayGoal(day, rows);
  const shop = shoppingList(week, runAtOf);
  const race = previewRunner.myRace;
  const raceLeft = clock.daysUntil(race.date);
  const showCarb = !member && raceLeft >= 0 && raceLeft <= CARB_LOAD_SHOW_DAYS;

  const copy = async () => {
    const text = `이번 주 장보기 (${md(week[0].iso)}~${md(week[6].iso)})\n${shop.map((item) => `- ${item.name} ${item.qty}`).join("\n")}`;
    try { await navigator.clipboard.writeText(text); toast("장보기 목록을 복사했어요"); } catch { toast("복사가 막혀 있어요 · 목록을 길게 눌러 복사해요"); }
  };

  return (
    <div className="tr-dietp">
      <div className="tr-sec-head"><h2 className="ui-h2">이번 주</h2><span className="tr-small">{md(week[0].iso)}(일) ~ {md(week[6].iso)}(토) · 칸을 누르면 그날 식단이 아래에 나와요</span></div>
      <ol className="tr-dweek">
        {week.map((d, i) => (
          <li key={d.iso}>
            <button type="button" aria-pressed={i === index} onClick={() => setPicked(i)}>
              <span className="tr-dd" data-dow={i === 0 ? "sun" : i === 6 ? "sat" : undefined}>{DOW[i]}<small>{md(d.iso)}</small></span>
              <span className="tr-dtr">{d.name}</span>
              <span className="tr-dfo" data-f={d.focus}>{d.focus}</span>
              {d.today && <span className="tr-dtoday">오늘</span>}
            </button>
          </li>
        ))}
      </ol>

      <div className="tr-sec-head"><h2 className="ui-h2">하루 시간표</h2><span className="tr-small">밥은 큰 줄, 간식은 들여 쓴 작은 줄이에요</span></div>
      <div className="tr-diet">
        <section className="ui-card tr-tt" aria-labelledby="tr-tt-title">
          <div className="tr-dsec-head"><h3 id="tr-tt-title" className="tr-h">{md(day.iso)} ({DOW[index]}) · {day.name}</h3><span className="tr-small">{day.focus === "평소" ? "평소대로" : day.focus}</span></div>
          {day.kind !== "rest" && (
            <div className="tr-frow" role="group" aria-label="달리기 시각">
              <span className="tr-fk">{day.kind === "gym" ? "운동 시각" : "달리기 시각"}</span>
              {RUN_TIMES.map(([value, label]) => <button key={value} type="button" className="ui-chip" aria-pressed={value === runAt} onClick={() => setRunAtFor((now) => ({ ...now, [day.iso]: value }))}>{label}</button>)}
              <span className="tr-small">{runAtFor[day.iso] !== undefined ? "직접 바꾼 시각" : "정한 시각이 없어 저녁 7시 · 설정에서 바꿔요"}</span>
            </div>
          )}
          {day.kind === "rest" && <p className="tr-small">쉬는 날: 밥 세 번 + 간식 한 번</p>}
          <ol className="tr-tl">
            {rows.map((row, i) => {
              const at = clockText(row.t);
              return (
                <li key={i} data-type={row.type}>
                  <span className="tr-tm"><small>{at.ap}</small><span className="num">{at.hm}</span></span>
                  {row.type === "meal" && <div className="tr-meal"><span className="tr-k">밥</span><b>{row.name}</b><span className="tr-mn">{row.menu}</span>{row.why && <span className="tr-why">{row.why}</span>}<span className="tr-kc">약 {row.kcal}kcal</span></div>}
                  {row.type === "snack" && <div className="tr-snack"><span className="tr-k">간식</span><b>{row.name}</b><span className="tr-mn">{row.menu}</span>{row.why && <span className="tr-why">{row.why}</span>}</div>}
                  {(row.type === "run" || row.type === "gym") && (
                    <div className="tr-act" data-type={row.type}>
                      <b>{row.name}</b><span>{row.menu}</span>
                      {row.drops.length > 0 && <span className="tr-drops" aria-label="달리는 중 간식">{row.drops.map((drop) => <span key={drop}>{drop}</span>)}</span>}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <aside className="tr-diet-side">
          <section className="ui-card tr-goal" aria-labelledby="tr-goal-title">
            <h3 id="tr-goal-title" className="tr-h">그날 목표</h3>
            <p className="tr-small">몸무게 {DIET_WEIGHT_KG}kg · 여자 기준 예시 · 내 정보에서 바꿔요</p>
            <p className="tr-kcal"><b className="num">{goal.kcal.toLocaleString("ko-KR")}</b> kcal쯤</p>
            <ul className="tr-mac">
              <li><span>탄수</span><i><s style={{ width: `${goal.carbShare}%` }} data-k="carb" /></i><b className="num">{goal.carb}g</b></li>
              <li><span>단백질</span><i><s style={{ width: "70%" }} data-k="prot" /></i><b className="num">{goal.protein}g</b></li>
              <li><span>물</span><i><s style={{ width: `${Math.min(100, (goal.water / 3.5) * 100)}%` }} data-k="water" /></i><b className="num">{goal.water}L</b></li>
            </ul>
          </section>
          <section className="ui-card" aria-labelledby="tr-rc-title">
            <h3 id="tr-rc-title" className="tr-h">회복 기준</h3>
            <p className="tr-small">매일 챙기면 좋은 것 · 성별과 몸무게로 바뀌어요</p>
            <ul className="tr-rcv">
              {RECOVERY_BASICS.map((item) => <li key={item.name}><span>{item.name}<small>{item.when}</small></span><b><span className="num">{item.value}</span>{item.unit}</b></li>)}
            </ul>
          </section>
          {showCarb && (
            <section className="ui-card tr-carbcard" aria-labelledby="tr-cl-title">
              <h3 id="tr-cl-title" className="tr-h">대회 탄수 채우기 {LOCKS_ON && <span className="tr-lock"><IconLock size={13} strokeWidth={2.4} />프리미엄</span>}</h3>
              <p className="tr-small">{race.name} {race.distance} · {clock.dday(race.date)} · D-3부터 내 몸무게로 g 계산</p>
              <ul className="tr-carb">{CARB_LOAD.map((item) => <li key={item.label}><b>{item.label}</b><span>{item.note}</span>{!LOCKS_ON && <em className="tr-carb-g">탄수 <span className="num">{item.grams}</span>g</em>}</li>)}</ul>
              {LOCKS_ON && <NoticeButton className={buttonClass({ variant: "secondary", size: "sm", block: true })} message={PREMIUM_NOTIFY_MESSAGE}>내 g 보기 · 프리미엄</NoticeButton>}
            </section>
          )}
        </aside>
      </div>

      <div className="tr-sec-head tr-shop-head">
        <h2 className="ui-h2">이번 주 장보기</h2><span className="tr-small">위 7일 식단에서 모았어요</span>
        <button type="button" className={buttonClass({ variant: "secondary", size: "sm", className: "tr-push" })} onClick={copy}>목록 복사</button>
      </div>
      <section className="ui-card" aria-label="이번 주 장보기 목록">
        <ul className="tr-shop">{shop.map((item) => <li key={item.name}>{item.name}<small>{item.qty}</small></li>)}</ul>
      </section>
    </div>
  );
}
