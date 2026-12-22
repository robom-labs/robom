"use client";
// 훈련 화면의 값 · 저장 · 계산 하나. PC · 태블릿 · 모바일 화면은 여기서 돌려주는 것만 읽고 불러요.
// 저장은 모두 이 기기: 달력 = robom:days:v1 · 지금 기록 = robom:me:v1 · 프로그램 = robom:plan:v2 · 설정 = robom:train-week:v1.
// 근력의 자리 · 도구(설정 › 근력)는 읽기만 해요: robom:strength:setup:v1.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { DONE_EVENT, DONE_STORAGE_KEY, parseDone } from "@/app/today/day-model";
import { useDays, useLogRuns, useMe } from "@/components/train/fit/hooks";
import { toast } from "@/components/ui";
import { useAccountSynced } from "@/components/account/use-server-save";
import { subscribeKit, todaySetup } from "@/lib/blocks/kit-store";
import { readDays, writeDays, type Days } from "@/lib/blocks/store";
import { DAY_SETS, MAX_DAYS, MIN_DAYS } from "@/lib/plan-engine";
import { addDaysIso, calendarWeekNumber, sundayIndex, SUNDAY_FIRST, weekSunday } from "@/lib/dates";
import { KIT_SETUPS, setupKey, STAND_NONE } from "@/lib/kit/filter";
import { readMe, saveMe } from "@/lib/me-values";
import { clearPlan, parseStored, PLAN_STORAGE_KEY, subscribePlan, writePlan } from "@/lib/plan-store/store";
import { useMyRace, useMyRaceDistance, useRacePrefsExample } from "@/lib/race-prefs";
import { useDisplayPrefs } from "@/lib/prefs/display";
import { kindOf } from "@/lib/records/quick";
import { gymGroups, gymItem } from "@/lib/train-week/gym";
import { runItem, TAGS } from "@/lib/train-week/item";
import { LIBRARY, type LibraryRun } from "@/lib/train-week/library";
import { workoutId } from "@/data/workout-links";
import { menuOf } from "@/lib/train-week/menu";
import { myRunItem } from "@/lib/train-week/mine";
import { makeProgram, programGym, programGymBlockId, programLap, programOn, programRun, programWeeks, weekChoices } from "@/lib/train-week/program";
import {
  abilityOf, distOf, GYM_STEPS, limitsOf, MENU_MAX, MENU_MIN, parseSettings, readSettings, readSettingsRaw, recordView, RUN_STEPS, saveSettings, subscribeSettings, WEEK_MAX, WEEK_MIN,
  type Ability, type Settings,
} from "@/lib/train-week/settings";
import { programCell, todayView as viewOfToday } from "@/lib/train-week/today";
import { distForRace, readRaceAsk } from "@/lib/train-week/race-link";
import { tellTrainTab } from "@/lib/train-week/tab-now";
import type { DistKey, Payload, ProgramDraft, RunItem, Selected, Tab, TagKey, TrainWeekApi } from "@/lib/train-week/types";
import { blockOfGym, clearDay, copyLastWeek, fillWeek, itemOfBlock, lastDay, logLines, moveDay, partsOf, putGym, putRun, takeBlock, weekOf, type CellInput, type DoneMarks } from "@/lib/train-week/week";
import { useIsClient, useToday } from "@/lib/use-today";

/** 대회 화면에서 고른 내 대회를 프로그램에 쓰려고 서버가 넘겨 주는 짧은 목록. */
export type RaceLite = { id: string; name: string; date: string };

const UNDO_MS = 6000;
const PAST_WEEKS = 8;
const LIBRARY_SHORT = 6;
const FAMILY_ORDER: readonly TagKey[] = ["jog", "wr", "tp", "bu", "iv", "hl", "ls", "rc", "rp", "wk"];
const none = () => "";
const readKey = (key: string) => { try { return window.localStorage.getItem(key) ?? ""; } catch { return ""; } };

