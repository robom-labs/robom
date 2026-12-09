"use client";
// 오늘 화면(§57 · Claude Design 시안 "로봄 오늘 화면 새 시안"). 머리줄 답 한 문장 → 점수 카드(지금 비 mm 먼저) →
// 옷차림이 주인공(큰 그림 · 비·밤·추위 나눠 보기 · 챙길 것 체크) + 오른쪽 오늘 훈련·이번 주·배지 → 날씨 자세히 보기(전체 폭) → 가까운 코스.
// 날씨·점수·옷차림은 고른 동네의 진짜 예보, 훈련·요약·배지는 예시 러너 피리(미리 보기)다. 비가 오거나 2시간 안에 오면 실내 훈련으로 바뀐다.
/* eslint-disable @next/next/no-img-element -- 옷차림 그림은 빌드 때 만든 고정 크기 webp 라 이미지 런타임이 필요 없다. */
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { IconChevronLeft, IconChevronRight, IconPhone } from "@/components/icons";
import { UtilIcon } from "@/components/nav-icons";
import { WebMap } from "@/components/WebMap";
import { AppLink, NoticeButton, OverlayButton } from "@/components/shell";
import { bandLabel, RainLegend, ScoreBand, ScoreGauge, SkyScene, rainLevel, rainStep } from "@/components/sky/Sky";
import { A, Chip, PremiumChip, buttonClass, toast } from "@/components/ui";
import { INDOOR, previewRunner, sessionsOf, type Session } from "@/data/preview-runner";
import { ReadinessLine } from "@/components/insights/Today";
import { PLACES, naverMapUrl } from "@/data/places";
import { getRace } from "@/data/races";
import { distanceKm, isNation, sidoByName, type Region } from "@/data/regions";
import { RegionPick } from "@/components/region/RegionPick";
import { weekday } from "@/lib/dates";
import { PREVIEW_ANCHOR, dowOf, shortDayLabel } from "@/lib/preview-clock";
import { PREVIEW_WEEK, previewSeason, previewYear } from "@/lib/preview-story";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { useRegion } from "@/lib/region-store";
import type { ScoredHour } from "@/lib/score";
import {
  GRADE, SENSES, clockLabel, hourLabel, n12, packHint, pmWord, rainLine, rangeLabel, seedOf, skyKind, skyWord, topWindows, windWord,
  type Run, type Sense,
} from "@/lib/today-model";
import { useRaceAlerts } from "@/lib/race-prefs";
import { OUTFIT_ALWAYS, OUTFIT_CONDITIONS, outfitFor, type Who } from "@/lib/outfit";
import { useKoreaClock, useToday } from "@/lib/use-today";
import { useSignupGoals } from "./first-visit";
import { useCarry } from "./carry-store";
import { useMemberTodaySlots } from "@/components/auth/member-today-slots";
import { useWeather, weatherFailText, weatherLastText } from "@/lib/use-weather";
import { rainIntensity, rainShort, rainWindow } from "@/lib/weather/rain-text";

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

/** " · "로 이은 말은 마디째로만 꺾이게(마지막 줄에 "35mm" 하나만 남지 않게). */
function Parts({ text }: { text: string }) {
  return <>{text.split(" · ").map((part, index) => <span key={index} className="td-part">{index > 0 && " · "}{part}</span>)}</>;
}
/** 칸 안의 "80% · 12mm"(앞의 비·눈은 칸 이름이 대신). */
const rainCell = (hour: ScoredHour) => rainShort(hour.pop, hour.rain, hour.snow).replace(/^(비|눈) /, "");
/** 시간당 양: 1 미만은 "1mm 미만"(기상청 표기). */
const mmText = (mm: number) => (mm < 1 ? "1mm 미만" : `${Math.round(mm)}mm`);
/** 괄호 속 덧말은 작게: "바셀린(젖으면 …)" → ["바셀린", "젖으면 …"]. */
const splitNote = (text: string) => { const match = text.match(/^(.*?)\s*\((.*)\)\s*$/); return match ? [match[1], match[2]] as const : [text, ""] as const; };

