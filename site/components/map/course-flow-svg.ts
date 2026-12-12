// 코스 선 + 달리는 방향(v2 ⑯-5, 시안 Races 판 "코스 지도 한 벌")을 SVG 글로 만든다 — 그린 지도(KoreaMap)와 네이버 지도 덧그림이 같이 쓴다.
// 좌표는 화면 px(부르는 쪽이 위도·경도 → px 로 바꿔 준다). 화살표는 화면에서 every px 마다라 확대·축소해도 간격이 같다.
// 한 바퀴: 선 + 흰 ‹ 화살표 + 흐르는 빛 + 출발 ▶(남색 원) + 도착 체크 깃발 · 왕복: 가는 줄(코랄) · 오는 줄(연한 코랄) 나란히 + 반환점 ↩
// 여러 바퀴: 선 한 번 + 칩 "× N바퀴" · 방향 모름: 선만(화살표 · 빛 · ▶ 없음 — 틀린 방향을 그리지 않는다).
// 흐르는 빛(.cflow-flow)은 "움직임 줄이기"에서 꺼진다(korea-map.css). 글 이름표("출발 · 도착")는 붙이지 않는다.
import { arrowMarks, flowDash, offsetRight, pathD, screenLength, type FlowPoint, type FlowShape, type ScreenPoint } from "@/lib/course-flow";

export const FLOW_COLOR = "#f35f46";
export const FLOW_BACK_COLOR = "#f58a75";
const NAVY = "#1d3047";

export type FlowSvgOptions = {
  /** 선 굵기(px). */
  width?: number;
  /** 선 색(종목 색). 오는 줄은 옅게. */
  color?: string;
  backColor?: string;
  /** 화살표 간격(px, 60~80). */
  every?: number;
  /** 출발 ▶ · 도착 깃발 · 반환점 ↩ · 바퀴 칩을 그릴지. */
  marks?: boolean;
};

const n1 = (value: number) => value.toFixed(1);

function chevrons(points: readonly ScreenPoint[], every: number, size: number, stroke: number) {
  return arrowMarks(points, every, every * 0.45).map((m) =>
    `<path d="M${n1(-size)} ${n1(-size)}L${n1(size * 0.75)} 0L${n1(-size)} ${n1(size)}" transform="translate(${n1(m.x)} ${n1(m.y)}) rotate(${n1(m.angle)})" fill="none" stroke="#fff" stroke-width="${n1(stroke)}" stroke-linecap="round" stroke-linejoin="round"/>`,
  ).join("");
}

function startDot([x, y]: ScreenPoint, angle: number) {
  return `<g class="cflow-start" transform="translate(${n1(x)} ${n1(y)})"><circle r="10" fill="${NAVY}" stroke="#fff" stroke-width="2.5"/><path d="M-3.5 -5L5 0L-3.5 5z" fill="#fff" transform="rotate(${n1(angle)})"/></g>`;
}

function flag([x, y]: ScreenPoint) {
  return `<g class="cflow-end" transform="translate(${n1(x)} ${n1(y)}) scale(.9)"><ellipse cx="0" cy="1" rx="6" ry="2.2" fill="${NAVY}" opacity=".2"/><path d="M0 0V-27" stroke="${NAVY}" stroke-width="2.6" stroke-linecap="round"/><path d="M1 -27h19v13h-19z" fill="#fff" stroke="${NAVY}" stroke-width="1.6"/><path d="M1 -27h6.3v4.3h-6.3z M13.7 -27h6.3v4.3h-6.3z M7.3 -22.7h6.4v4.4h-6.4z M1 -18.3h6.3v4.3h-6.3z M13.7 -18.3h6.3v4.3h-6.3z" fill="${NAVY}"/></g>`;
}

