// robom.kr 첫 화면(REVISION §47, 12/8 피리님): "앱 소개 + 바로 가입·로그인".
// PC: 윗줄 로고만 · 왼쪽 = 짧은 소개 + 넘기는 소개판 1~5 · 오른쪽 = 로봄 시작하기(카카오·네이버·Google) + 앱 받기(Play·QR).
// 조금 내리면 안내 띠(내 계정 · 고객센터 · 프리미엄 · 로그인 없이 둘러보기) → 바닥글. 둘러보기 링크는 검색 로봇이 대회·코스 쪽을 찾는 길(§46).
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import type { Metadata } from "next";
import { IconArrowRight, IconCheck, IconChevronRight, IconHelp, IconMe, IconPin, IconPlay, IconPremium, IconRaces } from "@/components/icons";
import { LoginPanel } from "@/components/auth/LoginPanel";
import { SignedInRedirect } from "@/components/auth/SessionHint";
import "@/components/auth/auth.css";
import { LogArt, PlanArt } from "@/components/landing/art";
import { FeatureSlider, type Slide } from "@/components/landing/FeatureSlider";
import { HeroScore } from "@/components/landing/HeroScore";
import "@/components/landing/landing.css";
import { PlacesSlideArt } from "@/components/landing/PlacesSlideArt";
import { PublicLayout } from "@/components/shell";
import { A, Chip, DistanceChip } from "@/components/ui";
import koreaMap from "@/data/korea-map.json";
import { PLACES, placesOf } from "@/data/places";
import { RACE_ROWS, RACES, RACES_AS_OF, RACES_TODAY, regText, registrationState, upcomingRaces } from "@/data/races";
import { SIDO } from "@/data/regions";
import { WORKOUT_LIBRARY } from "@/data/train-library";
import { daysUntil, formatDay, monthKey } from "@/lib/dates";
import { RACE_DISTANCES, RACE_MONTHS } from "@/lib/race-collections";
import { pageMeta } from "@/lib/seo";
import { INSTALL_QR_SRC, INSTALL_URL, PLAY_URL, PREMIUM_EVENT_CHIP, PREMIUM_STATUS, SITE_ORIGIN, SUPPORT_EMAIL } from "@/lib/site";

// 검색 결과 첫 줄: 사람들이 찾는 말(마라톤 대회 일정·러닝 코스·러닝 플랜)을 앞에, 숫자로 믿음을 준다(REVISION §46).
// 대회 수는 날짜가 아직 안 나온 대회도 세므로 "접수 일정"처럼 모두 날짜가 있는 것처럼 쓰지 않는다(날짜는 공식 사이트로 확인한 것만).
const DESCRIPTION = `이번 주말 어디서 뛸까? 전국 마라톤 대회 ${RACES.length}개와 동네 러닝 코스 ${PLACES.length}곳, 오늘 뛰기 좋은 시간과 내게 맞는 훈련 플랜까지 로봄 한곳에서. 대회 날짜는 공식 사이트로 확인한 것만 담아요.`;

export const metadata: Metadata = pageMeta({ title: "로봄 | 전국 마라톤 대회 일정·러닝 코스·러닝 플랜", description: DESCRIPTION, path: "/", absoluteTitle: true, feed: true });

/** 소개판 4장: 접수 중인 대회를 먼저, 지역이 겹치지 않게 3개(구워 둔 HTML이 며칠 지나도 어색하지 않게 한 주 뒤부터). */
function RaceCalendarArt() {
  const upcoming = upcomingRaces(RACE_ROWS, RACES_TODAY);
  const months = [...new Set(upcoming.map((race) => monthKey(race.date!)))].slice(0, 6).map((key) => ({ key, count: upcoming.filter((race) => monthKey(race.date!) === key).length }));
  const rank = { open: 0, soon: 1, unknown: 2, closed: 3 } as const;
  const soon = upcoming
    .filter((race) => daysUntil(race.date!, RACES_TODAY) >= 7 && race.distances.length > 0)
    .map((race) => ({ race, state: registrationState(race, RACES_TODAY) }))
    .sort((a, b) => rank[a.state.key] - rank[b.state.key]);
  const three = soon.filter((item, index, list) => list.findIndex((other) => other.race.sido === item.race.sido) === index).slice(0, 3);
  return (
    <div className="ld-art ld-art--violet">
      <div className="ld-mock ld-cal">
        <div className="ld-cal-months">
          {months.map((month, index) => <span key={month.key} data-on={index === 0 || undefined}><b>{Number(month.key.slice(5))}월</b><small>{month.count}개</small></span>)}
        </div>
        <div className="ld-cal-list">
          {three.map(({ race, state }) => (
            <A key={race.id} href={`/races/${race.id}/`}>
              <small>{formatDay(race.date!)} · {race.sido}{race.city ? ` ${race.city}` : ""}<em data-state={state.key}>{regText(state)}</em></small>
              <b>{race.name}</b>
              <span>{race.distances.slice(0, 4).map((item) => <DistanceChip key={item.label} label={item.label} group={item.group} />)}</span>
            </A>
          ))}
        </div>
        <p className="ld-cal-foot">자료 기준일 {formatDay(RACES_AS_OF)} · 공식 사이트로 확인한 대회만</p>
      </div>
    </div>
  );
}

