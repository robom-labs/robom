// 로봄 프리미엄: 값 3가지, 무료와 프리미엄 비교(혜택 16가지), 환불 약속. 결제는 웹에서 하지 않고 앱으로 안내한다.
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import type { Metadata } from "next";
import { Wordmark } from "@/components/brand/Wordmark";
import { IconBell, IconCheck, IconChevronRight, IconClock, IconHelp, IconInfo, IconMail, IconPhone, IconPremium, IconRefund } from "@/components/icons";
import { AppShell, NoticeButton, OverlayButton } from "@/components/shell";
import { A, Accordion, Card, CardTitle, Chip, DistanceChip, PageHeader, SectionTitle, buttonClass } from "@/components/ui";
import { previewRunner } from "@/data/preview-runner";
import { pageMeta } from "@/lib/seo";
import { INSTALL_QR_SRC, INSTALL_URL, PREMIUM_NAME, PREMIUM_NOTIFY, PREMIUM_NOTIFY_MESSAGE, PREMIUM_EVENT_CHIP, PREMIUM_PLANS, PREMIUM_STATUS, REFUND_PROMISE, SUPPORT_EMAIL, TASTE_LIMIT, TASTE_ROWS, mailto, tasteTryLabel, won, type PremiumPlan } from "@/lib/site";
import "./premium.css";

export const metadata: Metadata = pageMeta({
  title: "로봄 프리미엄",
  description: `${PREMIUM_NAME} ${PREMIUM_PLANS.map((item) => `${item.name.replace("프리미엄 ", "")} ${won(item.price)}`).join(" · ")}. 무료와 프리미엄의 혜택 16가지를 비교하고, ${REFUND_PROMISE} 기준을 확인하세요.`,
  path: "/premium/",
});

const plan = (id: PremiumPlan["id"]) => PREMIUM_PLANS.find((item) => item.id === id)!;
const monthly = plan("monthly");
const yearly = plan("yearly");
const lifetime = plan("lifetime");
const num = (value: number) => value.toLocaleString("ko-KR");

const INCLUDES = ["혜택 16가지 전부", "연말 “나의 1년” 리포트", "창립 러너 번호·회원 카드·테두리·배지", "앞으로 나올 기능 전부", "새 기능 먼저 써 보기", "값이 올라도 그대로"];

const PLAN_COPY: Record<PremiumPlan["id"], { per: string; unit: string; ribbon?: string; chips: string[]; has: number; title: string }> = {
  monthly: { per: "달마다", unit: "달마다 자동 결제 · 언제든 해지", chips: [`1년 쓰면 ${won(monthly.price * 12)}`], has: 1, title: "프리미엄 러너" },
  yearly: { per: "해마다", unit: `월 ${num(Math.floor(yearly.price / 120) * 10)}원꼴 · 해마다 자동 결제`, ribbon: yearly.badge, chips: [yearly.note, `1년에 ${won(monthly.price * 12 - yearly.price)} 아껴요`], has: 2, title: "프리미엄 러너" },
  lifetime: { per: lifetime.period, unit: `자동 결제 없음 · ${lifetime.note}`, ribbon: `${lifetime.badge} · 첫 1,000명`, chips: ["2년 쓰면 연보다 싸요", `연에 ${won(lifetime.price - yearly.price)}만 더`], has: 6, title: "창립 러너" },
};

const YEARS = [1, 2, 3].map((years) => ({
  years,
  bars: [
    { key: "m", name: "월", value: monthly.price * 12 * years },
    { key: "y", name: "연", value: yearly.price * years },
    { key: "l", name: "평생", value: lifetime.price },
  ],
}));
const BAR_MAX = monthly.price * 36;

type Row = { label: string; free: string; premium: string };
type Group = { id: string; name: string; lead?: boolean; rows: Row[] };
const row = (label: string, free: string, premium: string): Row => ({ label, free, premium });

