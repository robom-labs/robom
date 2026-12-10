// §59 옷차림 그림 + 부위별 한 줄(머리·상의·하의·신발·소품). 오늘 화면·옷차림 안내가 같이 쓴다.
// 폭은 카드 크기(컨테이너)로 정한다: 좁으면 그림 위·설명 아래, 넓으면 그림과 설명을 같은 높이로 나란히.
import type { ReactNode } from "react";
import { partOf, type OutfitPart, type OutfitPic } from "@/lib/outfit";
import "./outfit.css";

const ORDER = ["head", "top", "bottom", "feet", "gear"] as const;

export type LookPic = { pic: OutfitPic; alt: string };

export function OutfitLook({ pics, parts, label, dots = true, eager = false, children }: { pics: LookPic[]; parts: OutfitPart[]; label?: string | null; dots?: boolean; eager?: boolean; children?: ReactNode }) {
  const one = pics.length === 1;
  return (
    <div className="ol">
      <div className="ol-in" data-pics={pics.length}>
        <div className="ol-pics">
          {pics.map(({ pic, alt }, index) => (
            <figure key={pic.src} className="ol-pic" style={{ aspectRatio: `${pic.size[0]} / ${pic.size[1]}` }}>
              <img src={pic.src} width={pic.size[0]} height={pic.size[1]} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" />
              {one && dots && pic.dots.map((dot) => <i key={dot.item} aria-hidden="true" style={{ left: `${dot.at[0] * 100}%`, top: `${dot.at[1] * 100}%` }}>{ORDER.indexOf(partOf(dot.item)) + 1}</i>)}
              {index === 0 && label && <figcaption>{label}</figcaption>}
            </figure>
          ))}
        </div>
        <div className="ol-side">
          <ol className="ol-parts">
            {parts.map((part, index) => (
              <li key={part.key} data-none={part.item === "없어도 돼요" || undefined}>
                <i aria-hidden="true">{index + 1}</i>
                <span className="ol-k">{part.label}</span>
                <span className="ol-v"><b>{part.item}</b><small>{part.why}</small></span>
              </li>
            ))}
          </ol>
          {children}
        </div>
      </div>
    </div>
  );
}
