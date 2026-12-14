"use client";
// 러닝화 고르기(⑱-9 입문): 어디서 · 주 몇 번 · 발볼 → 종류 카드 + 매장에서 볼 것 그림. 브랜드 · 발 모양 진단 없음.
import { Glyph, type GlyphName } from "@/components/icons";
import { shoePick, type ShoeSurface } from "@/lib/tools-engine/intro";
import { ErrorLine } from "./engine-parts";
import { Choice } from "./fields";
import { Big, ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { s: "road", n: "3", w: "normal" };
const SHARE = ["s", "n", "w"] as const;
const CHECK: Record<string, { label: string; glyph: GlyphName }> = {
  comfort: { label: "신어서 편한 것", glyph: "easy" },
  thumb: { label: "앞 엄지 한 마디", glyph: "dist" },
  evening: { label: "저녁에 신어 보기", glyph: "light" },
  wide: { label: "와이드 발볼", glyph: "shoes" },
  width: { label: "발볼 안 끼게", glyph: "shoes" },
};

export function ShoePickTool() {
  const { values, set, shareUrl } = useEngineState("shoe-pick", DEFAULTS, SHARE);
  const made = shoePick(values.s as ShoeSurface, Number(values.n), values.w === "wide" ? "wide" : "normal");
  return (
    <ToolCard
      title="러닝화 고르기"
      share={shareUrl}
      inputs={<>
        <Choice label="어디서" options={[{ value: "road", label: "길" }, { value: "treadmill", label: "러닝머신" }, { value: "trail", label: "산길" }]} value={values.s} onChange={(s) => set({ s })} />
        <Choice label="주 몇 번" options={[{ value: "2", label: "1~2번" }, { value: "3", label: "3번" }, { value: "4", label: "4번+" }]} value={values.n} onChange={(n) => set({ n })} />
        <Choice label="발볼" options={[{ value: "normal", label: "보통" }, { value: "wide", label: "넓음" }]} value={values.w} onChange={(w) => set({ w })} />
      </>}
      result={made.ok
        ? <Big label="신발 종류" value={made.kind === "trail" ? "트레일화" : "러닝화"} sub={<span className="te-row">{made.wide && <span className="te-tag" data-tone="good">와이드</span>}{made.rotate && <span className="te-tag" data-tone="good">두 켤레 번갈아</span>}</span>} />
        : <ErrorLine>{made.error}</ErrorLine>}
      extra={made.ok && (
        <ul className="te-cards" aria-label="매장에서 볼 것">
          {made.checks.map((key) => <li key={key} className="te-card"><Glyph name={CHECK[key].glyph} size={28} aria-hidden="true" /><b>{CHECK[key].label}</b></li>)}
        </ul>
      )}
    />
  );
}
