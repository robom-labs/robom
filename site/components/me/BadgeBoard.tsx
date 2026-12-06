"use client";
// L3 배지 모음: 묶음별 배지 그림. 누르면 오른쪽 "고른 배지" 칸이 바뀐다. 휴대폰은 처음에 두 묶음만 보이고 "모두 보기"로 편다.
import { useState } from "react";
import { BADGE_FAMILIES, BADGES, BADGES_GOT, BADGES_TOTAL } from "@/data/me-preview";
import { BadgeArt } from "./BadgeArt";
import { selectBadge, useSelectedBadge } from "./badge-store";

type Filter = "all" | "got" | "todo";
const FILTERS: { key: Filter; label: string; n: number }[] = [
  { key: "all", label: "전체", n: BADGES_TOTAL },
  { key: "got", label: "받은 것", n: BADGES_GOT },
  { key: "todo", label: "아직", n: BADGES_TOTAL - BADGES_GOT },
];

export function BadgeBoard() {
  const selected = useSelectedBadge();
  const [filter, setFilter] = useState<Filter>("all");
  const [all, setAll] = useState(false);
  return (
    <section className="ui-card me-badges" aria-labelledby="me-badges-title" data-all={all || undefined}>
      <div className="me-card-hd">
        <h2 className="ui-card-title" id="me-badges-title">배지 모음 <span className="me-count"><b className="num">{BADGES_GOT}</b> / {BADGES_TOTAL}</span></h2>
        <div className="ui-seg me-filter" role="group" aria-label="배지 거르기">
          {FILTERS.map((item) => (
            <button key={item.key} type="button" aria-pressed={filter === item.key} onClick={() => setFilter(item.key)}>{item.label} <span className="num">{item.n}</span></button>
          ))}
        </div>
      </div>
      <div className="me-fams">
        {BADGE_FAMILIES.map((family) => {
          const items = BADGES.filter((badge) => badge.family === family.key);
          const got = items.filter((badge) => badge.date).length;
          return (
            <div key={family.key} className="me-fam" style={{ gridColumn: `span ${family.span}` }}>
              <h3 className="me-fam-hd">{family.name} <span>{got} / {items.length}</span></h3>
              <ul className="me-fam-list" style={{ gridTemplateColumns: `repeat(${family.span}, minmax(0, 1fr))` }}>
                {items.map((badge) => {
                  const dim = (filter === "got" && !badge.date) || (filter === "todo" && Boolean(badge.date));
                  return (
                    <li key={badge.id}>
                      <button
                        type="button"
                        className="me-badge"
                        aria-pressed={selected === badge.id}
                        data-dim={dim || undefined}
                        aria-label={`${badge.name} · ${badge.date ? `${badge.date} 받음` : `아직 · ${badge.progress?.left ?? ""}`}`}
                        onClick={() => selectBadge(badge.id, true)}
                      >
                        <BadgeArt badge={badge} size={52} />
                        <b>{badge.name}</b>
                        {badge.date ? <small>{badge.date}</small> : <small className="left">{badge.progress?.left}</small>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
      <button type="button" className="ui-btn ui-btn--secondary ui-btn--block me-badges-more" aria-expanded={all} onClick={() => setAll((value) => !value)}>
        {all ? "접기" : `배지 ${BADGES_TOTAL}개 모두 보기`}
      </button>
    </section>
  );
}
