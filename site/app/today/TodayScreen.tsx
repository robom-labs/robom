"use client";
// 오늘 화면(24판 PcToday·Main + LAYOUT_MAP §1). 비 한 줄·하늘 히어로·24시간 띠·옷차림·날씨 자세히는 고른 동네의 진짜 예보이고,
// 오늘 훈련·플랜·요약·곧 받을 것은 예시 러너 피리(미리 보기)다. 비가 오거나 2시간 안에 오면 실내 훈련으로 바뀐다.
/* eslint-disable @next/next/no-img-element -- 빌드 때 만든 고정 크기 QR SVG 라 이미지 런타임이 필요 없다. */
import { useState, useSyncExternalStore } from "react";
import { IconCheck, IconChevronLeft, IconChevronRight, IconPhone } from "@/components/icons";
import { UtilIcon } from "@/components/nav-icons";
import { WebMap } from "@/components/WebMap";
import { AppLink, NoticeButton, OverlayButton } from "@/components/shell";
import { bandLabel, RainLegend, ScoreBand, ScoreGauge, SkyScene, rainStep } from "@/components/sky/Sky";
import { A, Chip, DistanceChip, LockedValue, PremiumChip, buttonClass, toast } from "@/components/ui";
import { INDOOR, previewRunner, sessionsOf, type Session } from "@/data/preview-runner";
import { ReadinessChip, ReadinessLine } from "@/components/insights/Today";
import { PLACES, naverMapUrl } from "@/data/places";
import { getRace } from "@/data/races";
import { distanceKm, isNation, sidoByName, type Region } from "@/data/regions";
import { RegionPick } from "@/components/region/RegionPick";
import { weekday } from "@/lib/dates";
import { PREVIEW_ANCHOR, dowOf, shortDayLabel } from "@/lib/preview-clock";
import { PREVIEW_WEEK, PREVIEW_WEEK_RUNS, previewRaceLeft, previewSeason, previewYear } from "@/lib/preview-story";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { useRegion } from "@/lib/region-store";
import type { ScoredHour } from "@/lib/score";
import { INSTALL_QR_SRC, PREMIUM_EVENT_CHIP } from "@/lib/site";
import {
  GRADE, SENSES, clockLabel, hourLabel, n12, packHint, pmWord, rainLine, rangeLabel, seedOf, skyKind, skyWord, topWindows, windWord,
  type Run, type Sense,
} from "@/lib/today-model";
import { useRaceAlerts } from "@/lib/race-prefs";
import { outfitFor, type Who } from "@/lib/outfit";
import { useKoreaClock, useToday } from "@/lib/use-today";
import { firstPlanPicks, useSignupGoals } from "./first-visit";
import { useMemberTodaySlots } from "@/components/auth/member-today-slots";
import { useWeather, weatherFailText, weatherLastText } from "@/lib/use-weather";
import { WEATHER_PROVIDER } from "@/lib/weather";
import { RAIN_POP_LINE, rainIntensity, rainShort, rainWindow } from "@/lib/weather/rain-text";

const DAY_MS = 86_400_000;
const isoPlus = (iso: string, days: number) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + days * DAY_MS).toISOString().slice(0, 10);
const md = (iso: string) => `${+iso.slice(5, 7)}.${+iso.slice(8, 10)}`;
/** 이번 주 7칸의 요일 이름(첫 칸 날짜부터). */
const weekNames = (start: string) => Array.from({ length: 7 }, (_, index) => weekday(isoPlus(start, index)));
const PREVIEW_NOTE = "미리 보기 · 새 앱에서 내 기록으로";
// 폰 폭이면 24시간 띠 시각 글자를 줄인다(ScoreBand narrow).
const PHONE = "(max-width: 767px)";
const subscribePhone = (onChange: () => void) => { const list = window.matchMedia(PHONE); list.addEventListener("change", onChange); return () => list.removeEventListener("change", onChange); };
const usePhone = () => useSyncExternalStore(subscribePhone, () => window.matchMedia(PHONE).matches, () => false);

// ── 비 확률·양(§15-18, lib/weather/rain-text) ──
const wetHour = (hour: ScoredHour) => hour.pop >= RAIN_POP_LINE || hour.rain > 0 || (hour.snow ?? 0) > 0;
/** 처음 이어지는 비 시간대의 한 시간 최대 양(mm). rainWindow 와 같은 묶음. */
function firstRunMax(hours: readonly ScoredHour[]) {
  const first = hours.findIndex(wetHour);
  if (first < 0) return 0;
  let max = 0;
  for (let index = first; index < hours.length && wetHour(hours[index]); index += 1) max = Math.max(max, hours[index].rain);
  return max;
}
/** 위 비 한 줄: 굵게 "비 70% · 오후 3~6시 · 최대 5mm"(오늘 남은 시간), 작게 세기·내일. 비가 없으면 오늘 최고 확률. */
function rainTop(days: ScoredHour[][], nowHour: number, now: boolean) {
  const ahead = (days[0] ?? []).filter((hour) => hour.hour >= nowHour);
  const today = rainWindow(ahead);
  if (today) {
    const word = rainIntensity(firstRunMax(ahead));
    return { wet: true, head: today, tail: [now && "지금 내리는 중", word].filter(Boolean).join(" · ") };
  }
  const top = ahead.length ? Math.max(...ahead.map((hour) => Math.round(hour.pop))) : 0;
  const later = days.slice(1).map((day, index) => ({ name: ["내일", "모레"][index], text: rainWindow(day) })).find((item) => item.text);
  return { wet: false, head: "오늘 비 소식 없음", tail: [`최고 비 ${top}%`, later && `${later.name} ${later.text}`].filter(Boolean).join(" · ") };
}
/** " · "로 이은 말은 마디째로만 꺾이게(마지막 줄에 "35mm" 하나만 남지 않게). */
function Parts({ text }: { text: string }) {
  return <>{text.split(" · ").map((part, index) => <span key={index} className="td-part">{index > 0 && " · "}{part}</span>)}</>;
}
/** 칸 안의 "80% · 12mm"(앞의 비·눈은 칸 이름이 대신). */
const rainCell = (hour: ScoredHour) => rainShort(hour.pop, hour.rain, hour.snow).replace(/^(비|눈) /, "");

