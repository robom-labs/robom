// 대회 상세(LAYOUT_MAP 7 · REVISION §4·§13–14 · R1 §7–8): 공식 사이트로 확인한 사실만 보여 주고, 없는 칸은 "공개 전"이나 다른 정보로 바꾼다.
// 틀: 빵부스러기 → 머리 카드(상태·날짜·장소·종목·D-day·공식 사이트·주 버튼) → 왼쪽(핵심 6칸·코스·날씨·참가비·페이스·후기) + 오른쪽(접수·알림·가는 길·휴대폰·비슷한 대회).
import { noDot } from "@/lib/no-dot";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconClock, IconExternal, IconFlag, IconInfo, IconMeet, IconPin, IconRoute } from "@/components/icons";
import { Fold } from "@/components/race-detail/Fold";
import { StartForecast } from "@/components/race-detail/forecast";
import { PaceCalculator } from "@/components/race-detail/PaceCalculator";
import { MyRaceForecast } from "@/components/insights/RaceForecast";
import { paceDistances } from "@/components/race-detail/pace";
import { NearKm } from "@/components/race-detail/units";
import { CopyLinkButton, CtaDock, EndedNotice, OfficialLink, RaceBadge, RaceCta, RaceDday, RaceHeroDate, RegTimeline, SimilarRaces, type LiveRace, type SimilarInput } from "@/components/race-detail/live";
import { CourseSection, feeRows, FeeSection, KeyFacts, PhoneSection, WaySection, WeatherSection, placeOf, startText } from "@/components/race-detail/sections";
import { editionText, lastOf, limitsOf } from "@/lib/race-last";
import { AppShell } from "@/components/shell";
import { MovedLink } from "@/components/tools/MovedLink";
import { movedToolScript } from "@/components/tools/MovedToolPage";
import { A, Breadcrumb, DistanceChip, PageHeader, SectionTitle } from "@/components/ui";
import { courseOf, coursesOf, venueOf } from "@/data/race-detail-courses";
import { getRace, ORGANIZER_CHECK_NOTE, RACES, RACES_TODAY, registrationState, regText, toRow, type Race } from "@/data/races";
import { distanceKm, locate, sidoByName } from "@/data/regions";
import { daysUntil, formatFullDay } from "@/lib/dates";
import { NEAR_PLACE_KM, RACE_DISTANCES, RACE_MONTHS, hasDistance, placePath, placesNearRace, racePoint } from "@/lib/race-collections";
import { readableHost } from "@/lib/race-host";
import { MOVED_RACES, raceIdNow } from "@/lib/race-moved";
import { raceTitle } from "@/lib/race-seo";
import { breadcrumbList, jsonLdSafe, pageMeta } from "@/lib/seo";
import { OG_IMAGE, SITE_ORIGIN, won } from "@/lib/site";
import { raceProgramHref } from "@/lib/train-week/race-link";
import "@/components/seo/collections.css";
import "./race-detail.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return [...RACES.map((race) => race.id), ...Object.keys(MOVED_RACES)].map((slug) => ({ slug }));
}

const where = (race: Race) => [race.sido, race.city, race.venue].filter(Boolean).join(" ");
const distanceText = (race: Race) => race.distances.map((item) => item.label).join("·");

function describe(race: Race) {
  // 두 문장 안팎: 접수 상태(굽는 날 기준) → 언제 어디서 → 종목, 참가비. 넘치면 lib/seo-text 가 뒤 문장부터 뺀다.
  const upcoming = race.date && daysUntil(race.date, RACES_TODAY) >= 0;
  const reg = upcoming ? registrationState(race, RACES_TODAY) : null;
  const spot = where(race).length > 26 ? [race.sido, race.city].filter(Boolean).join(" ") : where(race); // 출발지가 여럿인 대회는 지역만
  const what = race.distances.length ? `종목은 ${distanceText(race)}` : "";
  const fee = race.fee ? `참가비 ${won(Math.min(...Object.values(race.fee)))}부터` : "";
  const more = [what, fee].filter(Boolean).join(", ");
  const tail = `${more ? `${more}. ` : ""}코스와 공식 ${upcoming ? "접수처" : "사이트"}까지 한눈에 봐요.`;
  if (upcoming) return `${race.name}, ${formatFullDay(race.date!)}${race.startTime ? ` ${race.startTime} 출발` : ""} ${spot}. ${reg && reg.key !== "unknown" ? `${regText(reg)}. ` : ""}${tail}`;
  const last = race.date ?? race.prevDate;
  return `${race.name} 다음 날짜는 아직 발표 전이에요. ${last ? `지난 대회는 ${formatFullDay(last)} ${spot}. ` : `${spot}. `}${tail}`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const race = getRace(raceIdNow(slug));
  if (!race) return {};
  return pageMeta({ title: raceTitle(race, RACES_TODAY), description: describe(race), path: `/races/${race.id}/`, ...(race.id === slug ? {} : { index: false }) });
}

