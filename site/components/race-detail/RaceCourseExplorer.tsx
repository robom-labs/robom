"use client";
// 대회 상세 "코스" 칸(MASTER_PLAN §15-23): 종목 버튼 → 그 종목 코스 지도. 주소에 ?course=half 를 남겨 공유·새로고침해도 같은 종목.
// 기본 종목: 주소 → 내 종목(내 대회로 고른 종목) → 코스가 있는 가장 긴 종목. 손님은 내 대회에서 누른 종목이 내 종목(이 브라우저에 기억).
// 코스 선이 없는 종목(공식 코스 발표 전·그림이 대략적·트레일 GPX 없음)도 같은 틀: 같은 크기 지도에 출발·도착 장소 핀,
// 같은 단추(장소 보기·크게 보기), 출처 줄 자리에 이유 + 공식 쪽, 구간 목록 자리에 "공식 코스도 보기"·"코스 공개 알림". 선은 지어내지 않는다.
// 지도: 끌기·⌘/Ctrl+휠·손가락 모으기·+/−, "코스 전체 보기", "크게 보기"(화면 가득, 휠 바로 확대, Esc로 닫기, 초점 가둠).
// 지도 아래: 구간 목록(누르면 그 지점으로), 높이 그래프(있을 때만, 손을 올리면 지도에 같은 점). 풀이·출처 글은 지도 아래에 두지 않고
// 지도 오른쪽 아래 ⓘ 하나에(v2 규칙 8). 선이 없는 종목: 장소를 알면 핀 + 종목 거리 반지름 원, 모르면 핀 이름 없이 "?" 원 + "장소 미정".
import { noDot } from "@/lib/no-dot";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { RaceCourse, VenueBasis, VenueNote } from "@/data/race-detail-courses";
import { CourseThumb } from "./CourseThumb";
import { courseCredit, courseOptions, distGroup, kmText, labelKm, pickCourse, radiusKmFor, segmentKms, elevationAt, totalClimb } from "@/lib/race-course";
import { useGuestDistancePick, useMyRaceDistance } from "@/lib/race-prefs";
import { A } from "@/components/ui";
import { InfoDot } from "@/components/InfoDot";
import { CourseMap, useCourseGeometry, type CourseMapAction, type CourseMapCommand, type CourseRing } from "./CourseMap";
import type { LiveRace } from "./live";
import "./course-explorer.css";

const svgIcon = (d: string, size = 16) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={d} /></svg>
);
const IC_FIT = "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M8 14.5l3-4 2.5 2.5L16 9.5";
const IC_BIG = "M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7";
const IC_CLOSE = "M6 6l12 12M18 6L6 18";
const IC_EXT = "M14 4.5h5.5V10M19.5 4.5l-8 8M18 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H10";
const IC_MAP = "M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4zM9 4v14M15 6v14";
const IC_PIN = "M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z";

/** 코스 선이 없는 종목의 출발·도착 장소(서버에서 정함). exact: 공식 안내의 장소를 좌표로 확인함(아니면 시·군·구 자리 = 장소 미정). */
export type VenueSpot = {
  name: string | null;
  lat: number;
  lng: number;
  exact: boolean;
  /** "서울 마포구" — 장소 미정일 때 둘레 원의 지역. */
  placeLabel: string;
  /** 장소 미정일 때 둘레 원 반지름(km): 시·군·구 가운데면 작게, 시·도 가운데면 크게. */
  areaKm: number;
  /** 좌표를 확인한 날(exact 일 때). */
  checked: string | null;
  /** 링크할 공식 쪽(코스 안내 또는 공식 사이트). */
  url: string;
  /** 대회 전체 이유(종목이 없을 때 등). */
  reason: string | null;
  /** 올해 코스가 아직일 때 지난 대회 코스 설명(공식 글). */
  lastCourse?: { text: string; edition: string } | null;
  /** 종목마다 이유·출발 장소. */
  events: Readonly<Record<string, VenueNote>>;
  /** 좌표 근거(race-venues.json basis). 없으면 공식으로 본다. */
  basis?: VenueBasis | null;
};
/** 공식이 아닌 좌표에 붙이는 작은 칩(이름표만 짧게). 확인된 공식 장소는 칩 없음. 풀이("지난 대회 장소 기준")는 지도 ⓘ 안에(④-1). */
const BASIS_CHIP: Partial<Record<VenueBasis, string>> = { "last-year": "지난 대회", approx: "대략 위치" };
const BASIS_NOTE: Partial<Record<VenueBasis, string>> = { "last-year": "지난 대회 장소 기준" };
export const VENUE_HEADLINE = "출발, 도착 장소";

