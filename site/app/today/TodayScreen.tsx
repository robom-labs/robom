"use client";
// 오늘 화면(§57 · Claude Design 시안 "로봄 오늘 화면 새 시안"). 머리줄 추천 한 문장 → 점수 카드(지금 비 mm 먼저) →
// 옷차림이 주인공(큰 그림 · 비·밤·추위 나눠 보기 · 챙길 것 체크) + 오른쪽 오늘 훈련·이번 주·배지 → 날씨 자세히 보기(전체 폭) → 가까운 코스.
// 날씨·점수·옷차림은 보이는 동네의 진짜 예보(동네가 없으면 기본 동네 서울 마포구 + 머리 아래 동네 고르기 첫 칸 — lib/region-store · ⑲ 62-1).
// 내 자료는 useRunner() 하나(대개편 0-B): 손님 = 예시 러너 피리(미리 보기), 회원 = 내 플랜, 확인 중 = 뼈대. 거리·페이스는 useUnits().
// 대개편 1단계(묶음 1): 밤에는 내일 아침을 권하고, 앱·알림처럼 웹에서 아직 안 되는 버튼(막다른 길)과 저장 안 되는 "몸 상태"는 뺐다.
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { IconChevronLeft, IconChevronRight } from "@/components/icons";
import { UtilIcon } from "@/components/nav-icons";
import { WebMap } from "@/components/WebMap";
import { SequenceHost } from "@/components/sequence/SequenceHost";
import { bandLabel, ScoreBand, ScoreGauge, SkyScene, rainLevel, rainStep } from "@/components/sky/Sky";
import { A, Chip, PremiumChip, buttonClass, toast } from "@/components/ui";
import { PREMIUM_VISIBLE } from "@/lib/site";
import { Button } from "@/components/ui/ds";
import { ReadinessLine } from "@/components/insights/Today";
import { PLACES, naverMapUrl } from "@/data/places";
import { getRace } from "@/data/races";
import { distanceKm, findRegion, isNation, sidoByName, type Region } from "@/data/regions";
import { weekday } from "@/lib/dates";
import { PREVIEW_ANCHOR, dowOf, shortDayLabel } from "@/lib/preview-clock";
import { PREVIEW_WEEK, previewSeason, previewYear } from "@/lib/preview-story";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { setHome, useRegion } from "@/lib/region-store";
import { RegionPicker } from "@/components/region/RegionPicker";
import { exampleOf, useRunner, type RunnerView } from "@/lib/runner";
import { useUnits } from "@/lib/prefs/display";
import type { ScoredHour } from "@/lib/score";
import {
  BAD_SCORE, GRADE, NIGHT_FROM, SENSES, clockLabel, exampleDay, exampleIndoor, hourLabel, n12, pmWord, rainLine, rangeLabel, seedOf, skyKind, skyWord, todayAnswer, topWindows, windWord, workoutHref,
  type ExampleSession, type Run, type Sense,
} from "@/lib/today-model";
import { useRaceAlerts } from "@/lib/race-prefs";
import { OutfitLook } from "@/components/outfit/OutfitLook";
import { OUTFIT_ALWAYS, OUTFIT_CONDITIONS, outfitFor, type Who } from "@/lib/outfit";
import { useKoreaClock, useToday } from "@/lib/use-today";
import { useSignupGoals } from "./first-visit";
import { useCarry } from "./carry-store";
import { DayCard } from "./DayCard";
import { useMemberTodaySlots } from "@/components/auth/member-today-slots";
import { useWeather, weatherFailText, weatherLastText } from "@/lib/use-weather";
import { rainIntensity, rainShort, rainWindow } from "@/lib/weather/rain-text";
import { TodayCertChip } from "@/components/board/TodayCertChip";

const DAY_MS = 86_400_000;
const isoPlus = (iso: string, days: number) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + days * DAY_MS).toISOString().slice(0, 10);
const md = (iso: string) => `${+iso.slice(5, 7)}.${+iso.slice(8, 10)}`;
/** 이번 주 7칸의 요일 이름(첫 칸 날짜부터). */
const weekNames = (start: string) => Array.from({ length: 7 }, (_, index) => weekday(isoPlus(start, index)));
/** 동네를 안 골랐을 때 보여 줄 기본 동네(첫 화면과 같음, 저장하지 않음). 위치는 사람이 누를 때만 묻는다. */
export const TODAY_DEFAULT_REGION = "서울 마포구";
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

