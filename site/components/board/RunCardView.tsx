"use client";
// ⑳ 인증 카드 그림(20-B1 · 시안 Cert ②~④). 카드 자료(RunCard)를 화면이 SVG 로 그려요 — 그림 파일 0 · 지도 타일 0 · 좌표 0.
// 자리는 lib/runcard layoutCard(1080×1350 칸 · 숫자 자리 = 길이 빈 쪽), 글자는 lib/runcard 표기(5.21 · 28:40 · 5'30").
// 길 모양은 앱이 이미 앞뒤 200m 이상 가린 점(0~1000 칸)이라 여기서는 그대로 그려요. 색은 토큰(tokens.css --rc-*)만.
// 테마는 결제 전 세 가지(로봄 · 미드나잇 · 피치)만 — 자물쇠 없음. 마스코트는 로봄 러너 세 사람 그대로(귀퉁이 표시).
import { useId, useRef, useState, type ReactNode } from "react";
import { cardFaces, cardTheme, type CardFaceKind } from "@/lib/board/cert";
import { KIND_LABEL, kmCardText, layoutCard, paceText, parseDay, routeToCard, timeText, weekdayKo, type RunCard } from "@/lib/runcard";

const W = 1080;
const H = 1350;
const MASCOT = { w: 113, h: 96 };

const cardDay = (date: string) => {
  const day = parseDay(date);
  return day ? `${day[1]}.${day[2]} ${weekdayKo(date)}` : "";
};
/** 그릴 카드: 앱 카드(RunCard) 또는 서버가 돌려준 글 카드(faces 는 서버가 채움 · 손님은 routeLocked). */
type ShownCard = Omit<RunCard, "faces"> & { faces?: readonly string[]; routeLocked?: boolean };
const cardName = (card: ShownCard) => (card.items.length > 1 ? [...new Set(card.items.map((item) => KIND_LABEL[item.kind]))].join(" + ") : card.items[0]?.label ?? "");
const pathOf = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
/** 글 크기 묶음(viewBox 단위): 카드를 작게 그리는 칸(.rc-box · 모아 보기 · 글쓰기 붙인 카드)에서 화면 12px 밑이 되는 묶음만 CSS 가 빼요(runcard.css).
 *  rc-fs1 = 46~54(날짜 · 이름표 · 단위 · 칩 · 로봄) · rc-fs2 = 58~77(이름 · km · 1km마다 숫자 · 작은 기록) · rc-fs3 = 92~108(시간 · 페이스 숫자) · 180 넘는 큰 숫자는 늘 남김.
 *  기본(큰 카드 · 넘겨 보기)은 그대로 다 그려요. */
const fs = (size: number) => (size < 56 ? " rc-fs1" : size < 80 ? " rc-fs2" : size < 150 ? " rc-fs3" : "");

/** 거리 · 시간 · 페이스 글(카드 한 벌 표기) */
function numbers(card: ShownCard) {
  const km = card.total.km;
  const pace = card.items.length === 1 ? card.items[0].pace ?? (km ? card.total.sec / km : 0) : km ? card.total.sec / km : 0;
  return { km: km !== undefined && km > 0 ? kmCardText(km) : "", time: timeText(card.total.sec), pace: pace ? paceText(pace) : "" };
}

/** 카드 이름(화면 읽기용): 면마다 한 벌 — 그림 svg 의 aria-label 과 바깥 이름표(decorative 일 때)가 같이 써요. */
export function cardLabel(card: ShownCard, face: Exclude<CardFaceKind, "locked">): string {
  const n = numbers(card);
  if (face === "route" && card.route) return `길 카드 · ${n.km}km · ${n.time}`;
  if (face === "track") return `트랙 카드 · ${n.time}${n.km ? ` · ${n.km}km` : ""}`;
  if (face === "combo") return `묶음 카드 · 합계 ${timeText(card.total.sec)}`;
  return `기록 카드 · ${n.km ? `${n.km}km · ` : ""}${n.time}`;
}

function Frame({ card, children, label, decorative = false }: { card: ShownCard; children: ReactNode; label: string; decorative?: boolean }) {
  const theme = cardTheme(card.theme);
  const id = `rc${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const name = decorative ? { "aria-hidden": true } : { role: "img", "aria-label": label };
  return (
    <svg className={`rc rc--${theme}`} viewBox={`0 0 ${W} ${H}`} {...name} focusable="false">
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="rc-bg0" />
          <stop offset="1" className="rc-bg1" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} rx="70" fill={`url(#${id}-bg)`} />
      {children}
    </svg>
  );
}

