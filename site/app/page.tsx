// robom.kr 첫 화면: 로봄이 무엇인지, 내 동네의 지금 러닝 점수(진짜 날씨), 기능 5가지, 진짜 대회·장소, 프리미엄, 자주 묻는 질문.
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import type { Metadata } from "next";
import { RobomLogo } from "@/components/brand/RobomLogo";
import { IconArrowRight, IconCheck, IconChevronRight, IconMail, IconPin, IconPlay } from "@/components/icons";
import { SignedInRedirect } from "@/components/auth/SessionHint";
import { CoachArt, HeroArt, LogArt, PlanArt } from "@/components/landing/art";
import "@/components/landing/landing.css";
import { PlacesMini } from "@/components/landing/PlacesMini";
import { HeroScore } from "@/components/landing/HeroScore";
import { UpcomingRaces } from "@/components/landing/UpcomingRaces";
import { AppLink, PublicLayout } from "@/components/shell";
import { A, Accordion, Chip, DistanceChip } from "@/components/ui";
import koreaMap from "@/data/korea-map.json";
import { PLACES, placesOf } from "@/data/places";
import { RACE_ROWS, RACES, RACES_AS_OF, RACES_TODAY, upcomingRaces } from "@/data/races";
import { SIDO } from "@/data/regions";
import { WORKOUT_LIBRARY } from "@/data/train-library";
import { daysUntil, formatDay, monthKey } from "@/lib/dates";
import { RACE_DISTANCES, RACE_MONTHS } from "@/lib/race-collections";
import { pageMeta } from "@/lib/seo";
import "@/components/seo/collections.css";
import { INSTALL_QR_SRC, INSTALL_URL, PLAY_URL, PREMIUM_EVENT_CHIP, PREMIUM_PLANS, PREMIUM_STATUS, REFUND_PROMISE, SITE_ORIGIN, SITE_TAGLINE, SUPPORT_EMAIL } from "@/lib/site";

// 검색 결과 첫 줄: 사람들이 찾는 말(마라톤 대회 일정·러닝 코스·러닝 플랜)을 앞에, 숫자로 믿음을 준다(REVISION §46).
// 대회 수는 날짜가 아직 안 나온 대회도 세므로 "접수 일정"처럼 모두 날짜가 있는 것처럼 쓰지 않는다(날짜는 공식 사이트로 확인한 것만).
const DESCRIPTION = `이번 주말 어디서 뛸까? 전국 마라톤 대회 ${RACES.length}개와 동네 러닝 코스 ${PLACES.length}곳, 오늘 뛰기 좋은 시간과 내게 맞는 훈련 플랜까지 로봄 한곳에서. 대회 날짜는 공식 사이트로 확인한 것만 담아요.`;

export const metadata: Metadata = pageMeta({ title: "로봄 | 전국 마라톤 대회 일정·러닝 코스·러닝 플랜", description: DESCRIPTION, path: "/", absoluteTitle: true, feed: true });

const FAQ: { q: string; a: string }[] = [
  { q: "로봄은 무료예요?", a: "네. 오늘 러닝 점수·옷차림, 달리기 기록, 워치 연동, 대회·장소·모임은 끝까지 무료. 로봄 프리미엄 = 매주 바뀌는 맞춤 플랜 · 페이스 코칭 · 기록 예측." },
  { q: "PC에서도 다 쓸 수 있어요?", a: "대회 달력 · 장소 지도는 지금 바로. 기록·플랜 같은 회원 화면은 새 로봄 앱과 같은 계정으로 열림 · 지금은 예시 기록 미리 보기." },
  { q: "새 로봄 앱은 언제 나와요?", a: "준비 중. Google Play의 대회 달력 앱이 업데이트로 새 로봄이 됨 · 지금 받아 두면 업데이트로." },
  { q: "서울이 아니어도 쓸 만해요?", a: `네. 대회 ${RACES.length}개 · 달리기 장소 ${PLACES.length}곳, ${SIDO.length}개 시·도 전부. 동네를 고르면 그 동네 날씨와 가까운 대회부터.` },
  { q: "프리미엄은 환불돼요?", a: `${REFUND_PROMISE} · 월·연·평생 모두 같음. 결제는 앱에서만, 웹 결제 없음.` },
];

