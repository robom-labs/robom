// 로봄 프리미엄(LAYOUT_MAP 12, 틀 A 한눈 판). 지금은 "프리미엄 사전 체험 이벤트 · 곧 정식 오픈 예정": 돈을 받지 않고, 날짜·D-day는 쓰지 않는다.
// 위 띠: 머리줄(주 버튼 "오픈하면 알림 받기") → 히어로 2/3(약속 3개 + 값 한 줄) + 1/3 "사전 체험 · 남은 개수".
// 그 아래: L1 무료·사전 체험·프리미엄 표 + R1 약속 → L2 값(연·월 같은 크기 + 평생 얇은 띠) + R2 7일 환불 → L3 오픈하면 + R3 창립 러너 배지 → L4 질문 + R4 더 궁금하면.
// 결제는 웹에서 하지 않는다("앱에서 프리미엄 보기"). 휴대폰은 히어로 → 남은 개수 → 값 → 환불 → 표 → 약속 → 질문, 주 버튼은 아래 고정.
import type { Metadata } from "next";
import { IconCheck, IconChevronRight, IconHelp, IconMail, IconPhone, IconPremium, IconRefund } from "@/components/icons";
import { AppShell, NoticeButton, OverlayButton } from "@/components/shell";
import { OfflineBand } from "@/components/states/OfflineBand";
import { A, Accordion, Card, CardTitle, PageHeader, SectionTitle, buttonClass } from "@/components/ui";
import { previewRunner } from "@/data/preview-runner";
import { pageMeta } from "@/lib/seo";
import { PREMIUM_EVENT_CHIP, PREMIUM_NAME, PREMIUM_PLANS, PREMIUM_STATUS, REFUND_PROMISE, SUPPORT_EMAIL, TASTE_LIMIT, TASTE_ROWS, mailto, tasteTryLabel, won, type PremiumPlan } from "@/lib/site";
import { NotifyToggle } from "./NotifyToggle";
import "./premium.css";

const plan = (id: PremiumPlan["id"]) => PREMIUM_PLANS.find((item) => item.id === id)!;
const monthly = plan("monthly");
const yearly = plan("yearly");
const lifetime = plan("lifetime");
const LIFETIME_LATER = 129000;
const num = (value: number) => value.toLocaleString("ko-KR");

export const metadata: Metadata = pageMeta({
  title: PREMIUM_NAME,
  description: `${PREMIUM_STATUS}. 지금은 돈을 받지 않아요. 오픈하면 연 ${won(yearly.price)} · 월 ${won(monthly.price)} · 평생 ${won(lifetime.price)}(첫 1,000명, 그 뒤 ${won(LIFETIME_LATER)}), ${REFUND_PROMISE}.`,
  path: "/premium/",
});

/** 사전 체험 · 남은 개수(히어로 오른쪽). 웹에는 계정이 없어 처음 개수 그대로 보인다. 개수는 새 앱이 센다. */
const TASTE_LEFT: { name: string; sub: string; left: number; total: number; unit: string }[] = [
  { name: "프리미엄 훈련", sub: "라이브러리에서 골라 열기", left: TASTE_LIMIT, total: TASTE_LIMIT, unit: "개" },
  { name: "대회 맞춤 플랜", sub: `예: ${previewRunner.myRace.name} ${previewRunner.myRace.distance}`, left: 1, total: 1, unit: "개" },
  { name: "페이스 코칭·지난번의 나", sub: "달리는 중 목소리로", left: 5, total: 5, unit: "번" },
  { name: "헬스 프로그램 더 열기", sub: "기본 6개 + 3개", left: 3, total: 3, unit: "개" },
];
const TASTE_OPEN = ["달·해 분석 전체 기간", "대회 기록 예측 전부", "무리 신호·심박 구간", "코치 목소리 한결", "공유 카드 2종 더", "광고 없음"];