function Head({ card, right }: { card: ShownCard; right?: ReactNode }) {
  return (
    <g>
      <text x="64" y="112" className={`rc-sub rc-t${fs(50)}`} fontSize="50">{cardDay(card.date)}</text>
      <text x="64" y="186" className={`rc-ink rc-t rc-heavy${fs(62)}`} fontSize="62">{cardName(card)}</text>
      {right}
    </g>
  );
}

/** 귀퉁이 표시: 로봄 러너(세 사람 그대로) + 로봄 */
function Mark({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <image href="/brand/robom-logo-96.png" x={x} y={y} width={MASCOT.w} height={MASCOT.h} preserveAspectRatio="xMidYMid meet" />
      <text x={x + MASCOT.w + 14} y={y + 70} className={`rc-ink rc-t rc-heavy${fs(54)}`} fontSize="54">로봄</text>
    </g>
  );
}

function Stat({ x, y, label, value, unit, size = 108, anchor = "start", hero = false }: { x: number; y: number; label: string; value: string; unit?: string; size?: number; anchor?: "start" | "end"; hero?: boolean }) {
  return (
    <g>
      <text x={x} y={y} textAnchor={anchor} className={`rc-sub rc-t rc-bold${fs(50)}`} fontSize="50">{label}</text>
      <text x={x} y={y + size * 1.02} textAnchor={anchor} className={`${hero ? "rc-hero" : "rc-ink"} rc-n${fs(size)}`} fontSize={size}>
        {value}{unit && <tspan className={`rc-sub rc-t rc-bold${fs(50)}`} fontSize="50" dx="8">{unit}</tspan>}
      </text>
    </g>
  );
}

function Dist({ x, y, km, size, anchor = "start" }: { x: number; y: number; km: string; size: number; anchor?: "start" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} className={`rc-hero rc-n${fs(size)}`} fontSize={size}>
      {km}<tspan className={`rc-ink rc-t rc-heavy${fs(Math.max(58, Math.round(size * 0.27)))}`} fontSize={Math.max(58, Math.round(size * 0.27))} dx="8">km</tspan>
    </text>
  );
}

function RouteFace({ card, decorative }: { card: ShownCard; decorative?: boolean }) {
  const layout = layoutCard({ face: "route", size: "feed", route: card.route, side: card.side });
  const n = numbers(card);
  const pts = card.route && layout.routeBox ? routeToCard(card.route.pts, layout.routeBox) : [];
  const left = layout.side === "left";
  const x = left ? layout.numbers.x : layout.numbers.x + layout.numbers.w;
  const anchor = left ? "start" : "end";
  const [s0, s1, s2] = layout.stats;
  const mark = layout.mark ?? { x: 64, y: H - 160, w: 240, h: 64 };
  return (
    <Frame card={card} label={cardLabel(card, "route")} decorative={decorative}>
      <path d={pathOf(pts)} className="rc-route-glow" />
      <path d={pathOf(pts)} className="rc-route" />
      <Head card={card} />
      {n.km && <Dist x={x} y={s0.y + s0.h * 0.78} km={n.km} size={193} anchor={anchor} />}
      <Stat x={x} y={s1.y + 46} label="시간" value={n.time} anchor={anchor} />
      {n.pace && <Stat x={x} y={s2.y + 46} label="페이스" value={n.pace} unit="/km" anchor={anchor} />}
      <Mark x={left ? mark.x : mark.x + mark.w - MASCOT.w - 170} y={mark.y - 20} />
    </Frame>
  );
}

function TrackFace({ card, decorative }: { card: ShownCard; decorative?: boolean }) {
  const n = numbers(card);
  // 트랙(길 모양 대신 장식): 한 바퀴 전체를 둥근 띠로. 지도 · 길 0 · 부분 채움 없음.
  const t = { x: 150, y: 300, w: 780, h: 400 };
  const r = t.h / 2;
  const d = `M${t.x + r} ${t.y}H${t.x + t.w - r}A${r} ${r} 0 0 1 ${t.x + t.w - r} ${t.y + t.h}H${t.x + r}A${r} ${r} 0 0 1 ${t.x + r} ${t.y}Z`;
  return (
    <Frame card={card} label={cardLabel(card, "track")} decorative={decorative}>
      <Head card={card} right={<g className={fs(46).trim()}><rect x={W - 64 - 150} y="70" width="150" height="80" rx="40" className="rc-chip" /><text x={W - 64 - 75} y="124" textAnchor="middle" className="rc-ink rc-t rc-heavy" fontSize="46">실내</text></g>} />
      <path d={d} className="rc-lane" />
      <path d={d} className="rc-track-done" />
      <Stat x={64} y={960} label="시간" value={n.time} size={180} hero />
      {n.km && <Stat x={W - 64} y={1030} label="거리" value={n.km} unit="km" anchor="end" />}
      <Mark x={64} y={H - 150} />
    </Frame>
  );
}

