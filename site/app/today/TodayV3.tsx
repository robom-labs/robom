"use client";
// 오늘(시안 2판 TodayA · TodayB · PcA). 폰: 날짜 · 동네 칩 → 큰 기온 · 날씨 → 옷걸이 줄 → 시간 다섯 칸 → 바람 · 먼지 · 해넘이.
// 시간 칸을 누르면 그 시각으로(날짜 옆 [지금]으로 돌아옴). 옷걸이 줄을 누르면 옷차림 자세히(큰 옷 하나 + 나머지 타일).
// PC(≥1024): 왼쪽 큰 기온 · 달리기 좋은 때 · 값 셋 · 큰 옷걸이 줄 · 한 시간 칸 줄, 오른쪽 훈련(이번 주) · 대회(D-day).
// 날씨는 고른 동네의 진짜 예보(lib/use-weather). 설명 글 · 가운뎃점 없음.
import { useMemo, useState } from "react";
import { A } from "@/components/ui";
import { Glyph, type GlyphName } from "@/components/sky/glyphs";
import { WearOne, WearRail, WEAR_NAME } from "@/components/outfit/WearRail";
import { SequenceHost } from "@/components/sequence/SequenceHost";
import { openOverlay } from "@/components/shell/overlay-bus";
import { chipOf } from "@/components/region/RegionChip";
import { useWhere } from "@/lib/here";
import { REGIONS, findRegion, isNation, migrateRegionKey, type Region } from "@/data/regions";
import { getRace } from "@/data/races";
import { weekday } from "@/lib/dates";
import { useRegion } from "@/lib/region-store";
import { useRunner, exampleOf } from "@/lib/runner";
import { useDisplayPrefs } from "@/lib/prefs/display";
import { useRaceAlerts } from "@/lib/race-prefs";
import { exampleDay, pmWord, topWindows } from "@/lib/today-model";
import { isDark, skyCond, sunHours } from "@/lib/today-sky";
import { wearFor, type WearKey } from "@/lib/outfit-v3";
import { useKoreaClock, useToday } from "@/lib/use-today";
import { useWeather, weatherFailText } from "@/lib/use-weather";
import { windText } from "@/lib/weather/kma-level";
import type { ScoredHour } from "@/lib/score";
import { TODAY_DEFAULT_REGION } from "./TodayScreen";