function Bell() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></svg>;
}

export function TodayScreen() {
  const region = useRegion();
  const weather = useWeather(region);
  const todayIso = useToday();
  const clock = useKoreaClock();
  const [pick, setPick] = useState<number | null>(null);
  const [body, setBody] = useState<string | null>(null);
  const alertIds = useRaceAlerts();
  const signup = useSignupGoals();
  const phone = usePhone();
  // 회원(§4-17·§57): 위 칸은 그대로, 오른쪽 칸은 회원 자료(플랜이 있으면 오늘 할 일 하나).
  const member = useMemberTodaySlots();
  const first = signup !== null || member !== null;

  const view = weather.status === "ready" ? weather.view : null;
  // 날씨를 못 받으면(§4-1·§4-18) 안내는 점수 카드 한 곳에만.
  const failed = weather.status === "error";
  // 동네를 안 골랐으면("전국", §1-3) 점수 카드 자리에 동네 고르기.
  const nation = isNation(region);
  const nowHour = view?.now.hour ?? clock?.hour ?? 12;
  const nowFrac = (nowHour + (clock ? clock.minute / 60 : 0.5)) / 24;
  const rain = view ? rainLine(view.days, nowHour) : null;
  const top = view ? topWindows(view.days, nowHour) : null;
  const best = top?.ranks[0] ?? null;
  const kind = view ? skyKind(view.now) : "wait";
  const nowMm = view?.now.rain ?? 0;

  // 예시 러너의 이번 주(lib/preview-clock): 칸 번호는 이야기대로, 날짜·요일 글자는 진짜 오늘에 맞춰 민다.
  const pc = usePreviewClock();
  const dow = dowOf(PREVIEW_ANCHOR);
  const monday = pc.at(isoPlus(PREVIEW_ANCHOR, -dow));
  const todays = sessionsOf(previewRunner.plan2.thisWeek[dow]).list;
  const main = todays[0];
  const indoor = Boolean(rain?.wet && rain.soon && main.run);
  const session: Session = indoor ? INDOOR : main;

  const bestHour = best ? (top!.tomorrow ? view!.days[1] : view!.days[0]).find((hour) => hour.hour === best.a) ?? view!.now : view?.now ?? null;
  const doing = first ? "가볍게 20분" : main.kind === "rest" ? "오늘은 쉬는 날" : session.title;
  // §15-10: 알림 건 대회가 오늘 접수 마감이면 위 띠에 한 줄.
  const closingToday = [...new Set(alertIds)].map((id) => getRace(id)).filter((race) => race && race.regClose?.slice(0, 10) === todayIso && (!race.date || race.date >= todayIso));
  const answer = !view || !rain
    ? failed || nation ? { em: "오늘은", rest: ` ${doing}` } : { em: "오늘 날씨 보는 중", rest: "" }
    : rain.wet && rain.soon
      ? { em: rain.now ? "지금 비가 와요." : `${rain.head}.`, rest: first ? " 오늘은 실내에서 몸 풀기 어때요" : ` 오늘은 ${INDOOR.title} 어때요` }
      : best
        ? { em: `${top!.tomorrow ? "내일 " : ""}${hourLabel(best.a)}`, rest: `가 제일 좋아요. ${doing}, ${packHint(bestHour!)}` }
        : { em: "오늘은", rest: ` ${doing}` };

  // 받은 시각·출처 글자는 화면에서 뺐다(§48): 출처는 맨 아래 바닥글 "날씨 자료: 기상청" 한 줄.
  const dateText = `${+todayIso.slice(5, 7)}월 ${+todayIso.slice(8, 10)}일 ${weekday(todayIso)}요일${clock ? ` · ${clockLabel(clock.hour, clock.minute)}` : ""}`;
  const alertHour = best && !top?.tomorrow && !(rain?.wet && rain.soon) ? best.a : null;
  // 오른쪽 칸: 손님 미리 보기 = 예시 러너, 회원 = 회원 자료(없으면 옷차림이 전체 폭).
  const side = member ? member.left : first ? null : (
    <>
      <Workout session={session} indoor={indoor} original={main} extra={todays.slice(1)} best={best && !top?.tomorrow ? best : null} body={body} setBody={setBody} />
      <WeekSummary monday={monday} dow={dow} />
      <Upcoming />
    </>
  );

  return (
    <div className="td">
      {closingToday.map((race) => race && (
        <p key={race.id} className="td-urgent" role="status"><b>오늘 접수 마감</b><A href={`/races/${race.id}/`}>{race.name}</A><span>{race.regClose && race.regClose.length > 10 ? `${race.regClose.slice(11, 16)}까지` : "오늘까지"}</span><A className="td-urgent-go" href={race.registrationUrl ?? race.officialUrl}>공식 사이트</A></p>
      ))}

      {/* 머리줄: 답 한 문장 + 버튼 */}
      <header className="td-hd">
        <div>
          <p className="td-dt"><span>{dateText}</span></p>
          <h1><em>{answer.em}</em>{answer.rest}</h1>
        </div>
        <div className="td-acts">
          {alertHour != null && <NoticeButton className={buttonClass({ variant: "secondary" })} message="알림은 새 로봄 앱에서"><Bell />{hourLabel(alertHour)} 알림 받기</NoticeButton>}
          <OverlayButton overlay="phone" className={buttonClass({ variant: "primary" })}><IconPhone size={18} />{indoor ? "실내 훈련 보내기" : "휴대폰으로 보내기"}</OverlayButton>
        </div>
      </header>

      {/* 점수 카드: 그린 하늘(비 세기마다 다른 빗줄기) + 게이지 + 오른쪽 "지금 비" 먼저 + 24시간 띠 */}
      <section className="td-hero sky" data-sky={kind} data-rain={(kind === "rain" && rainLevel(kind, nowMm)) || undefined} aria-label={view ? `지금 러닝 점수 ${view.now.score}점 ${view.now.level.word}` : "지금 러닝 점수"}>
        <SkyScene kind={kind === "wait" ? "day" : kind} seed={seedOf(region.key)} tower={!nation && region.sido === "서울"} rainMm={nowMm} />
        <div className="td-hero-l">
          <div className="td-hero-top">
            <span className="sky-chip"><i style={{ background: view ? (kind === "rain" ? "#8fb3ff" : GRADE[view.now.level.key].c) : "#c3cbd6" }} />{view ? <>{clock ? clockLabel(clock.hour, clock.minute) : hourLabel(view.now.hour)}<s />{skyWord(view.now.code)}</> : failed || nation ? region.label : "날씨 보는 중"}</span>
            {view && <span className="sky-chip"><span>체감</span><span className="num">{Math.round(view.now.feel)}°</span>{Math.round(view.now.feel) !== Math.round(view.now.temp) && <span>기온 {Math.round(view.now.temp)}°</span>}</span>}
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
              <div className="td-nowrain" data-wet={rain.wet || undefined} role="status">
                <span className="td-nowrain-ic"><UtilIcon name="rain" size={26} /></span>
                <p>
                  <small>{rain.now ? "지금 내리는 비" : "비 소식"}</small>
                  <b>{rain.now ? <>시간당 {mmText(nowMm)}{rainIntensity(Math.max(nowMm, 0.1)) && <> · <em>{rainIntensity(Math.max(nowMm, 0.1))}</em></>}</> : <Parts text={rain.wet ? rain.head : [rain.head, rain.tail].filter(Boolean).join(" · ")} />}</b>
                </p>
              </div>
              <p className="td-vd">{verdict(view.now, rain, best, top.tomorrow, nowHour)}</p>
              <div className="td-bh"><b>{top.tomorrow ? "내일 달리기 좋은 시간" : "오늘 달리기 좋은 시간"}</b></div>
              <ScoreBand narrow={phone} day={top.tomorrow ? view.days[1] : view.days[0]} now={top.tomorrow ? null : nowFrac} best={best} label={bandLabel(best, `${rain.head}. 시간마다 비 확률과 양`)} />
              <div className="td-pfoot">
                <RainLegend />
                <div className="td-rk3">
                  {top.ranks.map((run, index) => (
                    <button key={run.a} type="button" aria-pressed={pick === run.a} onClick={() => setPick(pick === run.a ? null : run.a)} aria-label={`${index + 1}등 ${rangeLabel(run.a, run.b)} 평균 ${run.avg}점, 옷차림과 날씨를 이 시간으로`}>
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

      <div className="td-main" data-solo={side ? undefined : true}>
        <Outfit view={view} best={best && !top?.tomorrow ? best : null} pick={pick} todayIso={todayIso} note={nation ? "동네 고르면 옷차림" : failed ? "예보 받으면 옷차림" : null} />
        {side && <div className="td-side">{side}</div>}
      </div>
      <WeatherDetail days={view?.days ?? null} nowHour={nowHour} focus={pick ?? best?.a ?? nowHour} todayIso={todayIso} note={nation ? "동네 고르면 시간별 날씨" : failed ? "예보 받으면 시간별 날씨" : null} />
      <NearCourses region={region} />
    </div>
  );
}

function verdict(now: ScoredHour, rain: { wet: boolean; now: boolean; soon: boolean; tail: string }, best: Run | null, tomorrow: boolean, nowHour: number) {
  if (rain.wet && rain.soon) return <><em>오늘은 실내가 좋아요</em> · {rain.tail}</>;
  if (!best) return <><em>{now.level.word}</em> · {now.score}점</>;
  if (tomorrow) return <><em>오늘은 쉬어요</em> · 내일 {hourLabel(best.a)} 평균 {best.avg}점</>;
  if (best.a <= nowHour) return <><em>지금이 제일 좋아요</em> · 평균 {best.avg}점</>;
  const word = now.score >= 70 ? "지금도 달리기 좋아요" : now.score >= 50 ? "지금은 보통이에요" : "지금은 별로예요";
  return <><em>{word}</em> · {n12(best.a)}시엔 평균 {best.avg}점</>;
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

// ── 옷차림(§57 주인공): 큰 그림 + 입을 것 · 비·밤·추위마다 나눠 한마디 · 챙길 것 체크(내가 더 적기, 이 브라우저에 기억) ──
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
/** 상황 이름(gear.json conditions id) → 나눠 보여 줄 칸 제목. */
const SIT_NAME: Record<string, string> = {
  rain_heavy: "큰비·천둥일 때", rain: "비 올 때", snow_ice: "눈·빙판일 때", night: "밤에 나가면", cold: "추울 때",
  heat: "아주 더울 때", warm: "더울 때", wind: "바람이 셀 때", dust: "미세먼지가 많을 때", dust_very_bad: "미세먼지가 아주 나쁠 때", uv: "햇빛이 셀 때", humid: "습할 때",
};
type Slot = { key: string; day: 0 | 1; hour: number; name: string };

function Outfit({ view, best, pick, todayIso, note }: { view: { now: ScoredHour; days: ScoredHour[][] } | null; best: Run | null; pick: number | null; todayIso: string; note: string | null }) {
  const [sense, setSense] = useState<Sense>("fit");
  const [at, setAt] = useState<string | null>(null);
  const who = useSyncExternalStore(whoSubscribe, whoRead, () => "w" as Who);
  const hourOf = (slot: Slot) => view?.days[slot.day]?.find((item) => item.hour === slot.hour) ?? null;
  // 언제 입을 옷: 지금 · 좋은 시간 · 밤 9시 · 내일 아침 7시(있는 것만). 위 1·2·3등을 누르면 그 시간도.
  const slots: Slot[] = [];
  if (view) {
    const now = view.now.hour;
    const add = (slot: Slot) => { if (!slots.some((item) => item.key === slot.key) && hourOf(slot)) slots.push(slot); };
    add({ key: `0-${now}`, day: 0, hour: now, name: "지금" });
    if (pick != null && pick !== now) add({ key: `0-${pick}`, day: 0, hour: pick, name: hourLabel(pick) });
    if (best && best.a > now) add({ key: `0-${best.a}`, day: 0, hour: best.a, name: hourLabel(best.a) });
    if (now < 20) add({ key: "0-21", day: 0, hour: 21, name: "밤 9시" });
    add({ key: "1-7", day: 1, hour: 7, name: "내일 아침 7시" });
  }
  const preferred = pick != null ? `0-${pick}` : best && view && best.a > view.now.hour ? `0-${best.a}` : slots[0]?.key;
  const slot = slots.find((item) => item.key === (at ?? preferred)) ?? slots[0] ?? null;
  const hour = slot ? hourOf(slot) : null;
  const fit = hour ? outfitFor(hour, sense, who) : null;
  const sits = fit ? fit.conds.map((id) => OUTFIT_CONDITIONS.find((item) => item.id === id)).filter((item): item is (typeof OUTFIT_CONDITIONS)[number] => Boolean(item && SIT_NAME[item.id])).slice(0, 4) : [];
  const condWords = (item: ScoredHour) => outfitFor(item, sense, who).conds.map((id) => OUTFIT_CONDITIONS.find((cond) => cond.id === id)?.label).filter(Boolean).slice(0, 2).join("·");
  return (
    <section className="ui-card td-wear" aria-labelledby="td-wear-title">
      <div className="td-r-hd"><h2 id="td-wear-title" className="ui-card-title">오늘 옷차림</h2>{hour && fit && <span className="ui-meta">체감 {Math.round(hour.feel)}° · {fit.level.range}</span>}</div>
      {view && fit && hour && slot ? (
        <>
          <div className="td-seg" role="group" aria-label="언제 입을 옷">
            {slots.map((item) => {
              const h = hourOf(item)!;
              const words = condWords(h);
              return <button key={item.key} type="button" aria-pressed={item.key === slot.key} onClick={() => setAt(item.key)}><b>{item.name}</b><small>체감 {Math.round(h.feel)}°{words ? ` · ${words}` : ""}</small></button>;
            })}
          </div>
          <div className="td-fit">
            <figure className="td-fit-pic">
              <img src={fit.pic.src} width={fit.pic.size[0]} height={fit.pic.size[1]} alt={`${who === "w" ? "여자" : "남자"} 러너 옷차림: ${fit.items.join(", ")}`} decoding="async" />
              {fit.pic.dots.map((dot) => <i key={dot.item} aria-hidden="true" style={{ left: `${dot.at[0] * 100}%`, top: `${dot.at[1] * 100}%` }}>{fit.items.indexOf(dot.item) + 1}</i>)}
              {fit.label && <figcaption>{fit.label}</figcaption>}
            </figure>
            <div className="td-fit-side">
              <h3 className="td-h3">입을 것</h3>
              <ol className="td-fit-list">
                {fit.items.map((item, index) => <li key={item}><i aria-hidden="true">{index + 1}</i><b>{item}</b></li>)}
              </ol>
              <div className="td-fit-opts">
                <div className="td-sense" role="group" aria-label="옷 두께">
                  {SENSES.map((item) => <button key={item.key} type="button" aria-pressed={sense === item.key} onClick={() => setSense(item.key)}>{item.label}</button>)}
                </div>
                <div className="td-who" role="group" aria-label="그림 속 러너">
                  {(["w", "m"] as const).map((key) => <button key={key} type="button" aria-pressed={who === key} onClick={() => whoWrite(key)}>{key === "w" ? "여" : "남"}</button>)}
                </div>
              </div>
              {sits.length > 0 && (
                <ul className="td-sits" aria-label="날씨마다 옷 고르는 법">
                  {sits.map((item) => (
                    <li key={item.id} data-kind={item.id}>
                      <b>{SIT_NAME[item.id]}</b>
                      <span>{item.wear.slice(0, 2).map((wear) => splitNote(wear)[0]).join(" · ")}{item.tips[0] ? `. ${item.tips[0]}` : ""}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <Carry todayIso={todayIso} items={[...sits.flatMap((item) => item.carry), ...fit.level.carry, ...OUTFIT_ALWAYS.carry]} />
          <p className="td-fit-more"><A href="/guide/what-to-wear/">기온별 옷차림 모두 보기</A></p>
        </>
      ) : note ? <p className="td-skel">{note}</p> : <div className="td-skel" aria-hidden="true" />}
    </section>
  );
}

/** 챙길 것: 날씨에 맞춘 것 + 내가 더 적은 것. 누르면 챙김(오늘만), 내가 적은 것은 지울 수 있다. */
function Carry({ todayIso, items }: { todayIso: string; items: string[] }) {
  const carry = useCarry(todayIso);
  const [text, setText] = useState("");
  const auto = [...new Set(items.map((item) => splitNote(item)[0]))].slice(0, 8);
  const notes = new Map(items.map((item) => splitNote(item)));
  const list = [...auto.map((name) => ({ name, mine: false })), ...carry.mine.filter((name) => !auto.includes(name)).map((name) => ({ name, mine: true }))];
  const count = list.filter((item) => carry.done.includes(item.name)).length;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (carry.add(text)) setText("");
    else if (text.trim()) toast("이미 있어요");
  };
  return (
    <div className="td-carry">
      <div className="td-carry-hd"><h3>챙길 것</h3><span className="ui-meta" role="status">{count}/{list.length} 챙김</span></div>
      <ul>
        {list.map((item) => (
          <li key={item.name} data-mine={item.mine || undefined}>
            <label>
              <input type="checkbox" checked={carry.done.includes(item.name)} onChange={() => carry.toggle(item.name)} />
              <span><b>{item.name}</b>{item.mine ? <small>내가 적음</small> : notes.get(item.name) ? <small>{notes.get(item.name)}</small> : null}</span>
            </label>
            {item.mine && <button type="button" className="td-carry-x" aria-label={`${item.name} 지우기`} onClick={() => carry.remove(item.name)}>×</button>}
          </li>
        ))}
      </ul>
      <form className="td-carry-add" onSubmit={submit}>
        <label htmlFor="td-carry-in" className="sr-only">챙길 것 더 적기</label>
        <input id="td-carry-in" value={text} maxLength={40} onChange={(event) => setText(event.target.value)} placeholder="챙길 것 더 적기 (예: 이어폰)" autoComplete="off" />
        <button type="submit" className={buttonClass({ variant: "secondary" })}>더하기</button>
      </form>
    </div>
  );
}

// ── 날씨 자세히 보기(전체 폭, §57) ──
function WeatherDetail({ days, nowHour, focus, todayIso, note }: { days: ScoredHour[][] | null; nowHour: number; focus: number; todayIso: string; note: string | null }) {
  const [dayIndex, setDayIndex] = useState(0);
  const [hourPick, setHourPick] = useState<number | null>(null);
  const day = days?.[dayIndex] ?? [];
  const selected = hourPick ?? (dayIndex === 0 ? focus : 9);
  const hour = day.find((item) => item.hour === selected) ?? day[0];
  const names = ["오늘", "내일", "모레"];
  const dayWindow = rainWindow(day);
  const wet = Boolean(dayWindow);
  const dayRain = dayWindow ?? "비 소식 없음";
  const move = (step: number) => setHourPick(Math.min(23, Math.max(0, selected + step)));
  const pm = hour ? pmWord(hour.pm25) : null;
  return (
    <section className="ui-card td-wx" aria-labelledby="td-wx-title">
      <div className="td-r-hd">
        <h2 id="td-wx-title" className="ui-card-title">날씨 자세히 보기</h2>
        {days && (
          <div className="ui-seg td-days" role="group" aria-label="날">
            {days.map((_, index) => <button key={index} type="button" aria-pressed={index === dayIndex} onClick={() => { setDayIndex(index); setHourPick(null); }}>{names[index]} <small>{md(isoPlus(todayIso, index))}</small></button>)}
          </div>
        )}
      </div>
      {days && hour ? (
        <>
          <div className="td-wx-sum">
            <button type="button" className="td-step" aria-label="이전 시간" onClick={() => move(-1)} disabled={selected <= 0}><IconChevronLeft size={20} /></button>
            <p><b>{names[dayIndex]} {hourLabel(hour.hour)}</b><small>{skyWord(hour.code)}</small></p>
            <span className="td-wx-score"><b className="num" style={{ color: GRADE[hour.level.key].fg }}>{hour.score}</b><Chip>{hour.level.word}</Chip></span>
            <button type="button" className="td-step" aria-label="다음 시간" onClick={() => move(1)} disabled={selected >= 23}><IconChevronRight size={20} /></button>
          </div>
          <dl className="td-fx4">
            <div data-wet={hour.pop >= 20 || hour.rain > 0 || undefined}><dt>{(hour.snow ?? 0) > 0 ? "눈" : "비"}</dt><dd>{rainCell(hour)}{rainIntensity(hour.rain) && <small>{rainIntensity(hour.rain)}</small>}</dd></div>
            <div><dt>체감</dt><dd>{Math.round(hour.feel)}° <small>기온 {Math.round(hour.temp)}°</small></dd></div>
            <div><dt>바람</dt><dd>{windWord(hour.wind)} <small>{hour.wind.toFixed(1)}m/s</small></dd></div>
            {pm && <div><dt>초미세먼지</dt><dd>{pm}</dd></div>}
          </dl>
          <div className="td-hch" role="group" aria-label={`${names[dayIndex]} 시간별 러닝 점수와 비. ${dayRain}`}>
            {day.map((item) => (
              <button key={item.time} type="button" className="td-hcol" aria-pressed={item.hour === hour.hour} aria-label={`${hourLabel(item.hour)} ${item.score}점 · ${rainShort(item.pop, item.rain, item.snow)}`} data-past={(dayIndex === 0 && item.hour < nowHour) || undefined} onClick={() => setHourPick(item.hour)}>
                <span className="up"><i style={{ height: `${Math.max(6, item.score)}%`, background: GRADE[item.level.key].c }} /></span>
                <span className="ax" />
                <span className="dn"><i style={{ height: `${[0, 25, 50, 75, 100][rainStep(item.rain)] || (item.pop >= 20 ? 12 : 0)}%` }} data-dash={(!rainStep(item.rain) && item.pop >= 20) || undefined} /></span>
              </button>
            ))}
          </div>
          <p className="td-hx" aria-hidden="true"><span>자정</span><span>오전 6시</span><span>정오</span><span>오후 6시</span><span>자정</span></p>
          <p className="td-wxrain" data-wet={wet || undefined}><Parts text={`${names[dayIndex]} ${dayRain}`} /></p>
          <p className="td-wxleg">위 막대 = 러닝 점수 · 아래 파란 막대 = 비 양. 막대를 누르면 그 시간을 자세히 봐요.</p>
        </>
      ) : note ? <p className="td-skel">{note}</p> : <div className="td-skel" aria-hidden="true" />}
    </section>
  );
}

// ── 배지(곧 받을 것에서 이름 바꿈, §48) ──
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
      <div className="td-r-hd"><h2 id="td-next-title" className="ui-card-title">배지</h2><A className="td-more" href="/me/">모두 보기<IconChevronRight size={15} /></A></div>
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

// ── 가까운 달리기 코스(진짜 장소 자료, 네이버 지도 · 열쇠가 없으면 그린 지도) ──
function NearCourses({ region }: { region: Region }) {
  const near = [...PLACES].map((place) => ({ place, km: distanceKm(region, place) })).sort((a, b) => a.km - b.km).slice(0, 4);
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
      <p className="td-near-more"><A href="/places/">러닝 코스 더 보기<IconChevronRight size={15} /></A></p>
    </section>
  );
}