function RecordFace({ card, decorative }: { card: ShownCard; decorative?: boolean }) {
  const n = numbers(card);
  const f = card.fields;
  const laps = (f.laps ?? []).slice(0, 5);
  const fastest = laps.length ? Math.min(...laps) : 0;
  const small = [
    f.cadence !== undefined ? { label: "케이던스", value: String(Math.round(f.cadence)), unit: "spm" } : null,
    f.bestKm !== undefined ? { label: "가장 빠른", value: paceText(f.bestKm) } : null,
    f.monthKm !== undefined ? { label: "이번 달", value: f.monthKm.toFixed(1), unit: "km" } : null,
    f.streak !== undefined ? { label: "연속", value: String(f.streak), unit: "주" } : null,
  ].filter((item): item is { label: string; value: string; unit?: string } => item !== null).slice(0, 3);
  const top = n.km ? 500 : 420;
  return (
    <Frame card={card} label={cardLabel(card, "record")} decorative={decorative}>
      <Head card={card} right={f.nick ? <g className={fs(46).trim()}><rect x={W - 64 - 300} y="70" width="300" height="88" rx="44" className="rc-chip" /><text x={W - 64 - 150} y="128" textAnchor="middle" className="rc-ink rc-t rc-heavy" fontSize="46">{f.nick}</text></g> : undefined} />
      {n.km ? <Dist x={64} y={440} km={n.km} size={270} /> : <text x={64} y={400} className={`rc-hero rc-n${fs(230)}`} fontSize="230">{n.time}</text>}
      {n.km && <Stat x={64} y={top + 20} label="시간" value={n.time} />}
      {n.pace && <Stat x={440} y={top + 20} label="페이스" value={n.pace} unit="/km" />}
      <line x1="64" x2={W - 64} y1={top + 190} y2={top + 190} className="rc-rule" />
      {laps.length > 0 && (
        <g>
          <text x="64" y={top + 270} className={`rc-sub rc-t rc-bold${fs(50)}`} fontSize="50">1km마다</text>
          {laps.map((lap, i) => (
            <text key={i} x={64 + (i * (W - 128)) / Math.max(1, laps.length - 1)} y={top + 350} textAnchor={laps.length === 1 ? "start" : i === 0 ? "start" : i === laps.length - 1 ? "end" : "middle"}
              className={`${lap === fastest && laps.length > 1 ? "rc-line" : "rc-ink"} rc-n${fs(69)}`} fontSize="69">{paceText(lap)}</text>
          ))}
        </g>
      )}
      {small.map((item, i) => (
        <Stat key={item.label} x={64 + i * 330} y={top + (laps.length ? 430 : 270)} label={item.label} value={item.value} unit={item.unit} size={77} />
      ))}
      <Mark x={64} y={H - 150} />
    </Frame>
  );
}

function ComboFace({ card, decorative }: { card: ShownCard; decorative?: boolean }) {
  const rows = card.items.slice(0, 4);
  return (
    <Frame card={card} label={cardLabel(card, "combo")} decorative={decorative}>
      <Head card={card} />
      {rows.map((item, i) => (
        <g key={i}>
          <text x="64" y={330 + i * 150} className={`rc-ink rc-t rc-heavy${fs(62)}`} fontSize="62">{KIND_LABEL[item.kind]}</text>
          <text x={W - 64} y={330 + i * 150} textAnchor="end" className={`rc-ink rc-n${fs(92)}`} fontSize="92">
            {item.km && item.kind !== "strength" ? `${kmCardText(item.km)}km · ${timeText(item.sec)}` : timeText(item.sec)}
          </text>
        </g>
      ))}
      <line x1="64" x2={W - 64} y1={300 + rows.length * 150} y2={300 + rows.length * 150} className="rc-rule" />
      <text x="64" y={400 + rows.length * 150} className={`rc-sub rc-t rc-bold${fs(50)}`} fontSize="50">합계</text>
      <text x="64" y={640 + rows.length * 150} className={`rc-hero rc-n${fs(246)}`} fontSize="246">{timeText(card.total.sec)}</text>
      <Mark x={64} y={H - 150} />
    </Frame>
  );
}

