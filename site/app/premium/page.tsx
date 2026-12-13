// 로봄 프리미엄(LAYOUT_MAP 12, 틀 A 한눈 판). 지금은 "프리미엄 사전 체험 이벤트 · 곧 정식 오픈 예정": 돈을 받지 않고, 날짜·D-day는 쓰지 않는다.
// 위 띠: 머리줄(주 버튼 "오픈하면 알림 받기") → 히어로 2/3(약속 3개 + 값 한 줄) + 1/3 "사전 체험 · 남은 개수".
// 그 아래: 무료·사전 체험·프리미엄 표(한 줄 가득) → 값(연·월 같은 크기 + 평생 얇은 띠) + 7일 환불 + 창립 러너 배지 → 질문 + 더 궁금하면.
// §56: 약속 카드("지금은 사전 체험 기간")·"정식 오픈하면 1·2·3" 띠는 히어로 3줄·질문과 같은 말이라 뺐다. "새 로봄 앱" 말 없음(§47 앱은 이미 나와 있음).
// 결정 2(12/10): 새 앱 전까지 웹으로 끝까지 → "앱에서 프리미엄 보기"·사전 체험 안내 버튼(누르면 "앱에서" 알림만 뜨던 것)은 내렸다. 결제 방법은 정식 오픈 때 안내.
// 휴대폰은 히어로 → 남은 개수 → 값 → 환불 → 표 → 질문, 주 버튼은 아래 탭 위에 고정(아래 탭·안전 영역과 겹치지 않게).
// ㉒(REVISION §65-3 나): open 단계(PREMIUM_VISIBLE 거짓)에는 이 화면 대신 넘기는 화면(components/launch) + noindex. 아래 옛 화면은 지우지 않고 그대로 둔다.
import { BreadcrumbLd } from "@/components/seo/JsonLd";
import type { Metadata } from "next";
import { IconCheck, IconChevronRight, IconHelp, IconMail, IconPremium, IconRefund } from "@/components/icons";
import { LaunchRedirectScreen } from "@/components/launch/LaunchRedirect";
import { AppShell } from "@/components/shell";
import { A, Accordion, Card, CardTitle, PageHeader, SectionTitle, buttonClass } from "@/components/ui";
import { launchRedirectMeta } from "@/lib/launch";
import { pageMeta } from "@/lib/seo";
import { PREMIUM_EVENT_CHIP, PREMIUM_NAME, PREMIUM_VISIBLE, PREMIUM_PERK_LINE, PREMIUM_PLANS, PREMIUM_STATUS, REFUND_PROMISE, SUPPORT_EMAIL, TASTE_LIMIT, TASTE_ROWS, mailto, won, type PremiumPlan } from "@/lib/site";
import { NotifyToggle } from "./NotifyToggle";
import "./premium.css";

const plan = (id: PremiumPlan["id"]) => PREMIUM_PLANS.find((item) => item.id === id)!;
const monthly = plan("monthly");
const yearly = plan("yearly");
const lifetime = plan("lifetime");
const LIFETIME_LATER = 129000;
const num = (value: number) => value.toLocaleString("ko-KR");

export const metadata: Metadata = !PREMIUM_VISIBLE ? launchRedirectMeta("/premium/") : pageMeta({
  title: PREMIUM_NAME,
  description: `${PREMIUM_STATUS}. 지금은 결제 없음. 오픈하면 연 ${won(yearly.price)} · 월 ${won(monthly.price)} · 평생 ${won(lifetime.price)}(첫 1,000명, 그 뒤 ${won(LIFETIME_LATER)}), ${REFUND_PROMISE}.`,
  path: "/premium/",
});