type MemberSession = { date: string; title: string; minutes: number; workoutId?: string };
/** 회원 플랜에서 그날(없으면 그 뒤 가장 가까운) 할 일. 플랜 자료는 가입 첫 플랜(week1)만 있다. */
function memberSession(runner: RunnerView, day: string): MemberSession | null {
  if (runner.status !== "member") return null;
  const plan = runner.me.plan?.plan as { week1?: MemberSession[] } | undefined;
  const list = Array.isArray(plan?.week1) ? plan.week1 : [];
  return list.find((item) => item.date === day) ?? null;
}

export function TodayScreen() {
  const chosen = useRegion();
  // 동네를 안 골랐으면("전국") 기본 동네로 바로 보여 준다(위치 없이도 바로 · 첫 화면과 같은 기본값, 저장하지 않음).
  const picked = !isNation(chosen);
  const region: Region = picked ? chosen : findRegion(TODAY_DEFAULT_REGION) ?? chosen;
  const weather = useWeather(region);
  const todayIso = useToday();
  const clock = useKoreaClock();
  const [pick, setPick] = useState<number | null>(null);
  const alertIds = useRaceAlerts();
  const signup = useSignupGoals();
  const phone = usePhone();
  // 내 자료 한 창구: 손님 = 예시(ex), 회원 = 내 플랜, 확인 중 = 뼈대(예시가 잠깐이라도 보이지 않게).
  const runner = useRunner();
  const ex = exampleOf(runner);
  const checking = runner.status === "checking";
  // 회원(§4-17·§57): 위 칸은 그대로, 오른쪽 칸은 회원 자료(플랜이 있으면 오늘 할 일 하나). MemberGate 가 넣는다.
  const member = useMemberTodaySlots();
  const isMember = runner.status === "member" || member !== null;
  const first = signup !== null || isMember;

  const view = weather.status === "ready" ? weather.view : null;
  // 날씨를 못 받으면(§4-1·§4-18) 안내는 점수 카드 한 곳에만.
  const failed = weather.status === "error";
  const nowHour = view?.now.hour ?? clock?.hour ?? 12;
  const nowFrac = (nowHour + (clock ? clock.minute / 60 : 0.5)) / 24;
  const rain = view ? rainLine(view.days, nowHour) : null;
  const top = view ? topWindows(view.days, nowHour) : null;
  const best = top?.ranks[0] ?? null;
  const tomorrow = Boolean(top?.tomorrow);
  const kind = view ? skyKind(view.now) : "wait";
  const nowMm = view?.now.rain ?? 0;

  // 예시 러너의 이번 주(lib/preview-clock): 칸 번호는 이야기대로, 날짜·요일 글자는 진짜 오늘에 맞춰 민다. 이야기 속 오늘은 일요일(6).
  const pc = usePreviewClock();
  const dow = dowOf(PREVIEW_ANCHOR);
  const monday = pc.at(isoPlus(PREVIEW_ANCHOR, -dow));
  const todays = ex ? exampleDay(ex, dow) : [];
  const main = todays[0] ?? null;
  // 실내로 바꾸는 때: 곧 비, 또는 오늘 제일 나은 때도 별로(미세먼지·더위·추위). 내일로 넘긴 밤에는 그대로.
  const rainy = Boolean(rain?.wet && rain.soon);
  const indoor = Boolean(ex && main && main.run && !tomorrow && (rainy || (best && best.avg < BAD_SCORE)));
  const session: ExampleSession | null = ex && main ? (indoor ? exampleIndoor(ex) : main) : null;

  // 할 일 한 마디: 손님 = 예시 플랜(내일로 넘기면 내일 칸), 회원 = 내 플랜의 그날 할 일, 없으면 "가볍게 20분".
  const dayFor = tomorrow ? isoPlus(todayIso, 1) : todayIso;
  const mine = memberSession(runner, dayFor);
  // 내일 칸의 달리기(헬스만 있는 날이면 "가볍게 20분" — 달리기 좋은 시간에 헬스를 권하지 않게).
  const exampleNext = ex && tomorrow ? exampleDay(ex, dow + 1).find((item) => item.run) ?? null : null;
  const doing = mine ? `${mine.title} ${mine.minutes}분`
    : ex && !first ? (tomorrow ? exampleNext : session)?.title ?? "가볍게 20분"
    : "가볍게 20분";
  const answer = todayAnswer({
    loading: !view && !failed, rain, best, tomorrow, nowHour, doing,
    indoor: ex && !first ? exampleIndoor(ex).title : "실내에서 몸 풀기 20분",
    restDay: Boolean(ex && !first && !tomorrow && main?.kind === "rest"),
  });
  // §15-10: 알림 건 대회가 오늘 접수 마감이면 위 띠에 한 줄.
  const closingToday = [...new Set(alertIds)].map((id) => getRace(id)).filter((race) => race && race.regClose?.slice(0, 10) === todayIso && (!race.date || race.date >= todayIso));

  // 받은 시각·출처 글자는 화면에서 뺐다(§48): 출처는 맨 아래 바닥글 "날씨 자료: 기상청" 한 줄.
  const dateText = `${+todayIso.slice(5, 7)}월 ${+todayIso.slice(8, 10)}일 ${weekday(todayIso)}요일${clock ? ` · ${clockLabel(clock.hour, clock.minute)}` : ""}`;
  // 머리줄 버튼 하나(주 버튼): 진짜로 갈 곳만. 회원 = 내 플랜·오늘 훈련 하는 법, 가입 중 손님 = 플랜 시작, 예시 = 오른쪽 훈련 카드에 있음.
  const action = checking ? "wait"
    : isMember ? (mine?.workoutId ? { href: `/train/#${mine.workoutId}`, text: "훈련 하는 법 보기" } : runner.status === "member" && runner.me.plan ? { href: "/plan/", text: "내 플랜 보기" } : { href: "/plan/", text: "플랜 시작하기" })
    : first ? { href: "/plan/", text: "플랜 시작하기" }
    : null;
  // 오른쪽 칸: 손님 미리 보기 = 예시 러너, 회원 = 회원 자료(없으면 옷차림이 전체 폭), 확인 중 = 뼈대.
  const side = checking ? <div className="td-side-wait" role="status" aria-busy="true"><span className="sr-only">내 자료 불러오는 중</span><i /><i /></div>
    : member ? member.left
    : first || !ex || !session || !main ? null
    : (
      <>
        <Workout session={session} indoor={indoor ? (rainy ? "비" : "바깥이 별로") : null} original={main} extra={todays.slice(1)} best={best && !tomorrow ? best : null} example={ex} />
        <WeekSummary monday={monday} dow={dow} example={ex} />
        <Upcoming example={ex} />
      </>
    );

  return (
    <div className="td">
      {/* 이어 하기 카드 + 진행 화면(?run=<줄 id>, ⑱-16) */}
      <SequenceHost />
      {closingToday.map((race) => race && (
        <p key={race.id} className="td-urgent" role="status"><b>오늘 접수 마감</b><A href={`/races/${race.id}/`}>{race.name}</A><span>{race.regClose && race.regClose.length > 10 ? `${race.regClose.slice(11, 16)}까지` : "오늘까지"}</span><A className="td-urgent-go" href={race.registrationUrl ?? race.officialUrl}>공식 사이트</A></p>
      ))}
      {/* ⑳ 오늘 운동 인증 칩(20-P2 · 오늘 기록이 있고 인증이 켜져 있을 때만) */}
      <TodayCertChip className="td-cert" />

      {/* 머리줄: 추천 한 문장 + 진짜로 갈 곳 버튼 하나 */}
      <header className="td-hd">
        <div>
          <p className="td-dt">
            <span>{dateText}</span>
          </p>
          {/* 동네가 없으면 그 자리에 동네 고르기 3판 첫 칸([현재 위치로 찾기] + 찾기 칸) — ⑲ 62-1 */}
          {!picked && <RegionPicker variant="first" className="td-pick" onPick={({ key, dong }) => setHome(key, dong)} />}
          <h1 data-night={(tomorrow && nowHour >= NIGHT_FROM) || undefined}><em>{answer.em}</em>{answer.rest}</h1>
        </div>
        {action && (
          <div className="td-acts">
            {action === "wait" ? <span className="td-acts-wait" aria-hidden="true" /> : <Button variant="primary" href={action.href}>{action.text}</Button>}
          </div>
        )}
      </header>

      {/* 점수 카드: 그린 하늘(비 세기마다 다른 빗줄기) + 게이지 + 오른쪽 "지금 비" 먼저 + 24시간 띠 */}
      <section className="td-hero sky" data-sky={kind} data-rain={(kind === "rain" && rainLevel(kind, nowMm)) || undefined} aria-label={view ? `지금 러닝 점수 ${view.now.score}점 ${view.now.level.word}` : "지금 러닝 점수"}>
        <SkyScene kind={kind === "wait" ? "day" : kind} seed={seedOf(region.key)} tower={region.sido === "서울"} rainMm={nowMm} />
        <div className="td-hero-l">
          <div className="td-hero-top">
            <span className="sky-chip"><i style={{ background: view ? (kind === "rain" ? "var(--rbar)" : GRADE[view.now.level.key].c) : "var(--tk)" }} />{view ? <>{clock ? clockLabel(clock.hour, clock.minute) : hourLabel(view.now.hour)}<s />{skyWord(view.now.code)}</> : failed ? region.label : "날씨 보는 중"}</span>
            {view ? <span className="sky-chip"><span>체감</span><span className="num">{Math.round(view.now.feel)}°</span>{Math.round(view.now.feel) !== Math.round(view.now.temp) && <span>기온 {Math.round(view.now.temp)}°</span>}</span> : !failed && <span className="sky-chip td-chip-wait" aria-hidden="true" />}
          </div>
          {!failed && <ScoreGauge score={view?.now.score ?? null} levelKey={view?.now.level.key ?? "rest"} id="td-gauge" />}
          {view ? <span className="sky-grade" style={{ background: GRADE[view.now.level.key].bg, color: GRADE[view.now.level.key].fg }}><i style={{ background: GRADE[view.now.level.key].c }} />{view.now.level.word}</span> : !failed && <span className="sky-grade td-chip-wait" aria-hidden="true" />}
          {/* 미세먼지는 자료가 있을 때만(지금 기상청 예보 파일에 없음 → 칸을 숨김, 가짜 값 없음). */}
          {view ? <span className="sky-air">바람 {windWord(view.now.wind)}{pmWord(view.now.pm25) ? ` · 미세먼지 ${pmWord(view.now.pm25)}` : ""}</span> : !failed && <span className="sky-air" aria-hidden="true">&nbsp;</span>}
        </div>
        <div className="td-panel">
          {weather.status === "error" ? (
            <div className="td-fail" role="status"><p><b>{weatherFailText(weather, "날씨를 못 불러왔어요")}</b><span>{weatherLastText(weather) ?? (weather.pending ? "예보가 들어오면 점수가 나와요" : "잠시 뒤 다시 눌러 주세요")}</span></p>{!weather.pending && <button type="button" className={buttonClass({ variant: "secondary" })} onClick={weather.retry}>다시 시도</button>}</div>
          ) : view && rain && top ? (
            <>
              <div className="td-nowrain" data-wet={rain.wet || undefined} role="status">
                <span className="td-nowrain-ic"><UtilIcon name="rain" size={26} /></span>
                <p>
                  <small>{rain.now ? "지금 내리는 비" : "비 소식"}</small>
                  <b>{rain.now ? <>시간당 {mmText(nowMm)}{rainIntensity(Math.max(nowMm, 0.1)) && <> · <em>{rainIntensity(Math.max(nowMm, 0.1))}</em></>}</> : <Parts text={rain.wet ? rain.head : [rain.head, rain.tail].filter(Boolean).join(" · ")} />}</b>
                </p>
              </div>
              <p className="td-vd">{verdict(view.now, rain, best, tomorrow, nowHour, top.later)}</p>
              <div className="td-bh"><b>{tomorrow ? "내일 달리기 좋은 시간" : "오늘 달리기 좋은 시간"}</b></div>
              <ScoreBand narrow={phone} day={tomorrow ? view.days[1] : view.days[0]} now={tomorrow ? null : nowFrac} best={best} label={bandLabel(best, `${rain.head}. 시간마다 비 확률과 양`)} />
              <div className="td-pfoot">
                <div className="td-rk3">
                  {top.ranks.map((run, index) => (
                    <button key={run.a} type="button" aria-pressed={pick === run.a} onClick={() => setPick(pick === run.a ? null : run.a)} aria-label={`${index + 1}등 ${tomorrow ? "내일 " : ""}${rangeLabel(run.a, run.b)} 평균 ${run.avg}점, 옷차림과 날씨를 이 시간으로`}>
                      <span className="no" data-i={index}>{index + 1}등</span><b>{rangeLabel(run.a, run.b)}</b><span className="num" style={{ color: GRADE[run.key].fg }}>{run.avg}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="td-wait" role="status" aria-busy="true"><span className="sr-only">날씨 불러오는 중</span><i /><i /><i /><i /></div>
          )}
        </div>
      </section>

      {/* 오늘 훈련 = 블록 줄 ① ② ③ + 큰 시작(⑱-3 · ⑱-16 · 판 `Day`) */}
      <DayCard todayIso={todayIso} />

      <div className="td-main" data-solo={side ? undefined : true}>
        <Outfit view={view} best={best} tomorrow={tomorrow} pick={pick} todayIso={todayIso} note={failed ? (weather.pending ? "예보가 들어오면 옷차림" : "날씨를 받으면 옷차림") : null} />
        {side && <div className="td-side">{side}</div>}
      </div>
      <WeatherDetail days={view?.days ?? null} nowHour={nowHour} focus={pick ?? (tomorrow ? null : best?.a) ?? nowHour} startDay={tomorrow ? 1 : 0} tomorrowFocus={tomorrow ? best?.a ?? 7 : null} todayIso={todayIso} note={failed ? "날씨를 받으면 시간별 날씨" : null} />
      <NearCourses region={region} picked={picked} />
    </div>
  );
}

function verdict(now: ScoredHour, rain: { wet: boolean; now: boolean; soon: boolean; tail: string }, best: Run | null, tomorrow: boolean, nowHour: number, later: Run | null) {
  if (tomorrow && best) {
    const tonight = nowHour >= NIGHT_FROM ? "오늘은 푹 쉬어요" : "오늘은 쉬어요";
    return <><em>{tonight}</em> · 내일 {hourLabel(best.a)} 평균 {best.avg}점{later ? ` · 오늘 남은 때는 ${n12(later.a)}시 ${later.avg}점` : ""}</>;
  }
  if (rain.wet && rain.soon) return <><em>오늘은 실내가 좋아요</em> · {rain.tail}</>;
  if (!best) return <><em>{now.level.word}</em> · {now.score}점</>;
  if (best.avg < BAD_SCORE) return <><em>오늘은 바깥이 별로예요</em> · 제일 나은 {n12(best.a)}시도 평균 {best.avg}점</>;
  if (best.a <= nowHour) return <><em>지금이 제일 좋아요</em> · 평균 {best.avg}점</>;
  const word = now.score >= 70 ? "지금도 달리기 좋아요" : now.score >= 50 ? "지금은 보통이에요" : "지금은 별로예요";
  return <><em>{word}</em> · {n12(best.a)}시엔 평균 {best.avg}점</>;
}

// ── L1 오늘 훈련(손님 미리 보기 · 예시 러너) ──
function Workout({ session, indoor, original, extra, best, example }: { session: ExampleSession; indoor: string | null; original: ExampleSession; extra: ExampleSession[]; best: Run | null; example: NonNullable<ReturnType<typeof exampleOf>> }) {
  const rest = session.kind === "rest";
  const total = session.segs.reduce((sum, seg) => sum + seg.min, 0) || 1;
  const pc = usePreviewClock();
  const units = useUnits();
  const pace = session.pace ? units.pace(session.pace) : null;
  return (
    <section className="td-work" data-indoor={indoor || undefined} aria-labelledby="td-work-title">
      <div className="td-work-chips">
        <span className="on">오늘 · {shortDayLabel(pc.today)}</span>
        <span>{example.plan.name} · {example.plan.week}주차</span>
        {indoor ? <span className="wet">{indoor === "비" && <UtilIcon name="rain" size={14} />}{indoor} · 실내로 바꿈</span> : best && best.avg >= 70 && <span className="best">{rangeLabel(best.a, best.b)} <b className="num">{best.avg}</b>점</span>}
      </div>
      <h2 id="td-work-title" className="td-work-t">{session.title}</h2>
      {pace ? (
        <p className="td-work-p"><span>{session.feel}</span><b className="num">{pace.value}</b><span>{pace.unit}</span>{session.km && <span>· 약 {units.kmText(session.km)}</span>}</p>
      ) : !rest && <p className="td-work-p"><span>{example.strengthProgram.name} · {example.strengthProgram.week}주차</span></p>}
      {session.segs.length > 0 && (
        <div className="td-segs" aria-hidden="true">
          <div className="bar">{session.segs.map((seg) => <i key={seg.label} data-tone={seg.tone} style={{ flex: seg.min / total }} />)}</div>
          <div className="lb">{session.segs.map((seg) => <span key={seg.label} data-tone={seg.tone}>{seg.label}</span>)}</div>
        </div>
      )}
      {!indoor && <ReadinessLine session={session} />}
      {/* 코치 말은 눌렀을 때만(v2 ④-1 · 1-1 C). */}
      <details className="td-coach"><summary><span className="av" aria-hidden="true">봄</span>코치의 한마디</summary><p>{indoor && indoor !== "비" ? "오늘은 바깥 공기·날씨가 달리기에 안 좋아요. 경사 1%로 맞추면 길에서 달리는 느낌과 비슷해요." : session.coach}</p></details>
      {indoor && <p className="td-moved"><span>원래 훈련 <b>{original.title}</b>은 {indoor === "비" ? "비가 그친 날로" : "날씨 좋은 날로"}</span></p>}
      <p className="td-tail"><b>헬스·식단</b>{extra.length ? `${extra.map((item) => item.title).join(" · ")} · ` : ""}{session.tail}</p>
      <Button variant="primary" size="lg" block className="td-start" href={workoutHref(session)} iconEnd={<IconChevronRight size={18} />}>{rest ? "다른 훈련 둘러보기" : "이 훈련 하는 법"}</Button>
    </section>
  );
}

// ── L3 이번 주 요약 ──
function WeekSummary({ monday, dow, example }: { monday: string; dow: number; example: NonNullable<ReturnType<typeof exampleOf>> }) {
  const names = weekNames(monday);
  const units = useUnits();
  // 이번 주 = 예시 플랜의 한 주(이야기 속 월~일, 오늘이 마지막 칸). 달력 주가 아니라 플랜 주라 주 시작 설정으로 순서를 바꾸지 않는다.
  const per = Array.from({ length: 7 }, (_, day) => exampleDay(example, day).filter((item) => item.run));
  const km = per.map((list) => list.reduce((sum, item) => sum + (item.km ?? 0), 0));
  const doneRuns = PREVIEW_WEEK.runsDone;
  const doneKm = PREVIEW_WEEK.kmDone;
  const doneMin = PREVIEW_WEEK.minutesDone;
  const max = Math.max(...km, 1);
  const streak = example.streakWeeks;
  return (
    <section className="ui-card td-sum" aria-labelledby="td-sum-title">
      <div className="td-sum-hd">
        <span className="td-flame" aria-hidden="true">{streak}</span>
        <div><h2 id="td-sum-title" className="ui-card-title">{streak}주 연속 주 3회</h2><p className="ui-meta">{doneRuns >= 3 ? `이번 주 3회 채웠어요 · ${streak + 1}주째` : `이번 주 ${doneRuns}/3 · 3회 채우면 ${streak + 1}주째`}</p></div>
      </div>
      <div className="td-streak" aria-hidden="true">{Array.from({ length: streak + 1 }, (_, index) => <i key={index} data-on={index < streak || undefined} />)}</div>
      {/* ㉒ 22-W1 §65-1: open 은 매달 2장 · 칩 없음(paid 는 옛 줄). */}
      <p className="td-shield">{PREMIUM_VISIBLE ? <><span>쉬는 날 보호권 1장</span><span className="ui-meta">매달 2장 <PremiumChip /></span></> : <><span>쉬는 날 보호권 2장</span><span className="ui-meta">매달 2장</span></>}</p>
      <dl className="td-stats">
        <div><dt>이번 주 횟수</dt><dd><b className="num">{doneRuns}</b>번</dd></div>
        <div><dt>거리</dt><dd><b className="num">{units.km(doneKm).value}</b>{units.km(doneKm).unit}</dd></div>
        <div><dt>시간</dt><dd><b className="num">{Math.floor(doneMin / 60)}:{String(doneMin % 60).padStart(2, "0")}</b></dd></div>
      </dl>
      <div className="td-bars" role="img" aria-label={`이번 주 요일별 거리. 지금까지 ${units.kmText(doneKm)}`}>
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

function Outfit({ view, best, tomorrow, pick, todayIso, note }: { view: { now: ScoredHour; days: ScoredHour[][] } | null; best: Run | null; tomorrow: boolean; pick: number | null; todayIso: string; note: string | null }) {
  const [sense, setSense] = useState<Sense>("fit");
  const [at, setAt] = useState<string | null>(null);
  const who = useSyncExternalStore(whoSubscribe, whoRead, () => "w" as Who);
  const hourOf = (slot: Slot) => view?.days[slot.day]?.find((item) => item.hour === slot.hour) ?? null;
  // 언제 입을 옷: 지금 · 좋은 시간 · 밤 9시 · 내일 아침 7시(있는 것만). 위 1·2·3등을 누르면 그 시간도.
  // 밤이라 내일을 권하면(topWindows) 내일 그 시간을 먼저 고른다.
  const slots: Slot[] = [];
  const pickDay: 0 | 1 = tomorrow ? 1 : 0;
  if (view) {
    const now = view.now.hour;
    const add = (slot: Slot) => { if (!slots.some((item) => item.key === slot.key) && hourOf(slot)) slots.push(slot); };
    add({ key: `0-${now}`, day: 0, hour: now, name: "지금" });
    if (pick != null && !(pickDay === 0 && pick === now)) add({ key: `${pickDay}-${pick}`, day: pickDay, hour: pick, name: `${pickDay ? "내일 " : ""}${hourLabel(pick)}` });
    if (best && tomorrow) add({ key: `1-${best.a}`, day: 1, hour: best.a, name: `내일 ${hourLabel(best.a)}` });
    else if (best && best.a > now) add({ key: `0-${best.a}`, day: 0, hour: best.a, name: hourLabel(best.a) });
    if (now < 20) add({ key: "0-21", day: 0, hour: 21, name: "밤 9시" });
    add({ key: "1-7", day: 1, hour: 7, name: "내일 아침 7시" });
  }
  const preferred = pick != null ? `${pickDay}-${pick}` : best && tomorrow ? `1-${best.a}` : best && view && best.a > view.now.hour ? `0-${best.a}` : slots[0]?.key;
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
          <OutfitLook pics={[{ pic: fit.pic, alt: `${who === "w" ? "여자" : "남자"} 러너 옷차림: ${fit.parts.map((part) => `${part.label} ${part.item}`).join(", ")}` }]} parts={fit.parts} label={fit.label} eager>
              <div className="td-fit-opts">
                <div className="td-sense" role="group" aria-label="옷 두께">
                  {SENSES.map((item) => <button key={item.key} type="button" aria-pressed={sense === item.key} onClick={() => setSense(item.key)}>{item.label}</button>)}
                </div>
                <div className="td-who" role="group" aria-label="그림 속 러너">
                  {(["w", "m"] as const).map((key) => <button key={key} type="button" aria-pressed={who === key} onClick={() => whoWrite(key)}>{key === "w" ? "여자 러너" : "남자 러너"}</button>)}
                </div>
              </div>
              {sits.length > 0 && (
                <ul className="td-sits" aria-label="날씨마다 옷 고르는 법">
                  {sits.map((item) => (
                    <li key={item.id} data-kind={item.id}>
                      <b>{SIT_NAME[item.id]}</b>
                      <span>{item.wear.slice(0, 2).map((wear) => splitNote(wear)[0]).join(" · ")}</span>
                    </li>
                  ))}
                </ul>
              )}
          </OutfitLook>
          <Carry todayIso={todayIso} items={[...sits.flatMap((item) => item.carry), ...fit.level.carry, ...OUTFIT_ALWAYS.carry]} />
          <p className="td-fit-more"><A href="/guide/what-to-wear/">기온별 옷차림 모두 보기</A></p>
        </>
      ) : note ? <p className="td-skel">{note}</p> : <div className="td-skel td-wear-wait" role="status" aria-busy="true"><span className="sr-only">옷차림 불러오는 중</span></div>}
    </section>
  );
}

/** 챙길 것: 날씨에 맞춘 것 + 내가 더 적은 것. 누르면 챙김(오늘만), 내가 적은 것은 지울 수 있다. */
function Carry({ todayIso, items }: { todayIso: string; items: string[] }) {
  const carry = useCarry(todayIso);
  const [text, setText] = useState("");
  // 괄호 덧말은 ⓘ 를 눌렀을 때만(1-1 C).
  const [open, setOpen] = useState<string | null>(null);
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
              <span><b>{item.name}</b>{item.mine ? <small>내가 적음</small> : open === item.name && notes.get(item.name) ? <small>{notes.get(item.name)}</small> : null}</span>
            </label>
            {!item.mine && notes.get(item.name) && <button type="button" className="td-carry-x td-carry-i" aria-expanded={open === item.name} aria-label={`${item.name} 더 보기`} onClick={() => setOpen(open === item.name ? null : item.name)}>ⓘ</button>}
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
function WeatherDetail({ days, nowHour, focus, startDay, tomorrowFocus, todayIso, note }: { days: ScoredHour[][] | null; nowHour: number; focus: number; startDay: 0 | 1; tomorrowFocus: number | null; todayIso: string; note: string | null }) {
  // 밤이라 내일을 권하면 처음부터 내일 칸(권한 시간)을 펼친다. 사람이 고르면 그대로.
  const [dayPick, setDayIndex] = useState<number | null>(null);
  const dayIndex = dayPick ?? startDay;
  const [hourPick, setHourPick] = useState<number | null>(null);
  const day = days?.[dayIndex] ?? [];
  const selected = hourPick ?? (dayIndex === 0 ? focus : dayIndex === 1 && tomorrowFocus != null ? tomorrowFocus : 9);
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
        </>
      ) : note ? <p className="td-skel">{note}</p> : <div className="td-skel td-wx-wait" role="status" aria-busy="true"><span className="sr-only">시간별 날씨 불러오는 중</span></div>}
    </section>
  );
}