const FEATURES = [
  { n: "01", kicker: "오늘 코치", title: ["언제 뛸지, 뭘 입을지", "아침마다 한 줄로"], body: "내 동네 날씨·미세먼지로 매기는 러닝 점수 · 제일 좋은 시간 · 옷차림 · 오늘 훈련", points: ["시간대별 러닝 점수", "체감 온도에 맞춘 옷차림", "오늘 몸 상태에 맞춰 바뀌는 훈련"] },
  { n: "02", kicker: "맞춤 플랜", title: ["달린 만큼", "스스로 바뀌는 플랜"], body: "목표 · 대회 날짜로 짜는 주간 계획 · 달린 기록 따라 다음 주 조정", points: ["첫 5K부터 풀코스 서브4까지", "못 뛴 날은 자동으로 옮김", `훈련법 ${WORKOUT_LIBRARY.length}가지를 내 페이스로`] },
  { n: "03", kicker: "기록 분석", title: ["폰으로 뛰든 워치로 뛰든", "기록은 한곳에"], body: "워치 · 로봄 타이머 기록을 한곳에 · 겹치는 기록은 하나로", points: ["주간 거리와 페이스 흐름", "1년 달리기를 한눈에", "5K·10K·하프·풀 기록 예측"] },
  { n: "04", kicker: "전국 대회 달력", title: ["전국 마라톤 대회", "접수 날짜까지"], body: "접수 시작·마감 날짜 · 내 동네 가까운 대회 먼저", points: [`공식 사이트로 확인한 대회 ${RACES.length}개`, "종목별 참가비와 접수 일정", "도로·트레일, 5K부터 울트라까지"] },
  { n: "05", kicker: "달리기 장소 지도", title: ["우리 동네", "달리기 좋은 곳"], body: "강변 · 공원 · 호수 · 바닷길 · 운동장 — 전국 좋은 장소를 지도에서", points: [`전국 ${SIDO.length}개 시·도`, `진짜 장소 ${PLACES.length}곳`, "네이버 지도로 바로 길 찾기"] },
] as const;

function Feature({ index, children }: { index: number; children: React.ReactNode }) {
  const feature = FEATURES[index];
  return (
    <article className="ld-feature" data-flip={index % 2 === 1 || undefined}>
      <div className="ld-feature-copy">
        <p className="ld-feature-kicker"><b className="num">{feature.n}</b>{feature.kicker}</p>
        <h3>{feature.title[0]}<br />{feature.title[1]}</h3>
        <p className="ld-feature-body">{feature.body}</p>
        <ul>{feature.points.map((point) => <li key={point}><IconCheck size={15} strokeWidth={2.4} />{point}</li>)}</ul>
      </div>
      <div className="ld-feature-art">{children}</div>
    </article>
  );
}