const GROUPS: Group[] = [
  { id: "g1", name: "코치", lead: true, rows: [row("매주 바뀌는 맞춤 플랜", "기본 플랜 1개", "매주 조정"), row("대회 맞춤 플랜", "", "대회 날짜에 맞춤"), row("달리는 중 페이스 코칭", "", "달릴 때마다"), row("지난번의 나와 달리기", "", "달릴 때마다"), row("코치 목소리", "봄 1명", "봄·한결 전부")] },
  { id: "g2", name: "분석", rows: [row("대회 기록 예측", "잰 거리 1개", "5K·10K·하프·풀"), row("무리 신호", "", "있음"), row("달·해 분석", "최근 4주", "전체 기간"), row("심박 구간 분석", "", "있음")] },
  { id: "g3", name: "헬스", rows: [row("러너 헬스 프로그램", "기본 6개", "전부"), row("멈춤 포인트 영상", "쉬움 동작", "전부")] },
  { id: "g4", name: "편의·꾸미기", rows: [row("앱 광고", "있음", "광고 없음"), row("대회 접수 알림", "3개", "무제한"), row("공유 카드 디자인", "기본 1종", "전부"), row("시즌 배번·테두리 효과", "", "있음"), row("쉬는 날 보호권", "광고 보고 주 1장", "매달 2장")] },
  { id: "g5", name: "함께 늘어나는 한도", rows: [row("내가 만든 훈련·루틴 저장", "3개씩", "무제한"), row("톡방 참여", "3개", "10개")] },
];
const BENEFIT_COUNT = GROUPS.slice(0, 4).reduce((sum, group) => sum + group.rows.length, 0);
const BOTH_FREE = ["오늘 점수·옷차림", "기록·워치 연동", "레벨·배지", "신발 관리", "모임·톡방·장소", "목소리 거리·시간 안내", "기본 플랜 1개"];

const FAQS: { q: string; a: string; link?: { href: string; label: string } }[] = [
  { q: "프리미엄은 언제 정식 오픈해요?", a: "곧 정식 오픈 예정이에요. 오픈 날은 아직 정해지지 않았어요. 지금은 프리미엄 사전 체험 이벤트 중이라 프리미엄 기능 일부를 정해진 개수 안에서 사전 체험할 수 있어요. 오픈 날이 정해지면 2주 전·3일 전에 알려 드려요." },
  { q: "사전 체험 이벤트가 끝나면 어떻게 되나요?", a: "사전 체험으로 연 것은 지우지 않고 잠가요. 기록은 잠그지 않고, 프리미엄을 시작하면 그대로 다시 써요. 사전 체험은 카드나 돈을 받지 않아요." },
  { q: "웹에서 바로 결제할 수 있나요?", a: "아니요. 결제는 로봄 앱에서만 해요. 웹에서는 값과 혜택을 볼 수 있어요." },
  { q: "지금 바로 시작할 수 있나요?", a: "아직이에요. 새 로봄 앱이 Google Play에 나오면 앱에서 시작할 수 있어요. 지금 올라와 있는 앱은 대회 달력 앱이고, 새 로봄은 그 앱의 업데이트로 나와요." },
  { q: "환불은 어떻게 받나요?", a: `결제 후 7일 안에는 월·연·평생 모두 전액 환불해요. 48시간 안에는 구글 플레이에서 바로 받을 수 있고, 그 뒤에는 ${SUPPORT_EMAIL} 으로 접수해요. 환불되면 프리미엄은 자동으로 꺼져요.`, link: { href: "/refund/", label: "환불 안내 보기" } },
  { q: "해지하면 바로 못 쓰나요?", a: "해지하면 다음 결제만 멈춰요. 이미 결제한 기간이 끝날 때까지는 프리미엄을 그대로 써요." },
  { q: "평생은 정말 한 번만 내나요?", a: `네. ${won(lifetime.price)}을 한 번만 내고 자동 결제가 없어요. 앞으로 나올 기능도 전부 들어 있고, 값이 올라도 그대로예요. 첫 1,000명 뒤에는 129,000원이 돼요.` },
  { q: "프리미엄이 끝나면 내 기록은 어떻게 되나요?", a: "기록, 레벨, 배지, 모임은 그대로 남아요. 프리미엄 기능만 잠기고, 다시 시작하면 바로 열려요." },
  { q: "월에서 연이나 평생으로 바꿀 수 있나요?", a: "앱의 프리미엄 화면에 있는 ‘플랜 바꾸기’에서 바꿔요." },
];

const WEEK_DAYS = ["월", "화", "수", "목", "금", "토", "일"];
const WEEK_ROWS: { name: string; cells: { text: string; tone?: "gym" | "easy" | "hard" | "long"; state?: "was" | "new" }[] }[] = [
  { name: "이번 주", cells: [{ text: "A", tone: "gym" }, { text: "40", tone: "easy" }, { text: "" }, { text: "35", tone: "hard" }, { text: "" }, { text: "90", tone: "long", state: "was" }, { text: "30", tone: "easy" }] },
  { name: "다음 주", cells: [{ text: "A", tone: "gym" }, { text: "40", tone: "easy" }, { text: "" }, { text: "5×1", tone: "hard" }, { text: "" }, { text: "80", tone: "long", state: "new" }, { text: "30", tone: "easy" }] },
];

