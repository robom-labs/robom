// 대회 상세의 칸들(서버에서 그린다). 자료가 진짜로 있는 것만 보여 주고, 없는 칸은 "공개 전"이나 다른 정보로 바꾼다(R1 §7·§8).
import type { ReactNode } from "react";
import { IconCalendar, IconCheck, IconClock, IconExternal, IconInfo, IconList, IconMap, IconMe, IconPhone, IconPin, IconRoute, IconStar } from "@/components/icons";
import { OverlayButton } from "@/components/shell";
import { InfoDot } from "@/components/InfoDot";
import { A, DistanceChip, SectionTitle } from "@/components/ui";
import { totalClimb, venueOf, type RaceCourse } from "@/data/race-detail-courses";
import { ORGANIZER_CHECK_NOTE, RACES_TODAY, type Race } from "@/data/races";
import { checkedInfo } from "@/app/races/race-status";
import { formatDay, formatFullDay } from "@/lib/dates";
import { getRaceWeather, RACE_WEATHER_CREDIT } from "@/lib/weather/race-weather";
import { SUPPORT_EMAIL } from "@/lib/site";
import { kmOf } from "./pace";
import type { LiveRace } from "./live";
import { RaceCourseExplorer, type VenueSpot } from "./RaceCourseExplorer";
import { RaceKm } from "./units";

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
      sub: race.date ? (race.startTime ? `${startText(race.startTime)} 출발` : "출발 시각 공개 전") : race.prevDate ? `지난 대회 ${formatFullDay(race.prevDate)}` : undefined,
      empty: !race.date && !race.prevDate,
    },
    { key: "venue", icon: <IconPin size={18} />, label: "장소", value: race.venue ?? <Tbd>장소 공개 전</Tbd>, sub: placeOf(race), empty: !race.venue },
    {
      key: "reg", icon: <IconList size={18} />, label: "접수",
      value: reg ? (race.regOpen && race.regClose ? <><span className="rd-nw">{formatDay(race.regOpen)} ~</span> <span className="rd-nw">{formatDay(race.regClose)}</span></> : race.regOpen ? `${formatDay(race.regOpen)}부터` : `${formatDay(race.regClose!)}까지`) : <Tbd />,
      sub: reg ? (race.regOpen && race.regClose ? closeTime(race.regClose) : race.regOpen ? "마감일 공개 전" : "시작일 공개 전") : undefined,
      empty: !reg,
    },
    { key: "cap", icon: <IconMe size={18} />, label: "정원", value: race.capacity ? `${race.capacity.toLocaleString("ko-KR")}명` : <Tbd>주최 측 공개 전</Tbd>, empty: !race.capacity },
    { key: "cutoff", icon: <IconClock size={18} />, label: "제한 시간", value: <Tbd>주최 측 공개 전</Tbd>, empty: true },
    {
      key: "course", icon: <IconRoute size={18} />, label: "코스",
      value: course ? course.summary : <Tbd>코스 공개 전</Tbd>,
      // "○○ 기준" 줄은 바로 아래 코스 칸 머리에 한 번만(같은 기준 줄 두 번 X). 여기는 몇 년 코스인지만 짧게 — 아랫줄이 늘 있어야
      // 코스 요약(dd)의 꼴이 next 와 같다(아랫줄을 빼면 긴 요약이 줄 수·외톨이 낱말 검사에 걸림, fitcheck run 48918605202).
      sub: course ? `${course.elevation ? `오르막 다 합쳐 +${totalClimb(course.elevation)}m · ` : ""}${course.edition} 대회 코스` : undefined,
      empty: !course,
    },
  ];
}

/** 핵심 6칸. 모든 대회에 같은 6칸이 같은 차례로 나온다(빈 칸은 회색 "공개 전" 칩 · 칸이 사라지거나 한 문장으로 바뀌지 않는다).
 *  아래 한 줄: 공식 사이트에서 확인한 날(자료의 checked · 대개편 5 1단계). 30일 넘으면 "바뀌었을 수 있음". */
export function KeyFacts({ race, course, asOf }: { race: Race; course: RaceCourse | null; asOf?: string }) {
  const facts = keyFacts(race, course);
  const checked = checkedInfo(asOf, RACES_TODAY);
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
      {checked && (
        <p className="rd-checked" data-stale={checked.stale || undefined}>
          <IconCheck size={15} />
          <span>공식 사이트 확인 <b>{checked.text}</b>{checked.stale ? ` · ${checked.ago}일 지남 · 바뀌었을 수 있음` : " · 신청 전 공식 사이트에서 한 번 더"}</span>
        </p>
      )}
    </section>
  );
}

