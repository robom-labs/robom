"use client";
// 내 정보에서 브라우저에서 움직이는 작은 칸들: 곧 받을 것(배지 고르기), 내 목표·시즌의 D-day(진짜 오늘 기준), 누적 2026년/전체 바꾸기.
// 대개편 9: 손님 미리 보기 전용 칸들이다(회원은 MeMember). 예시 러너 값은 useRunner() 의 example 로만 받고, 거리·페이스는 설정 › 표시를 따른다.
import { useState } from "react";
import { A, DistanceChip } from "@/components/ui";
import { NoticeButton } from "@/components/shell/OverlayButton";
import { IconChevronRight } from "@/components/icons";
import { badgeById, meGoal, meLevel, meProfile, meStory, meStreak, hms, paceOf } from "@/data/me-preview";
import { exampleOf, useRunner } from "@/lib/runner";
import { useUnits } from "@/lib/prefs/display";
import { formatDay } from "@/lib/dates";
import { PREVIEW_WEEK } from "@/lib/preview-story";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { PREMIUM_VISIBLE } from "@/lib/site";
import { BadgeArt } from "./BadgeArt";
import { selectBadge } from "./badge-store";
import { MyGoals } from "./MyGoals";
import { useDist } from "./Units";

const n = (value: number) => value.toLocaleString("ko-KR");

/** 그날의 내 정보 값(배지·올해·누적·시즌) — 미리 보기 하나의 시계(lib/preview-clock)로 민 값. */
export const useMeStory = () => meStory(usePreviewClock());

/** 받은 배지 수(시즌·새해 배지는 날짜에 따라 늘 수 있다). */
export function BadgesGot() {
  return <>{useMeStory().badgesGot}</>;
}

/** D-day: 대회·시즌 끝 같은 진짜 날짜를 미리 보기 시계의 오늘(진짜 오늘)에서 센다. */
export function DDay({ date }: { date: string }) {
  const left = usePreviewClock().daysUntil(date);
  if (left < 0) return <span className="me-dd">끝남</span>;
  return <span className="me-dd">{left === 0 ? "D-DAY" : <>D-<b className="num">{left}</b></>}</span>;
}

// ── 프로필 대표 배지 3개: 누르면 고른 배지 칸에 보인다 ──
export function RepBadges() {
  return (
    <ul className="me-rep-list">
      {meProfile.reps.map((id) => {
        const badge = badgeById(id)!;
        return <li key={id}><button type="button" aria-label={`대표 배지 ${badge.name} 보기`} onClick={() => selectBadge(id, true)}><BadgeArt badge={badge} size={34} /></button></li>;
      })}
    </ul>
  );
}

