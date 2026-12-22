// 달리기 한 장(시안 2판 LogC): 숫자 · 지도 · 사진 세 모양, 1080×1350. 싣는 것은 날짜 · 거리 · 시간 · 페이스뿐(심박 등 몸 자료 없음).
// 지도 모양은 네이버 지도를 그림으로 떼어 쓸 수 없어 달린 선만 그려요. 선은 [지도]를 골랐을 때만 나가요(집 앞이 드러날 수 있음).
import { clockText } from "@/lib/insights/format";
import { fitLine, kmText } from "./index";

export type RunLook = "number" | "map" | "photo";
export const RUN_LOOK_NAME: Record<RunLook, string> = { number: "숫자", map: "지도", photo: "사진" };
export const RUN_CARD = { w: 1080, h: 1350 } as const;
export type RunCardModel = { day: string; big: string; unit: string; sub: string[]; line: readonly (readonly [number, number])[]; file: string; alt: string };

const WEEK = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];

/** 거리가 없으면(시간만 잰 달리기) 시간이 큰 숫자. 둘 다 없으면 null. */
export function runCard(run: { date: string; km: number; sec: number; line?: readonly (readonly [number, number])[] }): RunCardModel | null {
  if (!(run.km > 0) && !(run.sec > 0)) return null;
  const [y, m, d] = run.date.split("-").map(Number);
  const day = `${m}월 ${d}일 ${WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}`;
  const time = run.sec > 0 ? clockText(run.sec) : null;
  const pace = run.km > 0 && run.sec > 0 ? `${clockText(Math.round(run.sec / run.km))}/km` : null;
  const big = run.km > 0 ? kmText(run.km) : time!;
  const unit = run.km > 0 ? "km" : "";
  const sub = run.km > 0 ? [time, pace].filter((text): text is string => Boolean(text)) : [];
  return { day, big, unit, sub, line: run.line ?? [], file: `robom-${run.date}-run.png`, alt: [day, `${big}${unit}`, ...sub].join(" ") };
}

/** 고를 수 있는 모양: 달린 선이 있어야 지도. */
export const looksFor = (model: RunCardModel): RunLook[] => (model.line.length >= 2 ? ["number", "map", "photo"] : ["number", "photo"]);

type Draw = CanvasRenderingContext2D;
export type RunCardParts = { navy: string; ink: string; paper: string; field: string; accent: string; font: string; num: string; logo: CanvasImageSource | null; photo: { image: CanvasImageSource; w: number; h: number } | null };

/** 해 뜰 녘 강변 길(내 사진을 안 골랐을 때 바탕). 사람 없음. */
function dawn(ctx: Draw, w: number, h: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, "#27466f"); sky.addColorStop(0.65, "#e98a5b"); sky.addColorStop(1, "#f6c58a");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffe6bb"; ctx.beginPath(); ctx.arc(w * 0.68, h * 0.36, 92, 0, Math.PI * 2); ctx.fill();
  const hill = (y: number, amp: number, color: string) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 20) ctx.lineTo(x, h * y + Math.sin(x / 170 + y * 9) * amp + Math.sin(x / 61) * amp * 0.25);
    ctx.lineTo(w, h); ctx.fill();
  };
  hill(0.46, 34, "#46618a"); hill(0.54, 24, "#24405f"); hill(0.64, 12, "#152a45");
  ctx.fillStyle = "#1f3a5c"; ctx.beginPath(); ctx.moveTo(w * 0.62, h * 0.65); ctx.lineTo(w * 0.7, h * 0.65); ctx.lineTo(w * 1.05, h); ctx.lineTo(w * 0.42, h); ctx.fill();
}