function Bell({ on }: { on?: boolean }) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" fill="none" /></svg>;
}

export function TodayScreen() {
  const region = useRegion();
  const weather = useWeather(region);
  const todayIso = useToday();
  const clock = useKoreaClock();
  const [rainAlert, setRainAlert] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [body, setBody] = useState<string | null>(null);
  const alertIds = useRaceAlerts();
  const signup = useSignupGoals();
  const phone = usePhone();
  // 회원 처음 오늘(§4-17): 위 띠는 그대로, 왼쪽·오른쪽 아래 칸은 회원 자료(MemberGate 가 넣음).
  const member = useMemberTodaySlots();
  const first = signup !== null || member !== null;

  const view = weather.status === "ready" ? weather.view : null;
  // 날씨를 못 받으면(§4-1·§4-18) 안내는 히어로 칸 한 곳에만: 큰 점수·"—"·같은 문장 되풀이 없음, 받은 적 있으면 "마지막 자료 14:00".
  const failed = weather.status === "error";
  // 동네를 안 골랐으면("전국", §1-3) 히어로 자리에 동네 고르기(§4-1 상태).
  const nation = isNation(region);
  const nowHour = view?.now.hour ?? clock?.hour ?? 12;
  const nowFrac = (nowHour + (clock ? clock.minute / 60 : 0.5)) / 24;
  const rain = view ? rainLine(view.days, nowHour) : null;
  const top3 = view ? rainTop(view.days, nowHour, Boolean(rain?.now)) : null;
  const top = view ? topWindows(view.days, nowHour) : null;
  const best = top?.ranks[0] ?? null;
  const kind = view ? skyKind(view.now) : "wait";

  // 예시 러너의 이번 주: 미리 보기 하나의 시계(lib/preview-clock). 칸 번호는 이야기(12/6, 이야기 속 월요일부터 7칸, 오늘 = 마지막 칸)대로,
  // 날짜·요일 글자는 진짜 오늘에 맞춰 민다(오늘이 12/7 월요일이면 첫 칸은 12/1 화).
  const pc = usePreviewClock();
  const dow = dowOf(PREVIEW_ANCHOR);
  const monday = pc.at(isoPlus(PREVIEW_ANCHOR, -dow));
  const todays = sessionsOf(previewRunner.plan2.thisWeek[dow]).list;
  const main = todays[0];
  const indoor = Boolean(rain?.wet && rain.soon && main.run);
  const session: Session = indoor ? INDOOR : main;

  const bestHour = best ? (top!.tomorrow ? view!.days[1] : view!.days[0]).find((hour) => hour.hour === best.a) ?? view!.now : view?.now ?? null;
  const doing = first ? "20분 걷뛰기" : main.kind === "rest" ? "오늘은 쉬는 날" : session.title;
  // §15-10: 알림 건 대회(이 브라우저 + 미리 보기 자료)가 오늘 접수 마감이면 위 띠에 한 줄.
  const closingToday = [...new Set(alertIds)].map((id) => getRace(id)).filter((race) => race && race.regClose?.slice(0, 10) === todayIso && (!race.date || race.date >= todayIso));
  const answer = !view || !rain
    ? failed || nation ? { em: "오늘은", rest: ` ${doing}` } : { em: "오늘 날씨 보는 중", rest: "" }
    : indoor
      ? { em: rain.head, rest: `. 오늘은 ${INDOOR.title} 어때요` }
      : best
        ? { em: `${top!.tomorrow ? "내일 " : ""}${hourLabel(best.a)}`, rest: first ? "가 제일 좋아요. 첫 달리기 해 볼까요?" : `가 제일 좋아요. ${doing}, ${packHint(bestHour!)}` }
        : { em: "오늘은", rest: ` ${doing}` };

  const fetched = weather.status === "ready" ? new Date(weather.fetchedAt + 9 * 3_600_000) : null;
  const source = `예보 ${WEATHER_PROVIDER.name}${fetched ? ` · ${clockLabel(fetched.getUTCHours(), fetched.getUTCMinutes())} 받음` : ""}`;
  const dateText = `${+todayIso.slice(5, 7)}월 ${+todayIso.slice(8, 10)}일 ${weekday(todayIso)}요일${clock ? ` · ${clockLabel(clock.hour, clock.minute)}` : ""}`;
  const alertHour = best && !top?.tomorrow ? best.a : null;

  return (
    <div className="td">
      {closingToday.map((race) => race && (
        <p key={race.id} className="td-urgent" role="status"><b>오늘 접수 마감</b><A href={`/races/${race.id}/`}>{race.name}</A><span>{race.regClose && race.regClose.length > 10 ? `${race.regClose.slice(11, 16)}까지` : "오늘까지"}</span><A className="td-urgent-go" href={race.registrationUrl ?? race.officialUrl}>공식 사이트</A></p>
      ))}

      {/* T0 비 한 줄(못 받으면 히어로 칸 안내 하나만 두고 이 줄은 뺀다) */}
      {!failed && !nation && (
        <div className="td-rain" data-wet={top3?.wet || undefined} role="status">
          <span className="td-rain-ic"><UtilIcon name="rain" size={20} /></span>
          <span className="td-rain-t">
            <b>{top3 ? <Parts text={top3.head} /> : "비 소식 보는 중"}</b>
            {top3?.tail && <small><Parts text={top3.tail} /></small>}
          </span>
          <span className="td-src">{source}</span>
          <button type="button" className="td-ralert" aria-pressed={rainAlert} onClick={() => { setRainAlert(!rainAlert); if (!rainAlert) toast("미리 보기 · 비 알림은 새 앱에서"); }}>
            <Bell on={rainAlert} />달리기 전 비 알림
          </button>
        </div>
      )}

      {/* T1 머리줄: 답 문장 + 보조 1 + 주 버튼 1 */}
      <header className="td-hd">
        <div>
          <p className="td-dt"><span>{dateText}</span><A className="td-taste" href="/premium/" aria-label={`${PREMIUM_EVENT_CHIP}, 프리미엄 보기`}><i aria-hidden="true" />{PREMIUM_EVENT_CHIP}</A>{!first && <ReadinessChip />}</p>
          <h1><em>{answer.em}</em>{answer.rest}</h1>
        </div>
        <div className="td-acts">
          {alertHour != null && !indoor && <NoticeButton className={buttonClass({ variant: "secondary" })} message="알림은 새 로봄 앱에서"><Bell />{hourLabel(alertHour)} 알림 받기</NoticeButton>}
          {first
            ? <AppLink className={buttonClass({ variant: "primary" })}><IconPhone size={18} />앱에서 첫 달리기</AppLink>
            : <OverlayButton overlay="phone" className={buttonClass({ variant: "primary" })}><IconPhone size={18} />{indoor ? "실내 훈련 보내기" : "휴대폰으로 보내기"}</OverlayButton>}
        </div>
      </header>

      {/* T2 히어로: 그린 하늘 + 게이지 + 24시간 띠 */}
      <section className="td-hero sky" data-sky={kind} aria-label={view ? `지금 러닝 점수 ${view.now.score}점 ${view.now.level.word}` : "지금 러닝 점수"}>
        <SkyScene kind={kind === "wait" ? "day" : kind} seed={seedOf(region.key)} tower={!nation && region.sido === "서울"} />
        <div className="td-hero-l">
          <div className="td-hero-top">
            <span className="sky-chip"><i style={{ background: view ? (kind === "rain" ? "#8fb3ff" : GRADE[view.now.level.key].c) : "#c3cbd6" }} />{view ? <>{clock ? clockLabel(clock.hour, clock.minute) : hourLabel(view.now.hour)}<s />{skyWord(view.now.code)}</> : failed || nation ? region.label : "날씨 보는 중"}</span>
            {view && <span className="sky-chip"><span>체감</span><span className="num">{Math.round(view.now.feel)}°</span><span>기온 {Math.round(view.now.temp)}°</span></span>}
          </div>
          {!failed && !nation && <ScoreGauge score={view?.now.score ?? null} levelKey={view?.now.level.key ?? "rest"} id="td-gauge" />}
          {view && <span className="sky-grade" style={{ background: GRADE[view.now.level.key].bg, color: GRADE[view.now.level.key].fg }}><i style={{ background: GRADE[view.now.level.key].c }} />{view.now.level.word}</span>}
          {view && <span className="sky-air">바람 {windWord(view.now.wind)}{pmWord(view.now.pm25) ? ` · 미세먼지 ${pmWord(view.now.pm25)}` : ""}</span>}
        </div>
        <div className="td-panel">
          {nation ? <RegionPick /> : weather.status === "error" ? (
            <div className="td-fail" role="status"><p><b>{weatherFailText(weather, "날씨를 못 불러왔어요")}</b><span>{weatherLastText(weather) ?? "예보 받으면 점수"}</span></p>{!weather.pending && <button type="button" className={buttonClass({ variant: "secondary" })} onClick={weather.retry}>다시 시도</button>}</div>
          ) : view && rain && top ? (
            <>
              <p className="td-vd">{verdict(view.now, rain, best, top.tomorrow, nowHour)}</p>
              <div className="td-bh"><b>{top.tomorrow ? "내일 달리기 좋은 시간" : "오늘 달리기 좋은 시간"}</b><span>{source}</span></div>
              <ScoreBand narrow={phone} day={top.tomorrow ? view.days[1] : view.days[0]} now={top.tomorrow ? null : nowFrac} best={best} label={bandLabel(best, `${top3?.wet ? top3.head : "오늘 비 소식 없음"}. 시간마다 비 확률과 양`)} />
              <div className="td-pfoot">
                <RainLegend />
                <div className="td-rk3">
                  {top.ranks.map((run, index) => (
                    <button key={run.a} type="button" aria-pressed={pick === run.a} onClick={() => setPick(pick === run.a ? null : run.a)} aria-label={`${index + 1}등 ${rangeLabel(run.a, run.b)} ${run.avg}점, 옷차림과 날씨를 이 시간으로`}>
                      <span className="no" data-i={index}>{index + 1}등</span><b>{rangeLabel(run.a, run.b)}</b><span className="num" style={{ color: GRADE[run.key].fg }}>{run.avg}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="td-wait" aria-hidden="true"><i /><i /><i /></div>
          )}
        </div>
      </section>

      <div className="td-cols">
        <div className="td-col">
          {member ? member.left : first ? (
            <>
              <FirstRun todayIso={todayIso} best={best && !top?.tomorrow ? best : null} />
              <PlanPicks goals={signup} />
              <FirstBadge />
            </>
          ) : (
            <>
              <Workout session={session} indoor={indoor} original={main} extra={todays.slice(1)} best={best && !top?.tomorrow ? best : null} body={body} setBody={setBody} />
              <WeekPlan monday={monday} dow={dow} />
              <WeekSummary monday={monday} dow={dow} />
            </>
          )}
        </div>
        <div className="td-col">
          <Outfit view={view} best={best && !top?.tomorrow ? best : null} pick={pick} note={nation ? "동네 고르면 옷차림" : failed ? "예보 받으면 옷차림" : null} />
          <WeatherDetail days={view?.days ?? null} nowHour={nowHour} focus={pick ?? best?.a ?? nowHour} source={source} todayIso={todayIso} note={nation ? "동네 고르면 시간별 날씨" : failed ? "예보 받으면 시간별 날씨" : null} />
          {!first && <Upcoming />}
          {member ? member.right : <PhoneCard />}
        </div>
        <NearCourses region={region} />
        <nav className="td-links" aria-label="바로가기">
          <A href="/log/">기록 분석 보기<IconChevronRight size={16} /></A>
          <A href="/races/">대회 달력 보기<IconChevronRight size={16} /></A>
        </nav>
      </div>
    </div>
  );
}

function verdict(now: ScoredHour, rain: { wet: boolean; head: string }, best: Run | null, tomorrow: boolean, nowHour: number) {
  if (rain.wet) return <><em>{rain.head}</em>, 실내가 좋아요</>;
  if (!best) return <><em>{now.level.word}</em> · {now.score}점</>;
  if (tomorrow) return <><em>오늘은 쉬어요</em> · 내일 {hourLabel(best.a)} {best.avg}점</>;
  if (best.a <= nowHour) return <><em>지금이 제일 좋아요</em> · {best.avg}점</>;
  const word = now.score >= 70 ? "지금도 달리기 좋아요" : now.score >= 50 ? "지금은 보통이에요" : "지금은 별로예요";
  return <><em>{word}</em> · {n12(best.a)}시엔 {best.avg}점</>;
}

// ── L1 오늘 훈련 ──
function Workout({ session, indoor, original, extra, best, body, setBody }: { session: Session; indoor: boolean; original: Session; extra: Session[]; best: Run | null; body: string | null; setBody: (value: string | null) => void }) {
  const rest = session.kind === "rest";
  const total = session.segs.reduce((sum, seg) => sum + seg.min, 0) || 1;
  const pc = usePreviewClock();
  return (
    <section className="td-work" data-indoor={indoor || undefined} aria-labelledby="td-work-title">
      <div className="td-work-chips">
        <span className="on">오늘 · {shortDayLabel(pc.today)}</span>
        <span>{previewRunner.plan.name} · {previewRunner.plan.week}주차</span>
        {indoor ? <span className="wet"><UtilIcon name="rain" size={14} />비 · 실내로 바꿈</span> : best && best.avg >= 70 && <span className="best">{rangeLabel(best.a, best.b)} <b className="num">{best.avg}</b>점</span>}
      </div>
      <h2 id="td-work-title" className="td-work-t">{session.title}</h2>
      {session.pace ? (
        <p className="td-work-p"><span>{session.feel}</span><b className="num">{session.pace}</b><span>/km</span>{session.km && <span>· 약 {session.km.toFixed(1)}km</span>}</p>
      ) : !rest && <p className="td-work-p"><span>{previewRunner.strengthProgram.name} · {previewRunner.strengthProgram.week}주차</span></p>}
      {session.segs.length > 0 && (
        <div className="td-segs" aria-hidden="true">
          <div className="bar">{session.segs.map((seg) => <i key={seg.label} data-tone={seg.tone} style={{ flex: seg.min / total }} />)}</div>
          <div className="lb">{session.segs.map((seg) => <span key={seg.label} data-tone={seg.tone}>{seg.label}</span>)}</div>
        </div>
      )}
      {!indoor && <ReadinessLine session={session} />}
      <p className="td-coach"><span className="av" aria-hidden="true">봄</span><span><small>코치의 한마디 · 봄</small>{session.coach}</span></p>
      {indoor && (
        <div className="td-moved"><span>원래 훈련 <b>{original.title}</b></span><NoticeButton className={buttonClass({ variant: "light", size: "sm" })} message={PREVIEW_NOTE}>내일로 옮기기</NoticeButton></div>
      )}
      {!rest && (
        <div className="td-body" role="group" aria-label="오늘 몸 어때요?">
          <span>오늘 몸 어때요?</span>
          {["가뿐", "보통", "무거움"].map((word) => <button key={word} type="button" aria-pressed={body === word} onClick={() => setBody(body === word ? null : word)}>{word}</button>)}
        </div>
      )}
      <div className="td-work-foot">
        <p className="td-tail"><b>헬스·식단</b>{extra.length ? `${extra.map((item) => item.title).join(" · ")} · ` : ""}{session.tail}</p>
        <A className="td-more" href="/train/">훈련 자세히<IconChevronRight size={15} /></A>
      </div>
      <AppLink className={buttonClass({ variant: "primary", size: "lg", block: true, className: "td-start" })}>{indoor ? "앱에서 실내 훈련 시작" : "앱에서 시작"}</AppLink>
    </section>
  );
}

// ── L2 이번 주·다음 주 플랜 + 내 대회 ──
function WeekPlan({ monday, dow }: { monday: string; dow: number }) {
  const race = getRace(previewRunner.myRace.raceId);
  const mine = previewRunner.myRace;
  // 대회 날짜는 진짜 날짜라 D-day 는 진짜 오늘에서 센다(12/6 D-91, 12/7 D-90 …, 지나면 끝남).
  const left = previewRaceLeft(usePreviewClock());
  const names = weekNames(monday);
  const weeks = [
    { label: "이번 주", sub: `${previewRunner.plan.week}주차`, codes: previewRunner.plan2.thisWeek, start: monday },
    { label: "다음 주", sub: `${previewRunner.plan.week + 1}주차\n가볍게`, codes: previewRunner.plan2.nextWeek, start: isoPlus(monday, 7) },
  ];
  return (
    <section className="ui-card td-plan" aria-labelledby="td-plan-title">
      <div className="td-plan-hd">
        <h2 id="td-plan-title" className="ui-card-title">{previewRunner.plan.name}</h2>
        <Chip>{previewRunner.plan.weeks}주 중 {previewRunner.plan.week}주차</Chip>
        <Chip tone="green">{PREVIEW_WEEK_RUNS}</Chip>
        <span className="td-plan-km"><b className="num">{PREVIEW_WEEK.kmDone.toFixed(1)}</b> / {PREVIEW_WEEK.kmPlanned}km</span>
      </div>
      <div className="td-plan-prog" aria-hidden="true"><i style={{ width: `${(previewRunner.plan.week / previewRunner.plan.weeks) * 100}%` }} /></div>
      <div className="td-cal" role="table" aria-label="이번 주와 다음 주 플랜">
        <div className="td-cal-row td-cal-head" role="row">
          <span role="columnheader"><span className="sr-only">주</span></span>
          {names.map((name, index) => <span key={name} role="columnheader" data-today={index === dow || undefined}>{name} <b>{+isoPlus(monday, index).slice(8, 10)}</b></span>)}
        </div>
        {weeks.map((week, wi) => (
          <div key={week.label} className="td-cal-row" role="row" data-next={wi === 1 || undefined}>
            <span className="td-cal-wk" role="rowheader"><b>{week.label}</b>{week.sub.split("\n").map((line) => <small key={line}>{line}</small>)}<small>{md(week.start)}~{md(isoPlus(week.start, 6))}</small></span>
            {week.codes.map((code, index) => {
              const { adjust, list } = sessionsOf(code);
              const state = wi === 0 ? (index < dow ? "done" : index === dow ? "today" : "plan") : "plan";
              const rest = list[0].kind === "rest";
              return (
                <span key={index} role="cell" className="td-cell" data-state={state} data-rest={rest || undefined}>
                  {rest ? <span className="td-rest">{list[0].short}</span> : list.map((item) => (
                    <span key={item.kind} className="td-ss" data-gym={!item.run || undefined}>
                      <b>{item.short.split("\n")[0]}</b><small>{item.short.split("\n")[1]}</small>
                      {state === "done" && <i className="td-ok" role="img" aria-label="완료"><IconCheck size={11} strokeWidth={3} /></i>}
                    </span>
                  ))}
                  {state === "today" && <em className="td-now">오늘</em>}
                  {adjust && <em className="td-adj" title="조정 제안">조정<span className="sr-only"> 제안</span></em>}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      {race && (
        <A className="td-myrace" href={`/races/${race.id}/`}>
          <DistanceChip label={mine.distance} group="half" />
          <span className="nm"><small>내 대회 · {race.sido} {race.venue ?? mine.venue}</small><b>{race.name.replace(/^제\d+회\s*/, "").replace(/\s*대회$/, "")} {mine.distance} · {+mine.date.slice(5, 7)}월 {+mine.date.slice(8, 10)}일 {weekday(mine.date)}</b></span>
          <span className="gl"><small>목표</small><b className="num">{mine.goal}</b></span>
          <span className="gl gl-pred"><small>지금 예상</small><LockedValue>{mine.forecast}</LockedValue></span>
          <span className="dd num">{left > 0 ? `D-${left}` : left === 0 ? "D-DAY" : "끝남"}</span>
        </A>
      )}
      <div className="td-plan-foot">
        <span className="td-leg"><i data-k="run" />달리기<i data-k="gym" />헬스<IconCheck size={13} strokeWidth={3} />완료</span>
        <A className="td-more" href="/plan/">플랜 전체<IconChevronRight size={15} /></A>
      </div>
    </section>
  );
}

// ── L3 이번 주 요약 ──
function WeekSummary({ monday, dow }: { monday: string; dow: number }) {
  const names = weekNames(monday);
  const per = previewRunner.plan2.thisWeek.map((code) => sessionsOf(code).list.filter((item) => item.run));
  const km = per.map((list) => list.reduce((sum, item) => sum + (item.km ?? 0), 0));
  const doneRuns = PREVIEW_WEEK.runsDone;
  const doneKm = PREVIEW_WEEK.kmDone;
  const doneMin = PREVIEW_WEEK.minutesDone;
  const max = Math.max(...km, 1);
  const streak = previewRunner.streakWeeks;
  return (
    <section className="ui-card td-sum" aria-labelledby="td-sum-title">
      <div className="td-sum-hd">
        <span className="td-flame" aria-hidden="true">{streak}</span>
        <div><h2 id="td-sum-title" className="ui-card-title">{streak}주 연속 주 3회</h2><p className="ui-meta">{doneRuns >= 3 ? `이번 주 3회 채웠어요 · ${streak + 1}주째` : `이번 주 ${doneRuns}/3 · 3회 채우면 ${streak + 1}주째`}</p></div>
      </div>
      <div className="td-streak" aria-hidden="true">{Array.from({ length: streak + 1 }, (_, index) => <i key={index} data-on={index < streak || undefined} />)}</div>
      <p className="td-shield"><span>쉬는 날 보호권 1장</span><span className="ui-meta">매달 2장 <PremiumChip /></span></p>
      <dl className="td-stats">
        <div><dt>이번 주 횟수</dt><dd><b className="num">{doneRuns}</b>번</dd></div>
        <div><dt>거리</dt><dd><b className="num">{doneKm.toFixed(1)}</b>km</dd></div>
        <div><dt>시간</dt><dd><b className="num">{Math.floor(doneMin / 60)}:{String(doneMin % 60).padStart(2, "0")}</b></dd></div>
      </dl>
      <div className="td-bars" role="img" aria-label={`이번 주 요일별 거리. 지금까지 ${doneKm.toFixed(1)}km`}>
        {km.map((value, index) => (
          <span key={names[index]} data-state={index < dow ? "done" : index === dow ? "today" : "plan"}>
            <i style={{ height: `${value ? Math.max(10, (value / max) * 100) : 4}%` }} data-zero={!value || undefined} />
            <small>{names[index]}</small>
          </span>
        ))}
      </div>
    </section>
  );
}

// ── R1 옷차림(§18 v24): 고른 시각의 체감·비·밤으로 그림 한 장 + 번호 점 = 옷 이름, 챙길 것, 한마디 ──
const WHO_KEY = "robom.outfit.who";
// 여/남 그림 고른 것: 이 브라우저에 기억(저장소를 못 쓰면 이번 방문 동안만).
let whoMemory: Who | null = null;
const whoListeners = new Set<() => void>();
function whoSubscribe(listener: () => void) { whoListeners.add(listener); return () => { whoListeners.delete(listener); }; }
function whoWrite(next: Who) {
  whoMemory = next;
  try { localStorage.setItem(WHO_KEY, next); } catch { /* 기억 못 해도 괜찮음 */ }
  whoListeners.forEach((listener) => listener());
}
function whoRead(): Who {
  if (whoMemory) return whoMemory;
  try { const saved = localStorage.getItem(WHO_KEY); if (saved === "w" || saved === "m") return saved; } catch { /* 저장소를 못 쓰면 기본 그림 */ }
  return "w";
}
function Outfit({ view, best, pick, note }: { view: { now: ScoredHour; days: ScoredHour[][] } | null; best: Run | null; pick: number | null; note: string | null }) {
  const [sense, setSense] = useState<Sense>("fit");
  const [at, setAt] = useState<number | null>(null);
  const who = useSyncExternalStore(whoSubscribe, whoRead, () => "w" as Who);
  const choose = whoWrite;
  const today = view?.days[0] ?? [];
  const times = view ? [view.now.hour, ...(best && best.a > view.now.hour ? [best.a] : []), ...(best ? [Math.min(23, best.b + 1)] : [Math.min(23, view.now.hour + 3)])].filter((hour, index, list) => list.indexOf(hour) === index && today.some((item) => item.hour === hour)).slice(0, 3) : [];
  const chosen = at ?? pick ?? times[1] ?? times[0];
  const hour = today.find((item) => item.hour === chosen) ?? view?.now ?? null;
  const fit = hour ? outfitFor(hour, sense, who) : null;
  return (
    <section className="ui-card td-wear" aria-labelledby="td-wear-title">
      <div className="td-r-hd"><h2 id="td-wear-title" className="ui-card-title">옷차림</h2>{hour && <span className="ui-meta">체감 {Math.round(hour.feel)}° · {fit!.level.range}</span>}</div>
      {view && fit ? (
        <>
          <div className="td-seg" role="group" aria-label="언제 입을 옷">
            {times.map((time) => {
              const item = today.find((h) => h.hour === time)!;
              return <button key={time} type="button" aria-pressed={time === chosen} onClick={() => setAt(time)}><b>{time === view.now.hour ? "지금" : hourLabel(time)}</b><small>체감 {Math.round(item.feel)}°</small></button>;
            })}
          </div>
          <div className="td-fit">
            <figure className="td-fit-pic">
              <img src={fit.pic.src} width={fit.pic.size[0]} height={fit.pic.size[1]} alt={`${who === "w" ? "여자" : "남자"} 러너 옷차림: ${fit.items.join(", ")}`} loading="lazy" decoding="async" />
              {fit.pic.dots.map((dot) => <i key={dot.item} aria-hidden="true" style={{ left: `${dot.at[0] * 100}%`, top: `${dot.at[1] * 100}%` }}>{fit.items.indexOf(dot.item) + 1}</i>)}
              {fit.label && <figcaption>{fit.label}</figcaption>}
            </figure>
            <div className="td-fit-side">
              <ol className="td-fit-list">
                {fit.items.map((item, index) => <li key={item}><i aria-hidden="true">{index + 1}</i><b>{item}</b></li>)}
              </ol>
              <div className="td-who" role="group" aria-label="그림 속 러너">
                {(["w", "m"] as const).map((key) => <button key={key} type="button" aria-pressed={who === key} onClick={() => choose(key)}>{key === "w" ? "여" : "남"}</button>)}
              </div>
            </div>
          </div>
          <div className="td-sense" role="group" aria-label="옷 두께">
            {SENSES.map((item) => <button key={item.key} type="button" aria-pressed={sense === item.key} onClick={() => setSense(item.key)}>{item.label}</button>)}
          </div>
          {fit.groups.length > 0 && (
            <div className="td-carry">
              <h3>챙길 것</h3>
              {fit.groups.map((group) => (
                <div key={group.id} className="td-carry-row" data-kind={group.id}>
                  <span>{group.label}</span>
                  <ul>{group.items.map((item) => <li key={item}>{item}</li>)}</ul>
                </div>
              ))}
            </div>
          )}
          {fit.tips.length > 0 && <ul className="td-tips">{fit.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>}
          <p className="td-fit-more"><A href="/guide/what-to-wear/">기온별 옷차림 모두 보기</A></p>
        </>
      ) : note ? <p className="td-skel">{note}</p> : <div className="td-skel" aria-hidden="true" />}
    </section>
  );
}

// ── R2 날씨 자세히 ──
function WeatherDetail({ days, nowHour, focus, source, todayIso, note }: { days: ScoredHour[][] | null; nowHour: number; focus: number; source: string; todayIso: string; note: string | null }) {
  const [dayIndex, setDayIndex] = useState(0);
  const [hourPick, setHourPick] = useState<number | null>(null);
  const day = days?.[dayIndex] ?? [];
  const selected = hourPick ?? (dayIndex === 0 ? focus : 9);
  const hour = day.find((item) => item.hour === selected) ?? day[0];
  const names = ["오늘", "내일", "모레"];
  const dayWindow = rainWindow(day);
  const wet = Boolean(dayWindow);
  const dayRain = dayWindow ?? `비 소식 없음 · 최고 ${day.length ? Math.max(...day.map((item) => Math.round(item.pop))) : 0}%`;
  const move = (step: number) => setHourPick(Math.min(23, Math.max(0, selected + step)));
  return (
    <section className="ui-card td-wx" aria-labelledby="td-wx-title">
      <div className="td-r-hd"><h2 id="td-wx-title" className="ui-card-title">날씨 자세히</h2></div>
      {days && hour ? (
        <>
          <div className="ui-seg td-days" role="group" aria-label="날">
            {days.map((_, index) => <button key={index} type="button" aria-pressed={index === dayIndex} onClick={() => { setDayIndex(index); setHourPick(null); }}>{names[index]} <small>{md(isoPlus(todayIso, index))}</small></button>)}
          </div>
          <div className="td-wx-sum">
            <button type="button" className="td-step" aria-label="이전 시간" onClick={() => move(-1)} disabled={selected <= 0}><IconChevronLeft size={18} /></button>
            <p><b>{names[dayIndex]} {hourLabel(hour.hour)}</b><small><Parts text={`체감 ${Math.round(hour.feel)}° · ${rainShort(hour.pop, hour.rain, hour.snow)}`} /></small></p>
            <span className="td-wx-score"><b className="num" style={{ color: GRADE[hour.level.key].fg }}>{hour.score}</b><Chip>{hour.level.word}</Chip></span>
            <button type="button" className="td-step" aria-label="다음 시간" onClick={() => move(1)} disabled={selected >= 23}><IconChevronRight size={18} /></button>
          </div>
          <div className="td-hch" role="img" aria-label={`${names[dayIndex]} 시간별 러닝 점수와 비. ${dayRain}`}>
            {day.map((item) => (
              <span key={item.time} className="td-hcol" data-sel={item.hour === hour.hour || undefined} data-past={(dayIndex === 0 && item.hour < nowHour) || undefined}>
                <span className="up"><i style={{ height: `${Math.max(6, item.score * 0.72)}px`, background: GRADE[item.level.key].c }} /></span>
                <span className="ax" />
                <span className="dn"><i style={{ height: `${[0, 6, 12, 19, 26][rainStep(item.rain)] || (item.pop >= 20 ? 3 : 0)}px` }} data-dash={(!rainStep(item.rain) && item.pop >= 20) || undefined} /></span>
              </span>
            ))}
          </div>
          <p className="td-hx" aria-hidden="true"><span>자정</span><span>오전 6시</span><span>정오</span><span>오후 6시</span><span>자정</span></p>
          <p className="td-wxrain" data-wet={wet || undefined}><Parts text={dayRain} /></p>
          <dl className="td-fx4">
            <div><dt>체감</dt><dd>{Math.round(hour.feel)}° <small>기온 {Math.round(hour.temp)}°</small></dd></div>
            <div data-wet={hour.pop >= 20 || hour.rain > 0 || undefined}><dt>{(hour.snow ?? 0) > 0 ? "눈" : "비"}</dt><dd>{rainCell(hour)}{rainIntensity(hour.rain) && <small>{rainIntensity(hour.rain)}</small>}</dd></div>
            <div><dt>바람</dt><dd>{windWord(hour.wind)} <small>{hour.wind.toFixed(1)}m/s</small></dd></div>
            <div><dt>초미세먼지</dt><dd>{pmWord(hour.pm25) ?? "자료 없음"}</dd></div>
          </dl>
          <p className="td-asof">{source}</p>
        </>
      ) : note ? <p className="td-skel">{note}</p> : <div className="td-skel" aria-hidden="true" />}
    </section>
  );
}

// ── R3 곧 받을 것 ──
function Upcoming() {
  const p = previewRunner;
  const pc = usePreviewClock();
  // 올해·시즌 거리는 진짜 달력(올해 1월 1일부터, 겨울 시즌 12/1~2/28)에 민 이야기 기록을 더한 값(lib/preview-story).
  const year = previewYear(pc);
  const season = previewSeason(pc);
  const rows = [
    { key: "year", badge: <span className="td-badge">{year.goalKm.toLocaleString("ko-KR")}</span>, title: `올해 ${year.goalKm.toLocaleString("ko-KR")}km`, left: year.reached ? "" : `${Math.round(year.left)}`, unit: year.reached ? "달성" : "km 남음", now: Math.min(year.km, year.goalKm), goal: year.goalKm, foot: `${Math.round(year.km).toLocaleString("ko-KR")} / ${year.goalKm.toLocaleString("ko-KR")}km` },
    { key: "level", badge: <span className="td-badge lv">Lv.{p.level + 1}</span>, title: "다음 레벨", left: `${p.xp.next - p.xp.now}`, unit: "XP 남음", now: p.xp.now, goal: p.xp.next, foot: `${p.xp.now.toLocaleString("ko-KR")} / ${p.xp.next.toLocaleString("ko-KR")} XP` },
    { key: "season", badge: <span className="td-badge ss">{season.name}</span>, title: `${season.name} 시즌 ${season.goalKm}km`, left: season.reached ? "" : season.left.toFixed(1), unit: season.reached ? "달성" : season.ended ? "km 남기고 끝남" : "km 남음", now: Math.min(season.km, season.goalKm), goal: season.goalKm, foot: `${season.km.toFixed(1)} / ${season.goalKm}km` },
  ];
  return (
    <section className="ui-card td-next" aria-labelledby="td-next-title">
      <div className="td-r-hd"><h2 id="td-next-title" className="ui-card-title">곧 받을 것</h2><A className="td-more" href="/me/">배지 모음<IconChevronRight size={15} /></A></div>
      <ul>
        {rows.map((row) => (
          <li key={row.key} data-k={row.key}>
            {row.badge}
            <div>
              <p><b>{row.title}</b><span><b className="num">{row.left}</b>{row.unit}</span></p>
              <span className="td-pbar"><i style={{ width: `${(row.now / row.goal) * 100}%` }} /></span>
              <small>{row.foot}</small>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ── R4 휴대폰에서 달리기(작게, 폰에서는 숨김) ──
function PhoneCard() {
  return (
    <section className="ui-card td-phone" aria-labelledby="td-phone-title">
      <img src={INSTALL_QR_SRC} alt="" width={64} height={64} />
      <div>
        <h2 id="td-phone-title">휴대폰에서 달리기</h2>
        <p>타이머·목소리 코치</p>
        <ul><li><i />{previewRunner.phone} 연결됨</li><li><i />갤럭시 워치 연결됨</li></ul>
      </div>
      <OverlayButton overlay="phone" className={buttonClass({ variant: "secondary", size: "sm" })}>QR 크게</OverlayButton>
    </section>
  );
}

// ── 가까운 달리기 코스(진짜 장소 자료, 네이버 지도 · 열쇠가 없으면 그린 지도) ──
function NearCourses({ region }: { region: Region }) {
  const near = [...PLACES].map((place) => ({ place, km: distanceKm(region, place) })).sort((a, b) => a.km - b.km).slice(0, 3);
  const [pickId, setPickId] = useState<string | null>(null);
  const chosen = near.find((item) => item.place.id === pickId)?.place.id ?? near[0]?.place.id ?? null;
  return (
    <section className="ui-card td-near" aria-labelledby="td-near-title">
      <div className="td-r-hd"><h2 id="td-near-title" className="ui-card-title">가까운 달리기 코스</h2><span className="ui-meta">{isNation(region) ? "동네 고르면 가까운 순" : `${region.label}에서 가까운 순`}</span></div>
      <div className="td-near-in">
        <div className="td-near-map" data-fitcheck-skip>
          <WebMap pins={near.map(({ place }) => ({ id: place.id, lat: place.lat, lng: place.lng, label: place.name }))} selectedId={chosen} onSelect={setPickId} fit="pins" sido={region.sido} label={`${region.label} 근처 달리기 장소 ${near.length}곳 지도`} />
        </div>
        <ul className="td-near-list">
          {near.map(({ place, km }) => {
            const slug = sidoByName(place.sido)?.slug;
            return (
              <li key={place.id} data-on={place.id === chosen || undefined}>
                <button type="button" aria-pressed={place.id === chosen} onClick={() => setPickId(place.id)}><b>{place.name}</b><small>{place.kind}{place.course ? ` · ${place.course}` : ""} · {isNation(region) ? place.sido : km < 1 ? "1km 안" : `${km.toFixed(km < 10 ? 1 : 0)}km`}</small></button>
                <span className="td-near-go">
                  <A href={naverMapUrl(place)}>길찾기</A>
                  {slug && <A href={`/places/${slug}/#${place.id}`}>장소 보기</A>}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

// ── 처음 오늘(가입 뒤 기록·플랜 없음, LAYOUT_MAP §1 상태) ──
function FirstRun({ todayIso, best }: { todayIso: string; best: Run | null }) {
  return (
    <section className="td-work" aria-labelledby="td-first-title">
      <div className="td-work-chips">
        <span className="on">오늘 · {+todayIso.slice(5, 7)}월 {+todayIso.slice(8, 10)}일 {weekday(todayIso)}</span>
        <span>첫 달리기</span>
        {best && best.avg >= 70 && <span className="best">{rangeLabel(best.a, best.b)} <b className="num">{best.avg}</b>점</span>}
      </div>
      <h2 id="td-first-title" className="td-work-t">20분 걷뛰기</h2>
      <p className="td-work-p"><span>1분 뛰고 2분 걷기</span><b className="num">× 3</b><span>· 말할 수 있는 속도</span></p>
      <div className="td-segs" aria-hidden="true">
        <div className="bar"><i data-tone="warm" style={{ flex: 5 }} /><i data-tone="main" style={{ flex: 9 }} /><i data-tone="cool" style={{ flex: 6 }} /></div>
        <div className="lb"><span data-tone="warm">걷기 5분</span><span data-tone="main">걷뛰기 9분</span><span data-tone="cool">걷기 6분</span></div>
      </div>
      <p className="td-coach"><span className="av" aria-hidden="true">봄</span><span><small>코치의 한마디 · 봄</small>숨이 차면 걷기 · 끝까지 가는 게 목표</span></p>
      <AppLink className={buttonClass({ variant: "primary", size: "lg", block: true, className: "td-start" })}>앱에서 첫 달리기</AppLink>
    </section>
  );
}

function PlanPicks({ goals }: { goals: string[] | null }) {
  const picks = firstPlanPicks(goals ?? []);
  return (
    <section className="ui-card td-picks" aria-labelledby="td-picks-title">
      <div className="td-r-hd"><h2 id="td-picks-title" className="ui-card-title">플랜 고르기</h2><span className="ui-meta">{goals && goals.length ? "가입 때 고른 목표 순" : "처음 추천"}</span></div>
      <ul>
        {picks.map((pick) => (
          <li key={pick.key}>
            <A href="/plan/"><b>{pick.title}</b><small>{pick.sub}</small>{pick.tag && <Chip tone="coral">{pick.tag}</Chip>}<IconChevronRight size={16} /></A>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FirstBadge() {
  return (
    <section className="ui-card td-firstbadge" aria-labelledby="td-badge-title">
      <span className="td-badge">1km</span>
      <div><h2 id="td-badge-title" className="ui-card-title">첫 달리기 배지</h2><p className="ui-meta">1km부터</p></div>
    </section>
  );
}
