// 대회 상세의 칸들(서버에서 그린다). 자료가 진짜로 있는 것만 보여 주고, 없는 칸은 "공개 전"이나 다른 정보로 바꾼다(R1 §7·§8).
import type { ReactNode } from "react";
import { IconCalendar, IconClock, IconExternal, IconInfo, IconList, IconMap, IconMe, IconPhone, IconPin, IconRain, IconRoute, IconStar } from "@/components/icons";
import { OverlayButton } from "@/components/shell";
import { A, DistanceChip, SectionTitle } from "@/components/ui";
import { COURSE_SOURCE_LABEL, totalClimb, type RaceCourse } from "@/data/race-detail-courses";
import { ORGANIZER_CHECK_NOTE, type Race } from "@/data/races";
import { formatDay } from "@/lib/dates";
import { SUPPORT_EMAIL } from "@/lib/site";
import { kmOf } from "./pace";
import { CourseAlertButton, type LiveRace } from "./live";
import { RaceNaverMap } from "./RaceNaverMap";
import { KoreaMap } from "@/components/KoreaMap";

/** "08:00" → "오전 8시", "13:30" → "오후 1시 30분" */
export function startText(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  const half = hour < 12 ? "오전" : "오후";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${half} ${h12}시${minute ? ` ${minute}분` : ""}`;
}

export const placeOf = (race: Race) => [race.sido, race.city].filter(Boolean).join(" ");

/** 회색 "공개 전" 칩(지어낸 숫자 대신). */
export function Tbd({ children = "공개 전" }: { children?: ReactNode }) {
  return <span className="rd-tbd">{children}</span>;
}

/** 마감 시각이 있으면 "23:59 마감". 0시는 뺀다. */
function closeTime(iso: string) {
  const time = iso.slice(11, 16);
  return time && time !== "00:00" ? `${time} 마감` : undefined;
}

// ── 핵심 6칸 ──
type Fact = { key: string; icon: ReactNode; label: string; value: ReactNode; sub?: ReactNode; empty: boolean };

export function keyFacts(race: Race, course: RaceCourse | null): Fact[] {
  const reg = race.regOpen || race.regClose;
  return [
    {
      key: "date", icon: <IconCalendar size={18} />, label: race.status === "tentative" ? "대회 날 · 예정" : "대회 날",
      value: race.date ? formatDay(race.date) : race.prevDate ? "날짜 미정" : <Tbd />,
      sub: race.date ? (race.startTime ? `${startText(race.startTime)} 출발` : "출발 시각 공개 전") : race.prevDate ? `작년엔 ${formatDay(race.prevDate)}` : undefined,
      empty: !race.date && !race.prevDate,
    },
    { key: "venue", icon: <IconPin size={18} />, label: "장소", value: race.venue ?? <Tbd>장소 공개 전</Tbd>, sub: placeOf(race), empty: !race.venue },
    {
      key: "reg", icon: <IconList size={18} />, label: "접수",
      value: reg ? (race.regOpen && race.regClose ? `${formatDay(race.regOpen)} ~ ${formatDay(race.regClose)}` : race.regOpen ? `${formatDay(race.regOpen)}부터` : `${formatDay(race.regClose!)}까지`) : <Tbd />,
      sub: reg ? (race.regOpen && race.regClose ? closeTime(race.regClose) : race.regOpen ? "마감일 공개 전" : "시작일 공개 전") : undefined,
      empty: !reg,
    },
    { key: "cap", icon: <IconMe size={18} />, label: "정원", value: race.capacity ? `${race.capacity.toLocaleString("ko-KR")}명` : <Tbd>주최 측 공개 전</Tbd>, empty: !race.capacity },
    { key: "cutoff", icon: <IconClock size={18} />, label: "제한 시간", value: <Tbd>주최 측 공개 전</Tbd>, empty: true },
    {
      key: "course", icon: <IconRoute size={18} />, label: "코스",
      value: course ? course.summary : <Tbd>코스 공개 전</Tbd>,
      sub: course ? `${course.elevation ? `오르막 다 합쳐 +${totalClimb(course.elevation)}m · ` : ""}${course.edition} 대회 기준` : undefined,
      empty: !course,
    },
  ];
}

/** 핵심 6칸. 4칸 이상 비면 줄 전체를 한 문장으로 바꾼다(R1 §7). */
export function KeyFacts({ race, course, asOf }: { race: Race; course: RaceCourse | null; asOf: string }) {
  const facts = keyFacts(race, course);
  if (facts.filter((fact) => fact.empty).length >= 4) {
    return (
      <section className="ui-card rd-facts-card rd-facts-sparse" aria-label="핵심 정보">
        <span className="rd-facts-ic" aria-hidden="true"><IconInfo size={20} /></span>
        <p><b>아직 주최 측이 자세한 안내를 내지 않았어요</b><small>확인한 날 {formatDay(asOf)} · {placeOf(race)}{race.prevDate && !race.date ? ` · 작년엔 ${formatDay(race.prevDate)}` : ""}</small></p>
        <A className="ui-btn ui-btn--secondary ui-btn--sm" href={race.officialUrl}>공식 사이트<IconExternal size={15} /></A>
      </section>
    );
  }
  return (
    <section className="ui-card rd-facts-card" aria-label="핵심 정보">
      <dl className="rd-facts">
        {facts.map((fact) => (
          <div key={fact.key} data-empty={fact.empty || undefined}>
            <dt><span className="rd-facts-ic" aria-hidden="true">{fact.icon}</span>{fact.label}</dt>
            <dd>{fact.value}{fact.sub && <small>{fact.sub}</small>}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// ── L1 코스 ──
function project(course: RaceCourse, width: number, height: number, pad: number) {
  const lats = course.line.map(([lat]) => lat);
  const lngs = course.line.map(([, lng]) => lng);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const kx = Math.cos((midLat * Math.PI) / 180);
  const x0 = Math.min(...lngs) * kx, x1 = Math.max(...lngs) * kx, y0 = Math.min(...lats), y1 = Math.max(...lats);
  const scale = Math.min((width - pad * 2) / Math.max(x1 - x0, 1e-6), (height - pad * 2) / Math.max(y1 - y0, 1e-6));
  const offX = (width - (x1 - x0) * scale) / 2;
  const offY = (height - (y1 - y0) * scale) / 2;
  return course.line.map(([lat, lng]) => [offX + (lng * kx - x0) * scale, offY + (y1 - lat) * scale] as const);
}

/** 코스 선(지난 대회 코스 기준)과 오르막 그래프. 선은 우리가 그린 SVG, 바탕은 그리지 않는다. */
function CourseView({ course }: { course: RaceCourse }) {
  const W = 640, H = 300;
  const points = project(course, W, H, 28);
  const path = points.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const start = points[0], end = points.at(-1)!;
  const elevation = course.elevation;
  let chart: ReactNode = null;
  if (elevation && elevation.length > 1) {
    const CW = 640, CH = 140, P = 28;
    const heights = elevation.map(([, m]) => m);
    const low = Math.min(...heights);
    const top = Math.max(low + 50, Math.max(...heights)); // 세로는 최소 50m 폭(작은 오르막을 크게 부풀리지 않는다).
    const km = elevation.at(-1)![0] || course.distanceKm;
    const xy = elevation.map(([d, m]) => [P + (d / km) * (CW - P * 2), CH - 22 - ((m - low) / (top - low)) * (CH - 40)] as const);
    const line = xy.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    chart = (
      <figure className="rd-elev">
        <figcaption><b>오르막 그래프</b><small>오르막 다 합쳐 +{totalClimb(elevation)}m · 가장 높은 곳 {Math.round(Math.max(...heights))}m · 위성 지형 자료라 다리·터널에서 달라요</small></figcaption>
        <svg viewBox={`0 0 ${CW} ${CH}`} role="img" aria-label={`오르막 그래프: 가장 낮은 곳 ${Math.round(low)}m, 가장 높은 곳 ${Math.round(Math.max(...heights))}m`}>
          <path d={`${line} L${xy.at(-1)![0]} ${CH - 22} L${xy[0][0]} ${CH - 22} Z`} className="rd-elev-fill" />
          <path d={line} className="rd-elev-line" />
          <text x={P} y={CH - 6} className="rd-elev-axis">출발</text>
          <text x={CW - P} y={CH - 6} textAnchor="end" className="rd-elev-axis">{course.distanceKm}km</text>
        </svg>
      </figure>
    );
  }
  return (
    <>
      <div className="rd-course-map">
        <span className="rd-course-tag">지난 대회 코스 기준 · {course.edition}</span>
        <RaceNaverMap
          mode="course"
          course={course}
          label={`${course.distanceLabel} ${course.distanceKm}km 코스 지도`}
          fallback={(
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${course.distanceLabel} ${course.distanceKm}km 코스 선`}>
              <path d={path} className="rd-course-line" />
              <circle cx={start[0]} cy={start[1]} r="8" className="rd-course-start" />
              <circle cx={end[0]} cy={end[1]} r="6" className="rd-course-end" />
            </svg>
          )}
        />
        <small className="rd-course-credit">© NAVER · 코스 선 © OpenStreetMap 기여자(ODbL) · {COURSE_SOURCE_LABEL[course.source]} · {formatDay(course.checked)} 확인{course.water?.length ? ` · 급수대 ${course.water.length}곳` : " · 급수대 위치 공개 전"}</small>
      </div>
      {chart}
    </>
  );
}