const subscribeHash = (callback: () => void) => { window.addEventListener("hashchange", callback); return () => window.removeEventListener("hashchange", callback); };
const readHash = () => { try { return decodeURIComponent(window.location.hash.slice(1)); } catch { return ""; } };
const readSearch = () => window.location.search;
const HASH_TAB: Record<string, Tab> = { plan: "plan", run: "run", diet: "run", strength: "gym", gym: "gym", program: "program" };
const libraryOf = (id: string) => LIBRARY.find((item) => item.id === id) ?? null;

const subscribeDone = (callback: () => void) => {
  const onStorage = (event: StorageEvent) => { if (event.key === null || event.key === DONE_STORAGE_KEY) callback(); };
  window.addEventListener(DONE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(DONE_EVENT, callback); window.removeEventListener("storage", onStorage); };
};

/** 이 기기에서 훈련을 담거나 프로그램을 시작한 적이 있나(뺀 것도 세요). */
const started = () => { const { lines, gone } = readDays(); return gone.length > 0 || lines.some((line) => line.blocks.length > 0) || readKey(PLAN_STORAGE_KEY) !== ""; };

const libraryItem = (item: LibraryRun, ability: Ability): RunItem => runItem({ ability, tag: item.tag, name: item.name, steps: item.steps, min: item.min, source: "named", ref: item.id });
const distOfLabel = (label: string | null): DistKey | null =>
  !label ? null : /하프|21/.test(label) ? "half" : /풀|42/.test(label) ? "full" : /10/.test(label) ? "10k" : /^5|5k/i.test(label) ? "5k" : null;

type Undo = { lines: Days["lines"]; gone: Days["gone"]; plan: string | null } & Pick<Settings, "pick" | "skip" | "skipGym">;
/** race 가 null 이면 아직 안 고른 것: 대회에서 넘어왔으면 그 대회, 아니면 주 수. */
type Draft = { dist: DistKey | null; weeks: number | null; race: boolean | null; days: number[] | null };

