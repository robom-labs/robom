// 한 주 훈련 예시(data/week-examples.json: 로봄 훈련 계획이 실제로 나눠 준 값).
import data from "@/data/week-examples.json";

type Run = { n: string; km: number; seg?: string };
export const weekExamples = (km: number) => (data.weeks as Record<string, Run[][][]>)[String(km)];
export const daysOf = (week: Run[][]) => week.filter((day) => day.length).length;

export function WeekPlan({ week }: { week: Run[][] }) {
  return (
    <ol className="cx-week">
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <li key={i} data-off={week[i].length ? undefined : ""}>
          <b>{"일월화수목금토"[i]}</b>
          {week[i].length ? week[i].map((run, n) => <span key={n}>{week[i].length > 1 ? (n ? "저녁 " : "아침 ") : ""}{run.n} <em className="num">{run.km}km</em>{run.seg ? <small>{run.seg}</small> : null}</span>) : <span>휴식</span>}
        </li>
      ))}
    </ol>
  );
}
