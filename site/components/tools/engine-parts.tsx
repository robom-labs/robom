"use client";
// 새 도구 부품(⑱-15): 오류 한 줄 · 여러 개 고르기 칩 · 시각 칸 · 시간 글. 칸 · 결과 틀은 parts.tsx(ToolCard · Big) 그대로.
import { useId, type ReactNode } from "react";
import "./engine.css";

/** 오류 한 줄(⑨ 11b). */
export function ErrorLine({ children }: { children: ReactNode }) {
  return <p className="tl-msg" role="alert" data-copy="error">{children}</p>;
}

/** 초 → "1:05:09" · "25:00". */
export function dur(sec: number) {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}
/** 0시부터 분 → "17:05"(24시 넘으면 다음 날). */
export function clock(min: number) {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
/** "07:30" → 450. 틀리면 null. */
export function minOf(text: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(text);
  if (!m) return null;
  const h = Number(m[1]);
  const mm = Number(m[2]);
  return h < 24 && mm < 60 ? h * 60 + mm : null;
}
/** "5:30" → 330(분:초). 틀리면 null. */
export function secOf(text: string): number | null {
  const parts = text.split(":").map((part) => part.trim());
  if (parts.some((part) => !/^\d+$/.test(part)) || parts.length < 2 || parts.length > 3) return null;
  const nums = parts.map(Number);
  if (nums.slice(1).some((n) => n > 59)) return null;
  return nums.reduce((sum, n) => sum * 60 + n, 0);
}

/** 여러 개 고르기 칩(요일 · 체크). */
export function Toggles<T extends string | number>({ label, options, value, onChange }: { label: string; options: readonly { value: T; label: string }[]; value: readonly T[]; onChange: (next: T[]) => void }) {
  return (
    <div className="tl-field">
      <span className="tl-label">{label}</span>
      <div className="te-chips" role="group" aria-label={label}>
        {options.map((option) => {
          const on = value.includes(option.value);
          return <button key={String(option.value)} type="button" className="te-chip" aria-pressed={on} onClick={() => onChange(on ? value.filter((item) => item !== option.value) : [...value, option.value])}>{option.label}</button>;
        })}
      </div>
    </div>
  );
}

/** 시각 칸(HH:MM). 틀리면 칸 아래 한 줄. */
export function ClockField({ label, value, onChange, error }: { label: string; value: string; onChange: (text: string) => void; error?: string }) {
  const id = useId();
  return (
    <div className="te-time tl-field" data-error={error ? "" : undefined}>
      <label className="tl-label" htmlFor={id}>{label}</label>
      <input id={id} type="time" value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={error ? true : undefined} aria-describedby={`${id}-e`} />
      <p className="tl-msg" id={`${id}-e`} role={error ? "alert" : undefined} data-copy="error">{error}</p>
    </div>
  );
}

/** 짧은 글 칸(이름 · 곳). */
export function TextField({ label, value, onChange, max = 20 }: { label: string; value: string; onChange: (text: string) => void; max?: number }) {
  const id = useId();
  return (
    <div className="te-time tl-field">
      <label className="tl-label" htmlFor={id}>{label}</label>
      <input id={id} type="text" value={value} maxLength={max} autoComplete="off" onChange={(event) => onChange(event.target.value.slice(0, max))} />
    </div>
  );
}

/** 오늘 날짜(이 기기 시각, YYYY-MM-DD). */
export const todayIso = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
export const nowMin = () => { const now = new Date(); return now.getHours() * 60 + now.getMinutes(); };

/** 하나 고르기 칩(줄바꿈 되는 칩 줄 — 칸이 많을 때). */
export function ChipRadio<T extends string>({ label, options, value, onChange }: { label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="tl-field">
      <span className="tl-label">{label}</span>
      <div className="te-chips" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button key={option.value} type="button" role="radio" aria-checked={value === option.value} className="te-chip" onClick={() => onChange(option.value)}>{option.label}</button>
        ))}
      </div>
    </div>
  );
}
