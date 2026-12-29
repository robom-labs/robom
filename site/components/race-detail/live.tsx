"use client";
// 대회 상세에서 오늘 날짜에 따라 달라지는 부분: 상태 배지(대회 목록과 같은 5가지 + 공식 사이트 확인), D-day,
// 상태를 따르는 산호색 주 버튼, 끝난 대회 띠, 접수 일정, 비슷한 대회, 주소 복사.
// 정적 HTML 은 자료 기준일로 그려지고 브라우저에서 오늘로 바뀐다(useToday).
import { closeText, raceBadge, regLine, type Badge } from "@/app/races/race-status";
import { IconCalendar, IconExternal } from "@/components/icons";
import { A, DistanceChip, toast } from "@/components/ui";
import type { Race, RaceRow } from "@/data/races";
import { daysUntil, dday, formatDay, formatFullDay, weekday } from "@/lib/dates";
import { useKoreaNow, useToday } from "@/lib/use-today";

/** 브라우저로 보내는 대회 칸(가볍게). */
export type LiveRace = Pick<Race, "id" | "name" | "date" | "regOpen" | "regClose" | "status" | "officialUrl" | "registrationUrl">;

/** 대회 목록의 상태 묶음(MASTER_PLAN §15-9)과 같은 말·색: 오늘 열림 · 오늘 마감 · 접수 중 · 접수 예정 · 끝남.
 *  묶음 밖의 두 가지(접수는 끝났지만 대회 전 = "접수 마감", 접수일을 모름 = "공식 사이트 확인")도 같은 모양으로 보여 준다. */
export type StatusKey = "today" | "closetoday" | "open" | "soon" | "ended" | "closed" | "unknown";
export type Status = { key: StatusKey; label: string; badge: Badge };

export function statusOf(race: Pick<LiveRace, "date" | "regOpen" | "regClose">, today: string): Status {
  const badge = raceBadge(race, today);
  if (race.date && daysUntil(race.date, today) === 0) return { key: "today", label: "오늘 열림", badge };
  switch (badge.key) {
    case "closing": return badge.label === "오늘 마감" ? { key: "closetoday", label: "오늘 마감", badge } : { key: "open", label: "접수 중", badge };
    case "open": return { key: "open", label: "접수 중", badge };
    case "soon": return { key: "soon", label: "접수 예정", badge };
    case "ended": return { key: "ended", label: "끝남", badge };
    case "closed": return { key: "closed", label: "접수 마감", badge };
    default: return { key: "unknown", label: "공식 사이트 확인", badge };
  }
}

function useStatus(race: Pick<LiveRace, "date" | "regOpen" | "regClose">): Status {
  return statusOf(race, useKoreaNow());
}

/** 상태 칩 + 접수 한 줄("1.18(월) 시작 · 마감일 미공개"). 색과 말을 함께 쓴다. */
export function RaceBadge({ race }: { race: LiveRace }) {
  const status = useStatus(race);
  return (
    <>
      <span className="rd-badge" data-k={status.key}>{status.label}</span>
      {status.key !== "ended" && status.key !== "today" && (race.regOpen || race.regClose) && <span className="rd-badge-line">{regLine(race, status.badge)}</span>}
    </>
  );
}

export function RaceDday({ race }: { race: LiveRace }) {
  const today = useToday();
  if (!race.date || daysUntil(race.date, today) < 0) return null;
  return (
    <p className="rd-dday">
      <small>대회까지{race.status === "tentative" ? ", 예정" : ""}</small>
      <b className="num">{dday(race.date, today)}</b>
    </p>
  );
}

type Cta = { label: string; href: string };

/** 주 버튼은 상태를 따른다: 접수 중이면 접수하는 곳, 아니면 공식 사이트. 울리지 않는 단추는 두지 않는다(378). */
function ctaOf(race: LiveRace, status: Status): Cta {
  const join = race.registrationUrl ?? race.officialUrl;
  if (status.key === "open" || status.key === "closetoday") return { label: "공식 사이트에서 접수", href: join };
  if (status.key === "unknown" && race.date) return { label: "공식 사이트에서 확인", href: join };
  return { label: "공식 사이트 보기", href: race.officialUrl };
}

/** 주 버튼(화면마다 하나). place="dock" 은 휴대폰 아래에 붙는 같은 버튼이다(넓은 화면에서는 숨김). */
export function RaceCta({ race, place }: { race: LiveRace; place: "hero" | "dock" }) {
  const cta = ctaOf(race, useStatus(race));
  return <A className={`ui-btn ui-btn--primary ui-btn--lg rd-cta rd-cta--${place}`} href={cta.href} data-cta="link">{cta.label}<IconExternal size={17} /></A>;
}

/** 머리의 "공식 사이트" 보조 버튼. 주 버튼이 이미 같은 주소로 가면 두지 않는다. */
export function OfficialLink({ race }: { race: LiveRace }) {
  const cta = ctaOf(race, useStatus(race));
  if (cta.href === race.officialUrl) return null;
  return <A className="ui-btn ui-btn--dark rd-official" href={race.officialUrl}>공식 사이트<IconExternal size={16} /></A>;
}

/** 휴대폰: 주 버튼을 아래에 붙인다. */
export function CtaDock({ race }: { race: LiveRace }) {
  return <div className="rd-dock"><RaceCta race={race} place="dock" /></div>;
}