/** 글이 칸을 넘으면 글자를 줄여요(잘리지 않게). */
function big(ctx: Draw, model: RunCardModel, x: number, y: number, size: number, max: number, parts: RunCardParts) {
  let px = size;
  do { ctx.font = `italic 700 ${px}px ${parts.num}`; px -= 8; } while (ctx.measureText(model.big).width > max && px > 80);
  ctx.fillText(model.big, x, y);
  const width = ctx.measureText(model.big).width;
  if (model.unit) { ctx.font = `600 ${Math.round(size * 0.24)}px ${parts.font}`; ctx.globalAlpha = 0.72; ctx.fillText(model.unit, x + width + 22, y); ctx.globalAlpha = 1; }
}

function mark(ctx: Draw, parts: RunCardParts, x: number, y: number, color = parts.accent) {
  if (parts.logo) ctx.drawImage(parts.logo, x, y - 58, 76, 76);
  ctx.fillStyle = color; ctx.font = `italic 900 50px ${parts.font}`; ctx.fillText("로봄", x + (parts.logo ? 88 : 0), y);
}

export function drawRunCard(ctx: Draw, model: RunCardModel, look: RunLook, parts: RunCardParts) {
  const { w, h } = RUN_CARD;
  const pad = 84;
  ctx.textBaseline = "alphabetic"; ctx.textAlign = "left"; ctx.lineJoin = "round"; ctx.lineCap = "round";
  const sub = (x: number, y: number) => { ctx.font = `700 54px ${parts.num}`; let at = x; for (const text of model.sub) { ctx.fillText(text, at, y); at += ctx.measureText(text).width + 48; } };
  const day = (x: number, y: number) => { ctx.globalAlpha = 0.72; ctx.font = `600 46px ${parts.font}`; ctx.fillText(model.day, x, y); ctx.globalAlpha = 1; };
  if (look === "map") {
    const field = 760;
    ctx.fillStyle = parts.paper; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = parts.field; ctx.fillRect(0, 0, w, field);
    const path = fitLine(model.line, { x: 130, y: 110, w: w - 260, h: field - 220 });
    const trace = () => { ctx.beginPath(); path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
    ctx.strokeStyle = parts.paper; ctx.lineWidth = 30; trace();
    ctx.strokeStyle = parts.accent; ctx.lineWidth = 15; trace();
    const dot = ([x, y]: [number, number], fill: string) => { ctx.fillStyle = parts.accent; ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill(); };
    if (path.length) { dot(path[path.length - 1], parts.paper); dot(path[0], parts.accent); }
    ctx.fillStyle = parts.ink;
    day(pad, field + 112);
    big(ctx, model, pad - 6, field + 330, 230, w - pad * 2 - 130, parts);
    ctx.fillStyle = parts.ink; sub(pad, field + 440);
    mark(ctx, parts, w - pad - 200, h - 76);
    return;
  }
  if (look === "photo") {
    if (parts.photo) {
      const scale = Math.max(w / parts.photo.w, h / parts.photo.h);
      ctx.drawImage(parts.photo.image, (w - parts.photo.w * scale) / 2, (h - parts.photo.h * scale) / 2, parts.photo.w * scale, parts.photo.h * scale);
    } else dawn(ctx, w, h);
    const shade = ctx.createLinearGradient(0, h * 0.45, 0, h);
    shade.addColorStop(0, "rgba(10,18,30,0)"); shade.addColorStop(1, "rgba(10,18,30,.82)");
    ctx.fillStyle = shade; ctx.fillRect(0, h * 0.45, w, h * 0.55);
    ctx.fillStyle = "#fff";
    day(pad, h - 420); big(ctx, model, pad - 6, h - 190, 240, w - pad * 2 - 130, parts); sub(pad, h - 84);
    mark(ctx, parts, pad, 140, "#fff");
    return;
  }
  ctx.fillStyle = parts.navy; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#fff";
  day(pad, 160); big(ctx, model, pad - 6, 780, 300, w - pad * 2 - 150, parts); sub(pad, 900);
  mark(ctx, parts, pad, h - 90, "#fff");
}
