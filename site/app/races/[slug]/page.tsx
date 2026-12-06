// 대회 상세: 공식 사이트로 확인한 사실(날짜·장소·종목·참가비·접수)만 보여 주고, 접수는 공식 사이트로 보낸다.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconCalendar, IconClock, IconExternal, IconInfo, IconMe, IconPin, IconRaces, IconRoute } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { A, Button, Card, Chip, DistanceChip, PageHeader, SectionTitle } from "@/components/ui";
import { getRace, ORGANIZER_CHECK_NOTE, RACES, STATUS_LABEL, toRow, type Race } from "@/data/races";
import { locate } from "@/data/regions";
import { formatDateTime, formatDay, formatFullDay } from "@/lib/dates";
import { pageMeta } from "@/lib/seo";
import { SITE_ORIGIN, won } from "@/lib/site";
import { CopyLinkButton, RaceDday, RaceRegState, SimilarRaces } from "./RaceLive";
import { RaceMap } from "./RaceMap";
import "./race-detail.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return RACES.map((race) => ({ slug: race.id }));
}

const where = (race: Race) => [race.sido, race.city, race.venue].filter(Boolean).join(" ");
const distanceText = (race: Race) => race.distances.map((item) => item.label).join("·");

function describe(race: Race) {
  const when = race.date ? `${formatFullDay(race.date)}${race.startTime ? ` ${race.startTime} 출발` : ""}` : `${race.year}년 날짜는 아직 안 나왔어요${race.prevDate ? `(지난 대회 ${formatFullDay(race.prevDate)})` : ""}`;
  const parts = [`${race.name} · ${when} · ${where(race)}`];
  if (race.distances.length) parts.push(`종목 ${distanceText(race)}`);
  if (race.fee) parts.push(`참가비 ${won(Math.min(...Object.values(race.fee)))}부터`);
  parts.push("접수 일정과 공식 사이트 링크");
  return `${parts.join(". ")}.`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const race = getRace((await params).slug);
  if (!race) return {};
  const title = race.date ? `${race.name} · ${formatDay(race.date)} ${race.sido}` : `${race.name} · ${race.sido} (날짜 미정)`;
  return pageMeta({ title, description: describe(race), path: `/races/${race.id}/` });
}

function structuredData(race: Race) {
  const url = `${SITE_ORIGIN}/races/${race.id}/`;
  const breadcrumb = {
    "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "로봄", item: `${SITE_ORIGIN}/` },
      { "@type": "ListItem", position: 2, name: "대회", item: `${SITE_ORIGIN}/races/` },
      { "@type": "ListItem", position: 3, name: race.name, item: url },
    ],
  };
  if (!race.date) return { "@context": "https://schema.org", "@graph": [breadcrumb] };
  const event = {
    "@type": "SportsEvent", "@id": `${url}#event`,
    name: race.name,
    sport: race.kind === "trail" ? "Trail running" : "Running",
    startDate: race.startTime ? `${race.date}T${race.startTime}:00+09:00` : race.date,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url,
    sameAs: race.officialUrl,
    description: describe(race),
    location: { "@type": "Place", name: race.venue ?? where(race), address: { "@type": "PostalAddress", addressCountry: "KR", addressRegion: race.sido, ...(race.city ? { addressLocality: race.city } : {}) } },
    ...(race.organizer ? { organizer: { "@type": "Organization", name: race.organizer, url: race.officialUrl } } : {}),
    ...(race.fee ? { offers: Object.entries(race.fee).map(([name, price]) => ({ "@type": "Offer", name, price, priceCurrency: "KRW", url: race.registrationUrl ?? race.officialUrl, ...(race.regOpen ? { validFrom: race.regOpen } : {}) })) } : {}),
  };
  return { "@context": "https://schema.org", "@graph": [breadcrumb, event] };
}