function structuredData(race: Race) {
  const url = `${SITE_ORIGIN}/races/${race.id}/`;
  const breadcrumb = breadcrumbList([{ name: "대회", path: "/races/" }, { name: race.name, path: `/races/${race.id}/` }]);
  if (!race.date) return { "@context": "https://schema.org", "@graph": [breadcrumb] };
  const venue = venueOf(race.id);
  const event = {
    "@type": "SportsEvent", "@id": `${url}#event`,
    name: race.name,
    sport: race.kind === "trail" ? "Trail running" : "Running",
    startDate: race.startTime ? `${race.date}T${race.startTime}:00+09:00` : race.date,
    // 대회는 하루 행사: 끝나는 날 = 대회 날(구글 Event 권장 칸).
    endDate: race.date,
    eventStatus: "https://schema.org/EventScheduled",
    image: [`${SITE_ORIGIN}${OG_IMAGE.url}`],
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url,
    sameAs: race.officialUrl,
    description: describe(race),
    location: {
      "@type": "Place", name: race.venue ?? where(race),
      address: { "@type": "PostalAddress", addressCountry: "KR", addressRegion: race.sido, ...(race.city ? { addressLocality: race.city } : {}), ...(race.venue ? { streetAddress: race.venue } : {}) },
      // 출발·도착 장소 좌표는 사람이 확인한 것만(data/race-venues.json). 없으면 넣지 않는다.
      ...(venue?.lat && venue.lng ? { geo: { "@type": "GeoCoordinates", latitude: venue.lat, longitude: venue.lng } } : {}),
    },
    ...(race.organizer ? { organizer: { "@type": "Organization", name: race.organizer, url: race.officialUrl } } : {}),
    ...(race.fee ? { offers: Object.entries(race.fee).map(([name, price]) => ({ "@type": "Offer", name, price, priceCurrency: "KRW", url: race.registrationUrl ?? race.officialUrl, ...(race.regOpen ? { validFrom: race.regOpen } : {}) })) } : {}),
  };
  return { "@context": "https://schema.org", "@graph": [breadcrumb, event] };
}

/** 한 해 안의 날(1~366) — 해가 달라도 "같은 계절"을 재려고. */
const dayOfYear = (iso: string) => (Date.parse(`2000${iso.slice(4, 10)}T00:00:00Z`) - Date.parse("2000-01-01T00:00:00Z")) / 86_400_000;
/** 비슷한 대회로 보는 계절 폭(12/9 점검: 같은 종목 + 같은 계절 ±45일 + 가까운 곳). */
const SIMILAR_DAYS = 45;

/**
 * 비슷한 대회 후보: 구운 날(RACES_TODAY) 뒤의 대회 가운데 같은 종목(없으면 같은 도로·트레일)이고 같은 계절(±45일, 해는 따지지 않음)인 것을
 * 가까운 곳 순으로 넉넉히 골라 브라우저로 보낸다(브라우저는 오늘 기준으로 끝난 것만 빼고 이 차례대로 5개).
 * 12/9 점검: 춘천(10월·풀) 옆에 12월 인천 하프·금산이 나와 비슷하지 않았음 → 종목·계절이 다르면 넣지 않는다.
 */
