"use client";
// 대회 상세에서 오늘 날짜에 따라 달라지는 부분: 상태 배지(대회 목록과 같은 5가지 + 공식 사이트 확인), D-day,
// 상태를 따르는 산호색 주 버튼, 끝난 대회 띠, 접수 일정, 알림 미리 보기, 비슷한 대회, 주소 복사.
// 정적 HTML 은 자료 기준일로 그려지고 브라우저에서 오늘로 바뀐다(useToday).
import { closeText, raceBadge, regLine, type Badge } from "@/app/races/race-status";
import { IconBell, IconCalendar, IconCheck, IconExternal, IconPremium } from "@/components/icons";
import { A, DistanceChip, toast } from "@/components/ui";
import { PREMIUM_LIMITS, PREMIUM_VISIBLE } from "@/lib/site";
import type { Race, RaceRow } from "@/data/races";
import { daysUntil, dday, formatDay, formatFullDay, weekday } from "@/lib/dates";
import { useKoreaNow, useToday } from "@/lib/use-today";
import { FREE_RACE_ALERTS, raceAlertFull, raceAlertLimitText } from "@/lib/race-alert-limit";
import { setRaceAlerts, useMyRace, useRaceAlerts, useRacePrefsExample } from "@/lib/race-prefs";

/** 브라우저로 보내는 대회 칸(가볍게). */
export type LiveRace = Pick<Race, "id" | "name" | "date" | "regOpen" | "regClose" | "status" | "officialUrl" | "registrationUrl">;

// ── 알림 미리 보기: 웹은 진짜 알림을 보내지 않는다. 대회 목록과 같은 저장(lib/race-prefs)을 쓴다 —
//    open 단계: 한도는 화면에 보여 주지 않고, 숨은 천장(lib/race-alert-limit)에 닿았을 때만 한 줄(㉒).
//    paid 단계(PREMIUM_VISIBLE): 옛 화면 그대로 — 무료 3개까지 · n/3 막대 · 프리미엄 안내.
//    미리 보기 손님은 피리의 알림 2개(안중근 하프 포함)로 시작한다. ──
// v2 5 대회 2차: 손님이 아직 고르지 않았으면 예시 러너의 알림을 내 것처럼 켜 두지 않는다(/races/ 와 같은 규칙 · 처음은 0개).
const NO_ALERTS: string[] = [];
function useAlert(race: Pick<LiveRace, "id" | "name">) {
  const saved = useRaceAlerts();
  const alerts = useRacePrefsExample().alerts ? NO_ALERTS : saved;
  const on = alerts.includes(race.id);
  const toggle = () => {
    if (on) { setRaceAlerts(alerts.filter((id) => id !== race.id)); toast(`${race.name} 알림 끔`); return; }
    const full = raceAlertFull(alerts.length);
    if (full !== null) { toast(PREMIUM_VISIBLE ? `무료 알림 ${full}개까지 · 프리미엄 무제한(곧 오픈)` : raceAlertLimitText(full)); return; }
    setRaceAlerts([...alerts, race.id]);
    toast(PREMIUM_VISIBLE ? `${race.name} 알림 미리 보기 ${alerts.length + 1}/${FREE_RACE_ALERTS} · 실제 알림은 새 로봄 앱` : `${race.name} 알림 미리 보기 켬 · 실제 알림은 새 로봄 앱`);
  };
  return { on, used: alerts.length, toggle };
}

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
      <small>대회까지{race.status === "tentative" ? " · 예정" : ""}</small>
      <b className="num">{dday(race.date, today)}</b>
    </p>
  );
}

type Cta = { kind: "link"; label: string; href: string } | { kind: "alert"; label: string };

/** 주 버튼은 상태를 따른다(LAYOUT_MAP 0-4·7): 접수 전 "접수 열리면 알림" · 접수 중 "공식 사이트에서 접수" · 끝남 "다음 대회 알림". 자리는 같다. */
function ctaOf(race: LiveRace, status: Status): Cta {
  const join = race.registrationUrl ?? race.officialUrl;
  switch (status.key) {
    case "today": return { kind: "link", label: "공식 사이트 보기", href: race.officialUrl };
    case "soon": return { kind: "alert", label: "접수 열리면 알림" };
    case "open":
    case "closetoday": return { kind: "link", label: "공식 사이트에서 접수", href: join };
    case "closed":
    case "ended": return { kind: "alert", label: "다음 대회 알림" };
    default: return race.date ? { kind: "link", label: "공식 사이트에서 확인", href: join } : { kind: "alert", label: "날짜 나오면 알림" };
  }
}

