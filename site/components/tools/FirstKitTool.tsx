"use client";
// 처음 준비물(⑱-9 입문): 낮 · 밤 → 그림 체크 카드 3줄(꼭 · 있으면 · 밤에). 체크는 이 기기에 기억. 상품 · 브랜드 없음.
import { Glyph, type GlyphName } from "@/components/icons";
import { firstKit, type KitItem } from "@/lib/tools-engine/intro";
import { Choice } from "./fields";
import { ToolCard } from "./parts";
import { useEngineState } from "./use-engine-state";

const DEFAULTS = { t: "day", c: "" };
const SHARE = ["t"] as const;
const GLYPH: Record<string, GlyphName> = { shoes: "shoes", socks: "shoes", clothes: "outfit", pocket: "calc", cap: "outfit", water: "water", bright: "light", lamp: "light" };

export function FirstKitTool() {
  const { values, set, shareUrl } = useEngineState("first-kit", DEFAULTS, SHARE);
  const when = values.t === "night" ? "night" : "day";
  const kit = firstKit(when);
  const checked = values.c.split(",").filter(Boolean);
  const flip = (key: string) => set({ c: (checked.includes(key) ? checked.filter((k) => k !== key) : [...checked, key]).join(",") });
  const row = (title: string, items: KitItem[]) => items.length > 0 && (
    <div className="tl-list">
      <span className="tl-list-t">{title}</span>
      <ul className="te-cards">
        {items.map((item) => (
          <li key={item.key} className="te-card" data-on={checked.includes(item.key) ? "" : undefined}>
            <label>
              <Glyph name={GLYPH[item.key] ?? "calc"} size={28} aria-hidden="true" />
              <b>{item.label}</b>
              <input type="checkbox" checked={checked.includes(item.key)} onChange={() => flip(item.key)} />
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
  const all = [...kit.must, ...kit.nice, ...kit.night];
  return (
    <ToolCard
      title="처음 준비물"
      share={shareUrl}
      inputs={<Choice label="언제 달려요" options={[{ value: "day", label: "낮" }, { value: "night", label: "밤" }]} value={when} onChange={(t) => set({ t })} />}
      result={<div className="tl-big"><span className="tl-big-l">챙긴 것</span><span className="tl-big-v"><b className="tl-num">{all.filter((item) => checked.includes(item.key)).length} / {all.length}</b></span><span className="te-tag" data-tone="good">시계 없어도 OK</span></div>}
      extra={<>{row("꼭", kit.must)}{row("있으면", kit.nice)}{row("밤에", kit.night)}</>}
    />
  );
}