function PlacesArt() {
  const counts = SIDO.map((sido) => ({ sido: sido.name, slug: sido.slug, count: placesOf(sido.name).length }));
  const sample = PLACES.find((place) => place.id === "gwangalli-beach") ?? PLACES[0];
  return (
    <div className="ld-art-wrap">
      <div className="ld-art ld-art--map">
        <PlacesSlideArt counts={counts} />
        <A className="ld-mock ld-place" href="/places/busan/#gwangalli-beach">
          <b>{sample.name}</b>
          <small><IconPin size={14} />{sample.sido} {sample.city} · {sample.kind}</small>
        </A>
      </div>
      {/* 소개 그림이라 그린 지도 그대로(12/7 결정 C). 진짜 지도는 장소 화면의 네이버 지도. */}
      <p className="ld-map-credit"><span className="ld-map-tag">그림</span>{koreaMap.credit}</p>
    </div>
  );
}

const SLIDES: Slide[] = [
  { n: "01", tab: "오늘 점수", kicker: "오늘 코치", title: ["오늘 몇 시에 뛸까?", "동네 날씨로 바로 점수"], body: "기상청 예보와 미세먼지로 매기는 내 동네 러닝 점수 · 제일 좋은 시간 · 옷차림까지 한눈에", points: ["시간대별 러닝 점수", "비 오는 시간은 미리", "체감 온도에 맞춘 옷차림"], art: <HeroScore /> },
  { n: "02", tab: "맞춤 플랜", kicker: "맞춤 플랜", title: ["대회 날짜에 맞춰", "매주 바뀌는 내 플랜"], body: "목표와 대회 날짜로 짠 주간 계획이 달린 기록을 보고 다음 주를 스스로 고쳐요", points: ["첫 5K부터 풀코스 서브4까지", "못 뛴 날은 알아서 옮김", `훈련법 ${WORKOUT_LIBRARY.length}가지를 내 페이스로`], art: <PlanArt /> },
  { n: "03", tab: "기록 한곳에", kicker: "기록 분석", title: ["폰으로 뛰든 워치로 뛰든", "기록은 한곳에"], body: "갤럭시 워치·삼성 헬스·가민 기록과 로봄 타이머 기록을 하나로 · 휴대폰·태블릿·PC 어디서나 같은 계정", points: ["주간 거리와 페이스 흐름", "겹치는 기록은 하나로", "5K·10K·하프·풀 기록 예측"], art: <LogArt /> },
  { n: "04", tab: "대회 달력", kicker: "전국 대회 달력", title: ["전국 마라톤 대회", "접수 날짜까지"], body: "접수 시작·마감 날짜와 참가비 · 접수 중인 대회부터", points: [`공식 사이트로 확인한 대회 ${RACES.length}개`, "종목별 참가비와 접수 일정", "도로·트레일, 5K부터 울트라까지"], art: <RaceCalendarArt /> },
  { n: "05", tab: "러닝 코스", kicker: "러닝 코스 지도", title: ["우리 동네", "달리기 좋은 곳"], body: "강변 · 공원 · 호수 · 바닷길 · 운동장 — 전국 러닝 코스를 지도에서", points: [`전국 ${SIDO.length}개 시·도`, `러닝 코스 ${PLACES.length}곳`, "네이버 지도로 바로 길 찾기"], art: <PlacesArt /> },
];

