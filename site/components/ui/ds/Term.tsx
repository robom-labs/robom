"use client";
// 낱말 팝업: 러닝 용어에 점선 밑줄 → 누르면 한 줄 뜻 + "사전에서 자세히". 폰은 아래 시트처럼, PC 는 낱말 아래 말풍선.
// 낱말 자료는 14번 묶음이 site/data/dict/ 에 만든다. 이 부품은 그 모양 중 {id, word, short, long?, topic} 만 쓴다.
//   <Term entry={dict.lsd}>LSD</Term>   (children 이 없으면 entry.word 를 보여 준다)
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Glyph, IconArrowRight, IconClose, type GlyphName } from "../../icons";
import { A } from "../A";

export type TermTopic = "training" | "record" | "gear" | "race" | "body";
/** 사전 낱말 모양(14번과 약속한 칸). */
export type TermEntry = { id: string; word: string; short: string; long?: string; topic: TermTopic };

export const TERM_TOPIC: Record<TermTopic, { label: string; glyph: GlyphName }> = {
  training: { label: "훈련", glyph: "dictTraining" },
  record: { label: "기록", glyph: "dictRecord" },
  gear: { label: "장비", glyph: "dictGear" },
  race: { label: "대회", glyph: "dictRace" },
  body: { label: "몸", glyph: "dictBody" },
};

export const termHref = (id: string) => `/dict/${encodeURIComponent(id)}/`;

export function Term({ entry, children, defaultOpen = false }: { entry: TermEntry; children?: ReactNode; /** 견본용 */ defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const wrap = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const popId = useId();
  const topic = TERM_TOPIC[entry.topic] ?? TERM_TOPIC.training;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const onDown = (event: PointerEvent) => { if (!wrap.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, [open]);

  return (
    <span className="ds-term" ref={wrap} data-term={entry.id}>
      <button ref={button} type="button" className="ds-term-word" aria-expanded={open} aria-controls={popId} onClick={() => setOpen((v) => !v)}>
        {children ?? entry.word}
      </button>
      {open && (
        <span className="ds-term-pop" id={popId} role="dialog" aria-label={`${entry.word} 뜻`}>
          <span className="ds-term-head">
            <span className="ds-term-topic"><Glyph name={topic.glyph} size={16} />{topic.label}</span>
            <button type="button" className="ds-term-x" aria-label="닫기" onClick={() => { setOpen(false); button.current?.focus(); }}><IconClose size={18} /></button>
          </span>
          <b className="ds-term-title">{entry.word}</b>
          <span className="ds-term-short">{entry.short}</span>
          <A className="ds-term-more" href={termHref(entry.id)}>사전에서 자세히<IconArrowRight size={16} /></A>
        </span>
      )}
    </span>
  );
}
