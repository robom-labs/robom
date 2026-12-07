"use client";
// 첫 화면의 그림들: 앱 화면을 HTML·SVG로 그린 예시(사진·외부 이미지 없음). 숫자는 예시 러너 "피리"의 이야기다.
// 날짜·요일·D-day 는 미리 보기 하나의 시계(lib/preview-clock)로 진짜 오늘에 맞춘다(정적 HTML 은 12/6, 브라우저에서 오늘로).
import { PREVIEW_HALF_FORECAST, previewRunner as me, previewWeek } from "@/data/preview-runner";
import { PREVIEW_ANCHOR, isoPlus, longDayLabel, type PreviewClock } from "@/lib/preview-clock";
import { PREVIEW_WEEK } from "@/lib/preview-story";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { RobomLogo } from "../brand/RobomLogo";
import { IconCheck, IconLog, IconPhone, IconToday } from "../icons";
import { DistanceChip, PremiumChip } from "../ui/Chip";

const WEEK_BARS = [62, 78, 4, 30, 82, 80, 22, 88, 74, 40];
const DAY_SCORES = [42, 40, 38, 38, 40, 44, 52, 58, 62, 68, 72, 74, 76, 78, 74, 82, 87, 86, 78, 70, 64, 58, 52, 46];
/** 이야기 속 이번 주 첫날(월, 11/30)부터 7칸의 화면 요일 이름. */
const weekNames = (clock: PreviewClock) => Array.from({ length: 7 }, (_, index) => clock.weekdayOf(isoPlus(PREVIEW_ANCHOR, index - 6)));
/** 이야기 날짜 → "12.3 목" */
const dotDay = (clock: PreviewClock, storyIso: string) => { const iso = clock.at(storyIso); return `${+iso.slice(5, 7)}.${+iso.slice(8, 10)} ${clock.weekdayOf(storyIso)}`; };
/** 이야기 날짜 → "12월 3일" */
const monthDay = (clock: PreviewClock, storyIso: string) => { const iso = clock.at(storyIso); return `${+iso.slice(5, 7)}월 ${+iso.slice(8, 10)}일`; };
const lv = (score: number) => (score >= 85 ? "best" : score >= 70 ? "good" : score >= 50 ? "ok" : score >= 30 ? "hard" : "rest");

function PlanCell({ title, sub, tone, done, today }: { title: string; sub?: string; tone?: string; done?: boolean; today?: boolean }) {
  if (title === "쉼") return <span className="ld-cell ld-cell--rest">쉼</span>;
  return (
    <span className="ld-cell" data-tone={tone} data-today={today || undefined}>
      <b>{title}</b>{sub && <small>{sub}</small>}
      {done && <i aria-hidden="true"><IconCheck size={10} strokeWidth={3.2} /></i>}
    </span>
  );
}

const PLAN_ROWS: { label: string; note: string; now?: boolean; cells: [string, string, string?][] }[] = [
  { label: "3주차", note: "지난주", cells: [["헬스 A", "25분", "blue"], ["이지런", "40분", "green"], ["쉼", ""], ["템포런", "30분", "coral"], ["쉼", ""], ["롱런", "80분", "violet"], ["회복런", "30분", "green"]] },
  { label: "4주차", note: "이번 주", now: true, cells: [["헬스 A", "25분", "blue"], ["이지런", "40분", "green"], ["쉼", ""], ["템포런", "35분", "coral"], ["쉼", ""], ["쉼", ""], ["롱런", "90분", "violet"]] },
  { label: "5주차", note: "다음 주", cells: [["헬스 A", "25분", "blue"], ["이지런", "40분", "green"], ["쉼", ""], ["인터벌", "1km×5", "coral"], ["쉼", ""], ["롱런", "80분", "violet"], ["회복런", "30분", "green"]] },
];

