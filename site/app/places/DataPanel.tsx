"use client";
// "자료로만 있는 곳"(가벼운 카드, v2 6+7 2차 · D2)을 골랐을 때의 칸: 검수한 코스 칸과 같은 자리 · 같은 틀이지만 사진 · 조건 · 날씨 없이
// 이름 · 종류 · 길이(알 때만) · 주소(시·군·구) · "검수 전" 표시 · 출처 한 줄(ⓘ 안)만. 선이 있으면 지도에 옅게(방향 없음 — 공식 차례가 없음).
// 검수한 코스 칸의 "다른 자료" 줄(검수한 곳 200m 안 자료)도 여기 부품을 쓴다.
import { IconClose, IconExternal, IconInfo, IconRoute } from "@/components/icons";
import { A } from "@/components/ui";
import type { DataAttach, DataPlace } from "@/data/data-places";
import { placeArea } from "@/data/places";
import { KindIcon, KindLabel, kindIconOf } from "./kinds";
import { naverRouteUrl } from "./naver-route";
import { CourseLenText, Km } from "./units";

export type DataSourceLine = { text: string; url: string };

/** 출처 한 줄(ⓘ 를 눌러야 보임). 오래된 자료 · 공원 경계 선이면 그 사실도 같이. */
function SourceDot({ source, old, edge, label }: { source: DataSourceLine; old?: boolean; edge?: boolean; label: string }) {
  return (
    <details className="pl-info-src pl-data-src">
      <summary aria-label={label} title={label}><IconInfo size={16} /></summary>
      <p>
        자료 <A href={source.url}>{source.text}<IconExternal size={12} /></A>
        {edge && <> · 선은 공원 경계</>}
        {old && <> · 3년 넘은 자료</>}
      </p>
    </details>
  );
}

/** 고른 자료 카드 칸(넓은 화면은 지도 위 칸, 태블릿은 아래 칸, 휴대폰은 목록 카드 안). */
export function DataDetail({ place, source, km, onClose, variant, onFitCourse }: { place: DataPlace; source: DataSourceLine; km: number | null; onClose: () => void; variant: "panel" | "sheet" | "inline"; onFitCourse?: () => void }) {
  const titleId = `pl-data-${variant}`;
  const len = place.km ? { km: place.km, loop: Boolean(place.loop) } : null;
  const route = (
    <A className={`ui-btn ui-btn--primary${variant === "inline" ? "" : " ui-btn--block"}`} href={naverRouteUrl(place)}>
      <IconRoute size={17} />네이버 지도 길찾기<IconExternal size={15} />
    </A>
  );
  const body = (
    <>
      <dl className="pl-facts pl-data-facts">
        {len && <div><dt>길이</dt><dd className="num"><CourseLenText len={len} /></dd></div>}
        <div><dt>주소</dt><dd>{place.addr ?? placeArea(place)}</dd></div>
      </dl>
      <SourceDot source={source} old={place.old} edge={place.edge} label="자료 출처" />
    </>
  );
  if (variant === "inline") {
    return (
      <div className="pl-inline pl-data" data-tier="data">
        {body}
        <div className="pl-inline-actions">
          {route}
          {place.line && onFitCourse && <button type="button" className="ui-btn ui-btn--secondary" onClick={onFitCourse}>선 보기</button>}
        </div>
      </div>
    );
  }
  return (
    <aside className="pl-panel pl-data" data-variant={variant} data-tier="data" aria-labelledby={titleId}>
      <div className="pl-panel-scroll" tabIndex={0} role="group" aria-label={`${place.name} 자세히`}>
        <p className="pl-panel-top">
          <KindLabel kind={place.kind} />
          <span>{placeArea(place)}</span>
          {km !== null && <span>여기서 <Km km={km} /></span>}
        </p>
        <h2 id={titleId}>{place.name}</h2>
        <p className="pl-tags"><span className="pl-tag" data-tier="data">검수 전</span></p>
        {body}
      </div>
      <div className="pl-panel-actions">
        {route}
        {place.line && onFitCourse && <button type="button" className="ui-btn ui-btn--secondary ui-btn--block" onClick={onFitCourse}>선 전체 보기</button>}
      </div>
      <button type="button" className="pl-panel-close" onClick={onClose} aria-label="고른 장소 닫기" title="닫기"><IconClose size={18} /></button>
    </aside>
  );
}

/** 검수한 코스 칸의 "다른 자료": 그곳 200m 안에 있는 공공 · OSM 자료(이름 · 종류 · 길이 · 출처 ⓘ). */
export function DataOthers({ items }: { items: readonly (DataAttach & { source: DataSourceLine })[] }) {
  if (!items.length) return null;
  return (
    <section className="pl-others" aria-label="다른 자료">
      <h3>다른 자료 <span className="num">{items.length}</span></h3>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <KindIcon kind={kindIconOf(item.kind)} size={20} />
            <b>{item.name}</b>
            {item.km ? <span className="num"><CourseLenText len={{ km: item.km, loop: Boolean(item.loop) }} /></span> : null}
            <SourceDot source={item.source} old={item.old} edge={item.edge} label={`${item.name} 자료 출처`} />
          </li>
        ))}
      </ul>
    </section>
  );
}
