"use client";
// 출발해요(⑱-9 공통): 달릴 시간 + 어디(선택) → "지금 출발 · 7:40쯤 끝 · 망원한강공원" 카드 → 폰 공유 창(내 메신저로 내가 보냄).
// 로봄 서버에는 아무것도 안 남는다. 공유가 안 되는 브라우저면 글을 복사, 그것도 막히면 글을 보여 줌.
import { useState } from "react";
import { Button } from "@/components/ui/ds";
import { goOut } from "@/lib/tools-engine/more";
import { useKoreaClock } from "@/lib/use-today";
import { ChipRadio, ErrorLine, TextField, clock } from "./engine-parts";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { min: "40", where: "" };
const SHARE = ["min"] as const;

export function GoOutTool() {
  const { values, set } = useEngineState("go-out", DEFAULTS, SHARE);
  const [note, setNote] = useState<string | null>(null);
  const at = useKoreaClock(); // 서버 · 첫 하이드레이션은 null, 브라우저에서 지금(한국) · 20초마다
  const now = at ? at.hour * 60 + at.minute : null;
  const made = goOut(now ?? 0, Number(values.min));
  const text = made.ok ? `지금 출발 · ${clock(made.end)}쯤 끝${values.where ? ` · ${values.where}` : ""} (로봄)` : "";
  const send = async () => {
    if (!made.ok) return;
    if (typeof navigator.share === "function") {
      try { await navigator.share({ text }); setNote(null); return; } catch (error) { if ((error as Error)?.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); setNote("복사함 · 메신저에 붙여 넣기"); } catch { setNote(text); }
  };
  return (
    <ToolCard
      title="출발해요"
      inputs={<>
        <ChipRadio label="달릴 시간" options={["20", "30", "40", "60", "90"].map((m) => ({ value: m, label: `${m}분` }))} value={values.min} onChange={(min) => set({ min })} />
        <TextField label="어디" value={values.where} onChange={(where) => set({ where })} />
      </>}
      result={made.ok
        ? <Big label={now === null ? "지금 출발" : `${clock(made.start)} 출발`} value={now === null ? "—" : clock(made.end)} unit="쯤 끝" sub={values.where ? <span className="te-tag">{values.where}</span> : undefined} />
        : <ErrorLine>{made.error}</ErrorLine>}
      extra={made.ok && <div className="te-btns"><Button variant="primary" size="lg" onClick={() => void send()} disabled={now === null}>보내기</Button><p className="tl-share-note" aria-live="polite">{note}</p></div>}
    />
  );
}
