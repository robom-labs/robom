"use client";
// [+ 기록](⑱-7): 달리기 · 걷기 · 근력 → 날짜 · 시간 · 거리(선택, [몇 바퀴]) · 느낌 → 이 기기에 저장 → 기록으로.
// ?from=plan = 오늘 플랜 훈련의 [했어요](계획 값이 채워지고 고칠 수 있음, 저장하면 그날 플랜도 했어요). ?kind=walk|strength 로 종류를 골라 열 수 있어요.
import { useId, useState, useSyncExternalStore, type FormEvent } from "react";
import { IconClose } from "@/components/icons";
import { A } from "@/components/ui/A";
import { Button, Chip, Skeleton, ToggleChip } from "@/components/ui/ds";
import { FEEL_NAME, type Feel } from "@/lib/blocks/types";
import { todayInKorea } from "@/lib/dates";
import { formFromBlock, MANUAL_SAVE_ERROR } from "@/lib/records/manual";
import { addRecord, type RecordKind } from "@/lib/records/quick";
import { blankForm, planBlockOn, planDateOf, stateFromManual, submitForm, type FormState } from "@/lib/records/screen";
import { markDone, readPlan, writePlan } from "@/lib/plan-store/store";

const KINDS: { key: RecordKind; label: string }[] = [{ key: "run", label: "달리기" }, { key: "walk", label: "걷기" }, { key: "strength", label: "근력" }];
const FEELS: Feel[] = ["easy", "right", "hard"];

const noSubscribe = () => () => {};

/** 주소 ?from=plan · ?kind= 로 처음 칸을 정해요(브라우저에서만). */
function firstForm(search: string, today: string): { form: FormState; planTitle: string | null } {
  const query = new URLSearchParams(search);
  if (query.get("from") === "plan") {
    const stored = readPlan();
    const block = planBlockOn(stored, today);
    const filled = block ? formFromBlock(block, today, stored?.plan.paces ?? null) : null;
    if (block && filled) return { form: stateFromManual(filled, today), planTitle: block.title };
  }
  const kind = query.get("kind");
  return { form: blankForm(kind === "walk" || kind === "strength" ? kind : "run"), planTitle: null };
}

export function LogNew() {
  const today = useSyncExternalStore(noSubscribe, todayInKorea, () => null);
  const search = useSyncExternalStore(noSubscribe, () => window.location.search, () => null);
  if (!today || search === null) {
    return (
      <div className="lgn">
        <header className="lgn-head"><h1>기록 넣기</h1></header>
        <Skeleton lines={4} height={320} label="칸 준비 중" />
      </div>
    );
  }
  return <NewForm key={search} today={today} search={search} />;
}

function NewForm({ today, search }: { today: string; search: string }) {
  const id = useId();
  const [first] = useState(() => firstForm(search, today));
  const [form, setForm] = useState<FormState>(first.form);
  const planTitle = first.planTitle;
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (patch: Partial<FormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setError("");
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const checked = submitForm(form, today);
    if (!checked.ok) return setError(checked.error);
    setBusy(true);
    const saved = addRecord(checked.record);
    if (!saved) {
      setBusy(false);
      return setError(MANUAL_SAVE_ERROR);
    }
    const date = saved.blockId ? planDateOf(saved.blockId) : null;
    const stored = date ? readPlan() : null;
    if (stored && date) writePlan(markDone(stored, date, saved.id));
    window.location.assign("/log/");
  };

  const distance = form.kind !== "strength";
  return (
    <form className="lgn" onSubmit={save} noValidate aria-labelledby={`${id}-t`}>
      <header className="lgn-head">
        <h1 id={`${id}-t`}>기록 넣기</h1>
        <A className="lgn-close" href="/log/" aria-label="닫기"><IconClose size={22} /></A>
      </header>
      {planTitle && <Chip tone="accent" className="lgn-plan">오늘 훈련 · {planTitle}</Chip>}

      <fieldset className="lgn-row">
        <legend>종류</legend>
        <div className="lgn-chips lgn-chips--3">
          {KINDS.map((kind) => <ToggleChip key={kind.key} className="lgn-chip" pressed={form.kind === kind.key} onChange={() => set({ kind: kind.key })}>{kind.label}</ToggleChip>)}
        </div>
      </fieldset>

      <fieldset className="lgn-row">
        <legend>날짜</legend>
        <div className="lgn-chips lgn-chips--3">
          <ToggleChip className="lgn-chip" pressed={form.day === "today"} onChange={() => set({ day: "today" })}>오늘</ToggleChip>
          <ToggleChip className="lgn-chip" pressed={form.day === "yesterday"} onChange={() => set({ day: "yesterday" })}>어제</ToggleChip>
          <ToggleChip className="lgn-chip" pressed={form.day === "pick"} onChange={() => set({ day: "pick", date: form.date || today })}>날짜</ToggleChip>
        </div>
        {form.day === "pick" && (
          <label className="lgn-field">
            <span className="sr-only">날짜 고르기</span>
            <input type="date" name="date" max={today} value={form.date} onChange={(event) => set({ date: event.currentTarget.value })} />
          </label>
        )}
      </fieldset>

      <div className="lgn-pair">
        <label className="lgn-field">
          <span>{form.kind === "strength" ? "시간(분)" : "시간"}</span>
          <input name="time" inputMode={form.kind === "strength" ? "numeric" : "text"} autoComplete="off" placeholder={form.kind === "strength" ? "15" : "30:00"} value={form.time} onChange={(event) => set({ time: event.currentTarget.value })} />
        </label>
        {distance ? (
          <label className="lgn-field">
            <span>{form.dist === "laps" ? "바퀴(400m)" : "거리 km"}<small>선택</small></span>
            {form.dist === "laps" ? (
              <input name="laps" inputMode="numeric" autoComplete="off" placeholder="8" value={form.laps} onChange={(event) => set({ laps: event.currentTarget.value })} />
            ) : (
              <input name="km" inputMode="decimal" autoComplete="off" placeholder="5.0" value={form.km} onChange={(event) => set({ km: event.currentTarget.value })} />
            )}
          </label>
        ) : (
          <div className="lgn-pair lgn-pair--in">
            <label className="lgn-field">
              <span>동작</span>
              <input name="moves" inputMode="numeric" autoComplete="off" placeholder="6" value={form.moves} onChange={(event) => set({ moves: event.currentTarget.value })} />
            </label>
            <label className="lgn-field">
              <span>세트</span>
              <input name="sets" inputMode="numeric" autoComplete="off" placeholder="2" value={form.sets} onChange={(event) => set({ sets: event.currentTarget.value })} />
            </label>
          </div>
        )}
      </div>
      {distance && (
        <ToggleChip className="lgn-chip lgn-laps" pressed={form.dist === "laps"} onChange={(on) => set({ dist: on ? "laps" : "km" })}>몇 바퀴</ToggleChip>
      )}

      <fieldset className="lgn-row">
        <legend>느낌</legend>
        <div className="lgn-chips lgn-chips--3">
          {FEELS.map((feel) => <ToggleChip key={feel} className="lgn-chip" pressed={form.feel === feel} onChange={(on) => set({ feel: on ? feel : null })}>{FEEL_NAME[feel]}</ToggleChip>)}
        </div>
      </fieldset>

      <p className="lgn-error" role="alert" data-copy="error">{error}</p>
      <Button type="submit" variant="primary" size="lg" block busy={busy}>저장</Button>
    </form>
  );
}