export default async function RaceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const race = getRace((await params).slug);
  if (!race) notFound();
  const spot = locate(race.sido, race.city);
  const joinUrl = race.registrationUrl ?? race.officialUrl;
  // 비슷한 대회: 같은 시·도 → 같은 달 순으로 모아 브라우저에서 오늘 이후 것만 6개 보여 준다.
  const month = race.date?.slice(5, 7) ?? race.prevDate?.slice(5, 7);
  const similar = [
    ...RACES.filter((item) => item.id !== race.id && item.date && item.sido === race.sido),
    ...RACES.filter((item) => item.id !== race.id && item.date && item.sido !== race.sido && item.date.slice(5, 7) === month),
    ...RACES.filter((item) => item.id !== race.id && item.date && item.sido !== race.sido && item.kind === race.kind),
  ].filter((item, index, list) => list.indexOf(item) === index).slice(0, 14).map(toRow);
  // 같은 사이트의 여러 쪽은 한 줄로 모은다.
  const sources = race.sources.reduce<{ host: string; url: string; checked: string }[]>((list, source) => {
    const host = source.url.replace(/^https?:\/\/(www\.)?/, "").split(/[/?]/)[0];
    const found = list.find((item) => item.host === host);
    if (found) found.checked = found.checked > source.checked ? found.checked : source.checked;
    else list.push({ host, url: source.url, checked: source.checked });
    return list;
  }, []);
  const feeRows = race.distances.length ? race.distances.map((item) => ({ ...item, fee: race.fee?.[item.label] ?? null })) : [];

  return (
    <AppShell active="races">
      <PageHeader
        breadcrumb={[{ label: "대회", href: "/races/" }, { label: race.name }]}
        title={race.name}
        meta={<span className="rd-meta"><IconPin size={15} />{where(race)}</span>}
        action={<CopyLinkButton className="ui-btn ui-btn--secondary">주소 복사</CopyLinkButton>}
      />

      <section className="rd-hero" aria-label="대회 요약">
        <div className="rd-hero-main">
          <p className="rd-hero-chips">
            {race.date ? <span className="rd-reg"><RaceRegState race={race} /></span> : null}
            <Chip tone={race.status === "confirmed" ? "green" : race.status === "tentative" ? "gold" : "neutral"}>{STATUS_LABEL[race.status]}</Chip>
            <Chip tone="line">{race.kind === "trail" ? "트레일" : "도로"}</Chip>
          </p>
          {race.date ? (
            <p className="rd-hero-date"><IconCalendar size={20} /><b>{formatFullDay(race.date)}</b>{race.startTime && <span>{race.startTime} 출발</span>}</p>
          ) : (
            <p className="rd-hero-date"><IconCalendar size={20} /><b>{race.year}년 날짜는 아직 안 나왔어요</b>{race.prevDate && <span>지난 대회 {formatFullDay(race.prevDate)}</span>}</p>
          )}
          <p className="rd-hero-dists">{race.distances.map((item) => <DistanceChip key={item.label} label={item.label} group={item.group} />)}{!race.distances.length && <span>종목은 공식 사이트에서 확인해 주세요</span>}</p>
        </div>
        <div className="rd-hero-side">
          {race.date && <RaceDday date={race.date} />}
          <Button variant="primary" size="lg" href={joinUrl} external>{race.registrationUrl ? "공식 사이트에서 접수" : "공식 사이트 보기"} <IconExternal size={17} /></Button>
        </div>
      </section>

      <div className="grid rd-grid">
        <div className="col-8 stack">
          <Card as="section" aria-labelledby="rd-facts">
            <SectionTitle id="rd-facts">핵심 정보</SectionTitle>
            <dl className="rd-facts">
              <div><dt><IconCalendar size={18} />대회 날</dt><dd>{race.date ? formatFullDay(race.date) : "공식 발표 전"}{race.startTime && <small>{race.startTime} 출발</small>}</dd></div>
              <div><dt><IconPin size={18} />장소</dt><dd>{race.venue ?? "공식 사이트에서 확인"}<small>{[race.sido, race.city].filter(Boolean).join(" ")}</small></dd></div>
              <div><dt><IconClock size={18} />접수</dt><dd>{race.regOpen || race.regClose ? <>{race.regOpen ? `${formatDateTime(race.regOpen)}부터` : "시작일은 공식 사이트"}<small>{race.regClose ? `${formatDateTime(race.regClose)}까지` : "마감일은 공식 사이트"}</small></> : "공식 사이트에서 확인"}</dd></div>
              <div><dt><IconMe size={18} />정원</dt><dd>{race.capacity ? `${race.capacity.toLocaleString("ko-KR")}명` : "공식 사이트에서 확인"}</dd></div>
              <div><dt><IconRaces size={18} />주최</dt><dd>{race.organizer ?? "공식 사이트에서 확인"}</dd></div>
              <div><dt><IconRoute size={18} />종류</dt><dd>{race.kind === "trail" ? "트레일(산길)" : "도로"}{race.distances.length > 0 && <small>{distanceText(race)}</small>}</dd></div>
            </dl>
          </Card>

          <Card as="section" flush aria-labelledby="rd-fee">
            <div className="rd-card-head"><SectionTitle id="rd-fee">종목별 참가비</SectionTitle></div>
            {feeRows.length ? (
              <div className="ui-table-wrap">
                <table className="ui-table">
                  <caption className="sr-only">{race.name} 종목별 참가비</caption>
                  <thead><tr><th scope="col">종목</th><th scope="col" className="r">참가비</th></tr></thead>
                  <tbody>
                    {feeRows.map((row) => (
                      <tr key={row.label}><td><DistanceChip label={row.label} group={row.group} /></td><td className="r">{row.fee != null ? <b className="num">{row.fee.toLocaleString("ko-KR")}<small>원</small></b> : <span className="ui-meta">공식 사이트에서 확인</span>}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="rd-empty">종목과 참가비는 아직 공식 사이트에서 확인하지 못했어요.</p>}
          </Card>

          <Card as="section" flush aria-labelledby="rd-map">
            <div className="rd-card-head"><SectionTitle id="rd-map" action={<A className="ui-btn ui-btn--secondary ui-btn--sm" href={`https://map.naver.com/p/search/${encodeURIComponent(race.venue ? `${race.sido} ${race.venue}` : where(race))}`}>네이버 지도에서 보기 <IconExternal size={15} /></A>}>위치</SectionTitle></div>
            <div className="rd-map"><RaceMap sido={race.sido} pin={{ id: race.id, lat: spot.lat, lng: spot.lng, label: [race.sido, race.city].filter(Boolean).join(" ") }} /></div>
            <p className="rd-map-note">지도의 핀은 {[race.sido, race.city].filter(Boolean).join(" ")} 자리예요. 정확한 집결 장소는 공식 사이트에서 확인해 주세요.</p>
          </Card>
        </div>

        <div className="col-4 stack">
          <Card as="section" aria-labelledby="rd-join">
            <SectionTitle id="rd-join">접수</SectionTitle>
            <ol className="rd-steps">
              <li data-known={Boolean(race.regOpen) || undefined}><b>접수 시작</b><span>{race.regOpen ? formatDateTime(race.regOpen) : "공식 사이트에서 확인"}</span></li>
              <li data-known={Boolean(race.regClose) || undefined}><b>접수 마감</b><span>{race.regClose ? formatDateTime(race.regClose) : "공식 사이트에서 확인"}</span></li>
              <li data-known={Boolean(race.date) || undefined}><b>대회 날</b><span>{race.date ? formatFullDay(race.date) : "공식 발표 전"}</span></li>
            </ol>
            <A className="ui-btn ui-btn--secondary ui-btn--block" href={race.officialUrl}>공식 사이트 <IconExternal size={16} /></A>
          </Card>

          <Card as="section" aria-labelledby="rd-source">
            <SectionTitle id="rd-source">확인한 곳</SectionTitle>
            <ul className="rd-sources">
              {sources.map((source) => <li key={source.host}><A href={source.url}>{source.host}</A><small>{formatDay(source.checked)} 확인</small></li>)}
            </ul>
            {race.organizerCheck && <p className="rd-note" data-kind="organizer"><IconInfo size={16} /><b>{ORGANIZER_CHECK_NOTE}</b> 공식 요강을 다시 열어 보지 못했어요. 날짜와 종목은 주최 측에 꼭 확인해 주세요.</p>}
            {race.needsCheck && <p className="rd-note"><IconInfo size={16} />아직 공식 사이트에서 확인하지 못한 칸이 있어요. 신청 전에 공식 사이트를 꼭 확인해 주세요.</p>}
          </Card>

          <Card as="section" tone="dark" aria-labelledby="rd-plan">
            <h2 className="ui-card-title" id="rd-plan">이 대회 준비하기</h2>
            <p className="rd-plan-text">대회 날짜에 맞춘 주간 플랜은 로봄 앱에서 만들어요.</p>
            <A className="ui-btn ui-btn--light ui-btn--block" href="/plan/">플랜 미리 보기</A>
          </Card>
        </div>

        <section className="col-12" aria-labelledby="rd-similar">
          <SectionTitle id="rd-similar" action={<A className="ui-btn ui-btn--quiet" href="/races/">전국 대회 달력 보기</A>}>비슷한 대회</SectionTitle>
          <SimilarRaces rows={similar} />
        </section>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(race)) }} />
    </AppShell>
  );
}
