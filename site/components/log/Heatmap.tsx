// 1년 달리기 히트맵(53주 × 7일). 진할수록 많이 달린 날, 하늘색은 헬스만 한 날, 테두리는 오늘. 화면 폭에 따라 최근 26주·12주만 보여 준다.
import { DAILY_GYM, DAILY_KM, TODAY_DAY, dateLabel, monthDayOf } from "@/data/log";

const CELL_W = 14;
const CELL_H = 10;
const GAP = 3;
const LEFT = 22;
const TOP = 16;
const ROW_LABELS: Record<number, string> = { 0: "월", 2: "수", 4: "금", 6: "일" };

export function levelOf(km: number) {
  if (km <= 0) return "";
  if (km < 5) return "l1";
  if (km < 8) return "l2";
  if (km < 12) return "l3";
  return "l4";
}

export function dayText(day: number, extra?: string) {
  const km = DAILY_KM[day] ?? 0;
  const gym = DAILY_GYM[day] === "1";
  if (day === TODAY_DAY) return `${dateLabel(day)} · 오늘 · 롱런 90분 예정`;
  if (day > TODAY_DAY) return `${dateLabel(day)} · 아직 오지 않은 날`;
  return `${dateLabel(day)} · ${extra ?? (km ? `러닝 ${km.toFixed(1)}km${gym ? " · 헬스" : ""}` : gym ? "헬스" : "쉼")}`;
}

/** weeks: 보여 줄 주 수(오늘이 든 주가 맨 오른쪽). */
export function Heatmap({ weeks, selectedDay, onPick }: { weeks: number; selectedDay: number | null; onPick: (day: number) => void }) {
  // 2026년 1월 1일(목)이 든 주의 월요일 = -3. 맨 오른쪽 주는 오늘이 든 주.
  const lastMonday = TODAY_DAY - ((TODAY_DAY + 3) % 7);
  // 53주는 올해 달력 전체(1월 첫 주 ~ 12월 마지막 주), 그보다 적으면 오늘이 든 주에서 거꾸로.
  const firstMonday = weeks >= 53 ? -3 : lastMonday - (weeks - 1) * 7;
  const cols = Array.from({ length: weeks }, (_, c) => firstMonday + c * 7);
  const width = LEFT + weeks * (CELL_W + GAP) - GAP;
  const height = TOP + 7 * (CELL_H + GAP) - GAP;
  const months: { x: number; text: string }[] = [];
  cols.forEach((monday, c) => {
    for (let d = 0; d < 7; d += 1) {
      const day = monday + d;
      if (day >= 0 && day <= 364 && monthDayOf(day)[1] === 1) months.push({ x: LEFT + c * (CELL_W + GAP), text: `${monthDayOf(day)[0]}월` });
    }
  });
  if (!months.length || months[0].x > LEFT + 3 * (CELL_W + GAP)) months.unshift({ x: LEFT, text: `${monthDayOf(Math.max(0, firstMonday + 6))[0]}월` });
  const runDays = cols.flatMap((monday) => Array.from({ length: 7 }, (_, d) => monday + d)).filter((day) => day >= 0 && day <= TODAY_DAY && DAILY_KM[day] > 0).length;

  return (
    <svg
      className="lg-heat-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`최근 ${weeks}주 달린 날 ${runDays}일. 진할수록 많이 달린 날이에요`}
      onClick={(event) => {
        const day = (event.target as Element).getAttribute?.("data-day");
        if (day != null) onPick(Number(day));
      }}
    >
      {months.map((m) => <text key={`${m.text}${m.x}`} x={m.x + 26 > width ? width : m.x} y={10} textAnchor={m.x + 26 > width ? "end" : undefined} className="lg-heat-m">{m.text}</text>)}
      {Object.entries(ROW_LABELS).map(([row, text]) => <text key={row} x={0} y={TOP + Number(row) * (CELL_H + GAP) + CELL_H - 2} className="lg-heat-d">{text}</text>)}
      {cols.map((monday, c) => Array.from({ length: 7 }, (_, d) => {
        const day = monday + d;
        if (day < 0 || day > 364) return null;
        const future = day > TODAY_DAY;
        const km = future ? 0 : DAILY_KM[day] ?? 0;
        const gym = !future && DAILY_GYM[day] === "1";
        const cls = future ? "fu" : levelOf(km) || (gym ? "gy" : "");
        return (
          <rect
            key={day}
            x={LEFT + c * (CELL_W + GAP)}
            y={TOP + d * (CELL_H + GAP)}
            width={CELL_W}
            height={CELL_H}
            rx={3}
            className={`lg-cell ${cls}`}
            data-day={future ? undefined : day}
            data-today={day === TODAY_DAY || undefined}
            data-on={day === selectedDay && day !== TODAY_DAY ? true : undefined}
          >
            <title>{dayText(day)}</title>
          </rect>
        );
      }))}
    </svg>
  );
}

export function HeatLegend() {
  return (
    <ul className="lg-heat-legend" aria-label="히트맵 보는 법">
      <li><i className="lg-cell-key" />쉼</li>
      <li><i className="lg-cell-key l1" /><i className="lg-cell-key l2" /><i className="lg-cell-key l3" /><i className="lg-cell-key l4" />12km 이상</li>
      <li><i className="lg-cell-key gy" />헬스만</li>
      <li><i className="lg-cell-key td" />오늘</li>
    </ul>
  );
}