const WORD: Record<string, string> = { clear: "맑음", cloud: "구름 조금", overcast: "흐림", rain: "비", snow: "눈", fog: "안개" };
const iconOf = (cond: string, night: boolean): GlyphName => (cond === "rain" ? "rain" : cond === "snow" ? "snow" : cond === "fog" ? "fog" : cond === "clear" ? (night ? "moon" : "sun") : "cloud");
const hhmm = (h: number) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`;
const t0 = (v: number) => `${Math.round(v)}°`;

type Cell = { hour: number; day: 0 | 1; w: ScoredHour };

export function TodayV3() {
  const chosen = useRegion();
  const runner = useRunner();
  const where = useWhere();
  const memberRegion = runner.status === "member" && runner.me.regionLabel ? findRegion(migrateRegionKey(runner.me.regionLabel)) ?? REGIONS.find((item) => item.label === runner.me.regionLabel) ?? null : null;
  const region: Region = !isNation(chosen) ? chosen : memberRegion ?? findRegion(TODAY_DEFAULT_REGION) ?? chosen;
  const weather = useWeather(region);
  const todayIso = useToday();
  const clock = useKoreaClock();
  const sense = useDisplayPrefs().outfit;
  const [pick, setPick] = useState<Cell | null>(null);
  const [wearOpen, setWearOpen] = useState(false);
  const view = weather.status === "ready" ? weather.view : null;
  const sun = sunHours(region.lat, region.lng, todayIso);
  const chip = chipOf(where);
  const dongName = chip.mode === "none" ? region.label.split(" ").pop() ?? region.label : chip.label;

  // 시간 칸: 지금 + 3시간마다 넷(폰), 지금부터 23시까지 한 시간마다(PC). 오늘 칸이 모자라면 내일로.
  const cells = useMemo(() => {
    if (!view) return { phone: [] as Cell[], pc: [] as Cell[] };
    const now = view.now.hour;
    const at = (h: number): Cell | null => { const day: 0 | 1 = h >= 24 ? 1 : 0; const hour = h % 24; const w = view.days[day]?.find((item) => item.hour === hour); return w ? { hour, day, w } : null; };
    const first = Math.ceil((now + 1) / 3) * 3;
    const phone = [at(now), ...[0, 3, 6, 9].map((k) => at(first + k))].filter((c): c is Cell => Boolean(c));
    const pc = Array.from({ length: Math.max(8, 24 - now) }, (_, k) => at(now + k)).filter((c): c is Cell => Boolean(c)).slice(0, 18);
    return { phone, pc };
  }, [view]);
  const best = useMemo(() => {
    if (!view) return null;
    const top = topWindows(view.days, view.now.hour);
    const a = top.ranks[0]?.a;
    const day: 0 | 1 = top.tomorrow ? 1 : 0;
    const w = a == null ? null : view.days[day]?.find((item) => item.hour === a) ?? null;
    // 밤에는 내일 아침이 가장 좋을 수 있어요: 날(day)까지 들고 있어야 눌렀을 때 그 시각이 열려요.
    return w ? ({ hour: w.hour, day, w } as Cell) : null;
  }, [view]);
  const bestPhone = cells.phone.slice(1).reduce<Cell | null>((acc, c) => (!acc || c.w.score > acc.w.score ? c : acc), null);

  const shown = pick?.w ?? view?.now ?? null;
  const shownHour = pick ? pick.hour : view?.now.hour ?? clock?.hour ?? 12;
  const night = isDark(shownHour + 0.5, sun);
  const cond = shown ? skyCond(shown) : "clear";
  const items: WearKey[] = shown ? wearFor({ feel: shown.feel, rainy: cond === "rain" || cond === "snow", night }, sense) : [];
  // 고른 시각이 내일이면 날짜도 내일(시안 TodayA: "12월 21일 15시").
  const shownIso = pick?.day ? new Date(Date.parse(`${todayIso}T12:00:00Z`) + 864e5).toISOString().slice(0, 10) : todayIso;
  const dateText = `${+shownIso.slice(5, 7)}월 ${+shownIso.slice(8, 10)}일 ${pick ? `${pick.hour}시` : `${weekday(todayIso)}요일`}`;
  const dust = shown ? pmWord(shown.pm25 ?? null) : null;
  const values: [GlyphName, string, string][] = shown ? [
    ["wind", "바람", windText(shown)],
    dust ? ["fog", "먼지", dust] : ["drop", "비", `${Math.round(shown.pop)}%`],
    ["sun", "해넘이", hhmm(sun.set)],
  ] : [];
  const cellLabel = (c: Cell, i: number) => (i === 0 && !c.day && c.hour === view?.now.hour ? "지금" : `${c.hour}시`);

  const strip = (list: Cell[], wide: boolean) => (
    <div className={`t3-hours${wide ? " t3-hours--pc" : ""}`} role="group" aria-label="시간마다 날씨">
      {list.map((c, i) => {
        const on = pick ? pick.hour === c.hour && pick.day === c.day : i === 0;
        const isBest = wide ? best?.hour === c.hour && best.day === c.day : bestPhone?.hour === c.hour && bestPhone.day === c.day;
        return (
          <button key={`${c.day}-${c.hour}`} type="button" className="t3-h" aria-pressed={on} data-best={isBest || undefined} data-picked={(pick && on) || undefined} onClick={() => setPick(i === 0 ? null : c)}>
            <span>{cellLabel(c, i)}</span>
            <Glyph name={iconOf(skyCond(c.w), isDark(c.hour + 0.5, sun))} size={22} />
            <b>{t0(c.w.temp)}</b>
          </button>
        );
      })}
    </div>
  );

  const head = (
    <div className="t3-head">
      <p className="t3-date">{dateText}</p>
      {pick && <button type="button" className="t3-now" onClick={() => setPick(null)}><span className="t3-pill"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" /></svg>지금</span></button>}
      <button type="button" className="t3-dong" onClick={() => openOverlay("region")} aria-label={`동네 ${dongName}, 바꾸기`}><span className="t3-pill">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21c-4.5-5-6.5-8-6.5-11a6.5 6.5 0 0 1 13 0c0 3-2 6-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></svg>
        <span>{dongName}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </span></button>
    </div>
  );

  const hero = shown && (
    <div className="t3-hero">
      <b className="num t3-temp">{t0(shown.temp)}</b>
      <div className="t3-sky">
        <Glyph name={iconOf(cond, night)} size={40} strokeWidth={2} className="t3-sky-ic" />
        <b>{WORD[cond] ?? "맑음"}</b>
        <span>체감 {t0(shown.feel)}</span>
      </div>
    </div>
  );

  const railCard = (big: number, cls: string) => (
    <button type="button" className={`t3-rail ${cls}`} onClick={() => setWearOpen(true)} aria-label={`옷차림 자세히: ${items.map((key) => WEAR_NAME[key]).join(", ")}`}>
      <WearRail items={items} big={big} start={cls === "t3-rail--pc" ? 560 : 292} className="t3-rail-art" />
      <svg className="t3-rail-go" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
    </button>
  );

  // 기다림 → 날씨 화면은 key 를 달리해 통째로 갈아요. 같은 자리의 같은 태그(동네 칩 button ↔ 옷차림 띠 button)를
  // React 가 이어 쓰면 브라우저가 그 단추가 크게 움직였다고 재서(CLS) 화면은 그대로인데 밀림 점수가 올라가요.
  if (!view) {
    return (
      <div className="t3" key="wait">
        <h1 className="sr-only">오늘</h1>
        <SequenceHost />
        {head}
        {weather.status === "error"
          ? <div className="t3-fail" role="status" data-copy="error"><b>{weatherFailText(weather, "날씨를 못 불러왔어요")}</b>{!weather.pending && <button type="button" className="t3-retry" onClick={weather.retry}>다시 시도</button>}</div>
          : <div className="t3-wait" role="status" aria-busy="true"><span className="sr-only">날씨 불러오는 중</span><i /><i /><i /><i /></div>}
      </div>
    );
  }

  return (
    <div className="t3" key="ready">
      <h1 className="sr-only">오늘</h1>
      <SequenceHost />
      <div className="t3-main">
        {head}
        <div className="t3-top">
          {hero}
          {best && (
            <button type="button" className="t3-best" onClick={() => setPick(best.day === 0 && best.hour === view.now.hour ? null : best)}>
              <Glyph name={iconOf(skyCond(best.w), false)} size={28} />
              <span><small>달리기 좋은 때</small><b>{best.hour}시</b></span>
              <b className="t3-best-t">{t0(best.w.temp)}</b>
            </button>
          )}
          <ul className="t3-vals">
            {values.map(([icon, name, value]) => (
              <li key={name}><span><Glyph name={icon} size={16} />{name}</span><b data-good={value === "좋음" || undefined}>{value}</b></li>
            ))}
          </ul>
        </div>
        {railCard(1.2, "t3-rail--phone")}
        {railCard(2.2, "t3-rail--pc")}
        <div className="t3-strip-phone">{strip(cells.phone, false)}</div>
        <div className="t3-strip-pc">{strip(cells.pc, true)}</div>
      </div>
      <TodaySide todayIso={todayIso} />
      {wearOpen && <WearSheet items={items} temp={shown ? t0(shown.temp) : ""} icon={iconOf(cond, night)} onClose={() => setWearOpen(false)} />}
    </div>
  );
}

/** 옷차림 자세히(시안 TodayB 「옷걸이 줄을 누르면」): 큰 옷 하나 + 나머지 타일 둘씩. 뒤로 = 닫기. */
function WearSheet({ items, temp, icon, onClose }: { items: WearKey[]; temp: string; icon: GlyphName; onClose: () => void }) {
  const main = items.find((key) => ["windbreaker", "jacket", "raincoat", "vest"].includes(key)) ?? items.find((key) => ["longsleeve", "tee", "singlet"].includes(key)) ?? items[0];
  const rest = items.filter((key) => key !== main);
  return (
    <div className="t3-sheet" role="dialog" aria-modal="true" aria-label="옷차림">
      <div className="t3-sheet-top">
        <button type="button" className="t3-back" onClick={onClose} aria-label="뒤로"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg></button>
        <b>옷차림</b>
        <span className="t3-sheet-t"><Glyph name={icon} size={18} />{temp}</span>
      </div>
      <div className="t3-sheet-in">
        <div className="t3-tile t3-tile--big"><WearOne name={main} size={150} /><span>{WEAR_NAME[main]}</span></div>
        <div className="t3-tiles">
          {rest.map((key) => <div key={key} className="t3-tile"><WearOne name={key} size={88} /><span>{WEAR_NAME[key]}</span></div>)}
        </div>
      </div>
    </div>
  );
}

const KIND_COLOR: Record<string, string> = { easy: "#2e9e62", long: "#0e7350", tempo: "#ee8a1f", interval: "#e0412f", recovery: "#2f6fd6", gymA: "#7b4fd6", gymB: "#7b4fd6" };
const KIND_NAME: Record<string, string> = { easy: "이지런", long: "롱런", tempo: "템포런", interval: "인터벌", recovery: "회복주", gymA: "근력", gymB: "근력" };

/** PC 오른쪽: 이번 주 훈련 · 알림 켠 대회 D-day. */
function TodaySide({ todayIso }: { todayIso: string }) {
  const runner = useRunner();
  const ex = exampleOf(runner);
  const alerts = useRaceAlerts();
  const race = [...new Set(alerts)].map((id) => getRace(id)).filter((r) => r && r.date && r.date >= todayIso).sort((a, b) => (a!.date! < b!.date! ? -1 : 1))[0] ?? null;
  const days = useMemo(() => {
    const monday = new Date(Date.UTC(+todayIso.slice(0, 4), +todayIso.slice(5, 7) - 1, +todayIso.slice(8, 10)));
    const dow = (monday.getUTCDay() + 6) % 7;
    monday.setUTCDate(monday.getUTCDate() - dow);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday); d.setUTCDate(monday.getUTCDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const s = ex ? exampleDay(ex, i)[0] ?? null : null;
      return { iso, s, today: iso === todayIso };
    });
  }, [todayIso, ex]);
  const dDay = race?.date ? Math.round((Date.UTC(+race.date.slice(0, 4), +race.date.slice(5, 7) - 1, +race.date.slice(8, 10)) - Date.UTC(+todayIso.slice(0, 4), +todayIso.slice(5, 7) - 1, +todayIso.slice(8, 10))) / 86_400_000) : null;
  return (
    <aside className="t3-side">
      {ex && (
        <A className="t3-card t3-week" href="/plan/">
          <small>훈련</small>
          <ol>
            {days.map(({ iso, s, today }) => {
              const rest = !s || s.kind === "rest";
              const amount = !s || rest ? "" : s.km && (s.kind === "long" || s.kind === "easy") && s.km >= 10 ? `${s.km}km` : `${s.minutes}분`;
              return (
                <li key={iso} data-today={today || undefined}>
                  <b>{weekday(iso)}</b><span className="t3-d">{+iso.slice(8, 10)}</span>
                  <i style={{ background: rest ? "transparent" : KIND_COLOR[s!.kind] ?? "#8a96a8" }} data-rest={rest || undefined} />
                  <span className="t3-k">{rest ? (s ? "쉼" : "") : KIND_NAME[s!.kind] ?? s!.short}</span>
                  <span className="t3-a">{amount}</span>
                </li>
              );
            })}
          </ol>
        </A>
      )}
      {race && dDay != null && (
        <A className="t3-card t3-race" href={`/races/${race.id}/`}>
          <small>대회</small>
          <div><b className="num">D-{dDay}</b><span><b>{race.name}</b><small>{+race.date!.slice(5, 7)}월 {+race.date!.slice(8, 10)}일</small></span></div>
        </A>
      )}
    </aside>
  );
}