/** 머리의 날짜 줄. 해마다 열리는 대회라 대회 날이 지나면(자료를 고치지 않아도) 지난 날짜 대신
 *  "다음 대회 날짜 발표 전"과 지난 대회 날을 보여 준다. 새 날짜는 공식 페이지에서 확인한 뒤에만 자료에 들어온다(race-factory). */
export function RaceHeroDate({ race, year, prevDate, start }: { race: Pick<LiveRace, "date" | "status">; year: number; prevDate: string | null; start: string | null }) {
  const today = useToday();
  if (race.date && daysUntil(race.date, today) < 0) {
    return <p data-next="tba"><IconCalendar size={18} /><b>다음 대회 날짜 발표 전</b><span>지난 대회 {formatFullDay(race.date)}</span></p>;
  }
  if (race.date) {
    return <p><IconCalendar size={18} /><b>{formatFullDay(race.date)}</b>{race.status === "tentative" && <span className="rd-hero-tent">예정</span>}<span>{start ? `${start} 출발` : ""}</span></p>;
  }
  return <p><IconCalendar size={18} /><b>{year}년 날짜 발표 전</b>{prevDate && <span>지난 대회 {formatFullDay(prevDate)}</span>}</p>;
}

/** 끝난 대회: 머리 위 한 줄. */
export function EndedNotice({ race }: { race: LiveRace }) {
  const status = useStatus(race);
  if (status.key !== "ended") return null;
  return (
    <p className="rd-ended" role="status">
      <b>끝난 대회</b><span>다음 대회 날짜 발표 전</span>
    </p>
  );
}

const ymdText = (iso: string) => `${formatDay(iso)}`;

/** 접수 일정: 접수 시작 → 마감 → 대회 날, 그 사이 오늘 자리. 아는 날만 보인다(하나도 모르면 아무것도 안 그린다, 말씀 382). */
export function RegTimeline({ race }: { race: LiveRace }) {
  const today = useToday();
  type Step = { key: string; label: string; date: string | null; sub?: string };
  const all: Step[] = [
    { key: "open", label: "접수 시작", date: race.regOpen?.slice(0, 10) ?? null, sub: race.regOpen ? closeText(race.regOpen) : undefined },
    { key: "close", label: "접수 마감", date: race.regClose?.slice(0, 10) ?? null, sub: race.regClose ? closeText(race.regClose) : undefined },
    { key: "race", label: "대회 날", date: race.date },
  ];
  const steps = all.filter((step) => step.date);
  if (!steps.length) return null;
  // 오늘 자리: 날짜를 아는 단계 가운데 오늘보다 뒤인 첫 단계 앞.
  const nextIndex = steps.findIndex((step) => step.date && daysUntil(step.date, today) >= 0);
  const todayAt = nextIndex === -1 ? (steps.some((step) => step.date) ? steps.length : -1) : nextIndex;
  const items: (Step | "today")[] = [...steps];
  if (todayAt >= 0) items.splice(todayAt, 0, "today");
  return (
    <ol className="rd-steps">
      {items.map((item) =>
        item === "today" ? (
          <li key="today" className="rd-step-today"><b>오늘</b><span>{ymdText(today)}</span></li>
        ) : (
          <li key={item.key} data-known data-past={(item.date && daysUntil(item.date, today) < 0) || undefined}>
            <b>{item.label}</b>
            <span>{item.key === "race" ? formatDay(item.date!) : item.sub}</span>
          </li>
        ),
      )}
    </ol>
  );
}

// ── 비슷한 대회: 서버가 같은 종목·같은 계절(±45일)만 가까운 곳 순으로 골라 보낸다(page.tsx similarCandidates).
//    브라우저는 오늘 기준으로 끝난 대회만 빼고 앞에서 5개, 보여 줄 때는 날짜 순. ──
export type SimilarInput = Pick<RaceRow, "id" | "name" | "date" | "sido" | "city" | "venue" | "distances" | "regOpen" | "regClose">;

export function SimilarRaces({ rows }: { rows: readonly SimilarInput[] }) {
  const today = useToday();
  const picked = rows.filter((race) => race.date && daysUntil(race.date, today) >= 0).slice(0, 5);
  picked.sort((a, b) => (a.date! < b.date! ? -1 : 1));
  if (!picked.length) return <p className="ui-meta rd-similar-empty">같은 종목, 같은 계절의 다가오는 대회 없음</p>;
  return (
    <ul className="rd-similar">
      {picked.map((race) => {
        const status = statusOf(race, today);
        return (
          <li key={race.id}>
            <A href={`/races/${race.id}/`} className="rd-sim">
              <span className="rd-sim-date" data-sat={weekday(race.date!) === "토" || undefined} data-sun={weekday(race.date!) === "일" || undefined}>
                <b className="num">{Number(race.date!.slice(5, 7))}.{Number(race.date!.slice(8, 10))}</b><small>{weekday(race.date!)}</small>
              </span>
              <span className="rd-sim-main">
                <b>{race.name}</b>
                <small>{race.sido}{race.city ? ` ${race.city}` : ""}</small>
                <span className="rd-sim-foot">
                  {race.distances.slice(0, 3).map((item) => <DistanceChip key={item.label} label={item.label} group={item.group} />)}
                  <span className="rd-badge rd-badge--sm" data-k={status.key}>{status.label}</span>
                </span>
              </span>
            </A>
          </li>
        );
      })}
    </ul>
  );
}

export function CopyLinkButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        navigator.clipboard?.writeText(window.location.href).then(() => toast("주소 복사됨"), () => toast("주소 복사 실패, 주소창에서 복사"));
      }}
    >
      {children}
    </button>
  );
}