function similarCandidates(race: Race): SimilarInput[] {
  const groups = new Set(race.distances.map((item) => item.group));
  const anchor = race.date ?? race.prevDate;
  const from = racePoint(race) ?? locate(race.sido, race.city);
  return RACES
    .filter((item) => item.id !== race.id && item.date && daysUntil(item.date, RACES_TODAY) >= 0)
    .map((item) => {
      const gapRaw = anchor ? Math.abs(dayOfYear(item.date!) - dayOfYear(anchor)) : 0;
      const gap = Math.min(gapRaw, 366 - gapRaw);
      const sameDist = groups.size ? item.distances.some((distance) => groups.has(distance.group)) : false;
      const same = sameDist || (!groups.size && item.kind === race.kind);
      const to = racePoint(item) ?? locate(item.sido, item.city);
      return { item, gap, same, km: distanceKm(from, to) };
    })
    .filter(({ gap, same }) => same && gap <= SIMILAR_DAYS)
    .sort((a, b) => a.km - b.km || a.gap - b.gap)
    .slice(0, 24)
    .map(({ item }) => {
      const row = toRow(item);
      return { id: row.id, name: row.name, date: row.date, sido: row.sido, city: row.city, venue: row.venue, distances: row.distances, regOpen: row.regOpen, regClose: row.regClose };
    });
}

/** 다른 대회와 하나로 합쳐진 대회의 옛 주소: 열리자마자 남은 대회로(옛 도구 주소 MovedToolPage 와 같은 방식). */
function MovedRace({ name, to }: { name: string; to: string }) {
  return (
    <AppShell active="races">
      <script dangerouslySetInnerHTML={{ __html: movedToolScript(to) }} />
      <PageHeader breadcrumb={[{ label: "대회", href: "/races/" }, { label: name }]} title={name} meta="새 주소" />
      <p><MovedLink to={to} label="대회 보기" /></p>
    </AppShell>
  );
}