function PlanCard({ item }: { item: PremiumPlan }) {
  const copy = PLAN_COPY[item.id];
  return (
    <article className="pm-plan" data-plan={item.id} aria-labelledby={`pm-plan-${item.id}`}>
      {copy.ribbon && <span className="pm-rib">{copy.ribbon}</span>}
      <div className="pm-plan-head">
        <h3 id={`pm-plan-${item.id}`}>{item.name}</h3>
        <p className="pm-price"><span className="num">{num(item.price)}</span><b>원</b><i>{copy.per}</i></p>
        <p className="pm-unit">{copy.unit}</p>
        <ul className="pm-vs">{copy.chips.map((chip) => <li key={chip}>{chip}</li>)}</ul>
      </div>
      <div className="pm-plan-body">
        <ul className="pm-inc">
          {INCLUDES.map((text, index) => {
            const has = index < copy.has;
            return (
              <li key={text} data-has={has}>
                <span className="pm-ic" aria-hidden="true">{has ? <IconCheck size={12} strokeWidth={3.4} /> : null}</span>
                <span>{text}</span>
                {!has && <em>없음</em>}
              </li>
            );
          })}
        </ul>
        <p className="pm-nick"><span>닉네임 옆 이름</span><b>{copy.title}</b></p>
      </div>
    </article>
  );
}