/** 카드 면 하나(길 · 트랙 · 기록 · 묶음). locked 는 HTML(가입 버튼)이라 LockedFace 로.
 *  decorative: 장식(aria-hidden · 이름은 바깥에 cardLabel 로) — 글쓰기 붙인 카드처럼 이름표를 따로 두는 곳. 기본은 그림(role img + 이름). */
export function RunCardFace({ card, face, decorative }: { card: ShownCard; face: Exclude<CardFaceKind, "locked">; decorative?: boolean }) {
  if (face === "route" && card.route) return <RouteFace card={card} decorative={decorative} />;
  if (face === "track") return <TrackFace card={card} decorative={decorative} />;
  if (face === "combo") return <ComboFace card={card} decorative={decorative} />;
  return <RecordFace card={card} decorative={decorative} />;
}

/** 손님: 길 자리 = 회원만 · [가입하고 보기] */
function LockedFace({ card, onJoin }: { card: ShownCard; onJoin: () => void }) {
  return (
    <div className={`rc-lock rc--${cardTheme(card.theme)}`}>
      <span className="rc-lock-ic" aria-hidden="true">
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="18" r="2.4" /><circle cx="18" cy="6" r="2.4" /><path d="M8.4 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.6" /></svg>
      </span>
      <b>회원만</b>
      <button type="button" className="rc-join" onClick={onJoin}>가입하고 보기</button>
    </div>
  );
}

/** 넘겨 보는 카드(글 화면): 폰 = 한 장씩 옆으로 · PC = 두 장 나란히. 점 표시. */
export function CardSwipe({ card, onJoin }: { card: ShownCard; onJoin: () => void }) {
  const faces = cardFaces(card);
  const [at, setAt] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const onScroll = () => {
    const el = strip.current;
    if (!el || !el.firstElementChild) return;
    const w = (el.firstElementChild as HTMLElement).offsetWidth || 1;
    setAt(Math.max(0, Math.min(faces.length - 1, Math.round(el.scrollLeft / w))));
  };
  return (
    <div className="rc-swipe" data-cert-cards={faces.length}>
      <div className="rc-strip" ref={strip} onScroll={onScroll} tabIndex={0} aria-label="인증 카드">
        {faces.map((face, i) => (
          <div key={face} className="rc-slide" data-face={face} aria-roledescription="카드" aria-label={`${i + 1}/${faces.length}`}>
            {face === "locked" ? <LockedFace card={card} onJoin={onJoin} /> : <RunCardFace card={card} face={face} />}
          </div>
        ))}
      </div>
      {faces.length > 1 && (
        <div className="rc-dots" aria-hidden="true">
          {faces.map((face, i) => <i key={face} data-on={i === at || undefined} />)}
        </div>
      )}
    </div>
  );
}

/** 목록 줄 왼쪽 작은 카드(44px · 자료로 그림): 길 · 트랙 · 시간 숫자 */
export function CardThumb({ card, size = 44 }: { card: ShownCard; size?: number }) {
  const theme = cardTheme(card.theme);
  const box = { x: 12, y: 12, w: 76, h: 76 };
  const ar = card.route?.ar ?? 1;
  const fit = ar >= 1 ? { ...box, h: box.w / ar, y: box.y + (box.h - box.w / ar) / 2 } : { ...box, w: box.h * ar, x: box.x + (box.w - box.h * ar) / 2 };
  return (
    <svg className={`rc-thumb rc--${theme}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <rect width="100" height="100" rx="22" className="rc-bg0-fill" />
      {card.route ? <path d={pathOf(routeToCard(card.route.pts, fit))} className="rc-route rc-route--thumb" />
        : card.total.km ? <rect x="16" y="30" width="68" height="40" rx="20" className="rc-track-done rc-track--thumb" />
          : <text x="50" y="62" textAnchor="middle" className="rc-ink rc-n" fontSize="30">{timeText(card.total.sec)}</text>}
    </svg>
  );
}
