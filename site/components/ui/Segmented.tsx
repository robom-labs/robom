"use client";
// 구분 탭(보기 전환). 어느 것이 켜져 있는지 aria-pressed 로 알린다.
import type { ReactNode } from "react";

export type SegmentOption<T extends string> = { value: T; label: string; icon?: ReactNode };

export function Segmented<T extends string>({ options, value, onChange, label }: { options: readonly SegmentOption<T>[]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div className="ui-seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.icon}{option.label}
        </button>
      ))}
    </div>
  );
}