// ── L1 코스: 종목 버튼 · 코스 지도(네이버 지도 위 선) · 구간 · 출처(RaceCourseExplorer, MASTER_PLAN §15-23) ──
// 선이 없는 종목도 같은 틀(같은 크기 지도에 출발·도착 장소 핀). 장소 좌표는 data/race-venues.json(확인한 것),
// 없으면 장소 미정: 시·군·구(모르면 시·도) 둘레 점 원 + "?"(그 자리를 장소처럼 가리키지 않음, v2 5 대회 B-1).
/** 장소 미정 둘레 원 반지름(km): 시·군·구 가운데 · 시·도 가운데. */
const AREA_CITY_KM = 5;
const AREA_SIDO_KM = 20;

export function CourseSection({ race, live, courses, pinLat, pinLng, exact }: { race: Race; live: LiveRace; courses: readonly RaceCourse[]; pinLat: number; pinLng: number; exact: boolean }) {
  const longest = courses[0] ?? null;
  const known = venueOf(race.id);
  const rough = { name: race.venue, lat: pinLat, lng: pinLng, exact: false, placeLabel: exact ? placeOf(race) : race.sido, areaKm: exact ? AREA_CITY_KM : AREA_SIDO_KM, checked: null };
  const venue: VenueSpot = {
    ...(known?.name != null && known.lat != null && known.lng != null ? { name: known.name, lat: known.lat, lng: known.lng, exact: true, placeLabel: placeOf(race), areaKm: AREA_CITY_KM, checked: known.checked } : rough),
    url: known?.url ?? race.officialUrl,
    reason: known?.reason ?? null,
    events: known?.events ?? {},
    basis: known?.basis ?? null,
  };
  return (
    <section className="ui-card rd-card rd-course" aria-labelledby="rd-course-t">
      <SectionTitle id="rd-course-t" action={longest ? <span className="rd-head-meta">{longest.edition} 대회 기준</span> : <Tbd>코스 공개 전</Tbd>}>코스</SectionTitle>
      <RaceCourseExplorer
        raceId={race.id}
        raceName={race.name}
        officialUrl={race.officialUrl}
        distances={race.distances}
        courses={courses}
        live={live}
        venue={venue}
      />
    </section>
  );
}

// ── L2 지난 5년 같은 날 날씨: 기상청 ASOS 관측(s4-weather, data/race-weather.json → getRaceWeather). 서버에서만 읽는다.
// 날짜(올해·작년)를 하나도 모르는 대회는 칸을 숨기지 않고 같은 머리 + "날짜 발표 뒤 보여 줌" 안내(모든 대회에 같은 칸) ──
const md = (monthDay: string) => `${Number(monthDay.slice(0, 2))}월 ${Number(monthDay.slice(3))}일`;
const deg = (value: number | null) => (value == null ? "–" : `${Math.round(value)}°`);
/** 비 양(mm): 1 미만은 "1mm 미만"(기상청 표기, rain-text 와 같은 말), 그 위는 반올림. */
const mmText = (value: number) => (value < 1 ? "1mm 미만" : `${Math.round(value)}mm`);
/** 표 칸의 해마다 비 양: 없으면 "0", 1 미만은 소수 한 자리. 단위(mm)는 머리에. */
const mmCell = (value: number) => (value <= 0 ? "0" : value < 1 ? value.toFixed(1) : String(Math.round(value)));