function CompareCard({ groups, label }: { groups: Group[]; label: string }) {
  return (
    <Card className="col-6 col-md-12 pm-cmp" flush>
      <table>
        <caption className="sr-only">무료와 프리미엄 비교: {label}</caption>
        <thead>
          <tr><th scope="col">혜택</th><th scope="col">무료</th><th scope="col" className="pm-pcol">프리미엄</th></tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.id} id={group.id}>
            <tr className="pm-grp">
              <th scope="rowgroup" colSpan={2}>{group.name}<span className="num">{group.rows.length}</span>{group.lead && <span className="pm-core">프리미엄의 중심</span>}</th>
              <td className="pm-pcol" aria-hidden="true" />
            </tr>
            {group.rows.map((item) => (
              <tr key={item.label}>
                <th scope="row">{item.label}</th>
                <td data-none={!item.free}>{item.free || "없음"}</td>
                <td className="pm-pcol"><span><IconCheck size={12} strokeWidth={3.4} /></span>{item.premium}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </Card>
  );
}

export default function PremiumPage() {
  return (
    <AppShell active="premium">
      <PageHeader
        title={PREMIUM_NAME}
        meta={<>{PREMIUM_STATUS}<span aria-hidden="true"> · </span>달리고 기록하는 일은 끝까지 무료예요</>}
        action={<>
          <NoticeButton className={buttonClass({ variant: "secondary" })} message={PREMIUM_NOTIFY_MESSAGE}><IconBell size={18} />{PREMIUM_NOTIFY}</NoticeButton>
          <OverlayButton overlay="phone" className={buttonClass({ variant: "primary" })}><IconPhone size={18} />앱에서 프리미엄 보기</OverlayButton>
        </>}
      />

      <section className="pm-hero" aria-label={PREMIUM_NAME}>
        <svg className="pm-rings" viewBox="0 0 600 364" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
          {[70, 130, 200, 280, 370].map((radius) => <ellipse key={radius} cx="400" cy="190" rx={radius * 1.25} ry={radius * 0.62} />)}
        </svg>
        <div className="pm-hero-copy">
          <p className="pm-eb"><span className="pm-eb-chip"><i aria-hidden="true" />{PREMIUM_EVENT_CHIP}</span><span><IconPremium size={14} />혜택 {BENEFIT_COUNT}가지</span></p>
          <p className="pm-eb-state">{PREMIUM_STATUS}</p>
          <h2>대회 날짜에 맞춰<br /><em>매주 바뀌는 내 플랜</em></h2>
          <nav className="pm-gnav" aria-label="혜택 묶음">
            {GROUPS.slice(0, 4).map((group) => <a key={group.id} href={`#${group.id}`}><span className="num">{group.rows.length}</span>{group.name}</a>)}
          </nav>
          <ul className="pm-trust">
            <li className="k"><IconRefund size={17} />{REFUND_PROMISE}</li>
            <li><IconCheck size={16} />언제든 해지</li>
            <li><IconCheck size={16} />기록과 모임은 끝까지 무료</li>
          </ul>
        </div>
        <div className="pm-cardwrap" aria-hidden="true">
          <div className="pm-card-back" />
          <div className="pm-card">
            <svg className="pm-card-rings" viewBox="0 0 400 252" preserveAspectRatio="none">
              {[40, 78, 120, 166].map((radius) => <ellipse key={radius} cx="268" cy="96" rx={radius * 1.3} ry={radius * 0.66} />)}
              <circle className="dot" cx="186" cy="150" r="5" />
            </svg>
            <div className="pm-card-top"><Wordmark width={104} variant="white" title={null} /><span><IconPremium size={12} />프리미엄</span></div>
            <div className="pm-card-who"><b>{previewRunner.nickname}</b><small>Lv.{previewRunner.level} · 예시 카드</small></div>
            <div className="pm-card-foot">
              <span><small>창립 러너</small><b className="num">No.0000</b></span>
              <span className="r"><small>프리미엄 평생</small><b>첫 1,000명</b></span>
            </div>
          </div>
        </div>
      </section>

      <section className="pm-sec" aria-labelledby="pm-taste">
        <SectionTitle id="pm-taste" action={<span className="ui-meta">개수는 서버가 세요 · 카드나 돈을 받지 않아요</span>}>사전 체험 · 남은 개수</SectionTitle>
        <Card className="pm-taste" flush>
          <div className="pm-taste-scroll" tabIndex={0} role="region" aria-label="사전 체험 개수 표">
            <table>
              <caption className="sr-only">사전 체험 이벤트 동안 열리는 개수: 무료(정식 오픈 뒤), 사전 체험, 프리미엄 비교</caption>
              <thead>
                <tr><th scope="col">기능</th><th scope="col">무료<small>정식 오픈 뒤</small></th><th scope="col" className="pm-tcol">사전 체험</th><th scope="col">프리미엄</th></tr>
              </thead>
              <tbody>
                {TASTE_ROWS.map((item) => (
                  <tr key={item.label}>
                    <th scope="row">{item.label}</th>
                    <td data-none={item.free === "없음"}>{item.free}</td>
                    <td className="pm-tcol">{item.taste}</td>
                    <td>{item.premium}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="pm-taste-notes">
            <li><IconCheck size={16} />사전 체험으로 연 것은 지우지 않고 잠가요</li>
            <li><IconCheck size={16} />기록은 절대 잠그지 않아요</li>
            <li><IconBell size={16} />오픈 날이 정해지면 2주 전·3일 전에 알려 드려요</li>
          </ul>
        </Card>
      </section>

      <section className="pm-sec" aria-labelledby="pm-plans">
        <SectionTitle id="pm-plans" action={<span className="ui-meta">결제는 새 로봄 앱에서 해요 · {REFUND_PROMISE}</span>}>프리미엄 고르기</SectionTitle>
        <div className="pm-plans">
          {PREMIUM_PLANS.map((item) => <PlanCard key={item.id} item={item} />)}
        </div>
      </section>

      <div className="grid pm-sec">
        <Card className="col-7 col-md-12 pm-cost" as="section" aria-labelledby="pm-cost">
          <div className="row-between">
            <CardTitle id="pm-cost" as="h2">1년 · 2년 · 3년 쓰면</CardTitle>
            <p className="pm-legend" aria-hidden="true"><span data-k="m">월</span><span data-k="y">연</span><span data-k="l">평생</span></p>
          </div>
          {YEARS.map((year) => (
            <dl className="pm-year" key={year.years}>
              <dt>{year.years}년</dt>
              <dd>
                {year.bars.map((bar) => (
                  <p key={bar.key} data-k={bar.key}>
                    <span className="nm">{bar.name}</span>
                    <i style={{ width: `${Math.max(6, (bar.value / BAR_MAX) * 100)}%` }} />
                    <span className="num">{num(bar.value)}<small>원</small></span>
                  </p>
                ))}
              </dd>
            </dl>
          ))}
        </Card>

        <Card className="col-5 col-md-12 pm-refund" as="section" aria-labelledby="pm-refund">
          <div className="pm-refund-head">
            <span className="pm-refund-ic" aria-hidden="true"><IconRefund size={26} /></span>
            <div><CardTitle id="pm-refund" as="h2">7일 안 전액 환불</CardTitle><p className="ui-meta">월 · 연 · 평생 모두</p></div>
          </div>
          <ol className="pm-steps">
            <li data-s="1"><b>48시간 안</b>구글 플레이에서 바로</li>
            <li data-s="2"><b>7일 안</b>메일로 환불 요청</li>
            <li data-s="3"><b>7일 뒤</b>환불 없음</li>
          </ol>
          <ul className="pm-points">
            <li><IconCheck size={18} />환불되면 프리미엄은 자동으로 꺼져요</li>
            <li><IconCheck size={18} />평생을 환불하면 창립 번호를 반납해요</li>
            <li data-quiet><IconInfo size={18} />7일 뒤 해지하면 다음 결제만 멈추고, 결제한 기간 끝까지 써요</li>
            <li data-quiet><IconClock size={18} />환불 요청은 평일 2일 안에 확인해요</li>
          </ul>
          <A className="pm-tlink" href="/refund/">환불 안내 보기<IconChevronRight size={15} /></A>
        </Card>
      </div>

      <section className="pm-sec" aria-labelledby="pm-change">
        <SectionTitle id="pm-change" action={<span className="row"><Chip>예시 화면</Chip><NoticeButton className={buttonClass({ variant: "secondary", size: "sm" })} message="사전 체험은 새 로봄 앱에서 할 수 있어요">{tasteTryLabel(TASTE_LIMIT)}</NoticeButton><a className="pm-tlink" href="#g1">{BENEFIT_COUNT}가지 모두 보기</a></span>}>프리미엄으로 달라지는 것</SectionTitle>
        <div className="grid">
          <Card className="col-7 col-md-12 pm-feat" flush as="article">
            <div className="pm-vis pm-vis--plan" aria-hidden="true">
              <div className="pm-week">
                <span />{WEEK_DAYS.map((day) => <span key={day} className="dw">{day}</span>)}
                {WEEK_ROWS.map((week) => (
                  <span key={week.name} style={{ display: "contents" }}>
                    <span className="wn">{week.name}</span>
                    {week.cells.map((cell, index) => <span key={index} className="c num" data-t={cell.tone} data-s={cell.state}>{cell.text}</span>)}
                  </span>
                ))}
              </div>
              <span className="pm-adj">롱런 90→80분 · 조정됨</span>
            </div>
            <h3 className="pm-feat-t">매주 바뀌는 맞춤 플랜<small>{previewRunner.plan.name} · {previewRunner.plan.week}주차</small></h3>
          </Card>
          <Card className="col-5 pm-feat" flush as="article">
            <div className="pm-vis pm-vis--pred" aria-hidden="true">
              <div className="pm-pred">
                <div><DistanceChip label="5K" group="5k" /><span className="num">25:00</span></div>
                <div><DistanceChip label="10K" group="10k" /><span className="num">{previewRunner.best10k}</span></div>
                <div data-me><DistanceChip label="하프" group="half" /><span className="num">{previewRunner.myRace.forecast}</span></div>
                <div><DistanceChip label="풀" group="full" /><span className="num">4:01:00</span></div>
              </div>
              <p className="pm-pred-note"><b>{`${previewRunner.myRace.name} ${previewRunner.myRace.distance}`}</b><span>목표 {previewRunner.myRace.goal} · 30초 남았어요</span></p>
            </div>
            <h3 className="pm-feat-t">대회 기록 예측<small>5K · 10K · 하프 · 풀</small></h3>
          </Card>
          <Card className="col-4 pm-feat" flush as="article">
            <div className="pm-vis pm-vis--pace" aria-hidden="true">
              <p className="pm-say"><span className="av">봄</span><span className="bub">조금만 천천히</span></p>
              <p className="pm-pace"><span className="wave">{[10, 18, 26, 14, 22, 12, 18].map((height, index) => <i key={index} style={{ height }} />)}</span><span className="num">{previewRunner.paces.half}<small>/km</small></span></p>
            </div>
            <h3 className="pm-feat-t">달리는 중 페이스 코칭</h3>
          </Card>
          <Card className="col-4 pm-feat" flush as="article">
            <div className="pm-vis pm-vis--load" aria-hidden="true">
              <svg viewBox="0 0 200 118" width="200" height="118">
                <path d="M30 104a70 70 0 0 1 32-58.8" stroke="#1fbf75" />
                <path d="M74 39.6a70 70 0 0 1 52 0" stroke="#ffb21a" />
                <path d="M138 45.2A70 70 0 0 1 170 104" stroke="#f35f46" />
                <path d="M100 104L72 66" stroke="#1d3047" strokeWidth="5" />
                <circle cx="100" cy="104" r="9" fill="#1d3047" stroke="none" />
              </svg>
              <span className="pm-ok">지금은 괜찮아요</span>
            </div>
            <h3 className="pm-feat-t">무리 신호</h3>
          </Card>
          <Card className="col-4 pm-feat" flush as="article">
            <div className="pm-vis pm-vis--ghost" aria-hidden="true">
              <svg viewBox="0 0 320 172" preserveAspectRatio="none">
                <path d="M-10 116C50 116 70 62 130 62s80 22 130 22 50-6 70-6" stroke="#2c3f58" strokeWidth="30" fill="none" />
                <path d="M-10 116C50 116 70 62 130 62s80 22 130 22 50-6 70-6" stroke="#9fb0c8" strokeWidth="1.6" strokeDasharray="6 7" fill="none" />
              </svg>
              <span className="g was"><i />지난번</span>
              <span className="g me"><i />나</span>
              <p><span className="num">+0:12</span><span>12초 앞서요</span></p>
            </div>
            <h3 className="pm-feat-t">지난번의 나와 달리기</h3>
          </Card>
        </div>
      </section>

      <section className="pm-sec" aria-labelledby="pm-compare">
        <SectionTitle id="pm-compare" action={<span className="ui-meta">무료 한도는 개수로 정해져 있어요</span>}>무료와 프리미엄 · 혜택 <span className="num pm-n">{BENEFIT_COUNT}</span>가지</SectionTitle>
        <div className="grid">
          <CompareCard groups={GROUPS.slice(0, 2)} label="코치·분석" />
          <CompareCard groups={GROUPS.slice(2)} label="헬스·편의·한도" />
          <Card className="col-12 pm-both">
            <b>둘 다 끝까지 무료</b>
            <ul>{BOTH_FREE.map((text) => <li key={text}><IconCheck size={14} strokeWidth={2.6} />{text}</li>)}</ul>
          </Card>
        </div>
      </section>

      <section className="pm-app" id="app" aria-labelledby="pm-app">
        <div>
          <h2 id="pm-app">프리미엄은 로봄 앱에서 시작해요</h2>
          <ol className="pm-app-steps">
            <li><span className="num">1</span>휴대폰으로 QR 찍기</li>
            <li><span className="num">2</span>앱에서 프리미엄 고르기</li>
            <li><span className="num">3</span>{REFUND_PROMISE}</li>
          </ol>
          <p className="pm-app-note"><IconInfo size={17} />새 로봄 앱은 준비 중이에요. 지금 Google Play에는 대회 달력 앱이 올라와 있고, 새 로봄은 그 앱의 업데이트로 나와요.</p>
        </div>
        <div className="pm-app-qr">
          <div className="ui-qr"><img src={INSTALL_QR_SRC} alt={`로봄 앱 설치 주소 ${INSTALL_URL} QR 코드`} width={148} height={148} /></div>
          <div>
            <p>휴대폰 카메라로 찍어요</p>
            <OverlayButton overlay="phone" className={buttonClass({ variant: "light" })}>QR 크게 보기</OverlayButton>
          </div>
        </div>
      </section>

      <section className="pm-sec" aria-labelledby="pm-faq">
        <SectionTitle id="pm-faq">자주 묻는 질문</SectionTitle>
        <div className="grid">
          <div className="col-8 col-md-12">
            {FAQS.map((item, index) => (
              <Accordion key={item.q} question={item.q} open={index === 0}>
                {item.a}{item.link && <> <A href={item.link.href}>{item.link.label}</A></>}
              </Accordion>
            ))}
          </div>
          <Card className="col-4 col-md-12 pm-more" as="aside" aria-labelledby="pm-more">
            <CardTitle id="pm-more">더 궁금하면</CardTitle>
            <A className="pm-ln" href="/help/"><span><IconHelp size={18} /></span><div><b>고객센터</b><small>평일 2일 안 답변</small></div><IconChevronRight size={16} /></A>
            <A className="pm-ln" href="/refund/"><span><IconRefund size={18} /></span><div><b>환불 안내</b><small>7일 안 전액 환불</small></div><IconChevronRight size={16} /></A>
            <a className="pm-ln" href={mailto("로봄 프리미엄 문의")}><span><IconMail size={18} /></span><div><b>{SUPPORT_EMAIL}</b><small>메일로 문의</small></div><IconChevronRight size={16} /></a>
            <p className="pm-more-note">구독 관리는 앱과 Google Play에서, 환불 요청은 환불 안내에서 해요.</p>
          </Card>
        </div>
      </section>
    </AppShell>
  );
}