export function CourseSection({ race, live, course, pinLat, pinLng, exact }: { race: Race; live: LiveRace; course: RaceCourse | null; pinLat: number; pinLng: number; exact: boolean }) {
  return (
    <section className="ui-card rd-card rd-course" aria-labelledby="rd-course-t">
      <SectionTitle id="rd-course-t" action={course ? <span className="rd-head-chips"><b className="num">{course.distanceKm}</b>km {course.distanceLabel}</span> : <Tbd>코스 공개 전</Tbd>}>코스</SectionTitle>
      {course ? <CourseView course={course} /> : (
        <>
          <div className="rd-start-map">
            <RaceNaverMap
              mode="start"
              center={{ lat: pinLat, lng: pinLng }}
              venueQuery={race.venue ? `${placeOf(race)} ${race.venue}` : null}
              venueName={race.venue}
              placeLabel={exact ? placeOf(race) : race.sido}
              label={`${race.venue ?? placeOf(race)} 출발 장소 지도`}
              fallback={<KoreaMap pins={[{ id: race.id, lat: pinLat, lng: pinLng, label: placeOf(race), caption: race.city ?? race.sido }]} selectedId={race.id} sido={race.sido} fit="pins" label={`${placeOf(race)} 출발 장소 지도`} />}
            />
            <p className="rd-start-label"><span>출발 장소</span><b>{race.venue ?? "장소 공개 전"}</b><small>{placeOf(race)}</small></p>
          </div>
          <div className="rd-course-actions">
            <A className="ui-btn ui-btn--secondary" href={race.officialUrl}><IconMap size={17} />공식 코스도 보기<IconExternal size={15} /></A>
            <CourseAlertButton race={live} />
          </div>
          <p className="ui-meta rd-course-later">오르막 그래프 · 급수대는 코스 선이 생기면 보여요</p>
        </>
      )}
    </section>
  );
}