export function WeatherSection({ race }: { race: Race }) {
  const weather = getRaceWeather(race.id);
  if (!weather) {
    return (
      <section className="ui-card rd-card rd-wx" data-empty="" aria-labelledby="rd-wx-t">
        <SectionTitle id="rd-wx-t" action={<InfoDot label="날씨 출처"><A href={RACE_WEATHER_CREDIT.url}>{RACE_WEATHER_CREDIT.text} · {RACE_WEATHER_CREDIT.licence}</A></InfoDot>}>지난 5년 같은 날 날씨</SectionTitle>
        <div className="rd-wx-empty">
          <span className="rd-wx-empty-ic" aria-hidden="true"><IconCalendar size={22} /></span>
          <p><b>대회 날짜 발표 전</b><small>날짜 나오면 그날 앞뒤 5년 날씨 표시</small></p>
          <A className="ui-btn ui-btn--quiet ui-btn--sm" href={race.officialUrl}>공식 사이트<IconExternal size={14} /></A>
        </div>
      </section>
    );
  }
  const { summary, years } = weather;
  const startHour = Number(weather.start.slice(0, 2));
  const hours = years[0]?.hours.map((cell) => cell.hour) ?? [];
  // basis "date" = 올해 날짜(예정이면 그렇게 적음), "prevDate" = 지난 대회 날 기준(연도는 자료의 지난 대회 날짜에서만).
  const basis = weather.basis === "prevDate"
    ? `지난 대회 ${race.prevDate ? formatFullDay(race.prevDate) : md(weather.monthDay)} 기준`
    : `${race.status === "tentative" ? "예정 날짜 " : ""}${race.date ? formatDay(race.date) : md(weather.monthDay)} 기준`;
  return (
    <section className="ui-card rd-card rd-wx" aria-labelledby="rd-wx-t">
      <SectionTitle id="rd-wx-t" action={(
        // 기준·관측소·가정·출처는 ⓘ 하나에(v2 규칙 8: 날씨 그림 아래 풀이 글 0). 법적 출처(기상청 · 공공누리)는 지우지 않는다.
        <InfoDot label="날씨 기준 · 출처">
          <span>{years.at(-1)?.year}~{years[0]?.year}년 같은 날 · 출발 1시간 전부터 4시간 뒤{weather.startAssumed ? " · 출발 시각 미정 → 가정" : ""}</span>
          <span>{weather.station.name} 관측소 {Math.round(weather.station.km)}km · 파란 숫자 비(mm)</span>
          {weather.station.far && <span className="rd-wx-far">관측소가 멀어 실제와 다를 수 있음</span>}
          <A href={RACE_WEATHER_CREDIT.url}>{RACE_WEATHER_CREDIT.text} · {RACE_WEATHER_CREDIT.licence}</A>
        </InfoDot>
      )}>지난 5년 같은 날 날씨</SectionTitle>
      <p className="rd-wx-basis">{basis} · 출발 {startText(weather.start)}</p>
      <p className="rd-wx-sum">
        <span>출발 때 평균 <b className="num">{deg(summary.tempStart)}</b></span>
        <span>최저 <b className="num">{deg(summary.tempMin)}</b> · 최고 <b className="num">{deg(summary.tempMax)}</b></span>
        <span>비 온 해 <b className="num">{summary.rainYears}</b>/{summary.years}{summary.rainMax > 0 && <> · 최대 <b className="num">{mmText(summary.rainMax)}</b></>}</span>
        {summary.windAvg != null && <span>바람 <b className="num">{summary.windAvg.toFixed(1)}</b>m/s</span>}
        {summary.humidityAvg != null && <span>습도 <b className="num">{Math.round(summary.humidityAvg)}</b>%</span>}
      </p>
      <div className="rd-wx-box">
        <table className="rd-wx-table">
          <caption className="sr-only">해마다 출발 앞뒤 시간별 기온(°C)과 비(mm), 해마다 비 합(mm)</caption>
          <thead>
            <tr><th scope="col"><span className="sr-only">해</span></th>{hours.map((hour) => <th key={hour} scope="col" className="rd-wx-h" data-start={hour === startHour || undefined}>{hour}시</th>)}<th scope="col" className="rd-wx-h rd-wx-rainh">비 mm</th></tr>
          </thead>
          <tbody>
            {years.map((year) => (
              <tr key={year.year}>
                <th scope="row" className="rd-wx-y">{year.year}{year.sky && <small>{year.sky}</small>}</th>
                {year.hours.map((cell) => (
                  <td key={cell.hour} className="rd-wx-cell" data-start={cell.hour === startHour || undefined} data-wet={(cell.rain ?? 0) > 0 || undefined}>
                    <b className="num">{deg(cell.temp)}</b>
                    {(cell.rain ?? 0) > 0 && <small className="num">{cell.rain}</small>}
                  </td>
                ))}
                <td className="rd-wx-rain" data-wet={year.rainSum > 0 || undefined}><b className="num">{mmCell(year.rainSum)}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
          <caption className="sr-only">종목별 거리·참가비·제한 시간</caption>
          <thead><tr><th scope="col">종목</th><th scope="col" className="r">거리</th><th scope="col" className="r">참가비</th><th scope="col" className="r">제한 시간</th></tr></thead>
          <tbody>
            {race.distances.length ? race.distances.map((item) => {
              const km = kmOf(item.label, item.group);
              const fee = race.fee?.[item.label];
              return (
                <tr key={item.label}>
                  <td><DistanceChip label={item.label} group={item.group} /></td>
                  <td className="r">{km ? <RaceKm km={km} /> : <Tbd />}</td>
                  <td className="r">{fee != null ? <b className="num">{fee.toLocaleString("ko-KR")}<small>원</small></b> : <Tbd />}</td>
                  <td className="r"><Tbd /></td>
                </tr>
              );
            }) : race.fee ? Object.entries(race.fee).map(([label, won]) => (
              // 종목은 모르고 참가비 하나만 나온 대회(예: "전체"): 그 값을 같은 줄 모양으로.
              <tr key={label}>
                <td><Tbd>종목 공개 전</Tbd></td>
                <td className="r"><Tbd /></td>
                <td className="r"><b className="num">{won.toLocaleString("ko-KR")}<small>원</small></b>{label !== "전체" && <small> {label}</small>}</td>
                <td className="r"><Tbd /></td>
              </tr>
            )) : (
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
      <SectionTitle id="rd-reviews-t" action={<span className="rd-head-meta">로봄으로 달린 러너만</span>}>로봄 러너 후기</SectionTitle>
      <div className="rd-review-empty">
        <span className="rd-review-ic" aria-hidden="true"><IconStar size={24} /></span>
        <b>아직 후기 없음</b>
        <small>그날 기록 있으면 &apos;완주 확인&apos; · 후기 5개부터 평균 별점</small>
      </div>
    </section>
  );
}

// ── R2 가는 길 ──
const naverSearch = (query: string) => `https://map.naver.com/p/search/${encodeURIComponent(query)}`;

export function WaySection({ race }: { race: Race }) {
  const query = race.venue ? `${race.city ?? race.sido} ${race.venue}` : null;
  return (
    <section className="ui-card rd-card rd-way" aria-labelledby="rd-way-t">
      <SectionTitle id="rd-way-t">가는 길</SectionTitle>
      <div className="rd-way-row">
        <span className="rd-way-ic" aria-hidden="true"><IconPin size={18} /></span>
        {/* 종목마다 모이는 곳이 다르면(" / " 로 이어 둔 값) 한 곳에 한 줄씩: 좁은 칸에서 낱말이 엉뚱하게 꺾이지 않게(fitcheck lines) */}
        <p><small>모이는 곳</small>{(race.venue ?? "장소 공개 전").split(" / ").map((stop, i) => <b key={i}>{stop}</b>)}<span>{placeOf(race)}</span></p>
      </div>
      {/* 모든 대회에 같은 단추: 장소가 나왔으면 그 장소, 아직이면 시·군·구(장소 발표 전). */}
      <div className="rd-way-links">
        {query
          ? <A className="rd-way-btn" data-map="naver" href={naverSearch(query)}><IconMap size={17} />네이버 지도로 길찾기<IconExternal size={14} /></A>
          : <A className="rd-way-btn" data-map="naver" data-area="" href={naverSearch(placeOf(race))}><IconMap size={17} />네이버 지도로 지역 보기<IconExternal size={14} /></A>}
      </div>
      <A className="rd-way-more" href={race.officialUrl}><b>주차 · 짐 보관</b><span>공식 안내에서 보기</span><IconExternal size={14} /></A>
    </section>
  );
}

// ── R3 휴대폰으로 보내기(넓은 화면에서만) ──
export function PhoneSection() {
  return (
    <section className="ui-card rd-card rd-phone" aria-labelledby="rd-phone-t">
      <span className="rd-phone-ic" aria-hidden="true"><IconPhone size={20} /></span>
      <p><b id="rd-phone-t">휴대폰으로 보내기</b><small>목표 페이스 · 구간 알림</small></p>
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
        {race.organizerCheck && <p className="rd-note"><IconInfo size={16} /><span><b>{ORGANIZER_CHECK_NOTE}</b> · 공식 요강 재확인 전 · 날짜·종목은 주최 측 확인</span></p>}
        {race.needsCheck && !race.organizerCheck && <p className="rd-note"><IconInfo size={16} /><span>공식 사이트 미확인 칸 있음 · 신청 전 공식 사이트 확인</span></p>}
      </div>
      <p className="rd-fix"><span>공식 안내와 다른 정보</span><A className="ui-btn ui-btn--quiet ui-btn--sm" href={mail}>자료 정정 요청</A></p>
    </section>
  );
}

