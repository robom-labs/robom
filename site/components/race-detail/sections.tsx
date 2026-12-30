// 대회 상세의 칸들(서버에서 그린다). 자료가 진짜로 있는 것만 보여 주고, 올해 값이 없으면 지난 대회 값에 해를 적고, 그것도 없는 칸은 빼서 빈칸을 두지 않는다(말씀 382).
import { noDot } from "@/lib/no-dot";
import { Fragment, type ReactNode } from "react";
import { IconCalendar, IconCheck, IconClock, IconExternal, IconInfo, IconList, IconMap, IconMe, IconPhone, IconPin, IconRoute } from "@/components/icons";
import { OverlayButton } from "@/components/shell";
import { InfoDot } from "@/components/InfoDot";
import { A, DistanceChip, SectionTitle } from "@/components/ui";
import { totalClimb, venueOf, type RaceCourse } from "@/data/race-detail-courses";
import { ORGANIZER_CHECK_NOTE, RACES_TODAY, type Race } from "@/data/races";
import { checkedInfo } from "@/app/races/race-status";
import { formatDay, formatFullDay } from "@/lib/dates";
import { getRaceWeather, RACE_WEATHER_CREDIT } from "@/lib/weather/race-weather";
import { SUPPORT_EMAIL } from "@/lib/site";
import { editionText, lastOf, limitFor, limitsOf, limitText } from "@/lib/race-last";
import { groupOf, kmOf } from "./pace";
import type { LiveRace } from "./live";
import { RaceCourseExplorer, type VenueSpot } from "./RaceCourseExplorer";
import { RaceKm } from "./units";
import { WeatherCards, type WxCard } from "./WeatherCards";

