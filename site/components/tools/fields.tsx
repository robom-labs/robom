"use client";
// 도구 입력 칸(대개편 11b). 숫자 키패드, 글자 16, 누르는 칸 44 이상. 틀린 값은 말없이 바꾸지 않고 칸 아래 한 줄로 알려 준다.
// 칸은 자기 글자를 들고 있고, 바깥(도구 값)에는 같은 기준 값(초·km)만 알린다 — 마일 설정이면 마일로 보이고 km 로 넘긴다.
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { MILE_KM, RACE_DISTANCES, clockFromParts, distanceKm, partsOf, type ClockCheck } from "@/lib/tools/formulas";
import { useUnits } from "@/lib/prefs/display";
import "./tools.css";

const ERROR_TEXT: Record<NonNullable<ClockCheck["error"]>, string> = {
  empty: "시간을 넣어 주세요.",
  number: "숫자만 넣어 주세요.",
  range: "분, 초는 0~59까지 넣어 주세요.",
  zero: "0보다 큰 시간을 넣어 주세요.",
};

function Message({ id, children }: { id: string; children?: ReactNode }) {
  return <p className="tl-msg" id={id} role={children ? "alert" : undefined}>{children}</p>;
}

/** 칸 묶음 틀: 이름(legend) + 칸들 + 아래 한 줄(오류). */
function Group({ label, hint, error, children, errorId }: { label: string; hint?: string; error?: string; children: ReactNode; errorId: string }) {
  return (
    <fieldset className="tl-field" data-error={error ? "" : undefined}>
      <legend className="tl-label">{label}{hint && <small>{hint}</small>}</legend>
      <div className="tl-inputs">{children}</div>
      <Message id={errorId}>{error}</Message>
    </fieldset>
  );
}

function Box({ value, onChange, unit, label, describedBy, invalid, wide, decimal }: { value: string; onChange: (text: string) => void; unit: string; label: string; describedBy: string; invalid: boolean; wide?: boolean; decimal?: boolean }) {
  return (
    <label className={wide ? "tl-box tl-box--wide" : "tl-box"}>
      <input
        inputMode={decimal ? "decimal" : "numeric"}
        autoComplete="off"
        enterKeyHint="done"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/[^\d.,]/g, "").slice(0, 6))}
        onFocus={(event) => event.target.select()}
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
      />
      <span aria-hidden="true">{unit}</span>
    </label>
  );
}

/** 바깥 값(sec)이 칸 글자와 다르게 바뀌면(불러오기·공유 주소·다른 단위·거리 바꿈) 칸을 그 값으로 다시 채운다.
 *  내가 친 글자에서 나온 값이면(1초 안쪽 차이) 그대로 둔다 — 치는 중인 칸을 덮지 않게. 그리는 중에 맞춘다(React 권장 방식). */
function useSynced<T>(outside: number | null, read: (local: T) => number | null, make: (sec: number) => T, empty: T) {
  const [local, setLocal] = useState<T>(() => (outside ? make(outside) : empty));
  const [seen, setSeen] = useState(outside);
  if (outside !== seen) {
    setSeen(outside);
    if (outside !== null && Math.abs((read(local) ?? -9) - outside) > 1) setLocal(make(outside));
  }
  return [local, setLocal] as const;
}

