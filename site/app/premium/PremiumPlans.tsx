"use client";
// 프리미엄 값 3장(v2 11a 1차 · 시안 Premium · MASTER_PLAN_V2 3-15·⑮): 왼쪽 → 오른쪽 한 달 → 1년 → 창립 러너 평생, 갈수록 높이·그림자·테두리가 한 단계씩.
// 1년 = 코랄 테두리 + 추천, 평생 = 금 테두리 + 빛 + 첫 1,000명. 비교 값은 계산한 것만(한 달 × 12 · 1년 × 2). 웹에서 못 세는 남은 개수·자리는 보이지 않는다.
// PC·아이패드: 3장 나란히, 카드마다 [오픈하면 알림 받기](코랄은 1년 하나, 평생은 금, 한 달은 흰 버튼).
// 휴대폰: 3장을 작게 나란히 → 고른 것(처음엔 1년)이 아래 크게 → 무료 › 프리미엄 줄 → 고른 것 색의 큰 버튼 하나.
import { useState } from "react";
import { IconCheck, IconPremium } from "@/components/icons";
import { buttonClass } from "@/components/ui";
import { PREMIUM_LIMITS, PREMIUM_PLANS, TASTE_ROWS, type PremiumPlan } from "@/lib/site";
import { NotifyToggle } from "./NotifyToggle";

type Id = PremiumPlan["id"];
const plan = (id: Id) => PREMIUM_PLANS.find((item) => item.id === id)!;
const monthly = plan("monthly");
const yearly = plan("yearly");
const lifetime = plan("lifetime");
export const LIFETIME_LATER = 129000;
const LIFETIME_SEATS = 1000;
const num = (value: number) => value.toLocaleString("ko-KR");

type View = {
  id: Id;
  name: string;
  unit: string;
  /** 계산한 비교 값(지운 줄). */
  was?: { label: string; price: number };
  chips: string[];
  lines: string[];
  button: "secondary" | "primary" | "gold";
};

const VIEWS: View[] = [
  { id: "monthly", name: "한 달", unit: "매달", chips: [], lines: ["혜택 전부", "언제든 해지"], button: "secondary" },
  { id: "yearly", name: "1년", unit: "1년", was: { label: "한 달 × 12", price: monthly.price * 12 }, chips: [yearly.note], lines: ["혜택 전부", "해마다 결제 · 언제든 해지"], button: "primary" },
  { id: "lifetime", name: "창립 러너 평생", unit: "한 번", was: { label: "1년 × 2", price: yearly.price * 2 }, chips: [`첫 ${num(LIFETIME_SEATS)}명`, `그 뒤 ${num(LIFETIME_LATER)}원`], lines: ["한 번 결제 · 자동 결제 없음", "혜택 전부", "창립 러너 배지"], button: "gold" },
];

/** 무료 › 프리미엄(다른 것만). 크루방 운영 한도는 표에 없는 줄이라 더한다(15-5·15-20). */
const PERKS = [
  ...TASTE_ROWS.filter((row) => row.free !== row.premium).flatMap((row) => (row.label === "톡방 참여" ? [row, { label: "크루방 운영", free: "1개", premium: `${PREMIUM_LIMITS.crewRoomsOwned}개` }] : [row])),
];

const notifyClass = (kind: View["button"], extra: string) =>
  buttonClass({ variant: kind === "gold" ? "secondary" : kind, block: true, className: `pm-notify ${kind === "gold" ? "pm-notify--gold " : ""}${extra}` });

function Price({ view, big }: { view: View; big?: boolean }) {
  return (
    <p className="pm-amount" data-big={big || undefined}>
      <span className="num">{num(plan(view.id).price)}</span><b>원</b><i>{view.unit}</i>
    </p>
  );
}

function Body({ view }: { view: View }) {
  return (
    <>
      {view.was && <p className="pm-was">{view.was.label} <s><span className="num">{num(view.was.price)}</span>원</s></p>}
      {view.chips.length > 0 && <p className="pm-chips">{view.chips.map((chip) => <span key={chip}>{chip}</span>)}</p>}
      <ul className="pm-lines">{view.lines.map((line) => <li key={line}><IconCheck size={16} />{line}</li>)}</ul>
    </>
  );
}

function Head({ view, as: Tag = "h3", id }: { view: View; as?: "h3" | "p"; id?: string }) {
  return (
    <Tag className="pm-plan-name" id={id}>
      {view.id === "lifetime" && <span className="pm-crown" aria-hidden="true"><IconPremium size={18} /></span>}
      {view.name}
      {view.id === "yearly" && <span className="pm-rec">{yearly.badge}</span>}
    </Tag>
  );
}

export function PremiumPlans() {
  const [pick, setPick] = useState<Id>("yearly");
  const picked = VIEWS.find((view) => view.id === pick)!;
  return (
    <>
      <div className="pm-plans" role="group" aria-label="오픈하면 내는 값">
        {VIEWS.map((view) => (
          <article key={view.id} className="pm-plan" data-plan={view.id} data-on={view.id === pick || undefined} aria-labelledby={`pm-plan-${view.id}`}>
            <button type="button" className="pm-plan-pick" aria-pressed={view.id === pick} aria-label={`${view.name} 자세히`} onClick={() => setPick(view.id)} />
            {view.id === "lifetime" && <span className="pm-medal" aria-hidden="true"><span className="num">{num(LIFETIME_SEATS)}</span></span>}
            <Head view={view} id={`pm-plan-${view.id}`} />
            <Price view={view} />
            <p className="pm-mini">{view.id === "monthly" ? "매달" : view.id === "yearly" ? yearly.note : `첫 ${num(LIFETIME_SEATS)}명`}</p>
            <div className="pm-plan-body">
              <Body view={view} />
              <NotifyToggle className={notifyClass(view.button, "pm-notify--card")} />
            </div>
          </article>
        ))}
      </div>

      <div className="pm-detail" data-plan={pick} aria-live="polite">
        {pick === "lifetime" && <span className="pm-medal" aria-hidden="true"><span className="num">{num(LIFETIME_SEATS)}</span></span>}
        <Head view={picked} as="p" />
        <Price view={picked} big />
        <Body view={picked} />
      </div>

      <section className="pm-perks" aria-labelledby="pm-perks-title">
        <h2 id="pm-perks-title" className="pm-perks-title"><IconPremium size={18} />무료 › 프리미엄</h2>
        <ul>
          {PERKS.map((row) => (
            <li key={row.label}>
              <b>{row.label}</b>
              <span><span className="pm-free">{row.free}</span><span aria-hidden="true"> › </span><span className="sr-only"> → </span><strong>{row.premium}</strong></span>
            </li>
          ))}
        </ul>
      </section>

      <div className="pm-go" data-plan={pick}>
        <NotifyToggle className={notifyClass(picked.button, "pm-notify--go")} />
      </div>
    </>
  );
}