export function PlanGrid({ rows = PLAN_ROWS }: { rows?: typeof PLAN_ROWS }) {
  const clock = usePreviewClock();
  return (
    <div className="ld-plan" role="img" aria-label={`예시 화면: ${me.plan.name} 플랜의 주간 계획표. ${me.plan.weeks}주 중 ${me.plan.week}주차, 오늘은 롱런 90분`}>
      <div className="ld-plan-head"><b>{me.plan.name}</b><span className="ui-chip">{me.plan.weeks}주 중 {me.plan.week}주차</span><span className="ld-plan-km"><b className="num">{PREVIEW_WEEK.kmDone.toFixed(1)}</b> / {PREVIEW_WEEK.kmPlanned}km</span></div>
      <div className="ld-plan-prog"><i style={{ width: "36%" }} /></div>
      <div className="ld-plan-grid">
        <span />{weekNames(clock).map((day) => <span key={day} className="ld-plan-day">{day}</span>)}
        {rows.map((row, rowIndex) => (
          <span key={row.label} style={{ display: "contents" }}>
            <span className="ld-plan-week" data-now={row.now || undefined}><b>{row.label}</b><small>{row.note}</small></span>
            {row.cells.map(([title, sub, tone], index) => (
              <PlanCell key={index} title={title} sub={sub} tone={tone} done={rowIndex === 0 || (row.now && index < 4)} today={row.now && index === 6} />
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 주인공 그림: 브라우저 창 속 '오늘' 화면 + 달리는 중인 휴대폰. */
export function HeroArt() {
  const clock = usePreviewClock();
  const week = previewWeek(clock);
  return (
    <div className="ld-hero-art" role="img" aria-label="예시 화면: PC의 오늘 화면과 휴대폰의 달리기 타이머">
      <div className="ld-browser" aria-hidden="true">
        <div className="ld-browser-bar"><i /><i /><i /><span>robom.kr</span></div>
        <div className="ld-browser-body">
          <div className="ld-browser-side">
            <RobomLogo width={52} mascot={20} title={null} />
            <span data-on><IconToday size={13} />오늘</span>
            <span><IconLog size={13} />기록</span>
          </div>
          <div className="ld-browser-main">
            <p className="ld-b-date">{longDayLabel(clock.today)} · 오후 2:10 · {me.region}</p>
            <p className="ld-b-line"><em>오후 4시</em>가 제일 좋아요. 롱런 90분, 장갑 챙겨요</p>
            <div className="ld-b-grid">
              <div className="ld-b-card ld-b-plan">
                <p><b>{me.plan.name}</b><span className="ui-chip">{me.plan.weeks}주 중 {me.plan.week}주차</span><span className="ld-plan-km"><b className="num">{PREVIEW_WEEK.kmDone.toFixed(1)}</b> / {PREVIEW_WEEK.kmPlanned}km</span></p>
                <div className="ld-plan-prog"><i style={{ width: "36%" }} /></div>
                <div className="ld-b-week">
                  {week.map((day) => (
                    <span key={day.day} data-state={day.state}><small>{day.day}</small><b>{day.title.split(" ")[0].replace(/^(이지|템포|회복)런$/, "$1")}</b></span>
                  ))}
                </div>
              </div>
              <div className="ld-b-card ld-b-score">
                <small>지금 러닝 점수</small>
                <p><b className="num">{me.today.score}</b>점 <span className="ui-chip ui-chip--green">좋음</span></p>
                <div className="ld-mini-bars">{DAY_SCORES.map((score, index) => <i key={index} data-lv={lv(score)} style={{ height: `${score}%` }} />)}</div>
                <em>{me.today.bestWindow}<br />최고 {me.today.bestScore}점</em>
              </div>
              <div className="ld-b-card"><small>주간 거리</small><p><b className="num">{PREVIEW_WEEK.kmDone.toFixed(1)}</b> km</p><div className="ld-mini-bars ld-mini-bars--week">{WEEK_BARS.map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div></div>
              <div className="ld-b-card"><small>페이스 흐름</small><p><b className="num">6:40</b> /km</p><svg viewBox="0 0 120 36" className="ld-spark"><path d="M2 30L26 26 50 22 74 17 98 13 118 8" /></svg></div>
              <div className="ld-b-card ld-b-race"><small>내 대회</small><p><b className="num">{clock.dday(me.myRace.date)}</b></p><em>{me.myRace.name}<br />목표 {me.myRace.goal}</em></div>
              <div className="ld-b-card ld-b-recent"><small>최근 기록</small><span>{dotDay(clock, "2026-12-03")}</span><b>템포런 35분</b><span><b className="num">6.2</b> km</span><b className="num">35:02</b><b className="num">5:39</b></div>
            </div>
          </div>
        </div>
      </div>
      <div className="ld-phone" aria-hidden="true">
        <span className="ld-phone-cam" />
        <p className="ld-phone-top">{me.plan.name} · {me.plan.week}주차 {clock.day.weekday}<b>롱런 90분</b></p>
        <div className="ld-ring">
          <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" className="ld-ring-bg" /><circle cx="60" cy="60" r="52" className="ld-ring-on" pathLength={100} strokeDasharray="52 100" transform="rotate(-90 60 60)" /></svg>
          <div><small>롱런 · 8km째</small><b className="num">46:38</b><em>남은 43:22</em></div>
        </div>
        <p className="ld-phone-pace"><b className="num">6:40</b><span>이번 km · 딱 좋아요<small>목표 6:20~6:50</small></span></p>
        <p className="ld-phone-say">7km 지났어요 · 46분 30초</p>
        <span className="ld-phone-btn"><i /><i /></span>
      </div>
    </div>
  );
}

/** 01 오늘 코치 */
export function CoachArt() {
  const clock = usePreviewClock();
  const cut = (index: number) => { const a = (index / 24) * Math.PI * 2 - Math.PI / 2; const b = ((index + 0.82) / 24) * Math.PI * 2 - Math.PI / 2; const p = (r: number, t: number) => `${(60 + r * Math.cos(t)).toFixed(1)} ${(60 + r * Math.sin(t)).toFixed(1)}`; return `M${p(42, a)}A42 42 0 0 1 ${p(42, b)}L${p(54, b)}A54 54 0 0 0 ${p(54, a)}Z`; };
  return (
    <div className="ld-art ld-art--coral" role="img" aria-label="예시 화면: 오늘의 한 줄, 오늘 훈련 롱런 90분, 뛰기 좋은 시간 오후 4~6시">
      <div className="ld-art-col">
        <div className="ld-mock ld-line"><span className="ld-quote" aria-hidden="true">“</span><p><small>오늘의 한 줄</small><b>오후 4시가 제일 좋아요.<br />롱런 90분, 장갑 챙겨요</b></p></div>
        <div className="ld-mock ld-mock--dark ld-session">
          <p><span className="ui-chip ui-chip--coral">오늘 · {clock.day.weekday}</span><span className="ui-chip ld-chip-dim">{me.plan.name} · {me.plan.week}주차</span></p>
          <h4>롱런 90분</h4>
          <p className="ld-session-pace">편하게 <b className="num">{me.paces.easy}</b> /km</p>
          <p className="ld-session-feel"><span>오늘 몸 어때요?</span><i>가뿐</i><i data-on>보통</i><i>무거움</i></p>
        </div>
      </div>
      <div className="ld-mock ld-clock">
        <p className="ld-panel-head"><b>뛰기 좋은 시간</b><span>{me.region}</span></p>
        <div className="ld-clock-ring">
          <svg viewBox="0 0 120 120">{DAY_SCORES.map((score, index) => <path key={index} d={cut(index)} data-lv={lv(score)} />)}</svg>
          <div><small>오늘</small><b>{me.today.bestWindow}</b><span className="ui-chip ui-chip--gold">최고 {me.today.bestScore}점</span></div>
        </div>
        <p className="ld-legend"><span data-lv="best">최고</span><span data-lv="good">좋음</span><span data-lv="ok">보통</span><span data-lv="hard">나쁨</span></p>
      </div>
    </div>
  );
}

/** 02 맞춤 플랜 */
export function PlanArt() {
  return (
    <div className="ld-art ld-art--blue">
      <div className="ld-mock"><PlanGrid />
        <p className="ld-plan-note"><span aria-hidden="true">봄</span>힘든 날이 두 번이었어요. 다음 주 롱런을 80분으로 줄였어요</p>
      </div>
    </div>
  );
}

/** 03 기록 분석 */
export function LogArt() {
  const clock = usePreviewClock();
  return (
    <div className="ld-art ld-art--green" role="img" aria-label="예시 화면: 주간 거리 12.2km, 페이스 흐름 6분 40초, 워치와 휴대폰 기록 합치기, 거리별 기록 예측">
      <div className="ld-mock ld-weekly"><p className="ld-panel-head"><b>주간 거리</b><span>최근 10주</span></p><p className="ld-big"><b className="num">12.2</b> km <small>이번 주 · 2번</small></p><div className="ld-mini-bars ld-mini-bars--week ld-mini-bars--tall">{WEEK_BARS.map((height, index) => <i key={index} style={{ height: `${height}%` }} data-now={index === 9 || undefined} />)}</div></div>
      <div className="ld-art-col">
        <div className="ld-mock"><p className="ld-panel-head"><b>페이스 흐름</b><span>{+clock.at("2026-07-01").slice(5, 7)}월~{clock.day.month}월</span></p><p className="ld-big"><b className="num">6:40</b> /km <span className="ui-chip ui-chip--green">22초 빨라졌어요</span></p><svg viewBox="0 0 240 44" className="ld-spark ld-spark--area"><path className="area" d="M2 40L50 36 98 30 146 24 194 18 238 12V44H2Z" /><path d="M2 40L50 36 98 30 146 24 194 18 238 12" /></svg></div>
        <div className="ld-mock ld-merge"><span><IconPhone size={16} /></span><p><b>워치 + 로봄 타이머</b><small>{monthDay(clock, "2026-12-03")} 템포런 · 하나로 합침</small></p></div>
      </div>
      <div className="ld-mock ld-predict">
        <p className="ld-panel-head"><b>기록 예측</b><span>10K {me.best10k} 기준</span></p>
        <div>
          <span><DistanceChip label="5K" group="5k" /><PremiumChip /><b className="num ui-locked-value" aria-hidden="true">25:04</b></span>
          <span data-on><DistanceChip label="10K" group="10k" /><small>내 기록</small><b className="num">{me.best10k}</b></span>
          <span><DistanceChip label="하프" group="half" /><PremiumChip /><b className="num ui-locked-value" aria-hidden="true">{PREVIEW_HALF_FORECAST}</b></span>
          <span><DistanceChip label="풀" group="full" /><PremiumChip /><b className="num ui-locked-value" aria-hidden="true">4:07:20</b></span>
        </div>
      </div>
    </div>
  );
}

/** 휴대폰·태블릿·PC 세 기기 그림 */
export function DeviceTrio() {
  const clock = usePreviewClock();
  const month = +clock.at("2026-12-03").slice(5, 7);
  const run = (
    <>
      <small>{monthDay(clock, "2026-12-03")} {clock.weekdayOf("2026-12-03")} · 오후 7:12</small><b>템포런 35분</b>
      <svg viewBox="0 0 160 70" className="ld-route"><rect width="160" height="70" rx="8" className="land" /><rect y="46" width="160" height="24" className="water" /><path d="M14 34C34 20 46 44 70 30S110 12 146 26" /><circle cx="14" cy="34" r="3.2" className="start" /><circle cx="146" cy="26" r="3.2" className="end" /></svg>
    </>
  );
  const stats = <p className="ld-dev-stats"><span><b className="num">6.2</b>km</span><span><b className="num">35:02</b>시간</span><span><b className="num">5:39</b>평균 페이스</span></p>;
  const splits = ["6:18", "5:31", "5:28", "5:30", "5:27", "6:02"];
  const splitList = <ol className="ld-splits">{splits.map((pace, index) => <li key={index} data-easy={index === 0 || index === 5 || undefined}><i style={{ width: `${index === 0 || index === 5 ? 52 : 72 + index * 2}%` }} /><b className="num">{pace}</b></li>)}</ol>;
  return (
    <div className="ld-devices" role="img" aria-label="예시 화면: 같은 템포런 기록을 휴대폰, 태블릿, PC에서 보는 모습">
      <figure className="ld-dev ld-dev--phone"><div>{run}<p className="ld-dev-km"><b className="num">6.2</b> km</p></div><figcaption><b>휴대폰</b> 달릴 때</figcaption></figure>
      <figure className="ld-dev ld-dev--tablet"><div>{run}{stats}{splitList}</div><figcaption><b>태블릿</b> 돌아볼 때</figcaption></figure>
      <figure className="ld-dev ld-dev--pc"><div><div className="ld-dev-list"><small>기록 · {month}월</small><span data-on>템포런 35분<small>{dotDay(clock, "2026-12-03")} · 6.2km</small></span><span>이지런 40분<small>{dotDay(clock, "2026-12-01")} · 6.0km</small></span><span>회복런 30분<small>{dotDay(clock, "2026-11-29")} · 4.3km</small></span><span>롱런 80분<small>{dotDay(clock, "2026-11-28")} · 12.1km</small></span></div><div className="ld-dev-detail">{run}{stats}</div><div className="ld-dev-split"><small>1km 구간</small>{splitList}</div></div><i className="ld-dev-base" /><figcaption><b>PC</b> 계획하고 돌아볼 때</figcaption></figure>
    </div>
  );
}
