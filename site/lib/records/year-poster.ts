// 결산 포스터(시안 2판 새 기능 「결산 포스터」): 이 기기 기록에서 올해 달린 것만 모아 한 장으로.
// 숫자는 기록에서 나온 것만(없으면 그 칸을 빼요). 길 선은 파일에서 온 선만 겹쳐 그려요(지어낸 선 없음).
import { fitLine, type Ctx } from "@/lib/share-card";
import { kindOf, type DeviceRun } from "./quick";

export type PosterStat = { value: string; label: string };
export type PosterModel = {
  year: number;
  km: number;
  kmText: string;
  stats: PosterStat[];
  /** 위도 · 경도 선들(많아야 40개, 최근 것부터) */
  lines: [number, number][][];
  file: string;
  alt: string;
};

const clock = (sec: number) => {
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${m}:${r}`;
};

/** 올해(today 의 해) 달리기만. 기록이 하나도 없으면 null. */
export function yearPoster(runs: readonly DeviceRun[], today: string): PosterModel | null {
  const year = Number(today.slice(0, 4));
  const mine = runs.filter((run) => kindOf(run) === "run" && run.km > 0 && run.date.startsWith(`${year}-`) && run.date <= today);
  if (!mine.length) return null;
  const km = mine.reduce((sum, run) => sum + run.km, 0);
  const days = new Set(mine.map((run) => run.date)).size;
  const stats: PosterStat[] = [{ value: String(days), label: "달린 날" }];
  const tens = mine.filter((run) => run.km >= 9.95 && run.km <= 10.5 && run.sec > 0).map((run) => run.sec * (10 / run.km));
  if (tens.length) stats.push({ value: clock(Math.min(...tens)), label: "10km" });
  const longest = Math.max(...mine.map((run) => run.km));
  stats.push({ value: longest.toFixed(1), label: "가장 길게(km)" });
  const lines = [...mine].sort((a, b) => b.date.localeCompare(a.date)).map((run) => run.line ?? []).filter((line) => line.length >= 2).slice(0, 40);
  const kmText = km >= 100 ? String(Math.round(km)) : km.toFixed(1);
  return { year, km, kmText, stats, lines, file: `robom-${year}.png`, alt: `${year} 결산 ${kmText}km, ${stats.map((s) => `${s.label} ${s.value}`).join(", ")}` };
}

/** 선마다 따로 상자 가운데에 맞춰 겹쳐요(여러 곳을 달려도 한 그림). */
export const posterPaths = (model: PosterModel, box: { x: number; y: number; w: number; h: number }) =>
  model.lines.map((line) => fitLine(line, box)).filter((points) => points.length >= 2);

export const POSTER_SIZE = { w: 1080, h: 1350 } as const;
export type PosterTheme = { bg: string; ink: string; soft: string; accent: string; font: string; num: string };

export function drawPoster(ctx: Ctx, model: PosterModel, theme: PosterTheme) {
  const { w, h } = POSTER_SIZE;
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = theme.soft;
  ctx.font = `700 40px ${theme.font}`;
  ctx.fillText(`나의 ${model.year}`, 80, 130);
  ctx.fillStyle = theme.ink;
  ctx.font = `italic 700 210px ${theme.num}`;
  ctx.fillText(model.kmText, 72, 320);
  const kmW = ctx.measureText(model.kmText).width;
  ctx.font = `700 56px ${theme.font}`;
  ctx.fillStyle = theme.soft;
  ctx.fillText("km", 72 + kmW + 24, 320);
  const paths = posterPaths(model, { x: 120, y: 400, w: 840, h: 600 });
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 8;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const points of paths) {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  const col = (w - 160) / model.stats.length;
  model.stats.forEach((stat, index) => {
    const x = 80 + col * index;
    ctx.fillStyle = theme.ink;
    ctx.font = `italic 700 84px ${theme.num}`;
    ctx.fillText(stat.value, x, 1180);
    ctx.fillStyle = theme.soft;
    ctx.font = `700 34px ${theme.font}`;
    ctx.fillText(stat.label, x, 1236);
  });
}