// ── L1 곧 받을 것 ──
export function NextUp() {
  const xpLeft = meLevel.xp.next - meLevel.xp.now;
  const me = useMeStory();
  const year = me.badges.find((badge) => badge.id === "y_1300")!;
  const winter = me.badges.find((badge) => badge.id === "z_winter")!;
  const meSeason = me.season;
  const d = useDist();
  const items = [
    { key: "level", mark: <span className="me-nx-lv num">{meLevel.level + 1}</span>, cap: "다음 레벨", title: `Lv.${meLevel.level + 1}`, left: `${n(xpLeft)} XP 남음`, pct: (meLevel.xp.now / meLevel.xp.next) * 100, foot: `다음 레벨까지 ${d.value(meLevel.toNextKm)}${d.unit}`, href: "#me-level-road" },
    { key: "y_1300", mark: <span className="me-nx-ic" aria-hidden="true">1.3K</span>, cap: "가장 가까운 배지", title: "올해 1,300km", left: year.date ? "받음" : year.progress!.left, pct: Math.min(100, (me.yearKm / 1300) * 100), foot: `${d.value(Math.round(me.yearKm))} / ${d.value(1300, "1,300")}${d.unit}`, badge: "y_1300" },
    { key: "z_winter", mark: <span className="me-nx-ic me-nx-ic--season" aria-hidden="true">200</span>, cap: "시즌 목표", title: "겨울 200km", left: winter.date ? "받음" : winter.progress!.left, pct: Math.min(100, (meSeason.km / meSeason.goalKm) * 100), foot: `${d.value(meSeason.km, String(meSeason.km))} / ${d.value(meSeason.goalKm)}${d.unit} · ${meSeason.ended ? "시즌 끝남" : "2월 28일까지"}`, badge: "z_winter" },
  ];
  return (
    <section className="me-next" aria-labelledby="me-next-title">
      <h2 className="ui-h2 me-sec-title" id="me-next-title">곧 받을 것</h2>
      <ul className="me-next-list">
        {items.map((item) => {
          const body = (
            <>
              {item.mark}
              <span className="me-nx-t">
                <small>{item.cap}</small>
                <span className="row-between"><b>{item.title}</b><em>{item.left}</em></span>
                <span className="me-bar"><i style={{ width: `${Math.max(3, item.pct)}%` }} /></span>
                <small>{item.foot.split(" · ").map((part, i) => <span key={part}>{i ? " · " : ""}<span className="nowrap">{part}</span></span>)}</small>
              </span>
            </>
          );
          return (
            <li key={item.key}>
              {item.badge
                ? <button type="button" className="ui-card me-nx" onClick={() => selectBadge(item.badge!, true)}>{body}</button>
                : <a className="ui-card me-nx" href={item.href} onClick={() => { const road = document.getElementById("me-level-road") as HTMLDetailsElement | null; if (road) road.open = true; }}>{body}</a>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ── L2 내 목표 ──
export function GoalCard() {
  const ex = exampleOf(useRunner());
  const u = useUnits();
  const d = useDist();
  if (!ex) return null;
  const race = ex.myRace;
  const g = meGoal;
  const pace = (sec: number) => u.pace(paceOf(sec, g.km));
  const pct = Math.round(((g.start - g.now) / (g.start - g.target)) * 100);
  const gap = g.now - g.target;
  return (
    <section className="ui-card me-goal" aria-labelledby="me-goal-title">
      <div className="me-card-hd">
        <h2 className="ui-card-title" id="me-goal-title">내 목표</h2>
        <A className="me-more" href="/plan/">플랜 보기<IconChevronRight size={15} /></A>
      </div>
      <MyGoals />
      <div className="me-goal-race">
        <div>
          <p className="row"><DistanceChip label={race.distance} group="half" /><A className="me-goal-name" href={`/races/${race.raceId}/`}>{race.name}</A></p>
          <p className="ui-meta">{formatDay(race.date)} {race.startTime} · {race.venue}</p>
        </div>
        <DDay date={race.date} />
      </div>
      <div className="me-goal-mid">
        <div>
          <small className="ui-label">목표</small>
          <b className="num me-goal-big">{hms(g.target)}</b>
        </div>
        <div className="me-goal-now">
          {/* ㉒ §65-3: open 단계에는 "사전 체험" 칩 없음(자리에 아무것도 넣지 않음 · 안내 글은 22-W1). */}
          <small className="ui-label">지금 예상{PREMIUM_VISIBLE && <> <span className="ui-pchip">사전 체험</span></>}</small>
          <b className="num">{hms(g.now)}</b>
        </div>
      </div>
      <div className="me-goal-track">
        <div className="me-bar me-bar--goal" role="img" aria-label={`목표까지 ${pct}%`}><i style={{ width: `${pct}%` }} /></div>
        <div className="row-between ui-meta"><span>시작 {hms(g.start)}</span><span>{pct}%</span><span>목표 {hms(g.target)}</span></div>
      </div>
      <dl className="me-goal-3">
        <div><dt>목표 페이스</dt><dd><b className="num">{pace(g.target).value}</b>{pace(g.target).unit}</dd></div>
        <div><dt>지금 페이스</dt><dd><b className="num">{pace(g.now).value}</b>{pace(g.now).unit}</dd></div>
        <div><dt>남은 차이</dt><dd><b className="num">{hms(gap)}</b></dd></div>
      </dl>
      <div className="me-goal-wk">
        <span className="ui-label">이번 주</span>
        <span className="me-dots" aria-hidden="true">{Array.from({ length: g.weekGoalRuns }, (_, index) => <i key={index} data-on={index < g.weekRuns || undefined} />)}</span>
        <span className="me-goal-wk-t"><b>달리기 {g.weekRuns}/{g.weekGoalRuns}회</b> · {d.value(PREVIEW_WEEK.kmDone, PREVIEW_WEEK.kmDone.toFixed(1))}/{d.value(g.weekGoalKm)}{d.unit}</span>
        <A className="ui-btn ui-btn--secondary ui-btn--sm" href="/plan/">오늘 LSD 90분<IconChevronRight size={15} /></A>
      </div>
    </section>
  );
}

// ── R1 시즌 ──
export function SeasonCard() {
  const s = useMeStory().season;
  const d = useDist();
  return (
    <section className="ui-card me-season" aria-labelledby="me-season-title">
      <div className="me-card-hd"><h2 className="ui-card-title" id="me-season-title">{s.name}</h2><DDay date={s.end} /></div>
      <p className="ui-meta">{s.range} · {d.value(s.goalKm)}{d.unit} 달리면 보상</p>
      <div className="row-between me-season-km"><span>달린 만큼</span><span><b className="num">{d.value(s.km, String(s.km))}</b> / {d.value(s.goalKm)}{d.unit}</span></div>
      <div className="me-bar me-bar--blue"><i style={{ width: `${Math.min(100, Math.max(3, (s.km / s.goalKm) * 100))}%` }} /></div>
      <h3 className="me-sub">시즌 보상</h3>
      <ul className="me-season-rw">
        {s.rewards.map((reward, index) => (
          <li key={reward}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {index === 0 && <><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" /><path d="M10 4.5l2 1.5 2-1.5M10 19.5l2-1.5 2 1.5" /></>}
              {index === 1 && <><path d="M5 5.5h14v9.5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" /><path d="M8.5 9.5h7M8.5 12.5h5" /></>}
              {index === 2 && <><rect x="4" y="5" width="16" height="13" rx="2.5" /><path d="M8 9.5h8M10 13h4" /><path d="M6.5 5V3.5M17.5 5V3.5" /></>}
            </svg>
            <span>{reward}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── L4b 누적·연속 주 ──
export function TotalsCard() {
  const totals = useMeStory().totals;
  const keys = Object.keys(totals);
  const [all, setAll] = useState(false);
  const key = all ? "전체" : keys.find((item) => item !== "전체")!;
  const t = totals[key];
  const st = meStreak;
  const d = useDist();
  const km = (text: string) => d.value(Number(text.replace(/,/g, "")), text);
  return (
    <section className="ui-card me-totals" aria-labelledby="me-totals-title">
      <div className="me-card-hd">
        <h2 className="ui-card-title" id="me-totals-title">누적·연속 주</h2>
        <div className="ui-seg" role="group" aria-label="누적 기간">
          {keys.map((item) => <button key={item} type="button" aria-pressed={item === key} onClick={() => setAll(item === "전체")}>{item}</button>)}
        </div>
      </div>
      <dl className="me-tot">
        <div><dt>거리</dt><dd><b className="num">{km(t.km)}</b>{d.unit}</dd></div>
        <div><dt>시간</dt><dd><b className="num">{t.hours}</b>시간</dd></div>
        <div><dt>횟수</dt><dd><b className="num">{t.runs}</b>번</dd></div>
        <div><dt>헬스</dt><dd><b className="num">{t.gym}</b>번</dd></div>
        <div><dt>가장 길게</dt><dd><b className="num">{km(t.long)}</b>{d.unit}</dd></div>
      </dl>
      <div className="me-streak">
        <div>
          <small className="ui-label">주 3회 이상</small>
          <p className="me-streak-n"><b className="num">{st.weeks}</b>주 연속</p>
          <p className="ui-meta">이번 주 {st.thisWeek.runs} / {st.thisWeek.goal} · 8주 연속 배지까지 {st.toBadge}주</p>
        </div>
        <div className="me-streak-bars" role="img" aria-label={`최근 8주 달린 횟수: ${st.bars.map((bar) => `${bar.runs}회`).join(", ")}`}>
          {st.bars.map((bar, index) => (
            <span key={index} data-s={bar.state}>
              <i style={{ height: `${Math.max(16, (bar.runs / 4) * 100)}%` }} />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/** 올해 결산(1월 1일 ~ 어제): 해가 바뀌면 새해부터 다시 센다(meStory). */
export function YearCard() {
  const meYear = useMeStory().year;
  const d = useDist();
  return (
    <section className="ui-card ui-card--dark me-year" aria-labelledby="me-year-title">
      <svg className="me-year-art" viewBox="0 0 400 140" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M0 140 V96 L30 96 L30 70 L52 70 L52 88 L80 88 L80 52 L96 44 L112 52 L112 92 L140 92 L140 76 L170 76 L170 98 L210 98 L210 60 L236 60 L236 84 L262 84 L262 40 L282 40 L282 90 L318 90 L318 70 L346 70 L346 100 L400 100 V140 Z" fill="#fff" fillOpacity=".05" />
        <path d="M0 118 C80 104 140 128 210 112 S330 98 400 108" fill="none" stroke="#f35f46" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div className="me-card-hd">
        <div>
          <p className="me-year-cap">1월 1일 ~ 오늘</p>
          <h2 className="ui-card-title" id="me-year-title">{meYear.year} 올해 결산</h2>
        </div>
        <NoticeButton className="ui-btn ui-btn--light ui-btn--sm" message="공유 카드 · 앱에서">공유 카드 만들기</NoticeButton>
      </div>
      <p className="me-year-big"><b className="num">{d.value(Number(meYear.km.replace(/,/g, "")), meYear.km)}</b><span>{d.unit}</span><em>{meYear.compare}</em></p>
      <dl className="me-year-3">
        <div><dt>시간</dt><dd><b className="num">{meYear.hours}</b>시간</dd></div>
        <div><dt>러닝</dt><dd><b className="num">{meYear.runs}</b>회</dd></div>
        <div><dt>가장 많이</dt><dd><b>{meYear.top.place}</b> {meYear.top.times}번</dd></div>
      </dl>
    </section>
  );
}

// ── 아래 바로가기(손님 미리 보기): 내 대회는 예시 러너의 대회 ──
export function Shortcuts() {
  const ex = exampleOf(useRunner());
  if (!ex) return null;
  const race = ex.myRace;
  return (
    <nav className="me-short" aria-label="바로가기">
      <A className="ui-card me-short-it" href={`/races/${race.raceId}/`}><b>내 대회</b><small>안중근 하프 · <DDay date={race.date} /></small></A>
      <A className="ui-card me-short-it" href="/train/"><b>저장한 글</b><small>훈련법 7개</small></A>
      <A className="ui-card me-short-it" href="/places/busan/"><b>저장한 장소</b><small>부산 광안리 등 5곳</small></A>
    </nav>
  );
}