// ── L2 지난 5년 같은 날 날씨: 기상청 자료를 받기 전이라 숫자 없이 "준비 중" ──
export function WeatherSection({ race }: { race: Race }) {
  const base = race.date ?? race.prevDate;
  const startHour = race.startTime ? Number(race.startTime.slice(0, 2)) : null;
  const hours = startHour != null ? Array.from({ length: 6 }, (_, index) => startHour - 2 + index).filter((hour) => hour >= 0 && hour < 24) : [7, 8, 9, 10, 11, 12];
  const firstYear = race.year - 5;
  const years = Array.from({ length: 5 }, (_, index) => firstYear + index);
  const basis = race.date ? `${race.status === "tentative" ? "예정 날짜 " : ""}${formatDay(race.date)} 기준` : race.prevDate ? `작년 대회날 ${formatDay(race.prevDate)} 기준` : null;
  return (
    <section className="ui-card rd-card rd-wx" aria-labelledby="rd-wx-t">
      <SectionTitle id="rd-wx-t" action={<span className="rd-head-meta">기상청 자료</span>}>지난 5년 같은 날 날씨</SectionTitle>
      {base ? (
        <>
          <p className="rd-wx-basis">{basis} · {startHour != null ? `출발 ${startText(race.startTime!)} 앞뒤` : "출발 시각 공개 전 · 오전 7~12시"}</p>
          <div className="rd-wx-box">
            <div className="rd-wx-grid" aria-hidden="true" style={{ gridTemplateColumns: `52px repeat(${hours.length}, minmax(0, 1fr))` }}>
              <span />
              {hours.map((hour) => <span key={hour} className="rd-wx-h" data-start={hour === startHour || undefined}>{hour}시</span>)}
              {years.map((year) => (
                <span key={year} style={{ display: "contents" }}>
                  <span className="rd-wx-y">{year}</span>
                  {hours.map((hour) => <span key={hour} className="rd-wx-cell" data-start={hour === startHour || undefined} />)}
                </span>
              ))}
            </div>
            <div className="rd-wx-state" role="status">
              <span className="rd-wx-ic" aria-hidden="true"><IconRain size={22} /></span>
              <b>날씨 자료 준비 중</b>
              <small>기상청 관측 자료를 정리하고 있어요 · 숫자는 자료가 들어오면 보여요</small>
            </div>
          </div>
          <p className="rd-wx-foot">출발 때 기온 · 비 온 해 · 바람을 {years[0]}~{years.at(-1)}년 같은 날로 보여 드려요 <span>기상청 · 공공누리 제1유형</span></p>
        </>
      ) : (
        <div className="rd-wx-none">
          <span className="rd-wx-ic" aria-hidden="true"><IconCalendar size={22} /></span>
          <p><b>날짜가 나오면 지난 날씨를 보여 드려요</b><small>기상청 자료</small></p>
        </div>
      )}
    </section>
  );
}