export default function Home() {
  const upcoming = upcomingRaces(RACE_ROWS, RACES_TODAY);
  const months = [...new Set(upcoming.map((race) => monthKey(race.date!)))].slice(0, 7).map((key) => ({ key, count: upcoming.filter((race) => monthKey(race.date!) === key).length }));
  // 구워 둔 HTML이 며칠 지나도 어색하지 않게, 기준일에서 한 주 뒤부터의 대회를 지역이 겹치지 않게 고른다.
  const soon = upcoming.filter((race) => daysUntil(race.date!, RACES_TODAY) >= 7 && race.distances.length > 0);
  const nextThree = soon.filter((race, index, list) => list.findIndex((item) => item.sido === race.sido) === index).slice(0, 3);
  const placeCounts = SIDO.map((sido) => ({ sido: sido.name, slug: sido.slug, count: placesOf(sido.name).length }));
  const sample = PLACES.find((place) => place.id === "gwangalli-beach") ?? PLACES[0];
  const [monthly, yearly, lifetime] = (["monthly", "yearly", "lifetime"] as const).map((id) => PREMIUM_PLANS.find((plan) => plan.id === id)!);

  return (
    <PublicLayout mainClassName="ld">
      <SignedInRedirect to="/today/" />
      <section className="ld-hero" aria-labelledby="hero-title">
        <div className="ld-hero-in">
          <div className="ld-hero-copy">
            <RobomLogo width={168} mascot={76} title={null} />
            <h1 id="hero-title">달리는 모든 날의<br />러닝 코치, <em>로봄</em></h1>
            <p className="ld-hero-lead">오늘 뛰기 좋은 시간, 내게 맞는 훈련,<br />전국 마라톤 대회까지 한곳에서.</p>
            <div className="ld-hero-actions">
              <A className="ui-btn ui-btn--primary ui-btn--lg" href={PLAY_URL}><IconPlay size={16} fill="currentColor" stroke="none" />Google Play에서 받기</A>
              <A className="ui-btn ui-btn--secondary ui-btn--lg" href="/today/">웹에서 둘러보기 <IconArrowRight size={18} /></A>
            </div>
            <p className="ld-hero-status"><Chip tone="navy">새 앱 준비 중</Chip>지금은 대회 달력 앱 · 새 로봄은 업데이트로</p>
            <ul className="ld-hero-points">
              <li><IconCheck size={15} strokeWidth={2.6} />달리기 기록·대회·장소는 끝까지 무료</li>
              <li><IconCheck size={15} strokeWidth={2.6} />대회 달력·장소 지도는 가입 없이 바로</li>
            </ul>
          </div>
          <HeroScore />
        </div>
      </section>

      <section className="ld-sec" aria-labelledby="races-title">
        <div className="ld-sec-head ld-sec-head--row">
          <div><p className="ld-kicker">전국 대회</p><h2 id="races-title">다가오는 대회</h2></div>
          <A className="ld-more" href="/races/">전국 대회 달력 보기 <IconChevronRight size={18} /></A>
        </div>
        <UpcomingRaces rows={upcoming.slice(0, 40)} />
        {/* 서버에서 그리는 모아 보기 길(첫 HTML 에 진짜 링크, SEO_PLAN 5-6). */}
        <nav className="ld-race-links" aria-label="대회 모아 보기">
          <A className="cx-chip" href="/races/weekend/">이번 주말 대회</A>
          {RACE_DISTANCES.map((item) => <A key={item.key} className="cx-chip" href={`/races/distance/${item.key}/`}>{item.label}</A>)}
          {RACE_MONTHS.filter((month) => month.key >= RACES_TODAY.slice(0, 7)).slice(0, 4).map((month) => <A key={month.key} className="cx-chip" href={`/races/month/${month.key}/`}>{Number(month.key.slice(5))}월 대회</A>)}
          <A className="cx-chip" href="/tools/pace/">페이스 계산기</A>
        </nav>
      </section>

      <section className="ld-sec ld-features" id="features" aria-labelledby="features-title">
        <h2 id="features-title" className="sr-only">로봄이 하는 일 5가지</h2>
        <Feature index={0}><CoachArt /></Feature>
        <Feature index={1}><PlanArt /></Feature>
        <Feature index={2}><LogArt /></Feature>
        <Feature index={3}>
          <div className="ld-art ld-art--violet">
            <div className="ld-mock ld-cal">
              <div className="ld-cal-months">
                {months.map((month, index) => <span key={month.key} data-on={index === 0 || undefined}><b>{Number(month.key.slice(5))}월</b><small>{month.count}개</small></span>)}
              </div>
              <div className="ld-cal-list">
                {nextThree.map((race) => (
                  <A key={race.id} href={`/races/${race.id}/`}>
                    <small>{formatDay(race.date!)} · {race.sido}{race.city ? ` ${race.city}` : ""}</small>
                    <b>{race.name}</b>
                    <span>{race.distances.slice(0, 4).map((item) => <DistanceChip key={item.label} label={item.label} group={item.group} />)}</span>
                  </A>
                ))}
              </div>
              <p className="ld-cal-foot">자료 기준일 {formatDay(RACES_AS_OF)} · 공식 사이트로 확인한 대회만</p>
            </div>
          </div>
        </Feature>
        <Feature index={4}>
          <div className="ld-art ld-art--map">
            <PlacesMini counts={placeCounts} />
            <A className="ld-mock ld-place" href="/places/busan/#gwangalli-beach">
              <b>{sample.name}</b>
              <small><IconPin size={14} />{sample.sido} {sample.city} · {sample.kind}</small>
            </A>
          </div>
          {/* 소개 그림이라 그린 지도 그대로(12/7 결정 C). 진짜 지도는 장소 화면의 네이버 지도. */}
          <p className="ld-map-credit"><span className="ld-map-tag">그림</span>{koreaMap.credit}</p>
        </Feature>
      </section>

      <section className="ld-sec" aria-labelledby="devices-title">
        <div className="ld-dark">
          <p className="ld-kicker">계정 하나로</p>
          <h2 id="devices-title">휴대폰·태블릿·PC 어디서나 같은 기록</h2>
          <div className="ld-dev-art"><HeroArt /></div>
          <p className="ld-sources"><b>연결</b><span>갤럭시 워치 · 삼성 헬스</span><span>가민</span><span>애플워치</span></p>
        </div>
      </section>

      <section className="ld-sec ld-premium" aria-labelledby="premium-title">
        <div className="ld-premium-copy">
          <p className="ld-kicker">로봄 프리미엄</p>
          <p className="ld-pm-state"><b><i aria-hidden="true" />{PREMIUM_EVENT_CHIP}</b>{PREMIUM_STATUS}</p>
          <h2 id="premium-title">대회 날짜에 맞춰<br />매주 바뀌는 내 플랜</h2>
          <p>달리기 · 기록 · 대회 · 장소는 끝까지 무료<br />프리미엄 = 나를 보는 코치 기능</p>
          <div className="ld-free">
            <p><b>무료</b><span><b className="num">0</b> 원</span></p>
            <ul><li><IconCheck size={14} strokeWidth={2.6} />오늘 점수·옷차림</li><li><IconCheck size={14} strokeWidth={2.6} />기록·워치 연동</li><li><IconCheck size={14} strokeWidth={2.6} />대회·장소·모임</li><li><IconCheck size={14} strokeWidth={2.6} />기본 플랜 1개</li></ul>
          </div>
        </div>
        <div className="ld-plans">
          {[yearly, monthly].map((plan) => (
            <div key={plan.id} className="ld-plan-card" data-plan={plan.id}>
              {plan.badge && <span className="ld-plan-badge">{plan.badge}</span>}
              <h3>{plan.name}</h3>
              <p className="ld-price"><b className="num">{plan.price.toLocaleString("ko-KR")}</b><span>원 / {plan.id === "monthly" ? "월" : "연"}</span></p>
              <p className="ld-price-note">{plan.id === "yearly" ? "월로 5개월 값" : "한 달만 해 보기"}</p>
              <ul>
                {(plan.id === "monthly" ? ["매주 바뀌는 맞춤 플랜", "달리는 중 페이스 코칭", "대회 기록 예측·무리 신호"] : ["혜택 16가지 전부", "연말 “나의 1년” 리포트", "창립 기간엔 창립 러너 배지"]).map((item) => <li key={item}><IconCheck size={14} strokeWidth={2.6} />{item}</li>)}
              </ul>
            </div>
          ))}
          <div className="ld-life">
            <span className="ld-life-badge">{lifetime.badge}</span>
            <p><b>{lifetime.name}</b><span>{lifetime.note}</span></p>
            <p className="ld-life-price"><b className="num">{lifetime.price.toLocaleString("ko-KR")}</b>원 · 한 번만</p>
          </div>
          <div className="ld-refund">
            <p><b>{REFUND_PROMISE}</b><span>세 가지 모두 같은 기능</span></p>
            <span className="ui-meta">결제는 앱에서 · 오픈 소식도 앱에서</span>
            <A className="ui-btn ui-btn--dark" href="/premium/">혜택 16가지 보기 <IconArrowRight size={16} /></A>
          </div>
        </div>
      </section>

      <section className="ld-sec ld-faq" aria-labelledby="faq-title">
        <div>
          <p className="ld-kicker">고객센터</p>
          <h2 id="faq-title">자주 묻는 질문</h2>
          <A className="ui-btn ui-btn--secondary" href="/help/">고객센터 가기 <IconArrowRight size={16} /></A>
          <a className="ld-mail" href={`mailto:${SUPPORT_EMAIL}`}><IconMail size={18} />{SUPPORT_EMAIL}</a>
        </div>
        <div>{FAQ.map((item, index) => <Accordion key={item.q} question={item.q} open={index === 0}>{item.a}</Accordion>)}</div>
      </section>

      <section className="ld-sec" aria-labelledby="cta-title">
        <div className="ld-cta">
          <div><h2 id="cta-title">오늘부터 로봄과 달려요</h2><p>{SITE_TAGLINE}</p></div>
          <div className="ld-cta-actions">
            <A className="ui-btn ui-btn--light ui-btn--lg" href={PLAY_URL}><IconPlay size={16} fill="currentColor" stroke="none" />Google Play에서 받기</A>
            <AppLink className="ui-btn ui-btn--lg ld-cta-ghost">휴대폰으로 보내기 <IconArrowRight size={18} /></AppLink>
          </div>
          <div className="ld-cta-qr"><img src={INSTALL_QR_SRC} alt={`로봄 앱 설치 주소 ${INSTALL_URL} QR 코드`} width={132} height={132} loading="lazy" /><span>휴대폰으로 찍기</span></div>
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebSite", "@id": `${SITE_ORIGIN}/#website`, url: `${SITE_ORIGIN}/`, name: "로봄", alternateName: ["러닝봄", "ROBOM", "robom.kr"], inLanguage: "ko-KR", description: DESCRIPTION, publisher: { "@id": `${SITE_ORIGIN}/#organization` } },
          { "@type": "FAQPage", "@id": `${SITE_ORIGIN}/#faq`, mainEntity: FAQ.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) },
        ],
      }) }} />
    </PublicLayout>
  );
}
