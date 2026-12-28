"use client";
// 오늘 화면(판 Today · MASTER 3-4). 순서: 머리줄 추천 한 문장 → 하늘 창(점수 한 줄 · 알약 3) → 하루 하늘 띠(누르면 그 시각 풍선 · [숫자]) →
// 오늘 훈련(블록 줄) → 옷차림 마네킹(이름표 5 · 챙길 것 알약 3) + 오른쪽(예시 훈련 · 이번 주 · 배지) → 가까운 코스.
// 날씨·점수·옷차림은 보이는 동네의 진짜 예보(동네가 없으면 기본 동네 서울 마포구 + 머리 아래 동네 고르기 첫 칸 — lib/region-store · ⑲ 62-1).
// 하늘 창의 때 · 하루 띠 자료 · 마네킹 이름표 계산은 lib/today-sky · lib/outfit(T2-P), 여기는 그리기만. 표 · 막대 그래프 · 그림 아래 풀이 글 없음.
// 폰(≤767)은 배지 칸 · 코스 지도 · 준비도 줄 · 코치 말(+ 헬스·식단) · 이번 주 통계 줄 · 옷 "모두 보기"를 맨 아래 접힌 [더 보기] 하나에 둔다.
// 펼칠 때만 그린다(지도는 열릴 때 마운트). PC · 태블릿(≥768)은 접힘 없이 원래 자리.
// 내 자료는 useRunner() 하나(대개편 0-B): 손님 = 예시 러너 피리(미리 보기), 회원 = 내 플랜, 확인 중 = 뼈대. 거리·페이스는 useUnits().
import { useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { IconChevronRight } from "@/components/icons";
import { UtilIcon } from "@/components/nav-icons";
import { WebMap } from "@/components/WebMap";
import { SequenceHost } from "@/components/sequence/SequenceHost";
import { SkyWindow } from "@/components/sky/SkyWindow";
import { DayBand } from "@/components/sky/DayBand";
import { Glyph, carryGlyph } from "@/components/sky/glyphs";
import { Mannequin } from "@/components/outfit/Mannequin";
import { RobomMascot } from "@/components/brand/RobomLogo";
import { A, PremiumChip, buttonClass, toast } from "@/components/ui";
import { PREMIUM_VISIBLE } from "@/lib/site";
import { Button } from "@/components/ui/ds";
import { ReadinessLine } from "@/components/insights/Today";
import { PLACES, naverMapUrl } from "@/data/places";
import { getRace } from "@/data/races";
import { REGIONS, distanceKm, findRegion, isNation, migrateRegionKey, sidoByName, type Region } from "@/data/regions";
import { regClosed, weekday } from "@/lib/dates";
import { PREVIEW_ANCHOR, dowOf, shortDayLabel } from "@/lib/preview-clock";
import { PREVIEW_WEEK, previewSeason, previewYear } from "@/lib/preview-story";
import { usePreviewClock } from "@/lib/use-preview-clock";
import { setHome, useRegion } from "@/lib/region-store";
import { RegionPicker } from "@/components/region/RegionPicker";
import { exampleOf, useRunner, type RunnerView } from "@/lib/runner";
import { workoutLink } from "@/data/workout-links";
import { useDisplayPrefs, useUnits } from "@/lib/prefs/display";
import type { ScoredHour } from "@/lib/score";
import {
  BAD_SCORE, NIGHT_FROM, clockLabel, exampleDay, exampleIndoor, hourLabel, n12, pmWord, rainLine, rangeLabel, todayAnswer, topWindows, windLabel, workoutHref,
  type ExampleSession, type Run,
} from "@/lib/today-model";
import { dayStrip, isDark, rainLevel, skyCond, skyTime, sunHours } from "@/lib/today-sky";
import { useRaceAlerts } from "@/lib/race-prefs";
import { weekendRaceNear } from "@/lib/weekend-race";
import { carryPills, mannequinFor, outfitFor, type Who } from "@/lib/outfit";
import { useKoreaClock, useKoreaNow, useToday } from "@/lib/use-today";
import { useSignupGoals } from "./first-visit";
import { useCarry } from "./carry-store";
import { DayCard } from "./DayCard";
import { useMemberTodaySlots } from "@/components/auth/member-today-slots";
import { useWeather, weatherFailText, weatherLastText } from "@/lib/use-weather";
import { TodayCertChip } from "@/components/board/TodayCertChip";

// 지도는 그릴 때만 마운트한다(폰은 [더 보기]를 펼칠 때, PC 는 화면이 뜬 뒤) — 그 전엔 지도 스크립트 · 타일 요청 0.
// 동적 import 는 쓰지 않는다: 실행 중 CSS 미리 받기(InfoDot css)가 쪽을 떠나며 끊기면 webkit 이 "Unable to preload CSS" 오류를 낸다(b4x).

// 폰(≤767) 여부: 서버 · 첫 그림 때는 모름(null) — 그동안 원래 자리 칸은 CSS 가 폰에서 가리고, 지도는 그리지 않는다.
const PHONE_QUERY = "(max-width: 767px)";
function phoneSubscribe(listener: () => void) {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
const phoneRead = () => window.matchMedia(PHONE_QUERY).matches;
const phoneServer = () => null;
const usePhone = (): boolean | null => useSyncExternalStore<boolean | null>(phoneSubscribe, phoneRead, phoneServer);

const DAY_MS = 86_400_000;
const isoPlus = (iso: string, days: number) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + days * DAY_MS).toISOString().slice(0, 10);
/** 이번 주 7칸의 요일 이름(첫 칸 날짜부터). */
const weekNames = (start: string) => Array.from({ length: 7 }, (_, index) => weekday(isoPlus(start, index)));
/** 동네를 안 골랐을 때 보여 줄 기본 동네(첫 화면과 같음, 저장하지 않음). 위치는 사람이 누를 때만 묻는다. */
export const TODAY_DEFAULT_REGION = "서울 마포구";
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
  // 내 자료 한 창구: 손님 = 예시(ex), 회원 = 내 플랜, 확인 중 = 뼈대(예시가 잠깐이라도 보이지 않게).
  const runner = useRunner();
  // 회원은 가입 때 고른 내 동네를 바로(MemberGate adoptRegion 이 저장하기 전 첫 그림부터) — 동네 고르기 칸이 떴다 사라지며 아래를 밀지 않게.
  const memberRegion = runner.status === "member" && runner.me.regionLabel ? findRegion(migrateRegionKey(runner.me.regionLabel)) ?? REGIONS.find((item) => item.label === runner.me.regionLabel) ?? null : null;
  // 동네를 안 골랐으면("전국") 기본 동네로 바로 보여 준다(위치 없이도 바로 · 첫 화면과 같은 기본값, 저장하지 않음).
  const picked = !isNation(chosen) || memberRegion !== null;
  const region: Region = !isNation(chosen) ? chosen : memberRegion ?? findRegion(TODAY_DEFAULT_REGION) ?? chosen;
  const weather = useWeather(region);
  const todayIso = useToday();
  const nowIso = useKoreaNow();
  const clock = useKoreaClock();
  const [pick, setPick] = useState<number | null>(null);
  const alertIds = useRaceAlerts();
  const signup = useSignupGoals();
  const ex = exampleOf(runner);
  const checking = runner.status === "checking";
  // 회원(§4-17·§57): 위 칸은 그대로, 오른쪽 칸은 회원 자료(플랜이 있으면 오늘 할 일 하나). MemberGate 가 넣는다.
  const member = useMemberTodaySlots();
  const isMember = runner.status === "member" || member !== null;
  const first = signup !== null || isMember;
  const phone = usePhone();
  const fold = phone === true;
  const near = nearPlaces(region);
  const [placeId, setPlaceId] = useState<string | null>(null);
  const chosenPlace = near.find((item) => item.place.id === placeId)?.place.id ?? near[0]?.place.id ?? null;

  const view = weather.status === "ready" ? weather.view : null;
  // 날씨를 못 받으면(§4-1·§4-18) 안내는 하늘 창 한 곳에만.
  const failed = weather.status === "error";
  const nowHour = view?.now.hour ?? clock?.hour ?? 12;
  const nowAt = nowHour + (clock ? clock.minute / 60 : 0.5);
  const rain = view ? rainLine(view.days, nowHour) : null;
  const top = view ? topWindows(view.days, nowHour) : null;
  const best = top?.ranks[0] ?? null;
  const tomorrow = Boolean(top?.tomorrow);
  // 하늘 창 · 하루 띠(T2-P): 그 동네 해 뜨고 지는 시각 + 지금 하늘. 밤이라 내일을 권하면 띠는 내일 하루.
  const sunToday = sunHours(region.lat, region.lng, todayIso);
  const sunBand = tomorrow ? sunHours(region.lat, region.lng, isoPlus(todayIso, 1)) : sunToday;
  const cond = view ? skyCond(view.now) : "clear";
  const time = view ? skyTime(nowAt, cond, sunToday) : null;
  const dark = isDark(nowAt, sunToday);
  const bandDay = view ? (tomorrow ? view.days[1] : view.days[0]) ?? null : null;
  const strip = bandDay && top ? dayStrip(bandDay, sunBand, top.ranks) : null;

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
  const closingToday = [...new Set(alertIds)].map((id) => getRace(id)).filter((race) => race && race.regClose?.slice(0, 10) === todayIso && !regClosed(race.regClose, nowIso) && (!race.date || race.date >= todayIso));

  // 받은 시각·출처 글자는 화면에서 뺐다(§48): 출처는 맨 아래 바닥글 "날씨 자료: 기상청" 한 줄.
  const dateText = `${+todayIso.slice(5, 7)}월 ${+todayIso.slice(8, 10)}일 ${weekday(todayIso)}요일${clock ? ` · ${clockLabel(clock.hour, clock.minute)}` : ""}`;
  // 머리줄 버튼 하나(주 버튼): 진짜로 갈 곳만. 회원 = 내 플랜·오늘 훈련 하는 법, 가입 중 손님 = 플랜 시작, 예시 = 오른쪽 훈련 카드에 있음.
  const action = checking ? "wait"
    : isMember ? (mine?.workoutId ? { href: workoutLink(mine.workoutId), text: "훈련 하는 법 보기" } : runner.status === "member" && runner.me.plan ? { href: "/plan/", text: "내 플랜 보기" } : { href: "/plan/", text: "플랜 시작하기" })
    : first ? { href: "/plan/", text: "플랜 시작하기" }
    : null;
  // 오른쪽 칸: 손님 미리 보기 = 예시 러너, 회원 = 회원 자료(없으면 옷차림이 전체 폭), 확인 중 = 뼈대.
  const exampleSide = !checking && !member && !first && ex && session && main ? { ex, session, main } : null;
  const indoorWhy = indoor ? (rainy ? "비" : "바깥이 별로") : null;
  const side = checking ? <div className="td-side-wait" role="status" aria-busy="true"><span className="sr-only">내 자료 불러오는 중</span><i /><i /></div>
    : member ? member.left
    : !exampleSide ? null
    : (
      <>
        {!fold && <Workout session={exampleSide.session} indoor={indoorWhy} original={exampleSide.main} extra={todays.slice(1)} best={best && !tomorrow ? best : null} example={exampleSide.ex} />}
        <WeekSummary monday={monday} dow={dow} example={exampleSide.ex} fold={fold} />
        {!fold && <Upcoming example={exampleSide.ex} />}
      </>
    );
  const mapOf = (key: string) => <WebMap key={key} pins={near.map(({ place }) => ({ id: place.id, lat: place.lat, lng: place.lng, label: place.name }))} selectedId={chosenPlace} onSelect={setPlaceId} fit="pins" sido={region.sido} label={`${region.label} 근처 달리기 장소 ${near.length}곳 지도`} />;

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

      {/* 하늘 창(판 Today): 그림 위에 점수 한 줄 · 한마디 · 기온 · 바람 · 비 알약 3 · 로봄 러너. 안내는 여기 한 곳. */}
      <SkyWindow className="td-sky" time={time} cond={cond} dark={dark} rain={view ? rainLevel(cond, view.now.rain, view.now.grade) : 0} label={view ? `지금 러닝 점수 ${view.now.score}점 ${view.now.level.word}` : "지금 러닝 점수"}>
        {weather.status === "error" ? (
          <div className="td-fail tw-fail" role="status"><b>{weatherFailText(weather, "날씨를 못 불러왔어요")}</b><span>{weatherLastText(weather) ?? (weather.pending ? "예보가 들어오면 점수가 나와요" : "잠시 뒤 다시 눌러 주세요")}</span>{!weather.pending && <button type="button" className={buttonClass({ variant: "secondary" })} onClick={weather.retry}>다시 시도</button>}</div>
        ) : view && rain && top ? (
          <>
            <p className="tw-score"><b className="num">{view.now.score}</b><span>점 · {view.now.level.word}</span></p>
            <p className="td-vd">{verdict(view.now, rain, best, tomorrow, nowHour, top.later)}</p>
            <ul className="tw-pills">
              <li className="tw-t"><Glyph name="thermo" /><span className="num">{Math.round(view.now.temp)}°</span>{Math.round(view.now.feel) !== Math.round(view.now.temp) && <small>체감 {Math.round(view.now.feel)}°</small>}</li>
              <li className="tw-w"><Glyph name="wind" />{view.now.wind == null ? windLabel(view.now) : <><span className="num">{Math.round(view.now.wind)}</span>m/s<small>{windLabel(view.now)}</small></>}</li>
              <li className="tw-rain" data-wet={rain.wet || undefined}><Glyph name="drop" />{rain.wet ? rain.head : "비 없음"}</li>
              {/* 미세먼지는 자료가 있을 때만(지금 기상청 예보 파일에 없음 → 알약 없음, 가짜 값 없음). */}
              {pmWord(view.now.pm25) && <li className="tw-air">미세먼지 {pmWord(view.now.pm25)}</li>}
            </ul>
          </>
        ) : (
          <div className="tw-wait" role="status" aria-busy="true"><span className="sr-only">날씨 불러오는 중</span><i /><i /></div>
        )}
        <RobomMascot className="tw-mascot" height={124} />
      </SkyWindow>

      {/* 하루 하늘 띠: 누르거나 끌면 그 시각 풍선, 고른 시각이 옷차림 시각 */}
      {strip && top ? (
        <DayBand strip={strip} sun={sunBand} ranks={top.ranks} now={tomorrow ? null : nowAt} selected={pick} onSelect={setPick} title={tomorrow ? "내일 하루" : "오늘 하루"} from={tomorrow ? 6 : nowHour} />
      ) : !failed && (
        <section className="ui-card db db-wait" role="status" aria-busy="true"><span className="sr-only">하루 날씨 불러오는 중</span></section>
      )}

      {/* 오늘 훈련 = 블록 줄 ① ② ③ + 큰 시작(⑱-3 · ⑱-16 · 판 `Day`) */}
      {/* 폰: "오늘 할 일"은 한 카드 — 예시 플랜의 오늘 훈련(한 줄 + 하는 법)을 블록 카드 맨 위에. 나머지(칩 · 구간 · 준비도 · 코치 말 · 헬스·식단)는 [더 보기]. PC 는 오른쪽 훈련 카드 그대로(CSS 가 가림). */}
      <DayCard todayIso={todayIso} lead={phone !== false && exampleSide ? (quiet) => <WorkoutLead session={exampleSide.session} indoor={indoorWhy} example={exampleSide.ex} quiet={quiet} /> : undefined} />

      <div className="td-main" data-solo={side ? undefined : true}>
        <Outfit fold={fold} view={view} best={best} tomorrow={tomorrow} pick={pick} todayIso={todayIso} note={failed ? (weather.pending ? "예보가 들어오면 옷차림" : "날씨를 받으면 옷차림") : null} />
        {side && <div className="td-side">{side}</div>}
      </div>
      {/* 가까운 코스 · 이번 주말 대회(기획 순서 끝) */}
      <NearCourses region={region} picked={picked} near={near} chosen={chosenPlace} onPick={setPlaceId} map={phone === true ? null : phone === false ? mapOf("main") : false} />
      <WeekendRace region={region} todayIso={todayIso} />
      {/* 폰: 접힌 [더 보기] 하나(펼칠 때만 그림). PC · 태블릿은 없음. 첫 그림(폰 여부 모름)에는 두고 CSS 가 ≥768 에서 가린다. */}
      {phone !== false && (
        <Fold>
          {exampleSide && <Upcoming example={exampleSide.ex} />}
          {near.length > 0 && <section className="ui-card td-fold-map" aria-label={`${region.label} 근처 달리기 장소 지도`}><div className="td-near-map" data-fitcheck-skip>{mapOf("fold")}</div></section>}
          {exampleSide && <WorkoutMore session={exampleSide.session} indoor={indoorWhy} extra={todays.slice(1)} card top={<><WorkoutChips example={exampleSide.ex} indoor={indoorWhy} best={best && !tomorrow ? best : null} /><WorkoutNotes session={exampleSide.session} indoor={indoorWhy} original={exampleSide.main} /></>} />}
          {exampleSide && <WeekStats example={exampleSide.ex} card />}
          <A className="td-fold-link" href="/guide/what-to-wear/">기온별 옷차림 모두 보기<IconChevronRight size={15} /></A>
          <A className="td-fold-link" href="/places/">러닝 코스 더 보기<IconChevronRight size={15} /></A>
        </Fold>
      )}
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
/** 폰 [더 보기]: 누르면 펼쳐지는 칸 하나(aria-expanded 단추 — 모든 브라우저에서 키보드 · 화면 읽기 같게).
 *  안의 칸은 열 때만 그린다(접힌 동안 지도 · 그림 요청 0). 접힘 상태는 저장하지 않는다. */
function Fold({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="td-fold">
      <button type="button" className="td-fold-btn" aria-expanded={open} aria-controls="td-fold-in" onClick={() => setOpen((value) => !value)}>더 보기<IconChevronRight size={16} /></button>
      {open && <div id="td-fold-in" className="td-fold-in">{children}</div>}
    </div>
  );
}

/** 훈련 카드의 덧칸: 준비도 줄 · 코치 말(눌렀을 때만) · 헬스·식단. 폰은 [더 보기] 안(card = 따로 어두운 카드). */
function WorkoutMore({ session, indoor, extra, card = false, top }: { session: ExampleSession; indoor: string | null; extra: ExampleSession[]; card?: boolean; top?: ReactNode }) {
  const body = (
    <>
      {top}
      {!indoor && <ReadinessLine session={session} />}
      {/* 코치 말은 눌렀을 때만(v2 ④-1 · 1-1 C). */}
      <details className="td-coach"><summary><span className="av" aria-hidden="true">봄</span>코치의 한마디</summary><p>{indoor && indoor !== "비" ? "오늘은 바깥 공기·날씨가 달리기에 안 좋아요. 경사 1%로 맞추면 길에서 달리는 느낌과 비슷해요." : session.coach}</p></details>
      <p className="td-tail"><b>헬스·식단</b>{extra.length ? `${extra.map((item) => item.title).join(" · ")} · ` : ""}{session.tail}</p>
    </>
  );
  return card ? <section className="td-work td-fold-work" data-indoor={indoor || undefined} aria-label={`오늘 훈련 ${session.title}`}>{body}</section> : body;
}

/** 훈련 칩: 오늘 · 플랜 주차 · 실내로 바꿈 또는 좋은 때. */
function WorkoutChips({ example, indoor, best }: { example: NonNullable<ReturnType<typeof exampleOf>>; indoor: string | null; best: Run | null }) {
  const pc = usePreviewClock();
  return (
    <div className="td-work-chips">
      <span className="on">오늘 · {shortDayLabel(pc.today)}</span>
      <span>{example.plan.name} · {example.plan.week}주차</span>
      {indoor ? <span className="wet">{indoor === "비" && <UtilIcon name="rain" size={14} />}{indoor} · 실내로 바꿈</span> : best && best.avg >= 70 && <span className="best">{rangeLabel(best.a, best.b)} <b className="num">{best.avg}</b>점</span>}
    </div>
  );
}

/** 구간 색 글자 한 줄 · 실내로 옮긴 원래 훈련. */
function WorkoutNotes({ session, indoor, original }: { session: ExampleSession; indoor: string | null; original: ExampleSession }) {
  return (
    <>
      {/* 구간은 색 글자 한 줄(판 Today "워밍업 · 템포 · 쿨다운") — 막대 띠 없음 */}
      {session.segs.length > 0 && <p className="td-segs">{session.segs.map((seg, index) => <span key={seg.label} data-tone={seg.tone}>{index > 0 && <i aria-hidden="true"> · </i>}{seg.label}</span>)}</p>}
      {indoor && <p className="td-moved"><span>원래 훈련 <b>{original.title}</b>은 {indoor === "비" ? "비가 그친 날로" : "날씨 좋은 날로"}</span></p>}
    </>
  );
}

/** 폰 블록 카드 맨 위 한 줄: 예시 플랜의 오늘 훈련 이름 · 페이스 + [이 훈련 하는 법]. 블록 줄이 있으면(quiet) 단추는 보조로(주 버튼은 블록 [시작] 하나). */
function WorkoutLead({ session, indoor, example, quiet }: { session: ExampleSession; indoor: string | null; example: NonNullable<ReturnType<typeof exampleOf>>; quiet: boolean }) {
  const units = useUnits();
  const rest = session.kind === "rest";
  const pace = session.pace ? units.pace(session.pace) : null;
  return (
    <div className="td-day-lead" data-indoor={indoor || undefined}>
      <p className="td-lead-t">
        <b>{session.title}</b>
        {pace ? <span className="td-lead-p">{session.feel} <b className="num">{pace.value}</b>{pace.unit}{session.km && ` · 약 ${units.kmText(session.km)}`}</span>
          : !rest && <span className="td-lead-p">{example.strengthProgram.name} · {example.strengthProgram.week}주차</span>}
        {indoor && <span className="td-lead-wet">{indoor} · 실내로 바꿈</span>}
      </p>
      <Button variant={quiet ? "secondary" : "primary"} className="td-lead-go" href={workoutHref(session)}>{rest ? "다른 훈련 둘러보기" : "이 훈련 하는 법"}</Button>
    </div>
  );
}

function Workout({ session, indoor, original, extra, best, example }: { session: ExampleSession; indoor: string | null; original: ExampleSession; extra: ExampleSession[]; best: Run | null; example: NonNullable<ReturnType<typeof exampleOf>> }) {
  const rest = session.kind === "rest";
  const units = useUnits();
  const pace = session.pace ? units.pace(session.pace) : null;
  return (
    <section className="td-work" data-indoor={indoor || undefined} aria-labelledby="td-work-title">
      <WorkoutChips example={example} indoor={indoor} best={best} />
      <h2 id="td-work-title" className="td-work-t">{session.title}</h2>
      {pace ? (
        <p className="td-work-p"><span>{session.feel}</span><b className="num">{pace.value}</b><span>{pace.unit}</span>{session.km && <span>· 약 {units.kmText(session.km)}</span>}</p>
      ) : !rest && <p className="td-work-p"><span>{example.strengthProgram.name} · {example.strengthProgram.week}주차</span></p>}
      <WorkoutNotes session={session} indoor={indoor} original={original} />
      <WorkoutMore session={session} indoor={indoor} extra={extra} />
      <Button variant="primary" size="lg" block className="td-start" href={workoutHref(session)} iconEnd={<IconChevronRight size={18} />}>{rest ? "다른 훈련 둘러보기" : "이 훈련 하는 법"}</Button>
    </section>
  );
}

// ── L3 이번 주 요약 ──
/** 이번 주 통계 줄: 연속 칸 · 쉬는 날 보호권 · 횟수 · 거리 · 시간. 폰은 [더 보기] 안(card = 따로 카드). */
function WeekStats({ example, card = false }: { example: NonNullable<ReturnType<typeof exampleOf>>; card?: boolean }) {
  const units = useUnits();
  const doneRuns = PREVIEW_WEEK.runsDone;
  const doneKm = PREVIEW_WEEK.kmDone;
  const doneMin = PREVIEW_WEEK.minutesDone;
  const streak = example.streakWeeks;
  const body = (
    <>
      <div className="td-streak" aria-hidden="true">{Array.from({ length: streak + 1 }, (_, index) => <i key={index} data-on={index < streak || undefined} />)}</div>
      {/* ㉒ 22-W1 §65-1: open 은 매달 2장 · 칩 없음(paid 는 옛 줄). */}
      <p className="td-shield">{PREMIUM_VISIBLE ? <><span>쉬는 날 보호권 1장</span><span className="ui-meta">매달 2장 <PremiumChip /></span></> : <><span>쉬는 날 보호권 2장</span><span className="ui-meta">매달 2장</span></>}</p>
      <dl className="td-stats">
        <div><dt>이번 주 횟수</dt><dd><b className="num">{doneRuns}</b>번</dd></div>
        <div><dt>거리</dt><dd><b className="num">{units.km(doneKm).value}</b>{units.km(doneKm).unit}</dd></div>
        <div><dt>시간</dt><dd><b className="num">{Math.floor(doneMin / 60)}:{String(doneMin % 60).padStart(2, "0")}</b></dd></div>
      </dl>
    </>
  );
  return card ? <section className="ui-card td-sum td-fold-sum" aria-label={`${streak}주 연속 주 3회 · 이번 주 통계`}>{body}</section> : body;
}

function WeekSummary({ monday, dow, example, fold }: { monday: string; dow: number; example: NonNullable<ReturnType<typeof exampleOf>>; fold: boolean }) {
  const names = weekNames(monday);
  const units = useUnits();
  // 이번 주 = 예시 플랜의 한 주(이야기 속 월~일, 오늘이 마지막 칸). 달력 주가 아니라 플랜 주라 주 시작 설정으로 순서를 바꾸지 않는다.
  const per = Array.from({ length: 7 }, (_, day) => exampleDay(example, day).filter((item) => item.run));
  const km = per.map((list) => list.reduce((sum, item) => sum + (item.km ?? 0), 0));
  const doneRuns = PREVIEW_WEEK.runsDone;
  const doneKm = PREVIEW_WEEK.kmDone;
  const streak = example.streakWeeks;
  return (
    <section className="ui-card td-sum" aria-labelledby="td-sum-title">
      <div className="td-sum-hd">
        <span className="td-flame" aria-hidden="true">{streak}</span>
        <div><h2 id="td-sum-title" className="ui-card-title">{streak}주 연속 주 3회</h2><p className="ui-meta">{doneRuns >= 3 ? `이번 주 3회 채웠어요 · ${streak + 1}주째` : `이번 주 ${doneRuns}/3 · 3회 채우면 ${streak + 1}주째`}</p></div>
      </div>
      {!fold && <WeekStats example={example} />}
      {/* 이번 주 7칸(판 Today): 요일 · 거리(쉬는 날은 "쉼") · 한 날은 ✓ — 막대 그래프 없음 */}
      <ol className="td-week" aria-label={`이번 주 요일별 거리. 지금까지 ${units.kmText(doneKm)}`}>
        {km.map((value, index) => (
          <li key={names[index]} data-state={index < dow ? "done" : index === dow ? "today" : "plan"}>
            <span>{names[index]}</span>
            <b className="num">{value ? units.km(value).value : "쉼"}</b>
            <i aria-hidden="true">{index < dow && value ? <Glyph name="check" size={14} strokeWidth={3} /> : index === dow ? "오늘" : ""}</i>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── 옷차림(판 Today): 마네킹 그림 + 이름표 5 + 챙길 것 알약 3. 시각은 하루 띠에서 고른 때(없으면 좋은 때 · 지금). ──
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
type Slot = { day: 0 | 1; hour: number; name: string };

function Outfit({ fold, view, best, tomorrow, pick, todayIso, note }: { fold: boolean; view: { now: ScoredHour; days: ScoredHour[][] } | null; best: Run | null; tomorrow: boolean; pick: number | null; todayIso: string; note: string | null }) {
  // 옷 두께(가볍게 · 알맞게 · 따뜻하게)는 설정 › 표시의 "옷차림 고르기" 하나로.
  const sense = useDisplayPrefs().outfit;
  const who = useSyncExternalStore(whoSubscribe, whoRead, () => "w" as Who);
  const pickDay: 0 | 1 = tomorrow ? 1 : 0;
  const slot: Slot | null = !view ? null
    : pick != null ? { day: pickDay, hour: pick, name: `${pickDay ? "내일 " : ""}${hourLabel(pick)}` }
    : best && tomorrow ? { day: 1, hour: best.a, name: `내일 ${hourLabel(best.a)}` }
    : best && best.a > view.now.hour ? { day: 0, hour: best.a, name: hourLabel(best.a) }
    : { day: 0, hour: view.now.hour, name: "지금" };
  const hour = slot && view ? view.days[slot.day]?.find((item) => item.hour === slot.hour) ?? view.now : null;
  const fit = hour ? outfitFor(hour, sense, who) : null;
  // 그 시각에 맞는 그림(비 오는 밤 · 눈 · 폭염 포함)이 있으면 그림 + 이름표, 없으면 이름표만(lib/outfit mannequinFor).
  const look = fit ? mannequinFor(fit, who) : null;
  return (
    <section className="ui-card td-wear" aria-labelledby="td-wear-title">
      <div className="td-r-hd">
        <h2 id="td-wear-title" className="ui-card-title">오늘 옷차림</h2>
        {hour && slot && <span className="ui-meta td-wear-at">{slot.name} · 체감 {Math.round(hour.feel)}°</span>}
        <div className="td-who" role="group" aria-label="그림 속 러너">
          {(["w", "m"] as const).map((key) => <button key={key} type="button" aria-pressed={who === key} aria-label={key === "w" ? "여자 러너" : "남자 러너"} onClick={() => whoWrite(key)}>{key === "w" ? "여" : "남"}</button>)}
        </div>
        {!fold && <A className="td-more" href="/guide/what-to-wear/" aria-label="기온별 옷차림 모두 보기">모두 보기<IconChevronRight size={15} /></A>}
      </div>
      {fit && hour && look ? (
        <div className="td-wear-in">
          <Mannequin pic={look.pic} alt={`${who === "w" ? "여자" : "남자"} 러너 옷차림: ${look.tags.map((tag) => `${tag.label} ${tag.text}`).join(", ")}`} tags={look.tags} />
          <Carry todayIso={todayIso} items={carryPills(fit.conds, fit.level)} />
        </div>
      ) : note ? <p className="td-skel">{note}</p> : <div className="td-skel td-wear-wait" role="status" aria-busy="true"><span className="sr-only">옷차림 불러오는 중</span></div>}
    </section>
  );
}

/** 챙길 것 알약 3(날씨에 맞춘 것) + 내가 더 적은 것. 누르면 챙김(오늘만), [＋]로 더 적고, 내가 적은 것은 지울 수 있다. */
function Carry({ todayIso, items }: { todayIso: string; items: string[] }) {
  const carry = useCarry(todayIso);
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false);
  const list = [...items.map((name) => ({ name, mine: false })), ...carry.mine.filter((name) => !items.includes(name)).map((name) => ({ name, mine: true }))];
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (carry.add(text)) { setText(""); setAdding(false); }
    else if (text.trim()) toast("이미 있어요");
  };
  return (
    <div className="td-carry">
      <h3 className="sr-only">챙길 것</h3>
      <ul aria-label="챙길 것">
        {list.map((item) => {
          const on = carry.done.includes(item.name);
          return (
            <li key={item.name} data-mine={item.mine || undefined}>
              <button type="button" className="td-carry-pill" aria-pressed={on} onClick={() => carry.toggle(item.name)}>
                <Glyph name={on ? "check" : carryGlyph(item.name)} size={17} /><b>{item.name}</b>
              </button>
              {item.mine && <button type="button" className="td-carry-x" aria-label={`${item.name} 지우기`} onClick={() => carry.remove(item.name)}>×</button>}
            </li>
          );
        })}
        {!adding && <li><button type="button" className="td-carry-plus" aria-label="챙길 것 더 적기" aria-expanded={false} onClick={() => setAdding(true)}><Glyph name="plus" size={18} /></button></li>}
      </ul>
      {adding && (
        <form className="td-carry-add" onSubmit={submit}>
          <label htmlFor="td-carry-in" className="sr-only">챙길 것 더 적기</label>
          <input id="td-carry-in" value={text} maxLength={40} onChange={(event) => setText(event.target.value)} placeholder="예: 이어폰" autoComplete="off" autoFocus />
          <button type="submit" className={buttonClass({ variant: "secondary" })}>더하기</button>
        </form>
      )}
    </div>
  );
}

// ── 이번 주말 대회 한 줄(판 Today "이번 주말 대회 · D-3"): 내 동네에서 가장 가까운 이번 주말 대회, 없으면 다음 주말, 그것도 없으면 칸 없음 ──
function WeekendRace({ region, todayIso }: { region: Region; todayIso: string }) {
  const hit = weekendRaceNear(todayIso, region);
  if (!hit) return null;
  const { race, next, days } = hit;
  return (
    <A className="ui-card td-race" href={`/races/${race.id}/`}>
      <span className="td-race-ic" aria-hidden="true"><Glyph name="flag" size={22} strokeWidth={2} /></span>
      <span className="td-race-t"><small>{next ? "다음 주말 대회" : "이번 주말 대회"}</small><b>{race.name}</b></span>
      <b className="num td-race-d">{days === 0 ? "오늘" : `D-${days}`}</b>
    </A>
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
type Near = { place: (typeof PLACES)[number]; km: number };
/** 동네에서 가까운 달리기 장소 4곳. */
const nearPlaces = (region: Region): Near[] => [...PLACES].map((place) => ({ place, km: distanceKm(region, place) })).sort((a, b) => a.km - b.km).slice(0, 4);

/** map: 지도(PC) · false = 자리만(폰 여부를 아직 모름, 폰이면 CSS 가 가림) · null = 지도 칸 없음(폰 — [더 보기] 안). */
function NearCourses({ region, picked, near, chosen, onPick, map }: { region: Region; picked: boolean; near: Near[]; chosen: string | null; onPick: (id: string) => void; map: ReactNode | false | null }) {
  const units = useUnits();
  const setPickId = onPick;
  return (
    <section className="ui-card td-near" aria-labelledby="td-near-title">
      <div className="td-r-hd"><h2 id="td-near-title" className="ui-card-title">가까운 달리기 코스</h2><span className="ui-meta">{picked ? `${region.label}에서 가까운 순` : `기본 동네 ${region.label}에서 가까운 순`}</span></div>
      <div className="td-near-in">
        {map !== null && <div className="td-near-map" data-fitcheck-skip>{map || null}</div>}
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
