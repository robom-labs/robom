"use client";
// 탭 두 가지.
//  Tabs     — 한 화면 안에서 보기 바꾸기(role=tablist, ←→ 키로 옮김). 패널은 TabPanel 로 감싼다.
//  LinkTabs — 주소가 다른 쪽 사이 옮기기(예: 훈련 › 내 플랜·러닝·근력·프로그램). 지금 쪽은 aria-current.
// 누르는 칸은 44 이상. 폰에서 넘치면 옆으로 밀어 본다(줄바꿈 없음).
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { A } from "../A";

export type TabItem<T extends string> = { value: T; label: string; icon?: ReactNode; badge?: ReactNode };

export function Tabs<T extends string>({ items, value, onChange, label, idBase, className }: {
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /** 탭 묶음 이름(화면 읽기용) */
  label: string;
  /** TabPanel 과 이어 줄 때 같은 값 */
  idBase?: string;
  className?: string;
}) {
  const auto = useId();
  const base = idBase ?? auto;
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = items.findIndex((item) => item.value === value);
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const jump = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : null;
    if (!step && jump === null) return;
    event.preventDefault();
    const next = jump ?? (index + step + items.length) % items.length;
    onChange(items[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div className={["ds-tabs", className].filter(Boolean).join(" ")} role="tablist" aria-label={label} onKeyDown={move}>
      {items.map((item, index) => {
        const on = item.value === value;
        return (
          <button
            key={item.value}
            ref={(node) => { refs.current[index] = node; }}
            type="button"
            role="tab"
            id={`${base}-tab-${item.value}`}
            aria-controls={`${base}-panel-${item.value}`}
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            className="ds-tab"
            onClick={() => onChange(item.value)}
          >
            {item.icon && <span className="ds-tab-ic" aria-hidden="true">{item.icon}</span>}
            {item.label}
            {item.badge}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ idBase, value, active, children, className }: { idBase: string; value: string; active: boolean; children: ReactNode; className?: string }) {
  return (
    <div role="tabpanel" id={`${idBase}-panel-${value}`} aria-labelledby={`${idBase}-tab-${value}`} hidden={!active} tabIndex={0} className={className}>
      {active && children}
    </div>
  );
}

export function LinkTabs({ items, current, label, className }: {
  items: readonly { href: string; label: string; icon?: ReactNode }[];
  /** 지금 쪽 주소(items 의 href 와 같은 값) */
  current: string;
  label: string;
  className?: string;
}) {
  return (
    <nav className={["ds-tabs", className].filter(Boolean).join(" ")} aria-label={label}>
      {items.map((item) => (
        <A key={item.href} href={item.href} className="ds-tab" aria-current={item.href === current ? "page" : undefined}>
          {item.icon && <span className="ds-tab-ic" aria-hidden="true">{item.icon}</span>}
          {item.label}
        </A>
      ))}
    </nav>
  );
}