// ── 배지(곧 받을 것에서 이름 바꿈, §48) ──
function Upcoming({ example }: { example: NonNullable<ReturnType<typeof exampleOf>> }) {
  const p = example;
  const units = useUnits();
  const pc = usePreviewClock();
  // 올해·시즌 거리는 진짜 달력(올해 1월 1일부터, 겨울 시즌 12/1~2/28)에 민 이야기 기록을 더한 값(lib/preview-story).
  const year = previewYear(pc);
  const season = previewSeason(pc);
  // 거리는 설정 단위대로(마일이면 mi). 1,000 넘는 수는 쉼표.
  const dist = (km: number) => { const part = units.km(km); const value = Number(part.value) >= 1000 ? Number(part.value).toLocaleString("ko-KR") : part.value; return { value, unit: part.unit }; };
  const yearGoal = dist(year.goalKm);
  const seasonGoal = dist(season.goalKm);
  const rows = [
    { key: "year", badge: <span className="td-badge">{yearGoal.value}</span>, title: `올해 ${yearGoal.value}${yearGoal.unit}`, left: year.reached ? "" : dist(year.left).value, unit: year.reached ? "달성" : `${yearGoal.unit} 남음`, now: Math.min(year.km, year.goalKm), goal: year.goalKm, foot: `${dist(year.km).value} / ${yearGoal.value}${yearGoal.unit}` },
    { key: "level", badge: <span className="td-badge lv">Lv.{p.level + 1}</span>, title: "다음 레벨", left: `${p.xp.next - p.xp.now}`, unit: "XP 남음", now: p.xp.now, goal: p.xp.next, foot: `${p.xp.now.toLocaleString("ko-KR")} / ${p.xp.next.toLocaleString("ko-KR")} XP` },
    { key: "season", badge: <span className="td-badge ss">{season.name}</span>, title: `${season.name} 시즌 ${seasonGoal.value}${seasonGoal.unit}`, left: season.reached ? "" : dist(season.left).value, unit: season.reached ? "달성" : season.ended ? `${seasonGoal.unit} 남기고 끝남` : `${seasonGoal.unit} 남음`, now: Math.min(season.km, season.goalKm), goal: season.goalKm, foot: `${dist(season.km).value} / ${seasonGoal.value}${seasonGoal.unit}` },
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
function NearCourses({ region, picked }: { region: Region; picked: boolean }) {
  const units = useUnits();
  const near = [...PLACES].map((place) => ({ place, km: distanceKm(region, place) })).sort((a, b) => a.km - b.km).slice(0, 4);
  const [pickId, setPickId] = useState<string | null>(null);
  const chosen = near.find((item) => item.place.id === pickId)?.place.id ?? near[0]?.place.id ?? null;
  return (
    <section className="ui-card td-near" aria-labelledby="td-near-title">
      <div className="td-r-hd"><h2 id="td-near-title" className="ui-card-title">가까운 달리기 코스</h2><span className="ui-meta">{picked ? `${region.label}에서 가까운 순` : `기본 동네 ${region.label}에서 가까운 순`}</span></div>
      <div className="td-near-in">
        <div className="td-near-map" data-fitcheck-skip>
          <WebMap pins={near.map(({ place }) => ({ id: place.id, lat: place.lat, lng: place.lng, label: place.name }))} selectedId={chosen} onSelect={setPickId} fit="pins" sido={region.sido} label={`${region.label} 근처 달리기 장소 ${near.length}곳 지도`} />
        </div>
        <ul className="td-near-list">
          {near.map(({ place, km }) => {
            const slug = sidoByName(place.sido)?.slug;
            return (
              <li key={place.id} data-on={place.id === chosen || undefined}>
                <button type="button" aria-pressed={place.id === chosen} onClick={() => setPickId(place.id)}><b>{place.name}</b><small>{place.kind}{place.course ? ` · ${place.course}` : ""} · {km < 1 ? `${units.kmText(1)} 안` : units.kmText(km)}</small></button>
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
