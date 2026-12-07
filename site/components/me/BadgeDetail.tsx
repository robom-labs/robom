"use client";
// R2 고른 배지: 배지 그림 · 받는 법 · 받은 날(또는 남은 것) · XP · 칭호 · 같은 묶음. 대표 배지 바꾸기는 앱에서 한다.
import type { CSSProperties } from "react";
import { A, toast } from "@/components/ui";
import { familyOf, meProfile } from "@/data/me-preview";
import { BadgeArt } from "./BadgeArt";
import { useMeStory } from "./MeLive";
import { selectBadge, useSelectedBadge } from "./badge-store";

export function BadgeDetail() {
  const id = useSelectedBadge();
  const BADGES = useMeStory().badges;
  const badgeById = (key: string | null) => BADGES.find((item) => item.id === key);
  const badge = badgeById(id) ?? badgeById(meProfile.titleBadge)!;
  const family = familyOf(badge.family);
  const sibs = BADGES.filter((item) => item.family === badge.family);
  const earned = Boolean(badge.date);
  const isRep = (meProfile.reps as readonly string[]).includes(badge.id);
  const isTitle = meProfile.titleBadge === badge.id;
  return (
    <section id="me-badge-detail" className="ui-card me-bd" aria-labelledby="me-bd-title" tabIndex={-1} aria-live="polite">
      <div className="me-card-hd"><h2 className="ui-card-title" id="me-bd-title">고른 배지</h2><span className="me-fam-chip" style={{ color: family.ink }}>{family.name}</span></div>
      <div className="me-bd-stage" data-got={earned || undefined} style={{ "--fam": family.hue } as CSSProperties}>
        <BadgeArt badge={badge} size={112} />
      </div>
      <h3 className="me-bd-name">{badge.name}</h3>
      <p className="me-bd-how">{badge.how}</p>
      {earned ? (
        <p className="me-bd-got"><span className="ui-chip ui-chip--green">{badge.date} 받음</span></p>
      ) : (
        <div className="me-bd-prog">
          <div className="row-between"><span>{badge.progress?.now}</span><b>{badge.progress?.left}</b></div>
          <div className="me-bar" role="img" aria-label={`${badge.progress?.pct ?? 0}% 진행`}><i style={{ width: `${Math.max(3, badge.progress?.pct ?? 0)}%`, background: family.hue }} /></div>
        </div>
      )}
      <dl className="me-bd-dl">
        <div><dt>{earned ? "받은 XP" : "받으면"}</dt><dd className="num">+{badge.xp} XP</dd></div>
        <div><dt>칭호</dt><dd>{badge.title}</dd></div>
      </dl>
      <div className="me-bd-sibs">
        <div className="row-between"><b>{family.name} 묶음</b><span className="ui-meta">{sibs.filter((item) => item.date).length} / {sibs.length}</span></div>
        <ul>
          {sibs.map((item) => (
            <li key={item.id}>
              <button type="button" aria-pressed={item.id === badge.id} aria-label={`${item.name} · ${item.date ? "받음" : "아직"}`} onClick={() => selectBadge(item.id)}>
                <BadgeArt badge={item} size={36} />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="me-bd-acts">
        {earned && (isRep || isTitle) && (
          <p className="row">
            {isRep && <span className="ui-chip ui-chip--coral">대표 배지</span>}
            {isTitle && <span className="ui-chip ui-chip--navy">지금 칭호</span>}
          </p>
        )}
        {earned && !isRep && <button type="button" className="ui-btn ui-btn--secondary ui-btn--block" onClick={() => toast("대표 배지·칭호 변경 · 앱에서")}>대표 배지로 걸기</button>}
        {!earned && badge.go && <A className="ui-btn ui-btn--secondary ui-btn--block" href={badge.go.href}>{badge.go.label}</A>}
      </div>
    </section>
  );
}
