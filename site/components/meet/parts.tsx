// 모임·톡방에서 같이 쓰는 작은 부품: 선 아이콘, 러닝 온도 알약, 날짜 칸, 얼굴 동그라미, 참석 버튼, 그린 작은 지도.
// 러닝 온도는 모임·톡방(사람을 만나는 곳)에서만 보이고, 레벨과 나란히 두지 않는다(24판 §7).
import type { ReactNode, SVGProps } from "react";
import type { Place } from "@/data/places";
import { tempBand } from "@/data/meet-temp";
import { ROOM_LIMIT, ROOM_LIMIT_PREMIUM, RUN_LIMIT, RUN_LIMIT_PREMIUM, RUNNERS, SANCTION_PREVIEW, whenOf, type Meet, type Runner } from "@/data/meet-preview";

type P = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number };
function make(children: ReactNode) {
  return function Icon({ size = 18, ...rest }: P) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>
        {children}
      </svg>
    );
  };
}

export const IcThermo = make(<><path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0z" /><path d="M12 9v6.5" /></>);
export const IcChat = make(<path d="M20 12a7.5 7.5 0 0 1-10.9 6.7L4 20l1.3-4.4A7.5 7.5 0 1 1 20 12z" />);
export const IcFlag = make(<><path d="M5 21V4" /><path d="M5 4.5c2.5-1.3 5-1.3 7.5 0s5 1.3 6.5 0v9c-1.5 1.3-4 1.3-6.5 0s-5-1.3-7.5 0" /></>);
export const IcSend = make(<><path d="M21 3 10 14" /><path d="m21 3-6.5 18-4.5-7-7-4.5z" /></>);
export const IcEyeOff = make(<><path d="M3 3l18 18" /><path d="M10.6 5.1A10 10 0 0 1 12 5c5 0 8.5 4.2 9.5 7a12 12 0 0 1-2.6 3.7M6.5 6.6A12 12 0 0 0 2.5 12c1 2.8 4.5 7 9.5 7a9.6 9.6 0 0 0 4.6-1.2" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>);
export const IcShield = make(<path d="M12 3 5 6v5.5c0 4.3 3 7.8 7 9.5 4-1.7 7-5.2 7-9.5V6z" />);
export const IcExit = make(<><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" /><path d="M15 16l4-4-4-4M19 12H9" /></>);
export const IcHeart = make(<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" />);
export const IcReply = make(<><path d="M9 7 4 12l5 5" /><path d="M4 12h10a6 6 0 0 1 6 6v1" /></>);
export const IcThumb = make(<><path d="M7 11v9H4v-9z" /><path d="M7 11l4-7c1.6 0 2.5 1.2 2.2 2.7L12.6 10H18a2 2 0 0 1 2 2.3l-1.1 6A2 2 0 0 1 16.9 20H7" /></>);
export const IcUsers = make(<><circle cx="9" cy="8" r="3.2" /><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5" /><path d="M15.5 5.2a3 3 0 0 1 0 5.6M18 14.8c1.6.7 2.6 2.3 3 4.7" /></>);
export const IcPlus = make(<path d="M12 5v14M5 12h14" />);
export const IcUmbrella = make(<><path d="M3 12a9 9 0 0 1 18 0z" /><path d="M12 12v6.5a2 2 0 0 1-4 0" /><path d="M12 3v0" /></>);
export const IcPin = make(<><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>);
export const IcCal = make(<><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M8 3v4M16 3v4M4 10h16" /></>);
export const IcCheck = make(<path d="m5 12.5 4.5 4.5L19 7.5" />);
export const IcClose = make(<path d="M6 6l12 12M18 6 6 18" />);
export const IcBack = make(<path d="M15 5l-7 7 7 7" />);
export const IcInfo = make(<><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5M12 7.8v.2" /></>);
export const IcLock = make(<><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>);
export const IcPhone = make(<><rect x="7" y="2.8" width="10" height="18.4" rx="2.4" /><path d="M11 18h2" /></>);
export const IcMap = make(<><path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z" /><path d="M9 4v14M15 6v14" /></>);
export const IcRoute = make(<><circle cx="6" cy="18" r="2.3" /><circle cx="18" cy="6" r="2.3" /><path d="M8.3 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.7" /></>);
export const IcSmile = make(<><circle cx="12" cy="12" r="8.5" /><path d="M8.5 14c.9 1.4 2.1 2 3.5 2s2.6-.6 3.5-2" /><path d="M9 9.5v.5M15 9.5v.5" /></>);
export const IcSearch = make(<><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>);

/** 진짜 자료(로그인 회원) 화면에서는 서버 닉네임·온도 목록을 쓴다(components/meet/live.tsx). 미리 보기에서는 비어 있다. */
let liveRunners: Map<string, Runner> | null = null;
export function setLiveRunners(map: Map<string, Runner> | null) {
  liveRunners = map;
}

/** 이름으로 예시 러너를 찾는다. 목록에 없으면 처음 온도(36.5°)의 러너로 본다. */
export function runnerOf(name: string): Runner {
  if (liveRunners) return liveRunners.get(name) ?? { name, initial: name.slice(0, 1), color: "#5c6b80", temp: 36.5, area: "", meets: 0 };
  return RUNNERS[name] ?? { name, initial: name.slice(0, 1), color: "#5c6b80", temp: 37.0, area: "", meets: 0 };
}

/** 러닝 온도 알약(24판 §15-12): 소수점 한 자리 + 색 구간 + 한 단어(조심·보통·따뜻·뜨거움). 레벨 옆에는 두지 않는다. */
export function TempPill({ value, big = false, label = false, word = true }: { value: number; big?: boolean; label?: boolean; word?: boolean }) {
  const band = tempBand(value);
  return (
    <span className={`mt-temp${big ? " mt-temp--big" : ""}`} data-band={band.band} role="img" aria-label={`러닝 온도 ${value.toFixed(1)}도 ${band.word}`}>
      <IcThermo size={big ? 18 : 13} strokeWidth={2.2} />
      {label && <span className="mt-temp-lb" aria-hidden="true">러닝 온도</span>}
      <b className="num" aria-hidden="true">{value.toFixed(1)}°</b>
      {word && <span className="mt-temp-word" aria-hidden="true">{band.word}</span>}
    </span>
  );
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const runner = runnerOf(name);
  return <span className="mt-ava" style={{ width: size, height: size, background: runner.color, fontSize: Math.max(12, Math.round(size * 0.42)) }} aria-hidden="true">{runner.initial}</span>;
}

const WEEKEND = new Set(["토", "일"]);

/** 날짜 칸: 위 "12월", 가운데 날, 아래 요일. 주말은 산호, 평일은 남색. */
export function DateBlock({ meet, small = false }: { meet: Pick<Meet, "month" | "day" | "weekday">; small?: boolean }) {
  return (
    <span className={`mt-date${small ? " mt-date--sm" : ""}`} data-weekend={WEEKEND.has(meet.weekday) || undefined} aria-hidden="true">
      <small>{meet.month}월</small>
      <b className="num">{meet.day}</b>
      {!small && <small>{meet.weekday}요일</small>}
    </span>
  );
}

/** 정모 날짜(24판 §15-7): 큰 글씨 "토 오전 7:00" / 작은 글씨 "12월 14일 · 3일 뒤". */
export function When({ meet, className = "mt-when" }: { meet: Pick<Meet, "month" | "day" | "weekday" | "time"> & { diff?: number }; className?: string }) {
  const when = whenOf(meet);
  return <span className={className}><b>{when.big}</b><small>{when.small}</small></span>;
}

/** 참석 버튼. 고른 정모 칸에서만 산호 채움(primary), 다른 곳은 흰 바탕 산호 테두리. 참석한 뒤에는 어디서나 초록 "참석함 ✓". */
export function AttendButton({ joined, onClick, primary = false, size = "sm", label = "참석", block = false, name }: { joined: boolean; onClick: () => void; primary?: boolean; size?: "sm" | "md" | "lg"; label?: string; block?: boolean; name: string }) {
  const cls = ["ui-btn", size !== "md" && `ui-btn--${size}`, block && "ui-btn--block", joined ? "mt-att mt-att--on" : primary ? "ui-btn--primary" : "mt-att"].filter(Boolean).join(" ");
  return (
    <button type="button" className={cls} aria-pressed={joined} onClick={onClick} aria-label={joined ? `${name} 참석함, 누르면 참석 취소` : `${name} 참석하기`}>
      {joined ? <>참석함 <IcCheck size={15} strokeWidth={2.6} /></> : label}
    </button>
  );
}

/** 참석 막대(참석 수 / 정원). */
export function GoingBar({ going, cap }: { going: number; cap: number }) {
  return (
    <span className="mt-going">
      <span className="mt-going-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, (going / cap) * 100)}%` }} /></span>
      <span>참석 <b>{going}</b> / {cap}명</span>
    </span>
  );
}

/**
 * 네이버 지도 길찾기(도착지 = 이 장소의 진짜 좌표). 출발지는 비워 두어 네이버 지도가 내 위치로 채운다.
 * 새 네이버 지도 주소는 좌표를 웹 메르카토르(EPSG:3857, 미터)로 받는다.
 */
export function naverDirectionsUrl(place: Pick<Place, "name" | "lat" | "lng">) {
  const R = 6378137;
  const x = (place.lng * Math.PI / 180) * R;
  const y = Math.log(Math.tan(Math.PI / 4 + (place.lat * Math.PI / 180) / 2)) * R;
  return `https://map.naver.com/p/directions/-/${x.toFixed(1)},${y.toFixed(1)},${encodeURIComponent(place.name)},,/-/walk`;
}

/**
 * 작은 그린 지도(네이버 지도를 못 불러올 때 대신 보여 준다). 핀은 진짜 장소 자리(가운데)이고 바탕은 장소 종류(강변·공원·호수·해변…)에 맞춘 그림이다.
 * 실제 위치는 아래 "네이버 지도에서 보기"로 연다. 네이버 지도 열쇠가 생기면 이 자리를 WebMap 으로 바꾼다.
 */
export function MiniMap({ place, spot, height = 132 }: { place: Place; spot: string; height?: number }) {
  const water = place.kind === "강변" ? "river" : place.kind === "호수" ? "lake" : place.kind === "해변" ? "coast" : null;
  return (
    <svg className="mt-map" viewBox="0 0 320 140" style={{ height }} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`${place.name} ${spot} 위치 그림 지도 (위도 ${place.lat.toFixed(3)}, 경도 ${place.lng.toFixed(3)})`}>
      <rect width="320" height="140" fill="#f3efe7" />
      {place.kind !== "해변" && <rect x="186" y="10" width="110" height="44" rx="10" fill="#dcefd7" />}
      {(place.kind === "공원" || place.kind === "숲길" || place.kind === "운동장") && <rect x="24" y="74" width="120" height="52" rx="12" fill="#d3ebcd" />}
      {water === "river" && <path d="M-10 112 C 60 92, 120 120, 190 98 S 300 74, 340 82 L340 150 L-10 150Z" fill="#cfe3f6" />}
      {water === "lake" && <ellipse cx="160" cy="92" rx="88" ry="30" fill="#cfe3f6" />}
      {water === "coast" && <path d="M-10 96 C 70 84, 150 104, 230 88 S 320 80, 340 86 L340 150 L-10 150Z" fill="#cfe3f6" />}
      <path d="M-10 46 L 340 62" stroke="#fff" strokeWidth="9" />
      <path d="M-10 46 L 340 62" stroke="#f6d98a" strokeWidth="3" />
      <path d="M96 -10 L 120 150" stroke="#fff" strokeWidth="7" />
      <path d="M250 -10 L 230 150" stroke="#fff" strokeWidth="5" />
      {place.kind === "숲길" && <path d="M20 30 C 90 40, 120 70, 300 112" stroke="#9cc98f" strokeWidth="6" fill="none" strokeLinecap="round" />}
      <g transform="translate(160 76)">
        <ellipse cx="0" cy="4" rx="9" ry="3" fill="rgba(29,48,71,.18)" />
        <path d="M0 2 C -10 -10, -13 -14, -13 -22 a13 13 0 0 1 26 0 c0 8-3 12-13 24z" fill="#e2401f" stroke="#fff" strokeWidth="2.5" />
        <circle cx="0" cy="-22" r="4.6" fill="#fff" />
      </g>
      <g transform="translate(12 112)">
        <rect width={Math.min(200, 30 + spot.length * 14.5)} height="20" rx="10" fill="#fff" />
        <text x="12" y="14" fontSize="13.5" fontWeight="800" fill="#1d3047">{spot}</text>
      </g>
    </svg>
  );
}

/** 톡방 한도 막대: 사전 체험 톡방 3개 중 몇 개 참여 + 운영 중인 크루방(1개).
 *  premium=false: 이름표(사전 체험 · 프리미엄)와 프리미엄 한도 글을 빼고 개수만(open 단계 /meet/feed/ — 22-M1 몫이 새 쪽으로 늘지 않게). */
export function RoomLimit({ used, run, limit = ROOM_LIMIT, runLimit = RUN_LIMIT, premium = true }: { used: number; run?: number; limit?: number | null; runLimit?: number | null; premium?: boolean }) {
  // 프리미엄 한도 글은 무료 한도에 닿았을 때만(3-1 C). limit null = 무제한(운영이 서버 표에서 비웠을 때): 막대 없이 "12개 · 무제한". 프리미엄 숫자(30·5)는 막대 없이 "12 / 30개".
  return (
    <div className="mt-limit">
      {premium && <span className="mt-limit-tag">{limit === null || limit > ROOM_LIMIT ? "프리미엄" : "사전 체험"}</span>}
      <span>톡방 참여</span>
      <span className="mt-limit-n">{limit === null ? <><b>{used}</b>개 · 무제한</> : <><b>{used}</b> / {limit}개</>}</span>
      {limit !== null && limit <= 10 && <span className="mt-limit-bar" aria-hidden="true">{Array.from({ length: limit }, (_, index) => <i key={index} data-on={index < used || undefined} />)}</span>}
      {run !== undefined && <span className="mt-limit-run">운영 <b>{run}</b>{runLimit === null ? "개 · 무제한" : ` / ${runLimit}개`}{premium && limit === ROOM_LIMIT && used >= limit && ` · 프리미엄 참여 ${ROOM_LIMIT_PREMIUM} · 운영 ${RUN_LIMIT_PREMIUM}`}</span>}
    </div>
  );
}

export type PreviewState = "normal" | "sanction" | "teen";
export const PREVIEW_STATES = [
  { value: "normal" as const, label: "보통" },
  { value: "sanction" as const, label: "제재 중" },
  { value: "teen" as const, label: "만 19세 미만" },
];

/** 만 14~18세: 모임 잠김. */
export function AgeLock({ children }: { children?: ReactNode }) {
  return (
    <section className="mt-lock ui-card" aria-labelledby="mt-lock-h">
      <span className="mt-lock-ic"><IcLock size={28} /></span>
      <h2 id="mt-lock-h">만 19세부터</h2>
      <p>정모 · 크루방 · 톡방 모두 만 19세 이상</p>
      <p className="mt-lock-sub">달리기 기록 · 훈련 · 대회는 그대로</p>
      {children}
    </section>
  );
}

/** 제재 중: 글쓰기·톡방 들어가기·만들기·정모 열기 막힘. */
export function SanctionBar({ appealed, onAppeal, info = SANCTION_PREVIEW }: { appealed: boolean; onAppeal: () => void; info?: { stage: string; left: string; until: string; reason: string } }) {
  return (
    <div className="mt-sanction" role="status">
      <IcShield size={20} />
      <span className="mt-sanction-t"><b>{info.stage}{info.left ? ` · ${info.left} 남음` : ""}</b><small>{info.until} · {info.reason} 신고 확정 · 글쓰기·들어가기·만들기·정모 열기 막힘</small></span>
      <button type="button" className="ui-btn ui-btn--sm ui-btn--secondary" onClick={onAppeal} disabled={appealed}>{appealed ? "이의 신청함" : "이의 신청 · 1번"}</button>
    </div>
  );
}

export function OfficialBadge() {
  return <span className="mt-official">공식</span>;
}