const PROMISES: { strong: string; rest: string }[] = [
  { strong: "돈을 받지 않아요.", rest: "카드나 결제 정보도 묻지 않아요." },
  { strong: "저절로 결제되지 않아요.", rest: "정식 오픈 뒤에도 직접 고를 때만 결제돼요." },
  { strong: "정해진 개수만큼", rest: "프리미엄 기능을 미리 써요." },
  { strong: "사전 체험으로 연 것은 지우지 않고 잠가요.", rest: "프리미엄을 시작하면 그대로 이어 써요." },
  { strong: "기록은 절대 잠그지 않아요.", rest: "사전 체험 때 만든 대회 플랜은 대회 날까지 볼 수 있어요." },
];

const FAQS: { q: string; a: string; link?: { href: string; label: string } }[] = [
  { q: "지금 돈을 내야 하나요?", a: "아니요. 지금은 프리미엄 사전 체험 이벤트라 돈도 카드 정보도 받지 않아요. 사전 체험이 끝나도 저절로 결제되지 않아요." },
  { q: "정식 오픈은 언제예요?", a: "곧 정식 오픈 예정이에요. 오픈 날은 아직 정해지지 않았어요. 정해지면 2주 전·3일 전에 알려 드려요." },
  { q: "사전 체험이 끝나면 내 기록은 어떻게 되나요?", a: "기록, 레벨, 배지, 모임은 그대로 남아요. 사전 체험으로 연 기능만 잠기고, 프리미엄을 시작하면 그대로 다시 써요." },
  { q: "웹에서 결제할 수 있나요?", a: "아니요. 결제는 새 로봄 앱에서 Google Play로 해요. 웹에서는 값과 혜택만 볼 수 있어요." },
  { q: "환불은 어떻게 받나요?", a: `${REFUND_PROMISE}이에요. 월·연·평생 모두 같아요. 48시간 안에는 Google Play에서 바로, 그 뒤 7일까지는 ${SUPPORT_EMAIL} 으로 요청해요.`, link: { href: "/refund/", label: "환불 안내 보기" } },
  { q: "평생은 언제까지 살 수 있나요?", a: `평생은 첫 1,000명까지 ${won(lifetime.price)}이고, 그 뒤에는 ${won(LIFETIME_LATER)}이에요. 한 번만 내고 자동 결제가 없어요.` },
];

function PriceCard({ item, lead }: { item: PremiumPlan; lead?: boolean }) {
  const yearlyMonth = Math.floor(yearly.price / 120) * 10;
  return (
    <article className="pm-price" data-lead={lead || undefined} aria-labelledby={`pm-price-${item.id}`}>
      <h3 id={`pm-price-${item.id}`}>{item.id === "yearly" ? "1년" : "1달"}{item.badge && <span className="pm-badge">{item.badge}</span>}</h3>
      <p className="pm-amount"><span className="num">{num(item.price)}</span><b>원</b><i>{item.id === "yearly" ? "1년" : "1달"}</i></p>
      {item.id === "yearly" ? (
        <>
          <p className="pm-price-k">월 {num(yearlyMonth)}원꼴 · 월로 5개월 값</p>
          <p className="pm-price-s">해마다 자동 결제 · 언제든 해지</p>
        </>
      ) : (
        <>
          <p className="pm-price-k">한 달만 해 보기</p>
          <p className="pm-price-s">7일 안 전액 환불 · 언제든 해지</p>
        </>
      )}
    </article>
  );
}

