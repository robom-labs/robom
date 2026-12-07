"use client";
// 대회 상세 "코스" 칸(MASTER_PLAN §15-23): 종목 버튼 → 그 종목 코스 지도. 주소에 ?course=half 를 남겨 공유·새로고침해도 같은 종목.
// 기본 종목: 주소 → 내 종목(내 대회로 고른 종목) → 코스가 있는 가장 긴 종목. 코스가 없는 종목은 흐린 버튼 + "코스 준비 중",
// 누르면 출발 장소 지도 + "공식 코스도 보기" + "코스 공개되면 알림".
// 지도: 끌기·⌘/Ctrl+휠·손가락 모으기·+/−, "코스 전체 보기", "크게 보기"(화면 가득, 휠 바로 확대, Esc로 닫기, 초점 가둠).
// 지도 아래: 구간 목록(누르면 그 지점으로), 높이 그래프(있을 때만, 손을 올리면 지도에 같은 점), 한 줄 요약, 출처.
import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { courseCredit, totalClimb, type RaceCourse } from "@/data/race-detail-courses";
import { courseOptions, kmText, pickCourse, segmentKms, elevationAt } from "@/lib/race-course";
import { useMyRaceDistance } from "@/lib/race-prefs";
import { A } from "@/components/ui";
import { CourseMap, useCourseGeometry, type CourseMapAction, type CourseMapCommand } from "./CourseMap";
import { CourseAlertButton, type LiveRace } from "./live";
import "./course-explorer.css";

const svgIcon = (d: string, size = 16) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={d} /></svg>
);
const IC_FIT = "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M8 14.5l3-4 2.5 2.5L16 9.5";
const IC_BIG = "M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7";
const IC_CLOSE = "M6 6l12 12M18 6L6 18";
const IC_EXT = "M14 4.5h5.5V10M19.5 4.5l-8 8M18 14v4.5a1 1 0 0 1-1 1H5.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H10";
const IC_MAP = "M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4zM9 4v14M15 6v14";

