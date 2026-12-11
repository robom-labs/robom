// 기록 공유 카드(MASTER_PLAN_V2 ⑥-5 "공유 카드: canvas 로 그림을 만들어 Web Share(폰) · 저장(PC)").
// 여기는 ① 카드에 놓을 것(글 · 숫자 · 길 선)과 자리 계산 ② 그것을 canvas 에 그리기 ③ 공유 · 저장 가운데 무엇을 할지 고르기.
// 색은 화면이 CSS 토큰에서 읽어 넘겨요(여기에 색 값을 적지 않아요). 지도 바탕은 그리지 않아요(길 모양만).
import { formatFullDay } from "../dates";
import { clockText, paceText } from "../insights/format";

export const CARD_SIZES = { square: { w: 1080, h: 1080 }, story: { w: 1080, h: 1920 } } as const;
export type CardShape = keyof typeof CARD_SIZES;

export type CardRun = {
  date: string;
  km: number;
  sec: number;
  /** 지도 선([위도, 경도]). 없으면 길 모양 없이 숫자만 */
  line?: readonly (readonly [number, number])[];
  /** 깬 개인 최고 이름표("5K" · "가장 긴 달리기"). 없으면 안 보여요 */
  best?: string | null;
  /** 제목(없으면 날짜만) */
  title?: string | null;
};

export type CardStat = { label: string; value: string; unit: string };
export type CardModel = {
  shape: CardShape;
  w: number;
  h: number;
  /** 위 작은 글: 날짜 */
  date: string;
  title: string | null;
  /** 큰 숫자: 거리 */
  big: { value: string; unit: string };
  /** 아래 숫자 0~2칸(시간 · 페이스). 보여 줄 것(CardShow)에 따라 줄어요 */
  stats: CardStat[];
  /** 개인 최고 이름표 */
  badge: string | null;
  /** 길 모양: 카드 좌표의 점들(없으면 빈 배열) · 그 상자 */
  path: [number, number][];
  box: { x: number; y: number; w: number; h: number };
  /** 아래 서명 */
  mark: string;
  /** 파일 이름 */
  file: string;
  /** 이미지 설명(대체 글 · 공유 글) */
  alt: string;
};

/** 거리 글자: 10km 아래는 소수 둘째, 그 위는 첫째 자리까지. 끝의 0 은 남겨요(5.00 · 21.1). */
export const kmText = (km: number) => (km < 10 ? km.toFixed(2) : km.toFixed(1));