export function useTrainWeek(start: Tab, races: readonly RaceLite[] = []): TrainWeekApi {
  const ready = useIsClient();
  const today = useToday();

  // ── 기기 값 ──
  const days = useDays();
  const me = useMe();
  const runs = useLogRuns();
  const rawSettings = useSyncExternalStore(subscribeSettings, readSettingsRaw, none);
  const settings = useMemo(() => parseSettings(rawSettings), [rawSettings]);
  const rawPlan = useSyncExternalStore(subscribePlan, () => readKey(PLAN_STORAGE_KEY), none);
  const stored = useMemo(() => parseStored(rawPlan || null), [rawPlan]);
  const rawDone = useSyncExternalStore(subscribeDone, () => readKey(DONE_STORAGE_KEY), none);
  const placeKey = useSyncExternalStore(subscribeKit, () => setupKey(todaySetup(today)), none);
  const setup = KIT_SETUPS.find((item) => setupKey(item) === placeKey) ?? STAND_NONE;
  const { unit, pace: paceLook } = useDisplayPrefs();
  const ability = useMemo(() => abilityOf(settings, me, { unit, pace: paceLook }), [settings, me, unit, paceLook]);
  const record = useMemo(() => recordView(settings, me), [settings, me]);
  const marks = useMemo<DoneMarks>(() => ({
    runDates: new Set(runs.filter((run) => kindOf(run) !== "strength").map((run) => run.date)),
    gymDates: new Set(runs.filter((run) => kindOf(run) === "strength").map((run) => run.date)),
    blockIds: new Set(parseDone(rawDone || null, today).ids),
    logs: logLines(runs, { unit, pace: paceLook }),
  }), [runs, rawDone, today, unit, paceLook]);

  // ── 탭 · 펼친 것(주소의 # 가 바뀌면 그쪽이 먼저) ──
  const hash = useSyncExternalStore(subscribeHash, readHash, none);
  const [picked, setPicked] = useState<{ tab: Tab; hash: string } | null>(null);
  const linked = useMemo(() => libraryOf(workoutId(hash)), [hash]);
  const tab = picked && picked.hash === hash ? picked.tab : HASH_TAB[hash] ?? (linked || hash ? "run" : start);
  const [sel, setSel] = useState<{ value: Selected; hash: string } | null>(null);
  const select = useCallback((value: Selected) => setSel({ value, hash: readHash() }), []);
  const setTab = useCallback((next: Tab) => {
    // 새로 고침 · 주소 복사에도 같은 탭이 열리게 주소의 # 만 바꿔요(뒤로 가기 칸은 늘리지 않음).
    try { window.history.replaceState(window.history.state, "", `#${next}`); } catch { /* 주소를 못 바꿔도 탭은 바뀌어요 */ }
    const at = readHash();
    setPicked({ tab: next, hash: at });
    setSel({ value: null, hash: at });
  }, []);
  useEffect(() => { tellTrainTab(tab); }, [tab]);
  useEffect(() => () => tellTrainTab(null), []);

  // ── 저장 ──
  const [openAs, setOpenAs] = useState<boolean | null>(null);
  /** 처음 담거나 채우면 내 기록 판을 접어요. 직접 펼친 판은 그대로 둬요. */
  const foldRecord = useCallback(() => setOpenAs((was) => was ?? false), []);
  const [undoOf, setUndoOf] = useState<Undo | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);
  const remember = useCallback((value: Undo | null) => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = value ? window.setTimeout(() => setUndoOf(null), UNDO_MS) : null;
    setUndoOf(value);
  }, []);
  const failed = useCallback(() => toast("저장하지 못했어요. 저장 공간을 확인해 주세요"), []);
  /** 달력 · 오늘 고른 쪽을 같이 바꾸고 바로 전 것을 한 번 기억해요. */
  const change = useCallback((edit: (days: Days) => Days, patch: Partial<Pick<Settings, "pick" | "skip" | "skipGym">> = {}): boolean => {
    const before = readDays();
    const old = readSettings();
    const after = edit(before);
    const touched = Object.keys(patch).length > 0;
    if (after === before && !touched) return true;
    const wrote = after === before || writeDays(after);
    const ok = wrote && (!touched || saveSettings(patch));
    if (!ok) failed();
    // 하나도 저장되지 않았으면 되돌릴 것도 없어요.
    if (!wrote || (!ok && after === before)) return false;
    if (ok && after !== before) foldRecord();
    remember({ lines: before.lines, gone: before.gone, pick: old.pick, skip: old.skip, skipGym: old.skipGym, plan: null });
    return ok;
  }, [failed, foldRecord, remember]);
  const undo = useCallback(() => {
    if (!undoOf) return;
    writeDays({ ...readDays(), lines: undoOf.lines, gone: undoOf.gone, undo: null });
    saveSettings({ pick: undoOf.pick, skip: undoOf.skip, skipGym: undoOf.skipGym });
    if (undoOf.plan !== null) { const plan = parseStored(undoOf.plan || null); if (plan) writePlan(plan); else clearPlan(); }
    remember(null);
  }, [remember, undoOf]);
  const keep = useCallback((patch: Partial<Settings>) => { if (!saveSettings(patch)) failed(); }, [failed]);

  // ── 내 기록 ──
  const [firstFresh] = useState(() => typeof window !== "undefined" && recordView(readSettings(), readMe()).fresh && !started());
  // 처음 여는 기기라도 다른 기기에서 넣은 기록이 계정으로 들어오면 판을 접어요(여기서 직접 넣는 중이면 펼친 그대로).
  const [typed, setTyped] = useState(false);
  const synced = useAccountSynced();
  const recordOpen = openAs ?? (firstFresh && (typed || !synced || record.fresh));
  const setRecordOpen = useCallback((open: boolean) => { setOpenAs(open); if (!open && !readSettings().set) keep({ set: true }); }, [keep]);
  const setRecord = useCallback<TrainWeekApi["setRecord"]>((patch) => {
    setTyped(true);
    const old = readSettings();
    const mode = patch.mode ?? old.mode;
    const dist = patch.dist ?? old.dist;
    const next: Partial<Settings> = { mode, dist, set: true };
    if (patch.perWeek !== undefined) next.perWeek = Math.max(WEEK_MIN, Math.min(WEEK_MAX, patch.perWeek));
    if (patch.goal !== undefined) { if (mode === "rec") next.goals = { ...old.goals, [dist]: patch.goal }; else next.goalRun = patch.goal === null ? null : RUN_STEPS.reduce((best, step) => (Math.abs(step - patch.goal!) < Math.abs(best - patch.goal!) ? step : best), RUN_STEPS[0] as number); }
    if (patch.now !== undefined) {
      if (mode === "rec") {
        const { lo, hi } = limitsOf(dist);
        const now = Math.max(lo, Math.min(hi, Math.round(patch.now)));
        const goal = recordView(old, readMe()).goal;
        if (!saveMe({ ...readMe(), race: { km: distOf(dist).km, sec: now * 60, date: today } })) failed();
        // 목표는 그대로 두되, 적어 둔 목표가 없으면 지금 보이던 목표를 남겨요(한 칸 누를 때마다 목표가 따라 움직이지 않게).
        if (old.goals[dist] === undefined) next.goals = { ...old.goals, [dist]: goal };
      } else next.run = RUN_STEPS.reduce((best, step) => (Math.abs(step - patch.now!) < Math.abs(best - patch.now!) ? step : best), RUN_STEPS[0] as number);
    }
    keep(next);
  }, [failed, keep, today]);
  const stepList = (value: number, by: 1 | -1) => (by > 0 ? RUN_STEPS.find((step) => step > value) : [...RUN_STEPS].reverse().find((step) => step < value)) ?? value;
  const stepNow = (by: 1 | -1) => setRecord({ now: record.mode === "rec" ? record.now + by : stepList(record.now, by) });
  const stepGoal = (by: 1 | -1) => { if (record.goal !== null) setRecord({ goal: record.mode === "rec" ? record.goal + by : stepList(record.goal, by) }); };

  // ── 프로그램 ──
  const on = stored ? programOn(stored, today) : null;
  const active = on ? stored : null;
  const raceId = useMyRace();
  const raceLabel = useMyRaceDistance(raceId);
  const { mine: exampleRace } = useRacePrefsExample();
  const search = useSyncExternalStore(subscribeHash, readSearch, none);
  const ask = useMemo(() => readRaceAsk(search), [search]);
  // 대회 상세에서 [이 대회로 프로그램 짜기]로 넘어왔으면 그 대회가 내 대회보다 먼저예요.
  const askedRace = useMemo(() => {
    const known = ask?.race ? races.find((item) => item.id === ask.race) ?? null : null;
    const race = known ?? (ask && !ask.race && ask.date ? { id: "", name: "", date: ask.date } : null);
    return race && race.date > today ? { ...race, weeks: calendarWeekNumber(today, race.date) } : null;
  }, [ask, races, today]);
  const askedDist = useMemo(
    () => (ask ? distForRace(ask.dists, raceId === ask.race ? distOfLabel(raceLabel) : null, settings.dist, today, askedRace?.date ?? null, ability.rec) : null),
    [ability.rec, ask, askedRace, raceId, raceLabel, settings.dist, today],
  );
  const myRace = useMemo(() => {
    if (askedRace) return { ...askedRace, dist: askedDist };
    const race = exampleRace ? null : races.find((item) => item.id === raceId) ?? null;
    return race && race.date > today ? { ...race, weeks: calendarWeekNumber(today, race.date), dist: distOfLabel(raceLabel) } : null;
  }, [askedDist, askedRace, exampleRace, raceId, raceLabel, races, today]);
  const [pickedWeek, setPickedWeek] = useState<number | null>(null);
  const [draft, setDraftState] = useState<Draft>({ dist: null, weeks: null, race: null, days: null });
  const setDraft = useCallback<TrainWeekApi["setDraft"]>((patch) => {
    setDraftState((old) => ({ dist: patch.dist ?? old.dist, weeks: patch.weeks ?? old.weeks, race: patch.race ?? (patch.weeks !== undefined ? false : old.race), days: patch.days ?? old.days }));
    setPickedWeek(null);
  }, []);
  const draftView = useMemo<{ view: ProgramDraft; made: ReturnType<typeof makeProgram> | null }>(() => {
    const byRace = draft.race ?? !!askedRace;
    const dist = draft.dist ?? askedDist ?? (byRace ? myRace?.dist : null) ?? settings.dist;
    const choices = weekChoices(dist, ability.rec);
    const weeks = draft.weeks !== null && choices.includes(draft.weeks) ? draft.weeks : choices.includes(8) ? 8 : choices[0];
    const race = myRace ? { date: myRace.date, name: myRace.name, weeks: myRace.weeks } : null;
    const period: ProgramDraft["period"] = byRace && race ? { kind: "race", date: race.date, name: race.name } : { kind: "weeks", weeks };
    const days = draft.days ?? [...DAY_SETS[Math.max(MIN_DAYS, Math.min(MAX_DAYS, settings.perWeek))]];
    if (!ready) return { view: { dist, period, weekChoices: choices, race, problem: "", days }, made: null };
    const same = settings.dist === dist && ability.rec;
    const made = makeProgram({
      dist, period: period.kind === "race" ? { kind: "race", date: period.date } : period, today, perWeek: days.length, weekdays: days, runMin: ability.run,
      nowSec: ability.record ? Math.round(recordView({ ...settings, dist }, me).now * 60) : null,
      goalSec: same ? ability.goalSec : ability.rec ? goalSecOf(settings, me, dist) : null,
    });
    return { view: { dist, period, weekChoices: choices, race, problem: made.ok ? "" : made.problem, days }, made };
  }, [ability, askedDist, askedRace, draft, me, myRace, ready, settings, today]);
  const shownPlan = active ?? (draftView.made?.ok ? draftView.made.stored : null);
  const programGymOn = settings.programGym;
  const together = useMemo(() => programGym(programGymOn, setup), [programGymOn, setup]);
  const program = useMemo(() => {
    const weeks = shownPlan ? programWeeks(shownPlan, today, together).map((week) => ({
      ...week, days: week.days.map((day) => ({ ...day, done: day.done || (!!active && !!day.run && day.date <= today && marks.runDates.has(day.date)) })),
    })) : [];
    // 등록한 것이 있어도 [다른 프로그램]에서 고르는 것을 미리 볼 수 있게.
    const next = active && draftView.made?.ok ? programWeeks(draftView.made.stored, today, together) : null;
    const preview = next ? { weeks: next, lap: programLap(next) } : null;
    // 대회에서 넘어왔는데 그 대회로 등록한 것이 아니면 고르기 칸부터.
    const asked = !!ask && !(on && askedRace && on.raceDate === askedRace.date);
    return { on, draft: draftView.view, weeks, lap: programLap(weeks), gym: programGymOn, preview, asked };
  }, [active, ask, askedRace, draftView, marks, on, programGymOn, shownPlan, today, together]);
  const thisWeek = program.weeks.find((week) => week.now)?.n ?? program.weeks[0]?.n ?? 1;
  const programWeek = pickedWeek !== null && program.weeks.some((week) => week.n === pickedWeek) ? pickedWeek : thisWeek;
  const register = useCallback(() => {
    if (!draftView.made?.ok) return;
    const old = readSettings();
    const before = readDays();
    const plan = readKey(PLAN_STORAGE_KEY);
    if (!writePlan(draftView.made.stored)) { failed(); return; }
    saveSettings({ skip: null, skipGym: null });
    foldRecord();
    // 등록했으면 주소에 남은 대회 부탁은 지워요(새로 고쳐도 다시 고르기로 안 가게).
    try { if (window.location.search) window.history.replaceState(window.history.state, "", `${window.location.pathname}#program`); } catch { /* 주소를 못 바꿔도 등록은 됐어요 */ }
    setPickedWeek(null);
    remember({ lines: before.lines, gone: before.gone, pick: old.pick, skip: old.skip, skipGym: old.skipGym, plan });
  }, [draftView.made, failed, foldRecord, remember]);
  const stopProgram = useCallback(() => {
    const old = readSettings();
    const before = readDays();
    const plan = readKey(PLAN_STORAGE_KEY);
    if (!clearPlan()) { failed(); return; }
    setPickedWeek(null);
    remember({ lines: before.lines, gone: before.gone, pick: old.pick, skip: old.skip, skipGym: old.skipGym, plan });
  }, [failed, remember]);

  // ── 달력 ──
  const [weekOffset, setWeekOffset] = useState(0);
  const cellInput = useMemo<CellInput>(() => ({
    days, today, ability, gymMin: settings.gymMin, marks,
    programOf: active ? (date) => programCell({ days, stored: active, settings, ability, date, setup }) : undefined,
  }), [ability, active, days, marks, settings, setup, today]);
  const sunday = weekSunday(today);
  const weeks = useMemo(() => [0, 1].map((by) => weekOf(addDaysIso(sunday, (weekOffset + by) * 7), cellInput)), [cellInput, sunday, weekOffset]);
  const strip = useMemo(() => weekOf(sunday, cellInput).cells, [cellInput, sunday]);
  // 못 한 훈련: 폰 「이번 주」(월요일부터) 바로 앞 7일 중 러닝을 못 한 날. 옮길 곳 = 오늘부터 빈 날 차례대로.
  const missed = useMemo(() => {
    const start = sundayIndex(today) === 0 ? today : addDaysIso(sunday, 1);
    const from = addDaysIso(start, -7);
    const cells = [-7, 0, 7].flatMap((by) => weekOf(addDaysIso(sunday, by), cellInput).cells);
    const free = cells.filter((cell) => cell.date >= today && cell.canEdit && cell.empty).map((cell) => cell.date);
    return cells.filter((cell) => cell.date >= from && cell.date < start && cell.state === "missed" && cell.run).map((cell, at) => {
      const to = free[at] ?? null;
      return { date: cell.date, item: cell.run!.item, to, toName: to ? `${SUNDAY_FIRST[sundayIndex(to)]}요일` : "" };
    });
  }, [cellInput, sunday, today]);
  const dayChoices = useMemo(() => {
    const out: { date: string; name: string; isToday: boolean; nextWeek: boolean }[] = [];
    for (let date = today; date <= lastDay(today); date = addDaysIso(date, 1)) out.push({ date, name: date === today ? "오늘" : SUNDAY_FIRST[sundayIndex(date)], isToday: date === today, nextWeek: weekSunday(date) !== sunday });
    return out;
  }, [sunday, today]);

  // ── 러닝 · 근력 목록 ──
  const menu = useMemo(() => menuOf(ability, settings.runMin), [ability, settings.runMin]);
  const [familyPick, setFamily] = useState<"all" | TagKey>("all");
  const [more, setMore] = useState(false);
  const shelf = useMemo(() => LIBRARY.filter((item) => item.level === ability.shelf), [ability.shelf]);
  const families = useMemo(() => [{ key: "all" as const, name: "전체" }, ...FAMILY_ORDER.filter((key) => shelf.some((item) => item.tag === key)).map((key) => ({ key, name: TAGS[key].name }))], [shelf]);
  const family = families.some((item) => item.key === familyPick) ? familyPick : "all";
  const chosen = useMemo(() => shelf.filter((item) => family === "all" || item.tag === family), [family, shelf]);
  const library = useMemo(() => (more ? chosen : chosen.slice(0, LIBRARY_SHORT)).map((item) => libraryItem(item, ability)), [ability, chosen, more]);
  const mine = useMemo(() => settings.mine.flatMap((run) => { const item = myRunItem(run, ability); return item ? [{ run, item }] : []; }), [ability, settings.mine]);
  const kinds = useMemo(() => FAMILY_ORDER.map((key) => shelf.find((item) => item.tag === key)).filter((item): item is LibraryRun => Boolean(item)).map((item) => libraryItem(item, ability)), [ability, shelf]);
  const groups = useMemo(() => gymGroups(settings.gymMin, setup), [settings.gymMin, setup]);

  // ── 폰(오늘) ──
  const todayView = useMemo(
    () => viewOfToday({ days, stored: active, settings, ability, date: today, setup, marks }, start === "plan" ? "/plan/" : "/train/"),
    [ability, active, days, marks, settings, setup, start, today],
  );
  /** 폰에 든 프로그램 근력의 블록 id(달력에 저장된 것이 아니라서 빼면 오늘만 안 보이게 해요). */
  const programGymId = active ? programGymBlockId(active.id, today) : null;

  // ── 담기 · 빼기 · 옮기기 ──
  const put = useCallback((payload: Payload, date: string): boolean => {
    const now = Date.now();
    const from = typeof payload.from === "object" ? payload.from : undefined;
    const toToday = date === today || from?.date === today;
    if (payload.kind === "run") {
      if (payload.from === "program-today" && date === today) return true;
      const patch: Partial<Pick<Settings, "pick" | "skip">> = toToday ? { pick: { date: today, side: "mine" } } : {};
      if (payload.from === "program-today") patch.skip = today;
      return change((value) => {
        const same = partsOf(value, date).runs[0];
        const item = same ? itemOfBlock(same, ability) : null;
        return !from && item?.key === payload.item.key ? value : putRun(value, date, payload.item, today, now, from);
      }, patch);
    }
    if (from && from.blockId === programGymId) {
      // 폰의 프로그램 근력을 다른 날로: 그날에 담고 오늘 폰에서는 빼요.
      return date === today || change((value) => putGym(value, date, payload.item, now), { skipGym: today });
    }
    return change((value) => putGym(value, date, payload.item, now, from));
  }, [ability, change, programGymId, today]);
  const takeOut = useCallback((payload: Payload) => {
    const { from } = payload;
    if (from === "program-today") { change((value) => value, { skip: today }); return; }
    if (from && from.blockId === programGymId) { change((value) => value, { skipGym: today }); return; }
    if (from) { change((value) => takeBlock(value, from, Date.now())); return; }
    // 어디서 꺼냈는지 모르면 오늘(폰)에서 같은 것을 찾아 빼요.
    if (payload.kind === "run" && todayView.side === "program" && todayView.run?.key === payload.item.key) { change((value) => value, { skip: today }); return; }
    if (payload.kind === "gym" && todayView.gyms.some((gym) => gym.blockId === programGymId && gym.id === payload.item.id)) { change((value) => value, { skipGym: today }); return; }
    change((value) => {
      const parts = partsOf(value, today);
      const block = payload.kind === "run" ? parts.runs.find((item) => itemOfBlock(item, ability)?.key === payload.item.key) : parts.gyms.find((item) => item.routineId === blockOfGym(payload.item).routineId);
      return block ? takeBlock(value, { date: today, blockId: block.id }, Date.now()) : value;
    });
  }, [ability, change, programGymId, today, todayView]);
  const isIn = useCallback((payload: Payload, date: string) => {
    const parts = partsOf(days, date);
    if (payload.kind === "gym" && date === today && todayView.gyms.some((gym) => gym.id === payload.item.id)) return true;
    if (payload.kind === "gym") { const id = blockOfGym(payload.item).routineId; return parts.gyms.some((block) => block.routineId === id); }
    if (date === today && todayView.run) return todayView.run.key === payload.item.key;
    return parts.runs.some((block) => itemOfBlock(block, ability)?.key === payload.item.key);
  }, [ability, days, today, todayView]);
  const toMine = useCallback((...dates: string[]) => (dates.includes(today) ? { pick: { date: today, side: "mine" as const } } : {}), [today]);

  // 펼쳐 둔 것은 기록 · 시간이 바뀌면 같은 훈련의 새 숫자로 보여요. 달력에서 빠진 것은 닫혀요.
  const selected = useMemo<Selected>(() => {
    const value = sel && sel.hash === hash ? sel.value : linked ? ({ kind: "run", item: libraryItem(linked, ability), date: null } as const) : null;
    if (!value) return null;
    if (value.kind === "gym") { const item = gymItem(value.item.id, settings.gymMin, setup); return item ? { ...value, item } : value; }
    if (value.date) {
      const { date } = value;
      if (date === today && todayView.run?.key === value.item.key) return { ...value, item: todayView.run };
      const found = partsOf(days, date).runs.map((block) => itemOfBlock(block, ability)).find((item) => item?.key === value.item.key);
      return found ? { kind: "run", item: found, date } : active && programRun(active, date)?.key === value.item.key ? value : null;
    }
    const { item } = value;
    if (item.workout.source === "named" && item.workout.ref) { const known = libraryOf(item.workout.ref); return known ? { ...value, item: libraryItem(known, ability) } : value; }
    if (item.workout.source === "program") return value;
    return { ...value, item: menu.find((each) => each.key === item.key) ?? menu.find((each) => each.tag === item.tag) ?? item };
  }, [ability, active, days, hash, linked, menu, sel, settings.gymMin, setup, today, todayView]);

  const gymAt = GYM_STEPS.indexOf(settings.gymMin);
  return {
    ready, today, tab, setTab,
    record, recordOpen, setRecordOpen, setRecord, stepNow, stepGoal,
    weekOffset,
    shiftWeek: (by) => setWeekOffset((value) => Math.max(-PAST_WEEKS, Math.min(1, value + by))),
    canPrevWeek: weekOffset > -PAST_WEEKS, canNextWeek: weekOffset < 1,
    weeks, strip,
    fillWeek: (sun) => change((value) => fillWeek(value, sun, ability, settings.gymMin, today, Date.now(), setup), sun === sunday ? toMine(today) : {}),
    copyLastWeek: (sun) => change((value) => copyLastWeek(value, sun, today, Date.now()), sun === sunday ? toMine(today) : {}),
    runMin: settings.runMin,
    stepRunMin: (by) => keep({ runMin: Math.max(MENU_MIN, Math.min(MENU_MAX, settings.runMin + by * 10)) }),
    canRunDown: settings.runMin > MENU_MIN, canRunUp: settings.runMin < MENU_MAX,
    mine,
    previewMine: (run) => myRunItem(run, ability),
    saveMine: (run) => { const ok = saveSettings({ mine: [run, ...readSettings().mine.filter((item) => item.id !== run.id)].slice(0, 20) }); if (!ok) failed(); return ok; },
    dropMine: (id) => keep({ mine: readSettings().mine.filter((item) => item.id !== id) }),
    missed, menu, family, families, setFamily: (key) => { setFamily(key); setMore(false); }, library, kinds, libraryAll: chosen.length, more, setMore,
    gymMin: settings.gymMin,
    stepGymMin: (by) => keep({ gymMin: GYM_STEPS[Math.max(0, Math.min(GYM_STEPS.length - 1, gymAt + by))] }),
    gymGroups: groups,
    program, setDraft, register, stopProgram, setProgramGym: (value) => keep({ programGym: value }), programWeek, setProgramWeek: setPickedWeek,
    todayView,
    setSide: (side) => keep({ pick: { date: today, side } }),
    setCare: (patch) => keep({ ...(patch.on !== undefined ? { care: patch.on } : {}), ...(patch.warm !== undefined ? { warm: patch.warm } : {}), ...(patch.cool !== undefined ? { cool: patch.cool } : {}) }),
    put, takeOut,
    moveDay: (from, to) => change((value) => moveDay(value, from, to, today, Date.now()), toMine(from, to)),
    clearDay: (date) => change((value) => clearDay(value, date, Date.now())),
    // 바꾸기: 비우고 넣기를 한 번에(되돌리기 한 번이면 원래대로).
    swapDay: (date, item) => change((value) => putRun(clearDay(value, date, Date.now()), date, item, today, Date.now())),
    runFor: (tag, min) => menuOf(ability, min).find((item) => item.tag === tag) ?? null,
    isIn, dayChoices,
    canUndo: undoOf !== null, undo,
    selected, select,
  };
}

/** 다른 거리의 목표(초): 적어 둔 목표, 없으면 기본 목표. */
function goalSecOf(settings: Settings, me: ReturnType<typeof readMe>, dist: DistKey) {
  const { goal } = recordView({ ...settings, dist }, me);
  return goal === null ? null : goal * 60;
}
