// 로봄 프리미엄(v2 11a 1차 · 시안 Premium · MASTER_PLAN_V2 3-15·⑮). 지금은 "프리미엄 사전 체험 이벤트 · 곧 정식 오픈 예정":
// 돈을 받지 않고, 날짜·D-day·결제 버튼은 쓰지 않는다(v2 규칙 11). 주 버튼은 [오픈하면 알림 받기].
// 순서: 머리(이벤트 칩 + 이름) → 값 3장(한 달 → 1년 → 창립 러너 평생) → 무료 › 프리미엄 → 결제·환불 한 줄 → 질문.
// 12/11 지움: 어두운 히어로(약속 3줄 · 값 한 줄 — 값 카드와 같은 말), "사전 체험 · 남은 개수"(웹은 늘 처음 개수 — 못 세는 숫자),
// 19줄 비교표(무료 › 프리미엄 줄로), "결제 없음" 네 번(맨 아래 한 줄로), 질문 중 그 한 줄과 같은 말 둘.
// ㉒(REVISION §65-3 나): open 단계(PREMIUM_VISIBLE 거짓)에는 이 화면 대신 넘기는 화면(components/launch) + noindex. 아래 화면은 paid 갈래에서만 보인다.
import { BreadcrumbLd } from "@/components/seo/JsonLd";
import type { Metadata } from "next";
import { IconChevronRight, IconHelp, IconInfo, IconMail } from "@/components/icons";
import { LaunchRedirectScreen } from "@/components/launch/LaunchRedirect";
import { AppShell } from "@/components/shell";
import { A, Accordion, Card, CardTitle, PageHeader, SectionTitle } from "@/components/ui";
import { launchRedirectMeta } from "@/lib/launch";
import { pageMeta } from "@/lib/seo";
import { PREMIUM_NAME, PREMIUM_PLANS, PREMIUM_VISIBLE, PREMIUM_STATUS, REFUND_PROMISE, SUPPORT_EMAIL, mailto, won, type PremiumPlan } from "@/lib/site";
import { PremiumPlans } from "./PremiumPlans";
import { LIFETIME_LATER } from "./premium-values";
import "./premium.css";

const plan = (id: PremiumPlan["id"]) => PREMIUM_PLANS.find((item) => item.id === id)!;
const monthly = plan("monthly");
const yearly = plan("yearly");
const lifetime = plan("lifetime");

export const metadata: Metadata = !PREMIUM_VISIBLE ? launchRedirectMeta("/premium/") : pageMeta({
  title: PREMIUM_NAME,
  description: `${PREMIUM_STATUS}. 지금은 결제 없음. 오픈하면 한 달 ${won(monthly.price)} · 1년 ${won(yearly.price)} · 창립 러너 평생 ${won(lifetime.price)}(첫 1,000명, 그 뒤 ${won(LIFETIME_LATER)}), ${REFUND_PROMISE}.`,
  path: "/premium/",
});

const FAQS: { q: string; a: string; link?: { href: string; label: string } }[] = [
  { q: "정식 오픈은 언제예요?", a: "곧 정식 오픈 예정 · 오픈 날 미정 · 정해지면 2주 전·3일 전 알림." },
  { q: "사전 체험이 끝나면 내 기록은?", a: "기록은 잠그지 않음 · 레벨·배지·모임 그대로 · 사전 체험 대회 플랜은 대회 날까지 · 사전 체험으로 연 기능만 잠금 · 프리미엄 시작하면 다시 열림." },
  { q: "환불은 어떻게 받나요?", a: `${REFUND_PROMISE} · 한 달·1년·평생 같음 · Google Play 또는 ${SUPPORT_EMAIL} · 요청 받은 날부터 3영업일 안 처리.`, link: { href: "/refund/", label: "환불 안내" } },
  { q: "평생은 언제까지 사나요?", a: `첫 1,000명까지 ${won(lifetime.price)} · 그 뒤 ${won(LIFETIME_LATER)} · 한 번 결제 · 자동 결제 없음.` },
];

export default function PremiumPage() {
  if (!PREMIUM_VISIBLE) return <LaunchRedirectScreen kind="premium" />;
  return (
    <AppShell active="premium">
      <p className="pm-eb"><i aria-hidden="true" />{PREMIUM_STATUS}</p>
      <PageHeader title={PREMIUM_NAME} />

      <PremiumPlans />

      <p className="pm-foot" data-copy="legal">
        <IconInfo size={16} />
        <span>지금은 결제 없음<span aria-hidden="true"> · </span>결제 방법은 정식 오픈 때 먼저 안내<span aria-hidden="true"> · </span>{REFUND_PROMISE}</span>
        <A className="pm-tlink" href="/refund/">환불 안내<IconChevronRight size={15} /></A>
      </p>

      <div className="grid pm-sec pm-sec--faq">
        <section className="col-8 col-md-12" aria-labelledby="pm-faq">
          <SectionTitle id="pm-faq">자주 묻는 질문</SectionTitle>
          {FAQS.map((item) => (
            <Accordion key={item.q} question={item.q}>
              {item.a}{item.link && <> <A href={item.link.href}>{item.link.label}</A></>}
            </Accordion>
          ))}
        </section>
        <Card className="col-4 col-md-12 pm-more" as="aside" aria-labelledby="pm-more">
          <CardTitle id="pm-more" as="h2">더 궁금하면</CardTitle>
          <A className="pm-ln" href="/help/"><span><IconHelp size={18} /></span><b>고객센터</b><IconChevronRight size={16} /></A>
          <a className="pm-ln" href={mailto("로봄 프리미엄 문의")}><span><IconMail size={18} /></span><b>{SUPPORT_EMAIL}</b><IconChevronRight size={16} /></a>
        </Card>
      </div>
      <BreadcrumbLd items={[{ name: "프리미엄", path: "/premium/" }]} />
    </AppShell>
  );
}