/** 장소 핀 하나를 코스 지도에 넘길 모양(선 길이 0). 종목·자리가 같으면 같은 것을 돌려준다. */
function venueCourse(raceId: string, label: string, lat: number, lng: number): RaceCourse {
  return { raceId, source: "traced_official_image", edition: 0, checked: "", distanceLabel: label, distanceKm: 0, summary: "", line: [[lat, lng], [lat, lng]], direction: "unknown" };
}

/** 종목 하나의 장소 보기 값: 이유·핀 자리·핀 글자·원·출처.
 *  장소 좌표를 확인했으면 핀(장소 이름) + 종목 거리 반지름 점선 원(칩 "10K · 반지름 2.5km", 거리 없는 종목은 원 없이 1.5km 범위).
 *  확인 못 했으면(시·군·구·시·도 가운데) 그 자리를 장소처럼 가리키지 않는다: 핀·이름 없이 둘레 점 원 + "?" + 칩 "장소 미정"(v2 5 대회 B-1). */
function venueView(raceId: string, label: string, spot: VenueSpot) {
  const own = spot.events[label];
  const lat = own?.lat ?? spot.lat, lng = own?.lng ?? spot.lng;
  const name = own?.name ?? spot.name;
  const exact = Boolean(own?.lat) || spot.exact;
  const credit: string[] = [];
  let ring: CourseRing | null;
  // 종목 자기 좌표가 있으면 그 종목은 공식 안내에서 온 것으로 본다.
  const basis = exact && !own?.lat && spot.basis ? spot.basis : null;
  if (exact) {
    credit.push("출발, 도착 장소 핀");
    if (basis && BASIS_NOTE[basis]) credit.push(BASIS_NOTE[basis]);
    if (spot.checked) { const [, m, d] = spot.checked.split("-").map(Number); credit.push(`${m}/${d} 확인`); }
    credit.push("© OpenStreetMap 기여자");
    const km = labelKm(label);
    const radiusKm = km ? radiusKmFor(km) : null;
    ring = radiusKm ? { radiusKm, tone: "dash", chip: `${label}, 반지름 ${kmText(radiusKm)}km` } : null;
  } else ring = { radiusKm: spot.areaKm, tone: "dot", chip: spot.placeLabel };
  return {
    course: venueCourse(raceId, label, lat, lng),
    // 핀 글자는 짧게(괄호 설명은 요약 줄에만). 장소 미정이면 핀 글자 없음(null).
    pin: exact ? (name ? name.replace(/\s*\(.*\)\s*$/, "") || name : "출발, 도착") : null,
    ring,
    exact,
    name: name ?? (exact ? null : spot.placeLabel),
    last: spot.lastCourse ?? null,
    basisChip: basis ? BASIS_CHIP[basis] ?? null : null,
    reason: own?.reason ?? spot.reason ?? null,
    url: own?.url ?? spot.url,
    credit,
  };
}

type Props = {
  raceId: string;
  raceName: string;
  officialUrl: string;
  distances: readonly { label: string }[];
  courses: readonly RaceCourse[];
  live: LiveRace;
  /** 코스 선이 없는 종목(또는 종목이 없는 대회)에서 보여 줄 출발·도착 장소. */
  venue: VenueSpot;
};

/** 종목 버튼 글자: 하프·풀은 거리까지("하프 21.1km"). */
function tabText(label: string, course: RaceCourse | null) {
  if (course && /^(하프|풀)$/.test(label)) return `${label} ${kmText(course.distanceKm)}km`;
  return label;
}