/** 기록(시·분·초 세 칸). */
export function TimeField({ label = "기록", sec, onChange, hint }: { label?: string; sec: number | null; onChange: (sec: number | null) => void; hint?: string }) {
  const id = useId();
  const read = (p: { h: string; m: string; s: string }) => clockFromParts(p.h, p.m, p.s).sec ?? null;
  const [parts, setParts] = useSynced(sec, read, partsOf, { h: "", m: "", s: "" });
  const check = clockFromParts(parts.h, parts.m, parts.s);
  const set = (patch: Partial<typeof parts>) => {
    const next = { ...parts, ...patch };
    setParts(next);
    onChange(clockFromParts(next.h, next.m, next.s).sec ?? null);
  };
  const error = check.error && check.error !== "empty" ? ERROR_TEXT[check.error] : undefined;
  return (
    <Group label={label} hint={hint} error={error} errorId={`${id}-e`}>
      <Box label={`${label} 시간`} unit="시간" value={parts.h} onChange={(h) => set({ h })} describedBy={`${id}-e`} invalid={Boolean(error)} />
      <Box label={`${label} 분`} unit="분" value={parts.m} onChange={(m) => set({ m })} describedBy={`${id}-e`} invalid={Boolean(error)} />
      <Box label={`${label} 초`} unit="초" value={parts.s} onChange={(s) => set({ s })} describedBy={`${id}-e`} invalid={Boolean(error)} />
    </Group>
  );
}

/** 페이스(분·초 두 칸). 바깥 값은 1km당 초. 마일 설정이면 1마일당으로 보이고 넣는다. */
export function PaceField({ label = "페이스", secPerKm, onChange, hint }: { label?: string; secPerKm: number | null; onChange: (secPerKm: number | null) => void; hint?: string }) {
  const id = useId();
  const u = useUnits();
  const mile = u.prefs.unit === "mile";
  const factor = mile ? MILE_KM : 1;
  const outside = secPerKm === null ? null : secPerKm * factor;
  const read = (p: { m: string; s: string }) => clockFromParts("", p.m, p.s).sec ?? null;
  const make = (sec: number) => { const p = partsOf(sec); return { m: String(Number(p.h || 0) * 60 + Number(p.m)), s: p.s }; };
  const [parts, setParts] = useSynced(outside, read, make, { m: "", s: "" });
  const check = clockFromParts("", parts.m, parts.s);
  const set = (patch: Partial<typeof parts>) => {
    const next = { ...parts, ...patch };
    setParts(next);
    const value = clockFromParts("", next.m, next.s).sec ?? null;
    onChange(value === null ? null : value / factor);
  };
  const error = check.error && check.error !== "empty" ? ERROR_TEXT[check.error] : undefined;
  const unit = mile ? "1mi" : "1km";
  return (
    <Group label={label} hint={hint ?? `${unit}당`} error={error} errorId={`${id}-e`}>
      <Box label={`${label} 분`} unit="분" value={parts.m} onChange={(m) => set({ m })} describedBy={`${id}-e`} invalid={Boolean(error)} />
      <Box label={`${label} 초`} unit="초" value={parts.s} onChange={(s) => set({ s })} describedBy={`${id}-e`} invalid={Boolean(error)} />
    </Group>
  );
}

/** 숫자 한 칸(나이·심박·몸무게·기온 …). 값은 글자 그대로, 판단은 도구가(error 로 알림). */
export function NumberField({ label, unit, value, onChange, error, hint, decimal, signed }: { label: string; unit: string; value: string; onChange: (text: string) => void; error?: string; hint?: string; decimal?: boolean; signed?: boolean }) {
  const id = useId();
  return (
    <div className="tl-field" data-error={error ? "" : undefined}>
      {/* 이름표에는 이름만(읽기 프로그램·찾기가 "안정 심박" 으로), 도움말은 따로 읽힘 */}
      <div className="tl-label"><label htmlFor={id}>{label}</label>{hint && <small id={`${id}-h`}>{hint}</small>}</div>
      <div className="tl-inputs">
        <span className="tl-box tl-box--wide">
          <input
            id={id}
            inputMode={signed ? "text" : decimal ? "decimal" : "numeric"}
            autoComplete="off"
            enterKeyHint="done"
            value={value}
            onChange={(event) => onChange(event.target.value.replace(signed ? /[^\d.,-]/g : /[^\d.,]/g, "").replace(",", ".").slice(0, 6))}
            onFocus={(event) => event.target.select()}
            aria-invalid={error ? true : undefined}
            aria-describedby={hint ? `${id}-h ${id}-e` : `${id}-e`}
          />
          <span aria-hidden="true">{unit}</span>
        </span>
      </div>
      <Message id={`${id}-e`}>{error}</Message>
    </div>
  );
}