/** 사전 체험 · 남은 개수(히어로 오른쪽). 웹에는 계정이 없어 처음 개수 그대로 보인다. 개수는 앱이 센다. */
const TASTE_LEFT: { name: string; sub: string; left: number; total: number; unit: string }[] = [
  { name: "프리미엄 훈련", sub: "골라 열기", left: TASTE_LIMIT, total: TASTE_LIMIT, unit: "개" },
  // 처음 개수 그대로라 누구 것도 아님 — 예시 러너의 대회 이름을 쓰지 않는다(로그인한 사람에게 내 대회처럼 보임, QA 2).
  { name: "대회 맞춤 플랜", sub: "내 대회 하나 · 대회 날까지", left: 1, total: 1, unit: "개" },
  { name: "페이스 코칭", sub: "지난번의 나 포함", left: 5, total: 5, unit: "번" },
  { name: "헬스 프로그램", sub: "기본 6 + 3개", left: 3, total: 3, unit: "개" },
];
const TASTE_OPEN = ["달·해 분석 전체 기간", "대회 기록 예측 전부", "무리 신호·심박 구간", "코치 목소리 한결", "공유 카드 2종 더", "광고 없음"];

/** 15-6: 프리미엄은 하나. 혜택 한 줄 "톡방 30개 · 크루방 운영 5개"(15-5·15-20: 크루방 운영 무료 1개 · 프리미엄 5개). */
const CREW_ROW = { label: "크루방 운영", free: "1개", taste: "1개", premium: "5개" };
const TABLE_ROWS = TASTE_ROWS.flatMap((row) => (row.label === "톡방 참여" ? [row, CREW_ROW] : [row]));

const FAQS: { q: string; a: string; link?: { href: string; label: string } }[] = [
  { q: "지금 돈을 내야 하나요?", a: "아니요. 사전 체험 이벤트 기간 · 돈·카드 정보 받지 않음 · 끝나도 자동 결제 없음." },
  { q: "정식 오픈은 언제예요?", a: "곧 정식 오픈 예정 · 오픈 날 미정 · 정해지면 2주 전·3일 전 알림." },
  { q: "사전 체험이 끝나면 내 기록은?", a: "기록은 잠그지 않음 · 레벨·배지·모임 그대로 · 사전 체험 대회 플랜은 대회 날까지 · 사전 체험으로 연 기능만 잠금 · 프리미엄 시작하면 다시 열림." },
  { q: "결제는 어디서 하나요?", a: "지금은 결제 없음 · 결제 방법은 정식 오픈 때 이 쪽과 고객센터에서 먼저 안내." },
  { q: "환불은 어떻게 받나요?", a: `${REFUND_PROMISE} · 월·연·평생 같음 · Google Play 또는 ${SUPPORT_EMAIL} · 요청 받은 날부터 3영업일 안 처리.`, link: { href: "/refund/", label: "환불 안내" } },
  { q: "평생은 언제까지 사나요?", a: `첫 1,000명까지 ${won(lifetime.price)} · 그 뒤 ${won(LIFETIME_LATER)} · 한 번 결제 · 자동 결제 없음.` },
];

