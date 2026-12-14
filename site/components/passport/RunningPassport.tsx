"use client";
// 러닝 여권(⑱-9 내 정보 · 판 Easy ③ 오른쪽): 달린 날 수 큰 숫자 → 도장 사다리(시간 + 거리, 아래에서 위로) → 여기까지 도장.
// 자료는 stamps.ts(기기 안). 내 정보 · 기록 화면은 <RunningPassport /> 한 줄로 넣는다(days 를 주면 그 수, 없으면 받은 도장 날 수).
import { useSyncExternalStore } from "react";
import { RobomMascot } from "@/components/brand/RobomLogo";
import { LADDER, PASSPORT_EVENT, PASSPORT_KEY, ladderOf, readPassport, type Passport } from "./stamps";
import "./passport.css";

let cache: { raw: string | null; value: Passport } | null = null;
const subscribe = (onChange: () => void) => {
  window.addEventListener(PASSPORT_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(PASSPORT_EVENT, onChange); window.removeEventListener("storage", onChange); };
};
const snapshot = () => {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(PASSPORT_KEY); } catch { /* 막힘 */ }
  if (!cache || cache.raw !== raw) cache = { raw, value: readPassport() };
  return cache.value;
};
const serverSnapshot = () => null;

export function usePassport() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}

const shortDay = (day: string) => `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;

export function RunningPassport({ days, className }: { days?: number; className?: string }) {
  const passport = usePassport();
  if (!passport) return <section className={`pp${className ? ` ${className}` : ""}`} aria-busy="true" />;
  const { got, next, count, thisFar } = ladderOf(passport);
  const dayCount = days ?? new Set(Object.values(got).map((item) => item?.day)).size;
  const far = thisFar.at(-1);
  return (
    <section className={`pp${className ? ` ${className}` : ""}`} aria-labelledby="pp-title">
      <div className="pp-days">
        <p><span>달린 날</span><b className="num">{dayCount}</b><span>일</span></p>
      </div>
      <h2 id="pp-title" className="pp-title">러닝 여권 <b className="num">{count}</b><span>/ {LADDER.length}</span></h2>
      <ol className="pp-ladder">
        {[...LADDER].reverse().map((stamp) => {
          const have = got[stamp.id];
          const isNext = stamp.id === next;
          return (
            <li key={stamp.id} data-stamp={stamp.id} data-kind={stamp.kind} data-got={have ? "" : undefined} data-next={isNext || undefined}>
              <span className="pp-medal" aria-hidden="true"><span>{stamp.badge}</span></span>
              <span className="pp-name">{stamp.name}</span>
              {have ? <span className="pp-day num">{shortDay(have.day)}</span> : isNext ? <span className="pp-next">다음</span> : null}
              {isNext && <span className="pp-me" aria-hidden="true"><RobomMascot height={32} /></span>}
            </li>
          );
        })}
      </ol>
      {far && (
        <p className="pp-far" data-stamp="this-far">
          <span className="pp-medal" aria-hidden="true"><span className="num">{far.km}</span></span>
          <span className="pp-name">여기까지 <b className="num">{far.km}</b>km</span>
          <span className="pp-day num">{shortDay(far.day)}</span>
        </p>
      )}
    </section>
  );
}