export default function PremiumPage() {
  return (
    <AppShell active="premium">
      <OfflineBand />
      <PageHeader
        title={PREMIUM_NAME}
        meta={<>{PREMIUM_STATUS}<span aria-hidden="true"> · </span>돈은 받지 않아요</>}
        action={<NotifyToggle className={buttonClass({ variant: "primary", className: "pm-notify" })} />}
      />

      <section className="pm-hero" aria-labelledby="pm-hero-title">
        <svg className="pm-rings" viewBox="0 0 600 364" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
          {[70, 130, 200, 280, 370].map((radius) => <ellipse key={radius} cx="420" cy="190" rx={radius * 1.25} ry={radius * 0.62} />)}
        </svg>
        <div className="pm-hero-copy">
          <p className="pm-eb"><i aria-hidden="true" />{PREMIUM_EVENT_CHIP}</p>
          <h2 id="pm-hero-title">프리미엄 사전 체험 이벤트<em>곧 정식 오픈 예정</em></h2>
          <ul className="pm-trust">
            <li data-k><IconCheck size={16} />돈은 받지 않아요</li>
            <li><IconCheck size={16} />저절로 결제되지 않아요</li>
            <li><IconCheck size={16} />내 기록은 언제나 그대로</li>
          </ul>
          <p className="pm-line">오픈하면 <b>연 <span className="num">{num(yearly.price)}</span>원</b><span aria-hidden="true"> · </span><b>월 <span className="num">{num(monthly.price)}</span>원</b><span className="pm-line-s">{REFUND_PROMISE}</span></p>
        </div>

        <section className="pm-left" aria-labelledby="pm-left-title">
          <div className="pm-left-head">
            <h2 id="pm-left-title">사전 체험 · 남은 개수</h2>
            <span>처음 개수</span>
          </div>
          <ul className="pm-left-list">
            {TASTE_LEFT.map((item) => (
              <li key={item.name}>
                <div><b>{item.name}</b><small>{item.sub}</small></div>
                <span className="pm-dots" aria-hidden="true">{Array.from({ length: item.total }, (_, index) => <i key={index} data-on={index < item.left || undefined} />)}</span>
                <p><span className="num">{item.left}</span>/{item.total}<small>{item.unit} 남음</small></p>
              </li>
            ))}
          </ul>
          <p className="pm-left-open"><b>사전 체험 동안 열림</b>{TASTE_OPEN.join(" · ")}</p>
          <div className="pm-left-foot">
            <NoticeButton className={buttonClass({ variant: "light", size: "sm" })} message="사전 체험은 새 로봄 앱에서 할 수 있어요">{tasteTryLabel(TASTE_LIMIT)}</NoticeButton>
            <span>개수는 새 로봄 앱이 세요</span>
          </div>
        </section>
      </section>

      <div className="pm-flow">
        <div className="grid pm-sec pm-sec--table">
          <section className="col-8 col-md-12" aria-labelledby="pm-table">
            <SectionTitle id="pm-table">무료 · 사전 체험 · 프리미엄</SectionTitle>
            <Card className="pm-taste" flush>
              <div className="pm-taste-scroll" tabIndex={0} role="region" aria-label="무료·사전 체험·프리미엄 비교 표">
                <table>
                  <caption className="sr-only">기능마다 무료(정식 오픈 뒤), 사전 체험, 프리미엄에서 쓸 수 있는 개수</caption>
                  <thead>
                    <tr><th scope="col">기능</th><th scope="col">무료<small>정식 오픈 뒤</small></th><th scope="col" className="pm-tcol">사전 체험<small>지금</small></th><th scope="col">프리미엄<small>정식 오픈</small></th></tr>
                  </thead>
                  <tbody>
                    {TASTE_ROWS.map((item) => (
                      <tr key={item.label}>
                        <th scope="row">{item.label}</th>
                        <td data-none={item.free === "없음" || undefined}>{item.free}</td>
                        <td className="pm-tcol">{item.taste}</td>
                        <td>{item.premium}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </section>
          <Card className="col-4 col-md-12 pm-promise" as="aside" aria-labelledby="pm-promise">
            <CardTitle id="pm-promise" as="h2">지금은 사전 체험 기간이에요</CardTitle>
            <ul>
              {PROMISES.map((item) => <li key={item.strong}><IconCheck size={17} /><span><b>{item.strong}</b> {item.rest}</span></li>)}
              <li><IconCheck size={17} /><span>오픈 날이 정해지면 <b>2주 전·3일 전</b>에 알려 드려요.</span></li>
            </ul>
          </Card>
        </div>

        <section className="pm-sec pm-sec--price" aria-labelledby="pm-prices">
          <SectionTitle id="pm-prices" action={<span className="ui-meta"><IconCheck size={14} />세 가지 모두 기능은 같아요</span>}>오픈하면 내는 값</SectionTitle>
          <div className="pm-prices">
            <PriceCard item={yearly} lead />
            <PriceCard item={monthly} />
            <aside className="pm-refund" aria-labelledby="pm-refund">
              <span className="pm-refund-ic" aria-hidden="true"><IconRefund size={24} /></span>
              <h3 id="pm-refund"><span className="num">7</span>일 안에 말하면<br />전액 환불해요</h3>
              <p>월 · 연 · 평생 모두 · 언제든 해지</p>
              <A className="pm-tlink" href="/refund/">환불 안내<IconChevronRight size={15} /></A>
            </aside>
            <div className="pm-life">
              <span className="pm-life-ic" aria-hidden="true"><IconPremium size={20} /></span>
              <p><b>창립 러너 평생 <span className="num">{num(lifetime.price)}</span>원</b><small>한 번만 결제 · 자동 결제 없음 · 첫 1,000명, 그 뒤 {won(LIFETIME_LATER)}</small></p>
              <span className="pm-life-chip">창립 러너 한정</span>
            </div>
          </div>
          <div className="pm-app">
            <p><IconPhone size={17} />결제는 웹이 아니라 새 로봄 앱에서 해요. 지금 Google Play에 있는 대회 달력 앱의 업데이트로 나와요.</p>
            <OverlayButton overlay="phone" className={buttonClass({ variant: "secondary", size: "sm" })}>앱에서 프리미엄 보기</OverlayButton>
          </div>
        </section>

        <div className="grid pm-sec pm-sec--open">
          <section className="col-8 col-md-12 pm-open" aria-labelledby="pm-open">
            <h2 id="pm-open" className="pm-open-t">정식 오픈하면</h2>
            <ol>
              <li><span className="num">1</span>앱에서 고르고 결제</li>
              <li><span className="num">2</span>창립 러너 배지</li>
              <li><span className="num">3</span>사전 체험으로 연 것 그대로 다시 열림</li>
            </ol>
          </section>
          <Card className="col-4 col-md-12 pm-badgecard" as="aside" aria-labelledby="pm-badge">
            <span className="pm-badge-ic" aria-hidden="true"><IconPremium size={22} /></span>
            <div>
              <CardTitle id="pm-badge" as="h2">창립 러너 배지 · 누가 받나요</CardTitle>
              <p>정식 오픈 뒤 창립 기간에 결제한 러너 모두 · 월 · 연 · 평생 같아요</p>
            </div>
          </Card>
        </div>

        <div className="grid pm-sec pm-sec--faq">
          <section className="col-8 col-md-12" aria-labelledby="pm-faq">
            <SectionTitle id="pm-faq">자주 묻는 질문</SectionTitle>
            {FAQS.map((item, index) => (
              <Accordion key={item.q} question={item.q} open={index === 0}>
                {item.a}{item.link && <> <A href={item.link.href}>{item.link.label}</A></>}
              </Accordion>
            ))}
          </section>
          <Card className="col-4 col-md-12 pm-more" as="aside" aria-labelledby="pm-more">
            <CardTitle id="pm-more" as="h2">더 궁금하면</CardTitle>
            <A className="pm-ln" href="/help/"><span><IconHelp size={18} /></span><div><b>고객센터</b><small>평일 2일 안 답변</small></div><IconChevronRight size={16} /></A>
            <A className="pm-ln" href="/refund/"><span><IconRefund size={18} /></span><div><b>환불 안내</b><small>7일 안 전액 환불</small></div><IconChevronRight size={16} /></A>
            <a className="pm-ln" href={mailto("로봄 프리미엄 문의")}><span><IconMail size={18} /></span><div><b>{SUPPORT_EMAIL}</b><small>메일로 문의</small></div><IconChevronRight size={16} /></a>
          </Card>
        </div>
      </div>

      <div className="pm-dock">
        <NotifyToggle className={buttonClass({ variant: "primary", block: true, className: "pm-notify" })} />
      </div>
    </AppShell>
  );
}