const onPop = (change: () => void) => { window.addEventListener("popstate", change); return () => window.removeEventListener("popstate", change); };
/** 주소의 ?course= (서버 렌더에서는 null → 가장 긴 코스, 브라우저에서 주소 값으로 바뀜). */
function useUrlCourse() {
  return useSyncExternalStore(onPop, () => new URLSearchParams(window.location.search).get("course"), () => null);
}

export function RaceCourseExplorer({ raceId, raceName, officialUrl, distances, courses, live, venue }: Props) {
  const options = useMemo(() => courseOptions(distances, courses), [distances, courses]);
  const mine = useMyRaceDistance(raceId);
  const pickMine = useGuestDistancePick(raceId);
  const query = useUrlCourse();
  const [picked, setPicked] = useState<string | null>(null);
  const auto = pickCourse(options, { query, mine });
  const current = options.find((item) => item.slug === picked) ?? auto;
  const course = current?.course ?? null;
  const spotLabel = current?.label ?? "코스";
  const currentGroup = current ? distGroup(current.label, course?.distanceKm) : undefined;
  const spot = useMemo(() => (course ? null : venueView(raceId, spotLabel, venue)), [course, raceId, spotLabel, venue]);
  const [hoverKm, setHoverKm] = useState<number | null>(null);
  const [command, setCommand] = useState<CourseMapCommand | null>(null);
  const [big, setBig] = useState(false);
  const bigOpener = useRef<HTMLButtonElement>(null);
  const n = useRef(0);
  const send = useCallback((cmd: CourseMapAction) => { n.current += 1; setCommand({ ...cmd, n: n.current }); }, []);

  const choose = (slug: string) => {
    if (slug === current?.slug) return;
    setPicked(slug);
    setHoverKm(null);
    // 손님: 내 대회(예시 러너의 대회 포함)에서 고른 종목이 내 종목이 된다(대회 목록과 같은 저장 · 회원은 그대로).
    const label = options.find((item) => item.slug === slug)?.label;
    if (pickMine && label) pickMine(label);
    const url = new URL(window.location.href);
    url.searchParams.set("course", slug);
    window.history.replaceState(window.history.state, "", url);
  };

  const tabs = (
    <div className="rcx-tabs" role="group" aria-label="종목별 코스">
      {options.map((item) => (
        <button key={item.slug} type="button" className="rcx-tab" data-slug={item.slug} data-g={distGroup(item.label, item.course?.distanceKm)} data-wait={item.course ? undefined : ""} aria-pressed={item.slug === current?.slug} onClick={() => choose(item.slug)}>
          <CourseThumb line={item.course?.line ?? null} />
          <b>{tabText(item.label, item.course)}</b>
          {mine === item.label && <i className="rcx-tab-mine">내 종목</i>}
          {!item.course && <i className="rcx-tab-wait">장소만</i>}
        </button>
      ))}
    </div>
  );

  return (
    <div className="rcx" data-course={current?.slug} data-g={currentGroup}>
      {options.length > 1 && tabs}
      {course ? (
        <CourseBody
          course={course}
          raceName={raceName}
          officialUrl={course.officialCourseUrl ?? officialUrl}
          hoverKm={hoverKm}
          setHoverKm={setHoverKm}
          command={command}
          send={send}
          onBig={() => setBig(true)}
          bigOpener={bigOpener}
        />
      ) : spot && (
        <VenueBody
          spot={spot}
          label={spotLabel}
          raceName={raceName}
          live={live}
          command={command}
          send={send}
          onBig={() => setBig(true)}
          bigOpener={bigOpener}
        />
      )}
      {big && (course || spot) && (
        <BigCourse
          course={course ?? spot!.course}
          venue={course ? null : spot}
          credit={course ? courseCreditNode(course, course.officialCourseUrl ?? officialUrl) : venueCreditNode(spot!)}
          raceName={raceName}
          tabs={options.length > 1 ? tabs : null}
          hoverKm={hoverKm}
          setHoverKm={setHoverKm}
          onClose={() => { setBig(false); requestAnimationFrame(() => bigOpener.current?.focus()); }}
        />
      )}
    </div>
  );
}

