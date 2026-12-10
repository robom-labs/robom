/* eslint-disable @next/next/no-img-element -- 정적 내보내기라 이미지 런타임이 없다. 미리 줄인 160px webp 를 너비·높이와 loading="lazy" 로 그대로 쓴다. */
// 목록 카드 왼쪽 작은 사진(76px 정사각)과 종류·코스 그림. 무거운 자료를 부르지 않고 서버가 만든 값(card-data.ts thumbOf)만 그린다.
// 사진이 없으면 코스 그림, 코스 선도 없으면(실내) 종류 그림. 작은 사진은 보일 때만 받는다(loading="lazy").
import type { Place } from "@/data/places";
import type { PlaceThumbData } from "./card-types";
import { KIND_GLYPH, kindIconOf, kindStyle } from "./kinds";

/** 종류 그림(사진이 없을 때 같은 자리). 종류 색 옅은 바탕 + 종류 선 그림. */
export function KindArt({ place, size }: { place: Pick<Place, "kind">; size: number }) {
  const kind = kindIconOf(place.kind);
  return (
    <svg className="pl-kart" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" style={kindStyle(kind)}>
      <path d={KIND_GLYPH[kind]} />
    </svg>
  );
}

/** 코스 선 그림(SVG): 따뜻한 바탕 · 코랄 선 · 출발(초록)·끝(남색) 점, 한 바퀴면 출발·도착 한 점. 선은 서버에서 틀(w×h)에 맞춰 둔 것. */
export function CourseLine({ line, w, h, dots = true }: { line: { d: string; start: [number, number]; end: [number, number]; loop: boolean }; w: number; h: number; dots?: boolean }) {
  const r = Math.max(2.5, Math.min(w, h) / 32);
  return (
    <svg className="pl-cline" viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <path className="pl-cline-under" d={line.d} style={{ strokeWidth: r * 2.2 }} />
      <path className="pl-cline-path" d={line.d} style={{ strokeWidth: r * 1.1 }} />
      {dots && !line.loop && <circle className="pl-cline-end" cx={line.end[0]} cy={line.end[1]} r={r * 1.5} />}
      {dots && <circle className={line.loop ? "pl-cline-loop" : "pl-cline-start"} cx={line.start[0]} cy={line.start[1]} r={r * 1.5} />}
    </svg>
  );
}

/** 목록 카드 왼쪽 작은 사진(76px 정사각). */
export function PlaceThumb({ place, thumb }: { place: Pick<Place, "name" | "kind">; thumb: PlaceThumbData | undefined }) {
  if (thumb?.kind === "photo") {
    return <img className="pl-thumb" src={thumb.src} width={76} height={76} alt={`${place.name} 사진`} loading="lazy" decoding="async" data-fit={thumb.fit} />;
  }
  if (thumb?.kind === "course") return <span className="pl-thumb pl-thumb--course" role="img" aria-label={`${place.name} 코스 그림`}><CourseLine line={thumb} w={76} h={76} /></span>;
  return <span className="pl-thumb pl-thumb--kind" style={kindStyle(kindIconOf(place.kind))}><KindArt place={place} size={34} /></span>;
}