export default async function RaceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const race = getRace(raceIdNow(slug));
  if (!race) notFound();
  if (race.id !== slug) return <MovedRace name={race.name} to={`/races/${race.id}/`} />;
  const spot = locate(race.sido, race.city);
  const course = courseOf(race.id);
  const courses = coursesOf(race.id);
  const live: LiveRace = { id: race.id, name: race.name, date: race.date, regOpen: race.regOpen, regClose: race.regClose, status: race.status, officialUrl: race.officialUrl, registrationUrl: race.registrationUrl };
  // 위쪽 한 줄에는 주최만 짧게(셋 넘으면 "외 N곳"). 모르면 적지 않는다. 전체 글은 title 에 남긴다.
  const organizer = heroOrganizer(race.organizer);
  // 올해 장소와 종목이 아직이면 지난 대회 것에 해를 적어 보여 준다(말씀 382).
  const last = lastOf(race.id);
  const venue = race.venue ?? last?.v ?? null;
  const kinds = race.distances.length ? race.distances : feeRows(race).rows.filter((row) => row.label !== "전체");

  return (
    <AppShell active="races">
      <div className="rd-top">
        <Breadcrumb items={[{ label: "대회", href: "/races/" }, { label: race.name }]} />
        <CopyLinkButton className="ui-btn ui-btn--secondary ui-btn--sm rd-copy">주소 복사</CopyLinkButton>
      </div>
      <EndedNotice race={live} />

      <section className="rd-hero" aria-labelledby="page-title" data-render-day={RACES_TODAY}>
        <div className="rd-hero-main">
          <p className="rd-hero-state"><RaceBadge race={live} /></p>
          <p className="rd-hero-org">{placeOf(race)}{organizer && <>, <span title={race.organizer ? noDot(race.organizer) : undefined}>{organizer}</span></>}</p>
          <h1 id="page-title">{race.name}</h1>
          {race.organizerCheck && <p className="rd-hero-warn"><IconInfo size={15} /><span><b>{ORGANIZER_CHECK_NOTE}</b>, 날짜, 종목은 공식 사이트에서 한 번 더 확인해 주세요</span></p>}
          <div className="rd-hero-facts">
            <RaceHeroDate race={live} year={race.year} prevDate={race.prevDate} start={race.startTime ? startText(race.startTime) : null} />
            <p><IconPin size={18} /><b>{venue ?? placeOf(race)}</b>{venue && <span>{race.venue ? placeOf(race) : `${editionText(last?.y)} 장소`}</span>}</p>
          </div>
          <StartForecast race={{ date: race.date, startTime: race.startTime, lat: spot.lat, lng: spot.lng, sido: race.sido, city: race.city }} className="rd-hero-fc" />
          <p className="rd-hero-dists">
            {kinds.map((item) => <DistanceChip key={item.label} label={item.label} group={item.group} />)}
            {!race.distances.length && kinds.length > 0 && <span>{editionText(last?.k ? last.y : limitsOf(race.id)?.y)} 종목</span>}
            <span className="rd-hero-kind">{race.kind === "trail" ? "트레일" : "도로"}</span>
          </p>
        </div>
        <div className="rd-hero-side">
          <RaceDday race={live} />
          <div className="rd-hero-actions">
            <OfficialLink race={live} />
            <RaceCta race={live} place="hero" />
          </div>
        </div>
      </section>

      <div className="rd-layout">
        <div className="rd-main">
          <div className="rd-o-facts"><KeyFacts race={race} course={course} asOf={race.checked} /></div>
          <div className="rd-o-course"><CourseSection race={race} live={live} courses={courses} pinLat={spot.lat} pinLng={spot.lng} exact={spot.exact} /></div>
          {(race.date || race.prevDate) && <div className="rd-o-wx"><WeatherSection race={race} /></div>}
          {/* v2 5 대회 2차: 준비 칸은 한 줄로 접는다(접수 · 날짜 · 코스 · 날씨만 펼침 · 폰 3,000px 이하). */}
          {feeRows(race).rows.length > 0 && <div className="rd-o-fee"><Fold name="fee" label={race.fee ? "참가비, 제한 시간" : limitsOf(race.id) ? "종목, 제한 시간" : "종목"} icon={<IconTicket />} hint={feeHint(race)}><FeeSection race={race} /></Fold></div>}
          <div className="rd-o-pace">
            <Fold name="pace" label="목표, 구간 페이스" icon={<IconClock size={17} />}>
              <section className="ui-card rd-card" aria-labelledby="rd-pace-t">
                <SectionTitle id="rd-pace-t" action={<span className="rd-head-meta">고른 페이스</span>}>목표, 구간 페이스</SectionTitle>
                <PaceCalculator distances={paceDistances(race.distances)} />
              </section>
            </Fold>
          </div>
        </div>
        <aside className="rd-side" aria-label="접수와 가는 길">
          <div className="rd-o-join">
            <section className="ui-card rd-card rd-join" aria-labelledby="rd-join-t">
              <SectionTitle id="rd-join-t">접수</SectionTitle>
              <MyRaceForecast raceId={race.id} />
              <RegTimeline race={live} />
              {/* 모든 대회에 같은 줄: 접수 페이지가 따로 있으면 그곳, 없으면 공식 사이트(접수 안내 공개 전). */}
              {race.registrationUrl
                ? <A className="rd-join-link" href={race.registrationUrl}><b>접수 페이지</b><span title={readableHost(race.registrationUrl)}>{readableHost(race.registrationUrl)}</span><IconExternal size={15} /></A>
                : <A className="rd-join-link" data-empty="" href={race.officialUrl}><b>공식 사이트</b><span>접수 소식 보기</span><IconExternal size={15} /></A>}
              <A className="ui-btn ui-btn--secondary ui-btn--block rd-plan-link" href={raceProgramHref({ id: race.id, groups: race.distances.map((item) => item.group) })}>이 대회로 프로그램 짜기</A>
            </section>
          </div>
          <div className="rd-o-together"><TogetherSection raceId={race.id} /></div>
          <div className="rd-o-way"><Fold name="way" label="가는 길, 짐 보관" icon={<IconPin size={17} />}><WaySection race={race} /></Fold></div>
          <div className="rd-o-phone"><PhoneSection /></div>
          <div className="rd-o-similar">
            <Fold name="similar" label="비슷한 대회" icon={<IconFlag size={17} />}>
              <section className="ui-card rd-card" aria-labelledby="rd-similar-t">
                <SectionTitle id="rd-similar-t">비슷한 대회</SectionTitle>
                <SimilarRaces rows={similarCandidates(race)} />
                <A className="ui-btn ui-btn--quiet ui-btn--block rd-similar-all" href="/races/">전국 대회 달력 보기</A>
              </section>
            </Fold>
          </div>
          <div className="rd-o-near"><Fold name="near" label="가까운 러닝 코스" icon={<IconRoute size={17} />}><NearSection race={race} /></Fold></div>
        </aside>
      </div>

      <CtaDock race={live} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(structuredData(race)) }} />
    </AppShell>
  );
}