// ── L3 종목별 참가비·제한 시간 ──
export function FeeSection({ race }: { race: Race }) {
  return (
    <section className="ui-card ui-card--flush rd-card rd-fee" aria-labelledby="rd-fee-t">
      <div className="rd-card-pad">
        <SectionTitle id="rd-fee-t" action={<span className="rd-head-meta">공식 요강 기준</span>}>종목별 참가비 · 제한 시간</SectionTitle>
        <p className="rd-fee-chips">
          <span>출발 {race.startTime ? <b className="num">{race.startTime}</b> : <Tbd />}</span>
          <span>정원 {race.capacity ? <b>{race.capacity.toLocaleString("ko-KR")}명</b> : <Tbd />}</span>
        </p>
      </div>
      <div className="ui-table-wrap">
        <table className="ui-table rd-fee-table">
          <caption className="sr-only">{race.name} 종목별 거리·참가비·제한 시간</caption>
          <thead><tr><th scope="col">종목</th><th scope="col" className="r">거리</th><th scope="col" className="r">참가비</th><th scope="col" className="r">제한 시간</th></tr></thead>
          <tbody>
            {race.distances.length ? race.distances.map((item) => {
              const km = kmOf(item.label, item.group);
              const fee = race.fee?.[item.label];
              return (
                <tr key={item.label}>
                  <td><DistanceChip label={item.label} group={item.group} /></td>
                  <td className="r">{km ? <span className="num">{km === 42.195 ? "42.195" : km === 21.0975 ? "21.1" : km}km</span> : <Tbd />}</td>
                  <td className="r">{fee != null ? <b className="num">{fee.toLocaleString("ko-KR")}<small>원</small></b> : <Tbd />}</td>
                  <td className="r"><Tbd /></td>
                </tr>
              );
            }) : (
              <tr><td colSpan={4}><Tbd>종목 공개 전</Tbd></td></tr>
            )}
          </tbody>
        </table>
      </div>
      <A className="rd-fee-goods" href={race.officialUrl}><b>참가비에 든 것 · 기념품</b><span>공식 안내에서 보기</span><IconExternal size={15} /></A>
    </section>
  );
}

// ── L5 로봄 러너 후기: 로봄으로 그 대회를 달린 사람만. 지금은 0개 ──
export function ReviewSection() {
  return (
    <section className="ui-card rd-card rd-reviews" aria-labelledby="rd-reviews-t">
      <SectionTitle id="rd-reviews-t" action={<span className="rd-head-meta">로봄으로 달린 사람만 써요</span>}>로봄 러너 후기</SectionTitle>
      <div className="rd-review-empty">
        <span className="rd-review-ic" aria-hidden="true"><IconStar size={24} /></span>
        <b>첫 후기를 남겨 주세요</b>
        <small>그날 기록이 있으면 &apos;완주 확인&apos; 표시가 붙어요 · 후기 5개부터 평균 별점</small>
      </div>
    </section>
  );
}