/** 산호색 주 버튼(화면마다 하나). place="dock" 은 휴대폰 아래에 붙는 같은 버튼이다(넓은 화면에서는 숨김). */
export function RaceCta({ race, place }: { race: LiveRace; place: "hero" | "dock" }) {
  const cta = ctaOf(race, useStatus(race));
  const { on, toggle } = useAlert(race);
  const className = `ui-btn ui-btn--primary ui-btn--lg rd-cta rd-cta--${place}`;
  if (cta.kind === "link") return <A className={className} href={cta.href} data-cta="link">{cta.label}<IconExternal size={17} /></A>;
  return (
    <button type="button" className={className} aria-pressed={on} data-cta="alert" onClick={toggle}>
      {on ? <IconCheck size={18} /> : <IconBell size={18} />}{on ? "알림 켜짐 · 미리 보기" : cta.label}
    </button>
  );
}

/** 머리의 "공식 사이트" 보조 버튼. 주 버튼이 이미 같은 주소로 가면 두지 않는다. */
export function OfficialLink({ race }: { race: LiveRace }) {
  const cta = ctaOf(race, useStatus(race));
  if (cta.kind === "link" && cta.href === race.officialUrl) return null;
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
    return <p><IconCalendar size={18} /><b>{formatFullDay(race.date)}</b>{race.status === "tentative" && <span className="rd-hero-tent">예정</span>}<span>{start ? `${start} 출발` : "출발 시각 공개 전"}</span></p>;
  }
  return <p><IconCalendar size={18} /><b>{year}년 날짜 발표 전</b>{prevDate && <span>지난 대회 {formatFullDay(prevDate)}</span>}</p>;
}

/** 끝난 대회: 머리 위 한 줄. */
export function EndedNotice({ race }: { race: LiveRace }) {
  const status = useStatus(race);
  if (status.key !== "ended") return null;
  return (
    <p className="rd-ended" role="status">
      <b>끝난 대회</b><span>다음 일정 나오면 알림</span>
    </p>
  );
}

const ymdText = (iso: string) => `${formatDay(iso)}`;

/** 접수 일정: 접수 시작 → 마감 → 대회 날, 그 사이 오늘 자리. 모르는 날은 "공개 전". */
export function RegTimeline({ race }: { race: LiveRace }) {
  const today = useToday();
  type Step = { key: string; label: string; date: string | null; sub?: string };
  const steps: Step[] = [
    { key: "open", label: "접수 시작", date: race.regOpen?.slice(0, 10) ?? null, sub: race.regOpen ? closeText(race.regOpen) : undefined },
    { key: "close", label: "접수 마감", date: race.regClose?.slice(0, 10) ?? null, sub: race.regClose ? closeText(race.regClose) : undefined },
    { key: "race", label: "대회 날", date: race.date },
  ];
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
          <li key={item.key} data-known={Boolean(item.date) || undefined} data-past={(item.date && daysUntil(item.date, today) < 0) || undefined}>
            <b>{item.label}</b>
            {item.date ? <span>{item.key === "race" ? formatDay(item.date) : item.sub}</span> : <span className="rd-tbd">공개 전</span>}
          </li>
        ),
      )}
    </ol>
  );
}

