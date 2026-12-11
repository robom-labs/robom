"use client";
// 시·도 쪽 카드 목록: 20곳씩 보이고 "더 보기"로 20곳씩 더(2-1 B-3, 폰 쪽 길이 8,000px 아래).
// 카드는 모두 HTML 에 있고(검색·링크용) 보이지 않는 카드는 hidden 으로 둔다. 지도 핀·#장소 주소로 가린 카드를 부르면 거기까지 편다.
import { Children, useEffect, useState, type ReactNode } from "react";

const PAGE = 20;

export function RegionList({ ids, children }: { ids: readonly string[]; children: ReactNode }) {
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => {
    const open = () => {
      let id = "";
      try { id = decodeURIComponent(window.location.hash.slice(1)); } catch { /* 깨진 주소 */ }
      const at = ids.indexOf(id);
      if (at < 0) return;
      setLimit((value) => (at < value ? value : Math.ceil((at + 1) / PAGE) * PAGE));
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [ids]);
  const items = Children.toArray(children);
  const rest = items.length - limit;
  return (
    <>
      <ul className="pl-r-grid">
        {items.map((item, i) => (
          <li key={ids[i]} className="pl-r-item" hidden={i >= limit || undefined}>{item}</li>
        ))}
      </ul>
      {rest > 0 && (
        <button type="button" className="ui-btn ui-btn--secondary ui-btn--block pl-more" onClick={() => setLimit((value) => value + PAGE)}>
          {Math.min(PAGE, rest)}곳 더 보기
        </button>
      )}
    </>
  );
}
