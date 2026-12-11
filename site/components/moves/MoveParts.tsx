// 동작 카드 · 동작 자세히(⑱-17 · 판 Move ④). 서버(동작 쪽 굽기)와 브라우저(옆 칸 자세히) 둘 다 그려요 — 훅 없음.
// 그림이 없는 동작은 그림 자리를 만들지 않아요(가짜 그림 없음): 이름 · 근육 칩만.
import type { ReactNode } from "react";
import { A } from "@/components/ui/A";
import type { Move } from "@/lib/blocks/types";
import { doseText, GEAR_NAME, GROUP_SHORT, moveExtra, moveOf, movePath, muscleName, routineHref, routinesWith, ROUTINE_GROUP_NAME } from "@/lib/moves";

export const svgProps = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, "aria-hidden": true, focusable: false };
export const PlusIcon = () => <svg {...svgProps}><path d="M12 5v14M5 12h14" /></svg>;
export const MinusIcon = () => <svg {...svgProps}><path d="M5 12h14" /></svg>;

/** 카드 안: 그림(있으면) · 이름 · 근육 칩 · 기준. */
export function MoveCardBody({ move }: { move: Move }) {
  return (
    <>
      {move.art?.[0] && (
        <span className="mv-card-art">
          <img src={move.art[0]} alt="" width={480} height={480} loading="lazy" decoding="async" />
        </span>
      )}
      <span className="mv-card-name">{move.name}</span>
      <span className="mv-card-tags">
        {move.muscles.slice(0, 2).map((key) => <span key={key} className="mv-tag">{muscleName(key)}</span>)}
      </span>
      <span className="mv-card-dose">{doseText(move)}</span>
    </>
  );
}

function AltRow({ kind, id, text }: { kind: "easier" | "harder"; id?: string; text?: string }) {
  const target = id ? moveOf(id) : undefined;
  const label = kind === "easier" ? "더 쉽게" : "더 어렵게";
  if (!target && !text) return null;
  const body = (
    <>
      <span className="mv-alt-k" data-kind={kind}>{label}</span>
      <span className="mv-alt-name">{target?.name ?? text}</span>
    </>
  );
  return target
    ? <li><A className="mv-alt" href={movePath(target.id)} data-alt={kind}>{body}</A></li>
    : <li><span className="mv-alt mv-alt--text" data-alt={kind}>{body}</span></li>;
}

/** 동작 자세히: 그림 · 근육 · 하는 법 · 흔한 실수 · 더 쉽게/더 어렵게 · 이 동작이 든 루틴. */
export function MoveDetail({ move, level = 2, title, footer }: { move: Move; level?: 2 | 3; title?: boolean; footer?: ReactNode }) {
  const extra = moveExtra(move.id);
  const routines = routinesWith(move.id);
  const H = level === 2 ? "h2" : "h3";
  const T = level === 2 ? "h1" : "h2";
  return (
    <article className="mv-detail" data-move={move.id}>
      {title && <T className="mv-detail-name">{move.name}</T>}
      <p className="mv-detail-tags">
        <span className="mv-tag mv-tag--group" data-group={move.group}>{GROUP_SHORT[move.group]}</span>
        <span className="mv-tag">{GEAR_NAME[move.gear]}</span>
        <span className="mv-detail-dose">{doseText(move)}</span>
      </p>
      {move.art && move.art.length > 0 && (
        <ol className="mv-art" aria-label={`${move.name} 그림 ${move.art.length}컷`}>
          {move.art.map((src, i) => (
            <li key={src}><img src={src} alt={`${move.name} ${i + 1}번째 자세`} width={480} height={480} loading="lazy" decoding="async" /></li>
          ))}
        </ol>
      )}
      <section className="mv-sec" aria-label="쓰는 근육">
        <H className="mv-h">쓰는 근육</H>
        <p className="mv-muscles">
          {move.muscles.map((key, i) => <span key={key} className={i === 0 ? "mv-tag mv-tag--main" : "mv-tag"}>{muscleName(key)}</span>)}
        </p>
      </section>
      <section className="mv-sec" aria-label="하는 법">
        <H className="mv-h">하는 법</H>
        <p className="mv-dose-row">
          <span className="mv-dose-k">기준</span>
          <span className="mv-dose-v">{doseText(move)}</span>
        </p>
        {extra.how.length > 0 && (
          <ol className="mv-how">{extra.how.map((step) => <li key={step}>{step}</li>)}</ol>
        )}
      </section>
      <section className="mv-sec" aria-label="흔한 실수">
        <H className="mv-h">흔한 실수</H>
        <p className="mv-mistake"><span className="mv-x" aria-hidden="true">×</span><span>{move.mistake}</span></p>
      </section>
      {(move.easier || move.harder || extra.easierText || extra.harderText) && (
        <section className="mv-sec" aria-label="더 쉽게 · 더 어렵게">
          <H className="mv-h">더 쉽게 · 더 어렵게</H>
          <ul className="mv-alts">
            <AltRow kind="easier" id={move.easier} text={extra.easierText} />
            <AltRow kind="harder" id={move.harder} text={extra.harderText} />
          </ul>
        </section>
      )}
      {routines.length > 0 && (
        <section className="mv-sec" aria-label="이 동작이 든 루틴">
          <H className="mv-h">이 동작이 든 루틴</H>
          <ul className="mv-in">
            {routines.map((routine) => (
              <li key={routine.id}>
                <A className="mv-in-row" href={routineHref(routine.id)}>
                  <span className="mv-tag">{ROUTINE_GROUP_NAME[routine.group]}</span>
                  <span className="mv-in-name">{routine.name}</span>
                  <span className="mv-in-min">{routine.min}분</span>
                </A>
              </li>
            ))}
          </ul>
        </section>
      )}
      {footer}
    </article>
  );
}