/** 고르기 칩 한 줄(라디오처럼 하나만). 폰에서도 한 줄(칸 나눔). */
export function Choice<T extends string>({ label, hint, options, value, onChange }: { label: string; hint?: string; options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="tl-field">
      <span className="tl-label">{label}{hint && <small>{hint}</small>}</span>
      <div className="tl-seg" role="radiogroup" aria-label={label} style={{ "--n": options.length } as CSSProperties}>
        {options.map((option) => (
          <button key={option.value} type="button" role="radio" aria-checked={value === option.value} className="tl-seg-b" onClick={() => onChange(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const shownText = (value: string, mile: boolean) => {
  const km = RACE_DISTANCES.some((item) => item.key === value) ? null : distanceKm(value);
  return km ? String(Math.round((mile ? km / MILE_KM : km) * 1000) / 1000) : "";
};

/** 거리: 대회 4개 칩 + 직접(km·마일 설정이면 마일로 넣음). 값은 "half" 같은 이름 또는 km 숫자 글. */
export function DistanceField({ label = "거리", value, onChange }: { label?: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  const u = useUnits();
  const mile = u.prefs.unit === "mile";
  const named = RACE_DISTANCES.some((item) => item.key === value);
  const km = distanceKm(value);
  const [custom, setCustom] = useState(!named);
  const [text, setText] = useState(shownText(value, mile));
  const [seen, setSeen] = useState(`${value}|${mile}`);
  if (`${value}|${mile}` !== seen) {
    // 바깥에서 값이 바뀜(불러오기·공유 주소·단위): 이름이면 칩, 숫자면 직접 칸(치는 중인 글자와 같은 값이면 그대로)
    setSeen(`${value}|${mile}`);
    if (named) setCustom(false);
    else {
      setCustom(true);
      const next = shownText(value, mile);
      if (Math.abs(Number(text) - Number(next)) >= 0.001) setText(next);
    }
  }
  const typed = Number(text.replace(",", "."));
  const error = custom && text !== "" && !(typed > 0 && typed <= 250) ? "0보다 크고 250보다 작은 거리를 넣어 주세요." : undefined;
  const choose = (key: string) => {
    if (key === "custom") { setCustom(true); if (km && named) onChange(String(km)); return; }
    setCustom(false);
    onChange(key);
  };
  return (
    <div className="tl-field" data-error={error ? "" : undefined}>
      <span className="tl-label">{label}</span>
      <div className="tl-seg" role="radiogroup" aria-label={label} style={{ "--n": 5 } as CSSProperties}>
        {RACE_DISTANCES.map((item) => (
          <button key={item.key} type="button" role="radio" aria-checked={!custom && value === item.key} className="tl-seg-b" onClick={() => choose(item.key)}>{item.label}</button>
        ))}
        <button type="button" role="radio" aria-checked={custom} className="tl-seg-b" onClick={() => choose("custom")}>직접</button>
      </div>
      {custom && (
        <div className="tl-inputs tl-inputs--below">
          <span className="tl-box tl-box--wide">
            <input
              inputMode="decimal"
              autoComplete="off"
              enterKeyHint="done"
              aria-label={`${label} 직접 넣기(${mile ? "마일" : "km"})`}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${id}-e`}
              value={text}
              onChange={(event) => {
                const next = event.target.value.replace(/[^\d.,]/g, "").replace(",", ".").slice(0, 7);
                setText(next);
                const n = Number(next);
                if (n > 0 && n <= 250) onChange(String(Math.round((mile ? n * MILE_KM : n) * 10000) / 10000));
              }}
            />
            <span aria-hidden="true">{mile ? "mi" : "km"}</span>
          </span>
        </div>
      )}
      <Message id={`${id}-e`}>{error}</Message>
    </div>
  );
}
