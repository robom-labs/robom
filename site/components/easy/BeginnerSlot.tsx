// 카테고리별 초보 칸(판 Easy ⑦ · MASTER_PLAN_V2 ⑱-2 "카테고리마다 초보 칸"): 같은 꼴 한 벌 — 머리(색 아이콘 + 이름) · 칩 줄(첫 칩 = 초보) · 안쪽 판 하나.
// 부품만. 각 화면(대회 · 코스 · 정모 · 피드 · 기록 · 근력 · 식단 · 내 정보 · 고객센터 · 도구 · 앱)에 넣는 건 그 묶음 방 몫.
// 쓰는 법:
//   <BeginnerSlot category="races" chips={[{ label: "첫 대회", href: "/races/?first=1", on: true }, { label: "5K", href: "/races/distance/5k/" }]}>
//     <SlotRow lead={<SlotDay day={20} />} title="한강 송년 런 5K" sub="서울 여의도" action={{ label: "걸어도 완주", href: "/races/x/" }} />
//   </BeginnerSlot>
//   <BeginnerSlot category="help"><SlotTiles items={[{ icon: <IconShoe />, label: "신발", href: "/help/?q=신발" }]} /></BeginnerSlot>
//   <BeginnerSlot category="privacy" dark><SlotTiles items={[{ icon: <IconLock size={20} />, label: "기록 공개", state: "나만" }]} /></BeginnerSlot>
// 설명 글 없음: 칩 · 이름 · 숫자만.
import type { ReactNode } from "react";
import { IconBook, IconChart, IconHelp, IconLock, IconMe, IconMeet, IconPhone, IconPlaces, IconRaces, IconRoute, IconSettings, IconTrain } from "@/components/icons";
import { A } from "@/components/ui";
import "./beginner-slot.css";

export type SlotCategory = "races" | "courses" | "meet" | "feed" | "log" | "gym" | "diet" | "train" | "tools" | "me" | "help" | "app" | "privacy";
type Tone = "race" | "info" | "accent" | "ok" | "strength" | "ink";

const CAT: Record<SlotCategory, { name: string; tone: Tone; icon: ReactNode }> = {
  races: { name: "대회", tone: "race", icon: <IconRaces size={18} /> },
  courses: { name: "러닝 코스", tone: "ok", icon: <IconPlaces size={18} /> },
  meet: { name: "정모", tone: "info", icon: <IconMeet size={18} /> },
  feed: { name: "피드", tone: "accent", icon: <IconBook size={18} /> },
  log: { name: "기록", tone: "accent", icon: <IconRoute size={18} /> },
  gym: { name: "근력", tone: "strength", icon: <IconTrain size={18} /> },
  diet: { name: "식단", tone: "ok", icon: <IconChart size={18} /> },
  train: { name: "훈련", tone: "ok", icon: <IconTrain size={18} /> },
  tools: { name: "러닝 도구", tone: "info", icon: <IconSettings size={18} /> },
  me: { name: "내 정보", tone: "accent", icon: <IconMe size={18} /> },
  help: { name: "고객센터 · 검색", tone: "info", icon: <IconHelp size={18} /> },
  app: { name: "앱", tone: "ink", icon: <IconPhone size={18} /> },
  privacy: { name: "내가 드러나지 않게", tone: "ink", icon: <IconLock size={18} /> },
};

export type SlotChip = { label: string; href?: string; on?: boolean; onClick?: () => void };

export function BeginnerSlot({ category, title, chips, aside, dark, className, children }: {
  category: SlotCategory;
  /** 없으면 카테고리 이름. */
  title?: string;
  /** 첫 칩이 초보 칩(on 이면 진하게). */
  chips?: readonly SlotChip[];
  /** 칩 줄 오른쪽(검색 칸 · 개수 칩 등). */
  aside?: ReactNode;
  /** 어두운 판(내가 드러나지 않게). */
  dark?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const cat = CAT[category];
  const id = `bs-${category}`;
  return (
    <section className={`bs${className ? ` ${className}` : ""}`} data-tone={cat.tone} data-dark={dark || undefined} aria-labelledby={id}>
      <h2 id={id} className="bs-head"><span className="bs-ic" aria-hidden="true">{cat.icon}</span>{title ?? cat.name}</h2>
      {(chips?.length || aside) && (
        <div className="bs-chips">
          {chips?.length ? (
            <ul>
              {chips.map((chip) => (
                <li key={chip.label}>
                  {chip.href ? (
                    <A className="bs-chip" href={chip.href} aria-current={chip.on ? "true" : undefined}>{chip.label}</A>
                  ) : (
                    <button type="button" className="bs-chip" aria-pressed={chip.on ?? false} onClick={chip.onClick}>{chip.label}</button>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
          {aside && <div className="bs-aside">{aside}</div>}
        </div>
      )}
      <div className="bs-well">{children}</div>
    </section>
  );
}

/** 안쪽 한 줄: 앞 그림(날짜 · 마스코트 · 숫자) · 이름 · 작은 줄 · 오른쪽 행동 칩. */
export function SlotRow({ lead, title, sub, value, action }: {
  lead?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  /** 오른쪽 큰 숫자("20분"). */
  value?: { num: string; unit?: string };
  action?: { label: string; href?: string; onClick?: () => void; icon?: ReactNode; strong?: boolean };
}) {
  return (
    <div className="bs-row">
      {lead && <span className="bs-lead">{lead}</span>}
      <span className="bs-tx"><b>{title}</b>{sub && <small>{sub}</small>}</span>
      {value && <span className="bs-value"><b className="num">{value.num}</b>{value.unit && <span>{value.unit}</span>}</span>}
      {action && (action.href
        ? <A className="bs-act" data-strong={action.strong || undefined} href={action.href}>{action.icon}{action.label}</A>
        : <button type="button" className="bs-act" data-strong={action.strong || undefined} onClick={action.onClick}>{action.icon}{action.label}</button>)}
    </div>
  );
}

/** 날짜 칸("20일"). */
export function SlotDay({ day }: { day: number }) {
  return <span className="bs-day"><b className="num">{day}</b>일</span>;
}

/** 작은 타일 줄: 아이콘 + 이름(+ 상태 알약). 고객센터 주제 · 드러나지 않게 설정 같은 데. */
export function SlotTiles({ items }: { items: readonly { icon: ReactNode; label: string; href?: string; state?: string; on?: boolean }[] }) {
  return (
    <ul className="bs-tiles">
      {items.map((item) => {
        const inner = <><span className="bs-tile-ic" aria-hidden="true">{item.icon}</span><span className="bs-tile-tx">{item.label}</span>{item.state && <span className="bs-state" data-on={item.on || undefined}>{item.state}</span>}</>;
        return <li key={item.label}>{item.href ? <A className="bs-tile" href={item.href}>{inner}</A> : <span className="bs-tile">{inner}</span>}</li>;
      })}
    </ul>
  );
}