/** 위도 · 경도 선 → 상자 안 점들(비율을 지키고 가운데에). 점이 2개보다 적으면 빈 배열. */
export function fitLine(line: readonly (readonly [number, number])[], box: { x: number; y: number; w: number; h: number }): [number, number][] {
  const points = line.filter((point) => Number.isFinite(point[0]) && Number.isFinite(point[1]));
  if (points.length < 2) return [];
  const midLat = points.reduce((sum, point) => sum + point[0], 0) / points.length;
  // 경도 1도는 위도가 높을수록 짧아요: 가로를 cos(위도)만큼 줄여 모양이 눌리지 않게
  const kx = Math.cos((midLat * Math.PI) / 180);
  const xs = points.map((point) => point[1] * kx);
  const ys = points.map((point) => -point[0]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  if (spanX === 0 && spanY === 0) return [];
  const scale = Math.min(spanX > 0 ? box.w / spanX : Infinity, spanY > 0 ? box.h / spanY : Infinity);
  const offX = box.x + (box.w - spanX * scale) / 2;
  const offY = box.y + (box.h - spanY * scale) / 2;
  return xs.map((x, index) => [Math.round((offX + (x - minX) * scale) * 10) / 10, Math.round((offY + (ys[index] - minY) * scale) * 10) / 10]);
}

/** 카드에 보여 줄 것(⑱-9 기록): 시간만 · 시간 + 거리 · 전부(시간 · 거리 · 페이스). 몸 자료(심박 등)는 어느 것에도 안 실어요. */
export type CardShow = "time" | "timeKm" | "all";
export const CARD_SHOWS: readonly CardShow[] = ["time", "timeKm", "all"];
export const CARD_SHOW_NAME: Record<CardShow, string> = { time: "시간만", timeKm: "시간 + 거리", all: "전부" };
/** show · line(지도 선, 기본 꺼짐) · kind(대체 글의 종류 이름). opts 를 안 주면 예전 그대로(거리 · 시간 · 페이스 · 선). */
export type CardOptions = { show?: CardShow; line?: boolean; kind?: string };

/** 이 기록으로 만들 수 있는 보기(거리가 없으면 시간만). */
export const cardShowsFor = (run: Pick<CardRun, "km" | "sec">): CardShow[] => (!(run.sec > 0) ? [] : run.km > 0 ? [...CARD_SHOWS] : ["time"]);

/** 기록 → 카드에 놓을 것. 거리 · 시간이 말이 안 되면 null(가짜 카드를 만들지 않아요). */
export function cardModel(run: CardRun, shape: CardShape = "square", opts?: CardOptions): CardModel | null {
  const show = opts?.show ?? "all";
  if (!(run.sec > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(run.date)) return null;
  if (show === "time") return timeModel(run, shape, opts);
  if (!(run.km > 0)) return null;
  const { w, h } = CARD_SIZES[shape];
  const pad = 96;
  const box = shape === "square" ? { x: pad, y: 440, w: w - pad * 2, h: 340 } : { x: pad, y: 760, w: w - pad * 2, h: 620 };
  const date = formatFullDay(run.date);
  const time = clockText(run.sec);
  const pace = paceText(run.sec / run.km);
  const title = run.title?.trim() ? run.title.trim().slice(0, 20) : null;
  return {
    shape, w, h, date, title,
    big: { value: kmText(run.km), unit: "km" },
    stats: show === "timeKm" ? [{ label: "시간", value: time, unit: "" }] : [{ label: "시간", value: time, unit: "" }, { label: "페이스", value: pace, unit: "/km" }],
    badge: run.best?.trim() ? `개인 최고 · ${run.best.trim()}` : null,
    path: run.line && (!opts || opts.line) ? fitLine(run.line, box) : [],
    box,
    mark: "로봄 · robom.kr",
    file: `robom-${run.date}-${kmText(run.km)}km.png`,
    alt: show === "timeKm" ? `${date} ${opts?.kind ?? "달리기"} ${kmText(run.km)}km, 시간 ${time}` : `${date} ${opts?.kind ?? "달리기"} ${kmText(run.km)}km, 시간 ${time}, 1km 페이스 ${pace}`,
  };
}

/** 시간만: 큰 숫자 = 시간, 거리 · 페이스 · 선 없음. */
function timeModel(run: CardRun, shape: CardShape, opts?: CardOptions): CardModel {
  const { w, h } = CARD_SIZES[shape];
  const pad = 96;
  const box = shape === "square" ? { x: pad, y: 440, w: w - pad * 2, h: 340 } : { x: pad, y: 760, w: w - pad * 2, h: 620 };
  const date = formatFullDay(run.date);
  const time = clockText(run.sec);
  const title = run.title?.trim() ? run.title.trim().slice(0, 20) : null;
  return {
    shape, w, h, date, title,
    big: { value: time, unit: "" },
    stats: [],
    badge: null,
    path: [],
    box,
    mark: "로봄 · robom.kr",
    file: `robom-${run.date}-${time.replace(/:/g, "-")}.png`,
    alt: `${date} ${opts?.kind ?? "달리기"} ${time}`,
  };
}

/** 화면이 CSS 토큰에서 읽어 주는 색 · 글꼴. */
export type CardTheme = { bg: string; ink: string; soft: string; accent: string; onAccent: string; font: string };

/** 그리는 데 쓰는 canvas 기능만(브라우저의 CanvasRenderingContext2D 가 이 모양이에요). */
export type Ctx = {
  fillStyle: unknown; strokeStyle: unknown; font: string; textAlign: string; textBaseline: string; lineWidth: number; lineJoin: string; lineCap: string;
  fillRect(x: number, y: number, w: number, h: number): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): { width: number };
  beginPath(): void; moveTo(x: number, y: number): void; lineTo(x: number, y: number): void; stroke(): void; fill(): void;
  arc(x: number, y: number, r: number, from: number, to: number): void;
};

/** 카드 그리기. 글이 가로를 넘으면 글자를 줄여요(잘리지 않게). */
export function drawCard(ctx: Ctx, model: CardModel, theme: CardTheme) {
  const { w, h } = model;
  const pad = 96;
  const text = (value: string, x: number, y: number, size: number, weight: number, color: string, maxW = w - pad * 2) => {
    let px = size;
    ctx.font = `${weight} ${px}px ${theme.font}`;
    while (px > 24 && ctx.measureText(value).width > maxW) {
      px -= 4;
      ctx.font = `${weight} ${px}px ${theme.font}`;
    }
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
    return ctx.measureText(value).width;
  };
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const top = model.shape === "square" ? 150 : 260;
  text(model.date, pad, top, 40, 500, theme.soft);
  if (model.title) text(model.title, pad, top + 64, 48, 700, theme.ink);
  const bigY = top + (model.shape === "square" ? 250 : 330);
  const bigW = text(model.big.value, pad, bigY, model.shape === "square" ? 200 : 240, 800, theme.ink, w - pad * 2 - 140);
  if (model.big.unit) text(model.big.unit, pad + bigW + 18, bigY, 64, 700, theme.soft, 120);

  if (model.path.length >= 2) {
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 10;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    model.path.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    for (const [point, color] of [[model.path[0], theme.ink], [model.path[model.path.length - 1], theme.accent]] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(point[0], point[1], 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const statY = model.box.y + model.box.h + (model.shape === "square" ? 130 : 200);
  model.stats.forEach((stat, index) => {
    const x = pad + index * ((w - pad * 2) / 2);
    text(stat.label, x, statY - 84, 34, 500, theme.soft, (w - pad * 2) / 2 - 24);
    const used = text(stat.value, x, statY, 84, 800, theme.ink, (w - pad * 2) / 2 - 110);
    if (stat.unit) text(stat.unit, x + used + 10, statY, 36, 600, theme.soft, 90);
  });

  if (model.badge) {
    ctx.font = `700 34px ${theme.font}`;
    const bw = Math.min(w - pad * 2, ctx.measureText(model.badge).width + 56);
    const by = top - 108;
    ctx.fillStyle = theme.accent;
    ctx.fillRect(w - pad - bw, by, bw, 64);
    ctx.textAlign = "center";
    text(model.badge, w - pad - bw / 2, by + 45, 34, 700, theme.onAccent, bw - 32);
    ctx.textAlign = "left";
  }
  ctx.textAlign = "right";
  text(model.mark, w - pad, h - 72, 32, 600, theme.soft);
  ctx.textAlign = "left";
}

/** 무엇을 할 수 있나: 파일 공유가 되면 share(폰), 아니면 save(PC · 공유가 막힌 곳). */
/** nav 는 브라우저 Navigator(canShare(data: ShareData)) 그대로 받아요 — 메서드 꼴이라 File[] 쪽도 맞아요. 시험은 가짜 nav. */
export function shareWay(nav: { canShare?(data: { files: File[] }): boolean; share?: unknown } | null | undefined, file: File): "share" | "save" {
  try {
    return nav && typeof nav.share === "function" && typeof nav.canShare === "function" && nav.canShare({ files: [file] }) ? "share" : "save";
  } catch {
    return "save";
  }
}