type Props = {
  raceId: string;
  raceName: string;
  officialUrl: string;
  distances: readonly { label: string }[];
  courses: readonly RaceCourse[];
  live: LiveRace;
  /** 코스가 없는 종목을 골랐을 때의 출발 장소 지도(서버에서 만든 것). */
  startMap: ReactNode;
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

export function RaceCourseExplorer({ raceId, raceName, officialUrl, distances, courses, live, startMap }: Props) {
  const options = useMemo(() => courseOptions(distances, courses), [distances, courses]);
  const mine = useMyRaceDistance(raceId);
  const query = useUrlCourse();
  const [picked, setPicked] = useState<string | null>(null);
  const auto = pickCourse(options, { query, mine });
  const current = options.find((item) => item.slug === picked) ?? auto;
  const course = current?.course ?? null;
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
    const url = new URL(window.location.href);
    url.searchParams.set("course", slug);
    window.history.replaceState(window.history.state, "", url);
  };

  const tabs = (
    <div className="rcx-tabs" role="group" aria-label="종목별 코스">
      {options.map((item) => (
        <button key={item.slug} type="button" className="rcx-tab" data-slug={item.slug} data-wait={item.course ? undefined : ""} aria-pressed={item.slug === current?.slug} onClick={() => choose(item.slug)}>
          <b>{tabText(item.label, item.course)}</b>
          {mine === item.label && <i className="rcx-tab-mine">내 종목</i>}
          {!item.course && <i className="rcx-tab-wait">코스 준비 중</i>}
        </button>
      ))}
    </div>
  );

  return (
    <div className="rcx" data-course={current?.slug}>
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
      ) : (
        <div className="rcx-wait">
          <p className="rcx-sum"><b>{current ? `${current.label} 코스 준비 중` : "코스 공개 전"}</b><span>출발 장소만 표시</span></p>
          {startMap}
          <div className="rd-course-actions">
            <A className="ui-btn ui-btn--secondary" href={officialUrl}>{svgIcon(IC_MAP, 17)}공식 코스도 보기{svgIcon(IC_EXT, 15)}</A>
            <CourseAlertButton race={live} />
          </div>
        </div>
      )}
      {big && course && (
        <BigCourse
          course={course}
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

/** 한 줄 요약: "월드컵대교를 지나 되돌아오는 한강 왕복 · 반환 4.9km · 급수대 위치 공개 전". */
function summaryParts(course: RaceCourse, turnKm: number | null) {
  const parts: string[] = [];
  if (turnKm != null) parts.push(`반환 ${kmText(turnKm)}km`);
  if (course.elevation && course.elevation.length > 1) parts.push(`오르막 +${totalClimb(course.elevation)}m`);
  parts.push(course.water?.length ? `급수 ${course.water.length}곳` : "급수대 위치 공개 전");
  return parts;
}

function Segments({ course, total, hoverKm, onPick, vertical }: { course: RaceCourse; total: number; hoverKm: number | null; onPick: (km: number) => void; vertical?: boolean }) {
  const marks = segmentKms(course.distanceKm);
  return (
    <ol className={`rcx-seg${vertical ? " rcx-seg--col" : ""}`} aria-label="구간 · 누르면 지도 이동">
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
      <figcaption><b>오르막 그래프</b><small>오르막 다 합쳐 +{totalClimb(elevation)}m · 위성 지형 자료 · 다리·터널 오차</small></figcaption>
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

function Credit({ course, officialUrl }: { course: RaceCourse; officialUrl: string }) {
  return (
    <p className="rcx-src">
      {courseCredit(course).map((part, index, all) => <Fragment key={part}><span>{part}{index < all.length - 1 && " ·"}</span>{" "}</Fragment>)}
      <A className="rcx-src-link" href={officialUrl}>공식 코스도{svgIcon(IC_EXT, 13)}</A>
    </p>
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
      <p className="rcx-sum"><b>{course.summary}</b>{summaryParts(course, geo.turn?.km ?? null).map((part) => <span key={part}>{part}</span>)}</p>
      <div className="rcx-map">
        <CourseMap course={course} label={`${raceName} ${course.distanceLabel} 코스 지도`} wheel="cooperative" hoverKm={hoverKm} onHoverKm={setHoverKm} command={command} />
        <div className="rcx-mapbtns">
          <button type="button" className="rcx-mbtn rcx-fit" onClick={() => send({ kind: "fit" })}>{svgIcon(IC_FIT, 15)}코스 전체 보기</button>
          <button ref={bigOpener} type="button" className="rcx-mbtn rcx-big" aria-haspopup="dialog" onClick={onBig}>{svgIcon(IC_BIG, 15)}크게 보기</button>
        </div>
      </div>
      <Credit course={course} officialUrl={officialUrl} />
      <Segments course={course} total={geo.total} hoverKm={hoverKm} onPick={pick} />
      <Elevation course={course} hoverKm={hoverKm} setHoverKm={setHoverKm} />
      <p className="sr-only" aria-live="polite">{hoverKm != null ? `${kmText(hoverKm)}km 지점` : ""}</p>
    </>
  );
}

/** 크게 보기: 화면 가득 지도(휠 바로 확대). Esc·닫기로 닫고, 초점은 안에서만 돈다. */
function BigCourse({ course, raceName, tabs, hoverKm, setHoverKm, onClose }: {
  course: RaceCourse; raceName: string; tabs: ReactNode; hoverKm: number | null; setHoverKm: (km: number | null) => void; onClose: () => void;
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
        <div className="rcx-dialog-title"><small>{raceName}</small><b id={titleId}>{tabText(course.distanceLabel, course)} 코스</b></div>
        {tabs}
        <span className="rcx-dialog-sp" />
        <button ref={closeRef} type="button" className="rcx-close" onClick={onClose}>{svgIcon(IC_CLOSE, 16)}닫기<kbd>Esc</kbd></button>
      </div>
      <div className="rcx-dialog-map">
        <CourseMap course={course} label={`${raceName} ${course.distanceLabel} 코스 큰 지도`} wheel="direct" hoverKm={hoverKm} onHoverKm={setHoverKm} command={command} />
        <div className="rcx-mapbtns">
          <button type="button" className="rcx-mbtn rcx-fit" onClick={() => send({ kind: "fit" })}>{svgIcon(IC_FIT, 15)}코스 전체 보기</button>
        </div>
      </div>
      <div className="rcx-dialog-foot">
        <Segments course={course} total={geo.total} hoverKm={hoverKm} onPick={(km) => { setHoverKm(Math.round(km * 10) / 10); send({ kind: "focus", km }); }} />
      </div>
    </div>,
    document.body,
  );
}
