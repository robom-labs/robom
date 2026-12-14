"use client";
// 러닝 도구 탭 3개(입문 · 공통 · 고수, ⑱-9). 내 수준 탭이 열린 채(내 값의 최근 기록 → 수준, 없으면 입문). 고른 탭은 주소 ?tab= 에 남김.
// 세 탭의 칸은 모두 쪽에 그려 두고(검색 · 링크), 고르지 않은 탭은 hidden.
// 탭은 주소 ?tab= 가 정본: ? 만 다른 칸으로 뒤로·앞으로 가면 틀(lib/query-nav)이 알려 주고 그 자리에서 탭을 다시 읽는다(새로 읽기 없음, #279).
import { useReducer, useSyncExternalStore, type KeyboardEvent } from "react";
import { Glyph, type GlyphName } from "@/components/icons";
import { A } from "@/components/ui/A";
import type { FitLevel } from "@/lib/blocks/types";
import { readMe } from "@/lib/me-values";
import { levelFromRecord } from "@/lib/plan-engine/levels";
import { subscribeQueryNav } from "@/lib/query-nav";
import { TOOL_TIERS, TOOL_TIER_NAME, isToolTier, tierOfLevel, type ToolTier } from "@/lib/tools-engine/registry";
// engine.css 는 쪽(app/tools/page.tsx)이 부른다 — 부품이 부르면 CSS 만 든 조각(tests/css-chunk).

export type ToolTile = { slug: string; href: string; title: string; sub: string; glyph: GlyphName; /** 다른 탭 도구(러닝머신 속도 → 입문) */ from?: ToolTier };

/** 기기의 내 값 → 처음 탭. */
function myTier(): ToolTier {
  const me = readMe();
  const level = me.race ? ((levelFromRecord(me.race.km, me.race.sec) + 3) as FitLevel) : null;
  return tierOfLevel(level);
}

/** 처음 탭: 주소 ?tab= → 내 수준 차례. 서버 렌더 · 첫 하이드레이션은 입문(useSyncExternalStore 로 어긋남 없이). */
function firstTier(): ToolTier {
  const asked = new URLSearchParams(window.location.search).get("tab");
  return isToolTier(asked) ? asked : myTier();
}
/** ? 만 바뀐 뒤로·앞으로(틀이 막고 알려 줌) → 주소를 다시 읽음. */
const subscribeTab = (onChange: () => void) => subscribeQueryNav(() => onChange());

export function ToolTabs({ tiles }: { tiles: Record<ToolTier, readonly ToolTile[]> }) {
  // 고르면 주소(?tab=)를 바꾸고 다시 그림 — 그릴 때 firstTier 가 주소를 다시 읽는다.
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const tab = useSyncExternalStore(subscribeTab, firstTier, () => "intro" as ToolTier);
  const choose = (next: ToolTier) => {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    redraw();
  };
  const onKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const i = TOOL_TIERS.indexOf(tab);
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = TOOL_TIERS[(i + step + TOOL_TIERS.length) % TOOL_TIERS.length];
    choose(next);
    document.getElementById(`tt-tab-${next}`)?.focus();
  };
  return (
    <div className="tt">
      <div className="tt-tabs" role="tablist" aria-label="도구 수준">
        {TOOL_TIERS.map((tier) => (
          <button key={tier} id={`tt-tab-${tier}`} type="button" role="tab" className="tt-tab" aria-selected={tab === tier} aria-controls={`tt-panel-${tier}`} tabIndex={tab === tier ? 0 : -1} onClick={() => choose(tier)} onKeyDown={onKey}>
            <span>{TOOL_TIER_NAME[tier]}</span><b className="tl-num">{tiles[tier].length}</b>
          </button>
        ))}
      </div>
      {TOOL_TIERS.map((tier) => (
        <div key={tier} id={`tt-panel-${tier}`} role="tabpanel" aria-labelledby={`tt-tab-${tier}`} hidden={tab !== tier}>
          <ul className="tl-grid tt-grid">
            {tiles[tier].map((tile) => (
              <li key={tile.slug}>
                <A className="tt-tile" href={tile.href}>
                  <span className="tt-ic" aria-hidden="true"><Glyph name={tile.glyph} size={26} /></span>
                  <b className="tt-t">{tile.title}</b>
                  <span className="tt-s">{tile.sub}</span>
                  {tile.from && <span className="tt-from">{TOOL_TIER_NAME[tile.from]}</span>}
                </A>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