export default function Home() {
  return (
    <PublicLayout mainClassName="ld" bare>
      <SignedInRedirect to="/today/" />
      <section className="ld-top" aria-labelledby="hero-title">
        <div className="ld-top-in">
          <div className="ld-main">
            <div className="ld-intro">
              <h1 id="hero-title">달리는 모든 날의<br />러닝 코치, <em>로봄</em></h1>
              <div className="ld-intro-r">
                <p className="ld-hero-lead">오늘 뛰기 좋은 시간, 내게 맞는 훈련, 전국 마라톤 대회까지 한 앱에서.</p>
                <ul className="ld-hero-points">
                  <li><IconCheck size={15} strokeWidth={2.6} />오늘 몇 시에 뛰면 좋은지, 동네 날씨로 바로 알려 줘요</li>
                  <li><IconCheck size={15} strokeWidth={2.6} />대회 일정·러닝 코스·달리기 기록은 끝까지 무료</li>
                </ul>
              </div>
            </div>
            <div id="features"><FeatureSlider slides={SLIDES} label="로봄이 잘하는 5가지" /></div>
          </div>
          <aside className="ld-side" aria-label="로봄 시작하기와 앱 받기">
            <div className="ld-start"><LoginPanel where="home" /></div>
            <div className="ld-get">
              <div className="ld-get-copy">
                <h2>휴대폰 앱 받기</h2>
                <p>달릴 때는 앱으로 · 같은 계정</p>
                <A className="ui-btn ui-btn--primary ui-btn--lg ld-get-play" href={PLAY_URL}><IconPlay size={16} fill="currentColor" stroke="none" />Google Play에서 받기</A>
              </div>
              <figure className="ld-get-qr">
                <img src={INSTALL_QR_SRC} alt={`로봄 앱 설치 주소 ${INSTALL_URL} QR 코드`} width={104} height={104} />
                <figcaption>카메라로 찍으면 바로 설치</figcaption>
              </figure>
            </div>
          </aside>
        </div>
      </section>

      <section className="ld-guide" aria-labelledby="guide-title">
        <h2 id="guide-title" className="sr-only">로봄 안내</h2>
        <div className="ld-guide-in">
          <article className="ld-gcard">
            <h3><IconMe size={20} />내 계정</h3>
            <p>휴대폰 앱과 같은 계정 · 비밀번호 없이</p>
            <ul><li><A href="/me/">내 정보 · 목표 · 배지</A></li><li><A href="/login/">로그인 · 가입</A></li><li><A href="/account/delete/">계정 지우기 안내</A></li></ul>
          </article>
          <article className="ld-gcard">
            <h3><IconHelp size={20} />고객센터</h3>
            <p>자주 묻는 질문과 문의</p>
            <ul><li><A href="/help/">자주 묻는 질문</A></li><li><a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></li></ul>
          </article>
          <article className="ld-gcard">
            <h3><IconPremium size={20} />로봄 프리미엄<Chip tone="coral">{PREMIUM_EVENT_CHIP}</Chip></h3>
            <p>{PREMIUM_STATUS}</p>
            <ul><li><A href="/premium/">혜택 16가지·가격 보기</A></li><li><A href="/refund/">환불 안내</A></li></ul>
          </article>
          <article className="ld-gcard ld-gcard--wide">
            <h3><IconRaces size={20} />대회·러닝 코스 바로 보기</h3>
            <ul className="ld-glinks">
              <li><A href="/races/">전국 대회 달력 <IconChevronRight size={16} /></A></li>
              <li><A href="/races/weekend/">이번 주말 대회 <IconChevronRight size={16} /></A></li>
              <li><A href="/places/">전국 러닝 코스 {PLACES.length}곳 <IconChevronRight size={16} /></A></li>
              <li><A href="/tools/pace/">페이스 계산기 <IconChevronRight size={16} /></A></li>
              <li><A href="/guide/what-to-wear/">기온별 러닝 복장 <IconChevronRight size={16} /></A></li>
            </ul>
            {/* 서버에서 그리는 모아 보기 길(첫 HTML 에 진짜 링크, SEO_PLAN 5-6). */}
            <nav className="ld-race-links" aria-label="대회 모아 보기">
              {RACE_DISTANCES.map((item) => <A key={item.key} className="cx-chip" href={`/races/distance/${item.key}/`}>{item.label}</A>)}
              {RACE_MONTHS.filter((month) => month.key >= RACES_TODAY.slice(0, 7)).slice(0, 4).map((month) => <A key={month.key} className="cx-chip" href={`/races/month/${month.key}/`}>{Number(month.key.slice(5))}월 대회</A>)}
              {SIDO.slice(0, 6).map((sido) => <A key={sido.slug} className="cx-chip" href={`/places/${sido.slug}/`}>{sido.name} 러닝 코스</A>)}
            </nav>
            <A className="ld-more" href="/races/">대회 {RACES.length}개 모두 보기 <IconArrowRight size={16} /></A>
          </article>
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebSite", "@id": `${SITE_ORIGIN}/#website`, url: `${SITE_ORIGIN}/`, name: "로봄", alternateName: ["러닝봄", "ROBOM", "robom.kr"], inLanguage: "ko-KR", description: DESCRIPTION, publisher: { "@id": `${SITE_ORIGIN}/#organization` } },
          { "@type": "MobileApplication", "@id": `${SITE_ORIGIN}/#app`, name: "로봄", operatingSystem: "Android", applicationCategory: "HealthApplication", installUrl: PLAY_URL, offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" } },
        ],
      }) }} />
    </PublicLayout>
  );
}