// ── R2 가는 길 ──
const naverSearch = (query: string) => `https://map.naver.com/p/search/${encodeURIComponent(query)}`;
const kakaoSearch = (query: string) => `https://map.kakao.com/?q=${encodeURIComponent(query)}`;

export function WaySection({ race }: { race: Race }) {
  const query = race.venue ? `${race.city ?? race.sido} ${race.venue}` : null;
  return (
    <section className="ui-card rd-card rd-way" aria-labelledby="rd-way-t">
      <SectionTitle id="rd-way-t">가는 길</SectionTitle>
      <div className="rd-way-row">
        <span className="rd-way-ic" aria-hidden="true"><IconPin size={18} /></span>
        <p><small>모이는 곳</small><b>{race.venue ?? "장소 공개 전"}</b><span>{placeOf(race)}</span></p>
      </div>
      {query ? (
        <div className="rd-way-links">
          <A className="rd-way-btn" data-map="naver" href={naverSearch(query)}><IconMap size={17} />네이버 지도로 길찾기<IconExternal size={14} /></A>
          <A className="rd-way-btn" data-map="kakao" href={kakaoSearch(query)}><IconMap size={17} />카카오맵으로 길찾기<IconExternal size={14} /></A>
        </div>
      ) : null}
      <A className="rd-way-more" href={race.officialUrl}><b>주차 · 짐 보관</b><span>공식 안내에서 보기</span><IconExternal size={14} /></A>
    </section>
  );
}

// ── R3 휴대폰으로 보내기(넓은 화면에서만) ──
export function PhoneSection() {
  return (
    <section className="ui-card rd-card rd-phone" aria-labelledby="rd-phone-t">
      <span className="rd-phone-ic" aria-hidden="true"><IconPhone size={20} /></span>
      <p><b id="rd-phone-t">휴대폰으로 보내기</b><small>목표 페이스 · 구간 알림은 대회 날 휴대폰에서</small></p>
      <OverlayButton overlay="phone" className="ui-btn ui-btn--secondary ui-btn--sm">QR 열기</OverlayButton>
    </section>
  );
}

// ── 아래: 확인한 곳 · 자료 정정 요청 ──
export function SourcesSection({ race }: { race: Race }) {
  // 같은 사이트의 여러 쪽은 한 줄로 모은다.
  const sources = race.sources.reduce<{ host: string; url: string; checked: string }[]>((list, source) => {
    const host = source.url.replace(/^https?:\/\/(www\.)?/, "").split(/[/?]/)[0];
    const found = list.find((item) => item.host === host);
    if (found) found.checked = found.checked > source.checked ? found.checked : source.checked;
    else list.push({ host, url: source.url, checked: source.checked });
    return list;
  }, []);
  const mail = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`[자료 정정] ${race.name}`)}`;
  return (
    <section className="ui-card rd-card rd-sources" aria-labelledby="rd-sources-t">
      <div>
        <h2 className="rd-sources-t" id="rd-sources-t">확인한 곳</h2>
        <ul>
          {sources.map((source) => <li key={source.host}><A href={source.url}>{source.host}</A><small>{formatDay(source.checked)} 확인</small></li>)}
        </ul>
        {race.organizerCheck && <p className="rd-note"><IconInfo size={16} /><span><b>{ORGANIZER_CHECK_NOTE}</b> · 공식 요강을 다시 열어 보지 못했어요. 날짜와 종목은 주최 측에 꼭 확인해 주세요.</span></p>}
        {race.needsCheck && !race.organizerCheck && <p className="rd-note"><IconInfo size={16} /><span>아직 공식 사이트에서 확인하지 못한 칸이 있어요. 신청 전에 공식 사이트를 꼭 확인해 주세요.</span></p>}
      </div>
      <p className="rd-fix"><span>날짜·장소·참가비가 공식 안내와 다른가요?</span><A className="ui-btn ui-btn--quiet ui-btn--sm" href={mail}>자료 정정 요청</A></p>
    </section>
  );
}