/** 한 줄 요약: "월드컵대교를 지나 되돌아오는 한강 왕복 · 반환 4.9km · 급수 3곳". 모르는 것은 적지 않는다. */
function summaryParts(course: RaceCourse, turnKm: number | null) {
  const parts: string[] = [];
  if (turnKm != null) parts.push(`반환 ${kmText(turnKm)}km`);
  if (course.elevation && course.elevation.length > 1) parts.push(`오르막 +${totalClimb(course.elevation)}m`);
  if (course.water?.length) parts.push(`급수 ${course.water.length}곳`);
  return parts;
}

function Segments({ course, total, hoverKm, onPick, vertical }: { course: RaceCourse; total: number; hoverKm: number | null; onPick: (km: number) => void; vertical?: boolean }) {
  const marks = segmentKms(course.distanceKm);
  return (
    <ol className={`rcx-seg${vertical ? " rcx-seg--col" : ""}`} aria-label="구간, 누르면 지도 이동">
      {marks.map((km, index) => {
        const at = index === marks.length - 1 ? total : km;
        const name = index === 0 ? "출발" : index === marks.length - 1 ? "도착" : null;
        const on = hoverKm != null && Math.abs(hoverKm - at) < 0.05;
        return (
          <li key={km}>
            <button type="button" aria-pressed={on} onClick={() => onPick(at)} aria-label={`${kmText(km)}km${name ? ` ${name}` : ""} 지점으로 지도 이동`}>
              <span className="num">{kmText(km)}</span><em>km</em>{name && <small>{name}</small>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Elevation({ course, hoverKm, setHoverKm }: { course: RaceCourse; hoverKm: number | null; setHoverKm: (km: number | null) => void }) {
  const elevation = course.elevation;
  if (!elevation || elevation.length < 2) return null;
  const W = 640, H = 140, P = 30;
  const heights = elevation.map(([, m]) => m);
  const low = Math.min(...heights);
  const top = Math.max(low + 50, Math.max(...heights));
  const km = elevation[elevation.length - 1][0] || course.distanceKm;
  const X = (d: number) => P + (d / km) * (W - P * 2);
  const Y = (m: number) => H - 22 - ((m - low) / (top - low)) * (H - 40);
  const line = elevation.map(([d, m], index) => `${index ? "L" : "M"}${X(d).toFixed(1)} ${Y(m).toFixed(1)}`).join(" ");
  const onMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * W;
    setHoverKm(Math.round(Math.min(km, Math.max(0, ((x - P) / (W - P * 2)) * km)) * 10) / 10);
  };
  const at = hoverKm != null ? { x: X(Math.min(km, hoverKm)), y: Y(elevationAt(elevation, hoverKm)) } : null;
  return (
    <figure className="rd-elev rcx-elev">
      <figcaption><b>오르막 그래프</b><small>오르막 다 합쳐 +{totalClimb(elevation)}m</small><InfoDot label="높이 자료"><span>위성 지형 자료, 다리, 터널 오차</span></InfoDot></figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`오르막 그래프: 가장 낮은 곳 ${Math.round(low)}m, 가장 높은 곳 ${Math.round(Math.max(...heights))}m`} onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHoverKm(null)}>
        <path d={`${line} L${X(km)} ${H - 22} L${X(0)} ${H - 22} Z`} className="rd-elev-fill" />
        <path d={line} className="rd-elev-line" />
        {at && <><path d={`M${at.x.toFixed(1)} 10V${H - 22}`} className="rcx-elev-ln" /><circle cx={at.x} cy={at.y} r={6} className="rcx-elev-dot" /></>}
        <text x={P} y={H - 6} className="rd-elev-axis">출발</text>
        <text x={W - P} y={H - 6} textAnchor="end" className="rd-elev-axis">{kmText(course.distanceKm)}km</text>
      </svg>
    </figure>
  );
}

/** ⓘ 안의 코스 출처: "공식 코스 그림을 따라 그린 선 · 2027 대회 기준 · 12/7 확인 · © OpenStreetMap 기여자" + 공식 코스도. */
function courseCreditNode(course: RaceCourse, officialUrl: string) {
  return (
    <span className="rcx-src">
      <span>{courseCredit(course).join(", ")}</span>
      <A className="rcx-src-link" href={officialUrl}>공식 코스도{svgIcon(IC_EXT, 13)}</A>
    </span>
  );
}

/** ⓘ 안의 장소 출처·선이 없는 까닭. */
function venueCreditNode(spot: ReturnType<typeof venueView>) {
  return (
    <span className="rcx-src">
      {spot.credit.length > 0 && <span>{spot.credit.join(", ")}</span>}
      {spot.reason && <span className="rcx-why">{spot.reason}</span>}
      <A className="rcx-src-link" href={spot.url}>공식 페이지{svgIcon(IC_EXT, 13)}</A>
    </span>
  );
}

function CourseBody({ course, raceName, officialUrl, hoverKm, setHoverKm, command, send, onBig, bigOpener }: {
  course: RaceCourse; raceName: string; officialUrl: string; hoverKm: number | null; setHoverKm: (km: number | null) => void;
  command: CourseMapCommand | null; send: (cmd: CourseMapAction) => void; onBig: () => void; bigOpener: React.RefObject<HTMLButtonElement | null>;
}) {
  const geo = useCourseGeometry(course);
  const pick = (km: number) => { setHoverKm(Math.round(km * 10) / 10); send({ kind: "focus", km }); };
  return (
    <>
      <p className="rcx-sum"><b>{noDot(course.summary)}</b>{summaryParts(course, geo.turn?.km ?? null).map((part) => <span key={part}>{part}</span>)}</p>
      <div className="rcx-map">
        <CourseMap course={course} label={`${raceName} ${course.distanceLabel} 코스 지도`} wheel="cooperative" hoverKm={hoverKm} onHoverKm={setHoverKm} command={command} credit={courseCreditNode(course, officialUrl)} />
        <div className="rcx-mapbtns">
          <button type="button" className="rcx-mbtn rcx-fit" onClick={() => send({ kind: "fit" })}>{svgIcon(IC_FIT, 15)}코스 전체 보기</button>
          <button ref={bigOpener} type="button" className="rcx-mbtn rcx-big" aria-haspopup="dialog" onClick={onBig}>{svgIcon(IC_BIG, 15)}크게 보기</button>
        </div>
      </div>
      <Segments course={course} total={geo.total} hoverKm={hoverKm} onPick={pick} />
      <Elevation course={course} hoverKm={hoverKm} setHoverKm={setHoverKm} />
      <p className="sr-only" aria-live="polite">{hoverKm != null ? `${kmText(hoverKm)}km 지점` : ""}</p>
    </>
  );
}

const noHover = () => {};

/** 코스 선이 없는 종목: 코스와 같은 틀(요약 줄 · 같은 크기 지도 + 단추 · 출처 줄 · 아래 줄)에 장소 핀만. */
function VenueBody({ spot, label, raceName, command, send, onBig, bigOpener }: {
  spot: ReturnType<typeof venueView>; label: string; raceName: string; live: LiveRace;
  command: CourseMapCommand | null; send: (cmd: CourseMapAction) => void; onBig: () => void; bigOpener: React.RefObject<HTMLButtonElement | null>;
}) {
  return (
    <div className="rcx-wait" data-venue="">
      <p className="rcx-sum"><b>{spot.last ? `${spot.last.edition} 코스` : spot.exact ? VENUE_HEADLINE : "열리는 곳"}</b>{spot.last && <span>{spot.last.text}</span>}{spot.name && <span>{noDot(spot.name)}</span>}{spot.basisChip && <em className="rcx-basis" data-basis="">{spot.basisChip}</em>}</p>
      <div className="rcx-map">
        <CourseMap course={spot.course} venue={{ label: spot.pin, ring: spot.ring }} label={`${raceName} ${label} ${spot.exact ? "출발, 도착 장소" : "장소 미정"} 지도`} wheel="cooperative" hoverKm={null} onHoverKm={noHover} command={command} credit={venueCreditNode(spot)} />
        <div className="rcx-mapbtns">
          <button type="button" className="rcx-mbtn rcx-fit" onClick={() => send({ kind: "fit" })}>{svgIcon(IC_PIN, 15)}장소 보기</button>
          <button ref={bigOpener} type="button" className="rcx-mbtn rcx-big" aria-haspopup="dialog" onClick={onBig}>{svgIcon(IC_BIG, 15)}크게 보기</button>
        </div>
      </div>
      <div className="rd-course-actions">
        <A className="ui-btn ui-btn--secondary" href={spot.url}>{svgIcon(IC_MAP, 17)}공식 코스도 보기{svgIcon(IC_EXT, 15)}</A>
      </div>
    </div>
  );
}

/** 크게 보기: 화면 가득 지도(휠 바로 확대). Esc·닫기로 닫고, 초점은 안에서만 돈다. */
function BigCourse({ course, venue, credit, raceName, tabs, hoverKm, setHoverKm, onClose }: {
  course: RaceCourse; venue: ReturnType<typeof venueView> | null; credit: ReactNode; raceName: string; tabs: ReactNode; hoverKm: number | null; setHoverKm: (km: number | null) => void; onClose: () => void;
}) {
  const geo = useCourseGeometry(course);
  const titleId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [command, setCommand] = useState<CourseMapCommand | null>(null);
  const n = useRef(0);
  const send = (cmd: CourseMapAction) => { n.current += 1; setCommand({ ...cmd, n: n.current }); };
  useEffect(() => {
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => { root.style.overflow = before; };
  }, []);
  const onKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); return; }
    if (event.key !== "Tab" || !boxRef.current) return;
    const focusable = [...boxRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"], svg[tabindex="0"]')].filter((node) => !node.closest("[hidden]"));
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  return createPortal(
    <div className="rcx-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={boxRef} onKeyDown={onKey}>
      <div className="rcx-dialog-head">
        <div className="rcx-dialog-title"><small>{raceName}</small><b id={titleId}>{venue ? `${course.distanceLabel === "코스" ? "" : `${course.distanceLabel} `}${venue.exact ? "출발, 도착 장소" : "장소 미정"}` : `${tabText(course.distanceLabel, course)} 코스`}</b></div>
        {tabs}
        <span className="rcx-dialog-sp" />
        <button ref={closeRef} type="button" className="rcx-close" onClick={onClose}>{svgIcon(IC_CLOSE, 16)}닫기<kbd>Esc</kbd></button>
      </div>
      <div className="rcx-dialog-map">
        <CourseMap course={course} venue={venue ? { label: venue.pin, ring: venue.ring } : undefined} label={`${raceName} ${course.distanceLabel} ${venue ? "출발, 도착 장소" : "코스"} 큰 지도`} wheel="direct" hoverKm={venue ? null : hoverKm} onHoverKm={venue ? noHover : setHoverKm} command={command} credit={credit} />
        <div className="rcx-mapbtns">
          <button type="button" className="rcx-mbtn rcx-fit" onClick={() => send({ kind: "fit" })}>{venue ? <>{svgIcon(IC_PIN, 15)}장소 보기</> : <>{svgIcon(IC_FIT, 15)}코스 전체 보기</>}</button>
        </div>
      </div>
      <div className="rcx-dialog-foot">
        {venue ? (
          <p className="rcx-sum rcx-dialog-venue"><b>{VENUE_HEADLINE}</b>{venue.name && <span>{noDot(venue.name)}</span>}{venue.basisChip && <em className="rcx-basis" data-basis="">{venue.basisChip}</em>}</p>
        ) : (
          <Segments course={course} total={geo.total} hoverKm={hoverKm} onPick={(km) => { setHoverKm(Math.round(km * 10) / 10); send({ kind: "focus", km }); }} />
        )}
      </div>
    </div>,
    document.body,
  );
}