function PriceCard({ item, lead }: { item: PremiumPlan; lead?: boolean }) {
  return (
    <article className="pm-price" data-lead={lead || undefined} aria-labelledby={`pm-price-${item.id}`}>
      <h3 id={`pm-price-${item.id}`}>{item.id === "yearly" ? "1년" : "1달"}{item.badge && <span className="pm-badge">{item.badge}</span>}</h3>
      <p className="pm-amount"><span className="num">{num(item.price)}</span><b>원</b><i>{item.id === "yearly" ? "1년" : "1달"}</i></p>
      {item.id === "yearly" ? (
        <>
          <p className="pm-price-k">월로 5개월 값</p>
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
  if (!PREMIUM_VISIBLE) return <LaunchRedirectScreen kind="premium" />;
  return (
    <AppShell active="premium">
      <PageHeader
        title={PREMIUM_NAME}
        meta={<>{PREMIUM_STATUS}<span aria-hidden="true"> · </span>지금은 결제 없음</>}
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
            <li><IconCheck size={16} />지금은 결제 없음</li>
            <li><IconCheck size={16} />자동 결제 없음</li>
            <li><IconCheck size={16} />내 기록은 언제나 그대로</li>
          </ul>
          <p className="pm-line">오픈하면 <b>연 <span className="num">{num(yearly.price)}</span>원</b><span aria-hidden="true"> · </span><b>월 <span className="num">{num(monthly.price)}</span>원</b><span className="pm-line-s">{REFUND_PROMISE}</span></p>
        </div>

        <section className="pm-left" aria-labelledby="pm-left-title">
          <div className="pm-left-head">
            <h2 id="pm-left-title">사전 체험 · 남은 개수</h2>
            <span>처음 받는 개수</span>
          </div>
          <ul className="pm-left-list">
            {TASTE_LEFT.map((item) => (
              <li key={item.name}>
                <div><b>{item.name}</b><small>{item.sub}</small></div>
                <div className="pm-left-n">
                  <span className="pm-dots" aria-hidden="true">{Array.from({ length: item.total }, (_, index) => <i key={index} data-on={index < item.left || undefined} />)}</span>
                  <p><span className="num">{item.left}</span>/{item.total}<small>{item.unit} 남음</small></p>
                </div>
              </li>
            ))}
          </ul>
          <p className="pm-left-open"><b>사전 체험 동안 열림</b>{TASTE_OPEN.join(" · ")}</p>
          <p className="pm-left-foot">처음 받는 개수 · 정식 오픈 전까지 이만큼 써 보기</p>
        </section>
      </section>

      <div className="pm-flow">
        <div className="grid pm-sec pm-sec--table">
          <section className="col-12" aria-labelledby="pm-table">
            <SectionTitle id="pm-table">무료 · 사전 체험 · 프리미엄</SectionTitle>
            <Card className="pm-taste" flush>
              <div className="pm-taste-scroll" tabIndex={0} role="region" aria-label="무료·사전 체험·프리미엄 비교 표">
                <table>
                  <caption className="sr-only">기능마다 무료(정식 오픈 뒤), 사전 체험, 프리미엄에서 쓸 수 있는 개수</caption>
                  <thead>
                    <tr><th scope="col">기능</th><th scope="col">무료<small>정식 오픈 뒤</small></th><th scope="col" className="pm-tcol">사전 체험<small>지금</small></th><th scope="col">프리미엄<small>정식 오픈</small></th></tr>
                  </thead>
                  <tbody>
                    {TABLE_ROWS.map((item) => (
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
        </div>

        <section className="pm-sec pm-sec--price" aria-labelledby="pm-prices">
          <SectionTitle id="pm-prices" action={<span className="ui-meta"><IconCheck size={14} />세 가지 모두 같은 기능</span>}>오픈하면 내는 값</SectionTitle>
          <div className="pm-prices">
            <PriceCard item={yearly} lead />
            <PriceCard item={monthly} />
            <aside className="pm-refund" aria-labelledby="pm-refund">
              <span className="pm-refund-ic" aria-hidden="true"><IconRefund size={24} /></span>
              <h3 id="pm-refund"><span className="num">7</span>일 안<br />전액 환불</h3>
              <p>월 · 연 · 평생 모두 · 언제든 해지</p>
              <A className="pm-tlink" href="/refund/">환불 안내<IconChevronRight size={15} /></A>
            </aside>
            <div className="pm-life">
              <span className="pm-life-ic" aria-hidden="true"><IconPremium size={20} /></span>
              <p><b>창립 러너 평생 <span className="num">{num(lifetime.price)}</span>원</b><small>한 번만 결제 · 자동 결제 없음 · 첫 1,000명, 그 뒤 {won(LIFETIME_LATER)}</small></p>
              <span className="pm-life-chip">창립 러너 한정</span>
            </div>
            <Card className="pm-badgecard" as="aside" aria-labelledby="pm-badge">
              <span className="pm-badge-ic" aria-hidden="true"><IconPremium size={22} /></span>
              <div>
                <CardTitle id="pm-badge" as="h3">창립 러너 배지 · 누가 받나요</CardTitle>
                <p>정식 오픈 뒤 창립 기간 결제 러너 모두 · 월 · 연 · 평생 같음</p>
              </div>
            </Card>
          </div>
          <p className="pm-perk"><IconPremium size={17} /><b>프리미엄 혜택</b>{PREMIUM_PERK_LINE}</p>
          <p className="pm-app"><IconCheck size={17} />결제 방법은 정식 오픈 때 먼저 안내해요 · 지금은 결제 없음</p>
        </section>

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
      <BreadcrumbLd items={[{ name: "프리미엄", path: "/premium/" }]} />
    </AppShell>
  );
}