function turnMark([x, y]: ScreenPoint, km: number | undefined) {
  const label = km != null ? `<g transform="translate(0 21)"><rect x="-22" y="-10" width="44" height="20" rx="10" fill="#fff" stroke="${NAVY}" stroke-width="1.4"/><text y="4.4" text-anchor="middle" font-size="12.5" font-weight="800" fill="${NAVY}">${km}km</text></g>` : "";
  return `<g class="cflow-turn" transform="translate(${n1(x)} ${n1(y)})"><circle r="12" fill="#fff" stroke="${NAVY}" stroke-width="2.2"/><path d="M-5 3h6a3.6 3.6 0 0 0 0 -7.2h-5 M-2.2 -6.6l-2.8 2.4 2.8 2.4" fill="none" stroke="${NAVY}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${label}</g>`;
}

function lapChip([x, y]: ScreenPoint, laps: number) {
  const text = `× ${laps}바퀴`;
  const w = 16 + text.length * 9;
  return `<g class="cflow-laps" transform="translate(${n1(x + 16)} ${n1(y - 30)})"><rect x="0" y="-11" width="${w}" height="22" rx="11" fill="${NAVY}"/><text x="${w / 2}" y="4.5" text-anchor="middle" font-size="12" font-weight="900" fill="#fff">${text}</text></g>`;
}

/**
 * 코스 한 개의 SVG 조각(<g>…</g>). project 는 [위도, 경도] → 화면 px.
 * 돌려준 글은 <svg> 안에 그대로 넣는다(그린 지도는 scale(unit) 안에, 네이버 덧그림은 px 그대로).
 */
export function flowSvg(shape: FlowShape, project: (point: FlowPoint) => ScreenPoint, options: FlowSvgOptions = {}) {
  const width = options.width ?? 5;
  const color = options.color ?? FLOW_COLOR;
  const back = options.backColor ?? FLOW_BACK_COLOR;
  const every = options.every ?? 70;
  const out: string[] = [];
  const two = shape.kind === "outback";
  const legs = shape.legs.map((leg) => {
    const px = leg.path.map(project);
    // 가는 줄 · 오는 줄은 사이가 보이게 나란히(시안: 두 줄 사이 틈).
    return { back: leg.back, px: two ? offsetRight(px, width * 0.95) : px };
  });
  for (const leg of legs) {
    const d = pathD(leg.px);
    out.push(`<path d="${d}" fill="none" stroke="#fff" stroke-width="${n1(width + 4)}" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>`);
  }
  for (const leg of legs) {
    const d = pathD(leg.px);
    out.push(`<path class="cflow-line" d="${d}" fill="none" stroke="${leg.back ? back : color}" stroke-width="${n1(width)}" stroke-linecap="round" stroke-linejoin="round"/>`);
    if (!shape.arrows) continue;
    out.push(chevrons(leg.px, every, Math.max(3.2, width * 0.62), Math.max(1.8, width * 0.34)));
    const dash = flowDash(screenLength(leg.px), every * 3);
    out.push(`<path class="cflow-flow" d="${d}" pathLength="${dash.pathLength}" fill="none" stroke="#fff" stroke-width="${n1(width * 0.5)}" stroke-linecap="round" stroke-dasharray="${dash.dasharray}" opacity=".95"/>`);
  }
  if (options.marks !== false && legs.length && legs[0].px.length > 1) {
    const first = legs[0].px;
    const s = project(shape.start);
    const e = project(shape.end);
    if (shape.arrows) shape.turns.forEach((turn, i) => out.push(turnMark(project(turn), shape.turnKms[i])));
    if (shape.arrows) {
      // 도착 깃발: 출발과 같은 자리면 ▶ 왼쪽 위로 비켜 둘 다 보이게.
      out.push(flag(shape.sameEnds ? [s[0] - 15, s[1] - 9] : e));
      const a = first.find((p) => Math.hypot(p[0] - first[0][0], p[1] - first[0][1]) > 8) ?? first[1];
      out.push(startDot(s, (Math.atan2(a[1] - first[0][1], a[0] - first[0][0]) * 180) / Math.PI));
    }
    if (shape.laps > 1) out.push(lapChip(s, shape.laps));
  }
  return `<g class="cflow" data-kind="${shape.kind}">${out.join("")}</g>`;
}