/** 이 대회 알림(미리 보기) 상자. 무엇을 알려 줄지는 아직 모르는 칸에 따라 바뀐다. */
export function AlertBox({ race, hasCourse }: { race: LiveRace; hasCourse: boolean }) {
  const today = useToday();
  const { on, used, toggle } = useAlert(race);
  // 손님에게 예시 러너의 내 대회를 보이지 않는다(v2 5 대회 2차 · /races/ 와 같은 규칙 — 고른 적 없으면 내 대회 없음).
  const example = useRacePrefsExample();
  const myRace = useMyRace();
  const mine = !example.mine && myRace === race.id;
  const status = useStatus(race);
  const ended = status.key === "ended";
  const what: { when?: string; text: string }[] = [];
  if (ended) what.push({ text: "다음 대회 날짜 공개" });
  else {
    const open = race.regOpen?.slice(0, 10);
    const close = race.regClose?.slice(0, 10);
    const shift = (iso: string, days: number) => new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)) + days)).toISOString().slice(0, 10);
    const short = (iso: string) => `${Number(iso.slice(5, 7))}.${Number(iso.slice(8, 10))}(${weekday(iso)})`;
    if (!race.date) what.push({ text: "날짜 확정" });
    if (open && daysUntil(open, today) > 1) what.push({ when: short(shift(open, -1)), text: "접수 열리기 전날" });
    if (close && daysUntil(close, today) > 3) what.push({ when: short(shift(close, -3)), text: "마감 3일 전" });
    else if (!close && status.key !== "closed") what.push({ text: "마감일 공개" });
    if (!hasCourse) what.push({ text: "코스 공개" });
    if (race.date && daysUntil(race.date, today) > 7) what.push({ when: "D-7", text: "대회 주 준비 카드" });
  }
  return (
    <div className="rd-alert" data-on={on || undefined}>
      <div className="rd-alert-head">
        <IconBell size={18} />
        <b id="rd-alert-label">이 대회 알림</b>
        <button type="button" role="switch" aria-checked={on} aria-labelledby="rd-alert-label" className="rd-switch" onClick={toggle}>
          <span className="sr-only">{on ? "켜짐" : "꺼짐"}</span>
        </button>
      </div>
      {mine && <p className="rd-alert-mine"><span className="ui-chip ui-chip--coral">내 대회{race.date ? ` · ${dday(race.date, today)}` : ""}</span></p>}
      <ul className="rd-alert-list">
        {what.slice(0, 4).map((item) => <li key={`${item.when ?? ""}${item.text}`}>{item.when && <b>{item.when}</b>}{item.text}</li>)}
      </ul>
      <p className="rd-alert-foot">
        {/* ㉒: paid 단계만 옛 n/3 막대 · 프리미엄 길. open 단계는 한도 없이 한 줄. */}
        {PREMIUM_VISIBLE ? <span aria-label={`무료 알림 ${used}/${FREE_RACE_ALERTS} · 미리 보기`}>무료 알림 <b className="num">{used}</b>/{FREE_RACE_ALERTS}<i aria-hidden="true">{Array.from({ length: FREE_RACE_ALERTS }, (_, index) => <em key={index} data-on={index < used || undefined} />)}</i><small>미리 보기</small></span> : <span>실제 알림은 새 로봄 앱<small>미리 보기</small></span>}
        {PREMIUM_VISIBLE && <A className="rd-alert-pm" href="/premium/"><IconPremium size={14} />프리미엄 {PREMIUM_LIMITS.raceAlerts}개</A>}
      </p>
    </div>
  );
}

/** 코스 칸의 "코스 공개 알림"(같은 알림을 켠다). */
export function CourseAlertButton({ race }: { race: LiveRace }) {
  const { on, toggle } = useAlert(race);
  return (
    <button type="button" className="ui-btn ui-btn--secondary rd-course-bell" aria-pressed={on} onClick={toggle}>
      {on ? <IconCheck size={17} /> : <IconBell size={17} />}{on ? "코스 공개 알림 켜짐" : "코스 공개 알림"}
    </button>
  );
}

// ── 비슷한 대회: 서버가 같은 종목·같은 계절(±45일)만 가까운 곳 순으로 골라 보낸다(page.tsx similarCandidates).
//    브라우저는 오늘 기준으로 끝난 대회만 빼고 앞에서 5개, 보여 줄 때는 날짜 순. ──
export type SimilarInput = Pick<RaceRow, "id" | "name" | "date" | "sido" | "city" | "venue" | "distances" | "regOpen" | "regClose">;

export function SimilarRaces({ rows }: { rows: readonly SimilarInput[] }) {
  const today = useToday();
  const picked = rows.filter((race) => race.date && daysUntil(race.date, today) >= 0).slice(0, 5);
  picked.sort((a, b) => (a.date! < b.date! ? -1 : 1));
  if (!picked.length) return <p className="ui-meta rd-similar-empty">같은 종목·같은 계절의 다가오는 대회 없음</p>;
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
        navigator.clipboard?.writeText(window.location.href).then(() => toast("주소 복사됨"), () => toast("주소 복사 실패 · 주소창에서 복사"));
      }}
    >
      {children}
    </button>
  );
}