/** 위쪽 안내 줄의 주최 — 주관·운영·후원 부분은 빼고, 주최가 셋 넘으면 앞의 둘과 "외 N곳". */
function heroOrganizer(raw?: string | null): string {
  if (!raw) return "";
  const text = raw.trim();
  const lead = /^(주최[,·]\s*주관|주최|주관[,·]\s*운영|주관)\s+/.exec(text);
  const role = lead ? noDot(lead[1]) : "주최";
  let body = lead ? text.slice(lead[0].length) : text;
  body = /\(주최\)/.test(body) ? body.split("(주최)")[0] : body.split(/\s*[,/]\s*(?:주관|운영|후원)\s|\s*\(\s*주관[\s:)]/)[0];
  body = body.replace(/\s*등$/, "").trim();
  if (!body) return text;
  const names = body.split(/\s*,\s*|(?<!\d)·(?!\d)/).filter(Boolean);
  return `${role} ${names.length > 2 ? `${names.slice(0, 2).join(", ")} 외 ${names.length - 2}곳` : names.join(", ")}`;
}

/**
 * 가까운 러닝 코스 3곳(대회 전 몸 풀기·연습 코스) + 이 대회가 든 모아 보기(달·지역·거리). 서버에서 그려 첫 HTML 에 링크가 들어간다(SEO_PLAN 5-6).
 * 거리는 출발 장소(확인한 좌표), 없으면 시·군·구 가운데에서 곧은 거리. 시·도밖에 모르면 거리를 적지 않는다.
 */
function NearSection({ race }: { race: Race }) {
  const near = placesNearRace(race);
  const sido = sidoByName(race.sido);
  const month = race.date ? RACE_MONTHS.find((item) => item.key === race.date!.slice(0, 7)) : undefined;
  const groups = RACE_DISTANCES.filter((item) => hasDistance(race, item.key));
  const from = near.basis === "venue" ? "출발 장소에서" : near.basis === "city" ? `${race.city} 가운데에서` : null;
  return (
    <section className="ui-card rd-card" aria-labelledby="rd-near-t">
      <SectionTitle id="rd-near-t" action={<span className="rd-head-meta">{from ? "곧은 거리" : race.sido}</span>}>가까운 러닝 코스</SectionTitle>
      {near.items.length ? (
        <ul className="rd-near">
          {near.items.map(({ place, km }) => (
            <li key={place.id}>
              <A href={placePath(place)}><b>{place.name}</b><small>{place.kind}, {place.city}{km !== null && from ? <>, {from} <NearKm km={km} /></> : ""}</small></A>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ui-meta rd-similar-empty">{from ? `${NEAR_PLACE_KM}km 안 러닝 코스 아직 없음` : `${race.sido} 가까운 러닝 코스 없음`} <A href={sido ? `/places/${sido.slug}/` : "/places/"}>{race.sido} 러닝 코스 보기</A></p>
      )}
      <p className="rd-near-k">이 대회가 든 모아 보기</p>
      <div className="rd-near-tags">
        {month && <A className="cx-chip" href={`/races/month/${month.key}/`}>{month.label} 대회</A>}
        {sido && <A className="cx-chip" href={`/races/region/${sido.slug}/`}>{sido.name} 대회</A>}
        {groups.map((item) => <A key={item.key} className="cx-chip" href={`/races/distance/${item.key}/`}>{item.label} 대회</A>)}
      </div>
    </section>
  );
}

/** 접은 참가비 줄 오른쪽: 가장 싼 참가비 "30,000원부터"(모르면 비움). */
function feeHint(race: Race) {
  const fees = race.fee ? Object.values(race.fee) : [];
  return fees.length ? `${won(Math.min(...fees))}부터` : undefined;
}

function IconTicket() {
  return <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 7v10" /></svg>;
}

/**
 * 같이 뛰기(v2 5 대회 2차 · 대회 방 · 정모 잇기): 지금 있는 주소만 잇는다 — 정모(/meet/).
 * 대회 방(톡방 방 종류 "대회")은 서버 2차 자료가 아직 없어 숨은 자리만 둔다(data-race-room). 서버가 열리면 이 자리에 "방 들어가기".
 */
function TogetherSection({ raceId }: { raceId: string }) {
  return (
    <section className="ui-card rd-card rd-together" aria-labelledby="rd-together-t">
      <h2 id="rd-together-t" className="sr-only">같이 뛰기</h2>
      <div className="rd-together-room" data-race-room={raceId} hidden />
      <A className="rd-together-row" href="/meet/">
        <span className="rd-together-ic" aria-hidden="true"><IconMeet size={20} /></span>
        <b>같이 뛸 정모 찾기</b>
        <span className="rd-together-go" aria-hidden="true">›</span>
      </A>
    </section>
  );
}