/** "08:00" → "오전 8시", "13:30" → "오후 1시 30분" */
export function startText(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  const half = hour < 12 ? "오전" : "오후";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${half} ${h12}시${minute ? ` ${minute}분` : ""}`;
}

export const placeOf = (race: Race) => [race.sido, race.city].filter(Boolean).join(" ");

/** 마감 시각이 있으면 "23:59 마감". 0시는 뺀다. */
function closeTime(iso: string) {
  const time = iso.slice(11, 16);
  return time && time !== "00:00" ? `${time} 마감` : undefined;
}

// ── 핵심 칸 ──
type Fact = { key: string; icon: ReactNode; label: string; value: ReactNode; sub?: ReactNode };

/** 제한 시간 칸: 가장 긴 종목을 크게, 다음 종목 하나와 해(올해 요강이 아닐 때)는 아랫줄. 나머지 종목은 아래 표에 다 있다. */
function limitFact(race: Race) {
  const limits = limitsOf(race.id);
  if (!limits) return null;
  const [first, ...rest] = [...limits.i].sort((a, b) => b[1] - a[1]);
  const sub = [...rest.slice(0, 1).map(([label, sec]) => `${label} ${limitText(sec)}`), ...(limits.y === race.year ? [] : [editionText(limits.y)])];
  return { value: `${first[0]} ${limitText(first[1])}`, sub: sub.length ? sub.map((part, i) => <Fragment key={part}>{i > 0 && " "}<span className="rd-nw">{part}{i < sub.length - 1 ? "," : ""}</span></Fragment>) : undefined };
}

/** 값이 있는 칸만. 올해 값이 아직 없으면 지난 대회 값에 해를 적어 보여 준다(지어낸 값 없음 · 빈 칸 없음, 말씀 382). */
export function keyFacts(race: Race, course: RaceCourse | null): Fact[] {
  const reg = race.regOpen || race.regClose;
  const last = lastOf(race.id);
  const year = editionText(last?.y);
  const venue = race.venue ?? last?.v;
  const capacity = race.capacity ?? last?.c;
  const start = race.startTime ?? null;
  const limit = limitFact(race);
  const facts: (Fact | null | false | undefined | "" | 0)[] = [
    {
      key: "date", icon: <IconCalendar size={18} />, label: race.status === "tentative" ? "대회 날, 예정" : race.date ? "대회 날" : "지난 대회",
      value: race.date ? formatDay(race.date) : race.prevDate ? formatFullDay(race.prevDate) : `${race.year}년`,
      sub: race.date ? (start ? `${startText(start)} 출발` : last?.t ? `${year} ${startText(last.t)} 출발` : undefined) : last?.t ? `${startText(last.t)} 출발` : undefined,
    },
    venue && { key: "venue", icon: <IconPin size={18} />, label: "장소", value: venue, sub: race.venue ? placeOf(race) : `${placeOf(race)}, ${year}` },
    !venue && { key: "venue", icon: <IconPin size={18} />, label: "열리는 곳", value: placeOf(race) },
    reg && {
      key: "reg", icon: <IconList size={18} />, label: "접수",
      value: race.regOpen && race.regClose ? <><span className="rd-nw">{formatDay(race.regOpen)} ~</span> <span className="rd-nw">{formatDay(race.regClose)}</span></> : race.regOpen ? `${formatDay(race.regOpen)}부터` : `${formatDay(race.regClose!)}까지`,
      sub: race.regOpen && race.regClose ? closeTime(race.regClose) : undefined,
    },
    capacity && { key: "cap", icon: <IconMe size={18} />, label: "정원", value: `${capacity.toLocaleString("ko-KR")}명`, sub: race.capacity ? undefined : year },
    limit && { key: "cutoff", icon: <IconClock size={18} />, label: "제한 시간", ...limit },
    (course || last?.o) && {
      key: "course", icon: <IconRoute size={18} />, label: "코스",
      value: noDot(course ? course.summary : last!.o ?? ""),
      // "○○ 기준" 줄은 바로 아래 코스 칸 머리에 한 번만(같은 기준 줄 두 번 X). 여기는 몇 년 코스인지만 짧게.
      sub: course ? `${course.elevation ? `오르막 다 합쳐 +${totalClimb(course.elevation)}m, ` : ""}${course.edition} 대회 코스` : year,
    },
  ];
  return facts.filter((fact): fact is Fact => Boolean(fact));
}

/** 핵심 칸. 값이 있는 칸만 같은 차례로(칸 수에 맞춰 줄이 고르게 나뉜다: data-n).
 *  아래 한 줄: 공식 사이트에서 확인한 날(자료의 checked · 대개편 5 1단계). 30일 넘으면 "바뀌었을 수 있음". */
export function KeyFacts({ race, course, asOf }: { race: Race; course: RaceCourse | null; asOf?: string }) {
  const facts = keyFacts(race, course);
  const checked = checkedInfo(asOf, RACES_TODAY);
  return (
    <section className="ui-card rd-facts-card" aria-label="핵심 정보">
      <dl className="rd-facts" data-n={facts.length}>
        {facts.map((fact) => (
          <div key={fact.key}>
            <dt><span className="rd-facts-ic" aria-hidden="true">{fact.icon}</span>{fact.label}</dt>
            <dd>{fact.value}{fact.sub && <small>{fact.sub}</small>}</dd>
          </div>
        ))}
      </dl>
      {checked && (
        <p className="rd-checked" data-stale={checked.stale || undefined}>
          <IconCheck size={15} />
          <span>공식 사이트 확인 <b>{checked.text}</b>{checked.stale ? `, ${checked.ago}일 지남, 바뀌었을 수 있음` : ", 신청 전 공식 사이트에서 한 번 더"}</span>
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
  const last = lastOf(race.id);
  const rough = { name: race.venue ?? last?.v ?? null, lat: pinLat, lng: pinLng, exact: false, placeLabel: exact ? placeOf(race) : race.sido, areaKm: exact ? AREA_CITY_KM : AREA_SIDO_KM, checked: null };
  const venue: VenueSpot = {
    ...(known?.name != null && known.lat != null && known.lng != null ? { name: known.name, lat: known.lat, lng: known.lng, exact: true, placeLabel: placeOf(race), areaKm: AREA_CITY_KM, checked: known.checked } : rough),
    url: known?.url ?? race.officialUrl,
    reason: known?.reason ?? null,
    lastCourse: longest ? null : last?.o ? { text: last.o, edition: editionText(last.y) } : null,
    events: known?.events ?? {},
    basis: known?.basis ?? null,
  };
  return (
    <section className="ui-card rd-card rd-course" aria-labelledby="rd-course-t">
      <SectionTitle id="rd-course-t" action={longest ? <span className="rd-head-meta">{longest.edition} 대회 기준</span> : undefined}>코스</SectionTitle>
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

export function WeatherSection({ race }: { race: Race }) {
  const weather = getRaceWeather(race.id);
  if (!weather) {
    return (
      <section className="ui-card rd-card rd-wx" data-empty="" aria-labelledby="rd-wx-t">
        <SectionTitle id="rd-wx-t" action={<InfoDot label="날씨 출처"><A href={RACE_WEATHER_CREDIT.url}>{RACE_WEATHER_CREDIT.text}, {RACE_WEATHER_CREDIT.licence}</A></InfoDot>}>지난 5년 같은 날 날씨</SectionTitle>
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
  // basis "date" = 올해 날짜(예정이면 그렇게 적음), "prevDate" = 지난 대회 날 기준(연도는 자료의 지난 대회 날짜에서만).
  const basis = weather.basis === "prevDate"
    ? `지난 대회 ${race.prevDate ? formatFullDay(race.prevDate) : md(weather.monthDay)} 기준`
    : `${race.status === "tentative" ? "예정 날짜 " : ""}${race.date ? formatDay(race.date) : md(weather.monthDay)} 기준`;
  // 해마다 카드 한 장: 출발 시각 기온 · 바람(없으면 그날 시간 평균) · 비 합. 숫자는 기상청 관측 그대로.
  const cards: WxCard[] = years.map((year) => {
    const at = year.hours.find((cell) => cell.hour === startHour) ?? null;
    const winds = year.hours.map((cell) => cell.wind).filter((value): value is number => value != null);
    return {
      year: year.year,
      sky: year.sky,
      wet: year.rainSum > 0 || year.sky === "비" || year.sky === "눈",
      rain: year.rainSum,
      temp: at?.temp ?? null,
      wind: at?.wind ?? (winds.length ? winds.reduce((sum, value) => sum + value, 0) / winds.length : null),
      hours: year.hours.map((cell) => ({ hour: cell.hour, temp: cell.temp, rain: cell.rain })),
    };
  });
  return (
    <section className="ui-card rd-card rd-wx" aria-labelledby="rd-wx-t">
      <SectionTitle id="rd-wx-t" action={(
        // 기준·관측소·가정·출처·요약 숫자는 ⓘ 하나에(v2 규칙 8: 날씨 그림 아래 풀이 글 0). 법적 출처(기상청 · 공공누리)는 지우지 않는다.
        <InfoDot label="날씨 기준, 출처">
          <span>{basis}, {weather.startAssumed ? `${startText(weather.start)} 출발로 계산` : `출발 ${startText(weather.start)}`}</span>
          <span>{years.at(-1)?.year}~{years[0]?.year}년 같은 날, {weather.station.name} 관측소 {Math.round(weather.station.km)}km</span>
          <span>출발 때 평균 <b className="num">{deg(summary.tempStart)}</b>, 최저 {deg(summary.tempMin)}, 최고 {deg(summary.tempMax)}</span>
          <span>비 온 해 <b className="num">{summary.rainYears}</b>/{summary.years}{summary.rainMax > 0 && <>, 최대 <b className="num">{mmText(summary.rainMax)}</b></>}</span>
          {weather.station.far && <span className="rd-wx-far">관측소가 멀어 실제와 다를 수 있음</span>}
          <A href={RACE_WEATHER_CREDIT.url}>{RACE_WEATHER_CREDIT.text}, {RACE_WEATHER_CREDIT.licence}</A>
        </InfoDot>
      )}>지난 5년 같은 날 날씨</SectionTitle>
      {/* 한 줄 결론(그림 위): 하늘 · 출발 기온 · 옷차림. */}
      <p className="rd-wx-line">{weatherLine(cards, summary.tempStart)}</p>
      <WeatherCards cards={cards} start={startHour} />
    </section>
  );
}

/** 5년 카드 → 한 줄 결론: "대체로 맑음 · 출발 3° 안팎 · 쌀쌀 · 긴팔 + 장갑". 하늘을 모르는 해(무인 관측소)는 맑다고 세지 않는다. */
export function weatherLine(cards: readonly Pick<WxCard, "sky" | "wet">[], tempStart: number | null) {
  const n = cards.length;
  const wet = cards.filter((card) => card.wet).length;
  const clear = cards.filter((card) => !card.wet && (card.sky === "맑음" || card.sky === "구름")).length;
  const sky = wet === 0 ? (clear * 2 > n ? "대체로 맑음" : `${n}년 모두 비 없음`) : wet * 2 > n ? `비 잦음, ${n}번 중 ${wet}번` : `${n}번 중 ${wet}번 비`;
  if (tempStart == null) return sky;
  const t = Math.round(tempStart);
  const feel = t <= 0 ? "추움" : t <= 8 ? "쌀쌀" : t <= 16 ? "선선" : t <= 23 ? "포근" : "더움";
  const wear = t <= 4 ? "긴팔 + 장갑" : t <= 10 ? "긴팔" : t <= 17 ? "반팔 + 얇은 겉옷" : "반팔";
  return `${sky}, 출발 ${t}° 안팎, ${feel}, ${wear}`;
}

// ── L3 종목별 참가비·제한 시간 ── 값이 하나도 없는 열은 그리지 않는다. 종목을 아직 모르면 지난 대회 종목에 해를 적어 보여 준다.
/** 이 칸에 보일 종목 줄. 비면 칸을 통째로 뺀다. */
export function feeRows(race: Race) {
  const last = lastOf(race.id);
  const kinds = race.distances.length ? race.distances : (last?.k ?? limitsOf(race.id)?.i.map(([label]) => label) ?? []).map((label) => ({ label, group: groupOf(label, race.kind) }));
  const rows = kinds.map((item) => ({ ...item, km: kmOf(item.label, item.group), fee: race.fee?.[item.label] ?? null, limit: limitFor(race.id, item.label) }));
  // 종목은 모르고 참가비 하나만 나온 대회(예: "전체")
  if (!race.distances.length && race.fee) rows.push(...Object.entries(race.fee).filter(([label]) => !rows.some((row) => row.label === label)).map(([label, fee]) => ({ label, group: "etc" as const, km: null, fee, limit: null })));
  return { rows, old: !race.distances.length && !race.fee && rows.length ? editionText(last?.k ? last.y : limitsOf(race.id)?.y) : null };
}

export function FeeSection({ race }: { race: Race }) {
  const { rows, old } = feeRows(race);
  const last = lastOf(race.id);
  const hasFee = rows.some((row) => row.fee != null), hasLimit = rows.some((row) => row.limit != null), hasKm = rows.some((row) => row.km != null);
  const own = Boolean(old) || last?.y === race.year;
  const start = race.startTime ?? (own ? last?.t : null), capacity = race.capacity ?? (own ? last?.c : null);
  const title = hasFee && hasLimit ? "참가비와 제한 시간" : hasFee ? "참가비" : hasLimit ? "종목과 제한 시간" : "종목";
  const limitYear = limitsOf(race.id)?.y;
  const dash = <span aria-label="공식 안내에 없음">–</span>;
  return (
    <section className="ui-card ui-card--flush rd-card rd-fee" aria-labelledby="rd-fee-t">
      <div className="rd-card-pad">
        <SectionTitle id="rd-fee-t" action={<span className="rd-head-meta">{old ?? "공식 요강 기준"}</span>}>{title}</SectionTitle>
        {(start || capacity) && (
          <p className="rd-fee-chips">
            {start && <span>출발 <b className="num">{start}</b></span>}
            {capacity && <span>정원 <b>{capacity.toLocaleString("ko-KR")}명</b></span>}
            {hasLimit && !old && limitYear !== race.year && <span>제한 시간은 {editionText(limitYear)}</span>}
          </p>
        )}
      </div>
      <div className="ui-table-wrap">
        <table className="ui-table rd-fee-table">
          <caption className="sr-only">종목별 {[hasKm && "거리", hasFee && "참가비", hasLimit && "제한 시간"].filter(Boolean).join(", ")}</caption>
          <thead><tr><th scope="col">종목</th>{hasKm && <th scope="col" className="r">거리</th>}{hasFee && <th scope="col" className="r">참가비</th>}{hasLimit && <th scope="col" className="r">제한 시간</th>}</tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <td>{row.label === "전체" ? "전체 종목" : <DistanceChip label={row.label} group={row.group} />}</td>
                {hasKm && <td className="r">{row.km ? <RaceKm km={row.km} /> : dash}</td>}
                {hasFee && <td className="r">{row.fee != null ? <b className="num">{row.fee.toLocaleString("ko-KR")}<small>원</small></b> : dash}</td>}
                {hasLimit && <td className="r">{row.limit != null ? <b className="rd-nw">{limitText(row.limit)}</b> : dash}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <A className="rd-fee-goods" href={race.officialUrl}><b>참가비에 든 것, 기념품</b><span>공식 안내에서 보기</span><IconExternal size={15} /></A>
    </section>
  );
}

// ── R2 가는 길 ──
const naverSearch = (query: string) => `https://map.naver.com/p/search/${encodeURIComponent(query)}`;

export function WaySection({ race }: { race: Race }) {
  const last = lastOf(race.id);
  const venue = race.venue ?? last?.v ?? null;
  const query = venue ? `${race.city ?? race.sido} ${venue}` : null;
  return (
    <section className="ui-card rd-card rd-way" aria-labelledby="rd-way-t">
      <SectionTitle id="rd-way-t">가는 길</SectionTitle>
      <div className="rd-way-row">
        <span className="rd-way-ic" aria-hidden="true"><IconPin size={18} /></span>
        {/* 종목마다 모이는 곳이 다르면(" / " 로 이어 둔 값) 한 곳에 한 줄씩: 좁은 칸에서 낱말이 엉뚱하게 꺾이지 않게(fitcheck lines) */}
        <p><small>{race.venue ? "모이는 곳" : venue ? `${editionText(last?.y)} 장소` : "열리는 곳"}</small>{(venue ?? placeOf(race)).split(" / ").map((stop, i) => <b key={i}>{stop}</b>)}{venue && <span>{placeOf(race)}</span>}</p>
      </div>
      {/* 모든 대회에 같은 단추: 장소가 나왔으면 그 장소, 아직이면 시·군·구(장소 발표 전). */}
      <div className="rd-way-links">
        {query
          ? <A className="rd-way-btn" data-map="naver" href={naverSearch(query)}><IconMap size={17} />네이버 지도로 길찾기<IconExternal size={14} /></A>
          : <A className="rd-way-btn" data-map="naver" data-area="" href={naverSearch(placeOf(race))}><IconMap size={17} />네이버 지도로 지역 보기<IconExternal size={14} /></A>}
      </div>
      <A className="rd-way-more" href={race.officialUrl}><b>주차, 짐 보관</b><span>공식 안내에서 보기</span><IconExternal size={14} /></A>
    </section>
  );
}

// ── R3 휴대폰으로 보내기(넓은 화면에서만) ──
export function PhoneSection() {
  return (
    <section className="ui-card rd-card rd-phone" aria-labelledby="rd-phone-t">
      <span className="rd-phone-ic" aria-hidden="true"><IconPhone size={20} /></span>
      <p><b id="rd-phone-t">휴대폰으로 보내기</b><small>목표 페이스, 구간 알림</small></p>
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
        {race.organizerCheck && <p className="rd-note"><IconInfo size={16} /><span><b>{ORGANIZER_CHECK_NOTE}</b>, 공식 요강 재확인 전, 날짜, 종목은 주최 측 확인</span></p>}
        {race.needsCheck && !race.organizerCheck && <p className="rd-note"><IconInfo size={16} /><span>공식 사이트 미확인 칸 있음, 신청 전 공식 사이트 확인</span></p>}
      </div>
      <p className="rd-fix"><span>공식 안내와 다른 정보</span><A className="ui-btn ui-btn--quiet ui-btn--sm" href={mail}>자료 정정 요청</A></p>
    </section>
  );
}

