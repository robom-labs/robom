// 오늘 2차(T2-W): 옷차림 마네킹 — v24 실사 그림 한 장 + 이름표 5(머리 · 윗옷 · 장갑 · 아래 · 양말)를 그림 속 옷 점에 선으로 잇는다(MASTER ④-2).
// 맞는 그림이 없으면 그림 없이 이름표만(lib/outfit mannequinFor). 그림 아래 풀이 글 없음. 이름표 계산은 lib/outfit mannequinTags. 그림은 첫 화면 밖이라 늦게(lazy) 받는다.
import type { MannequinTag, OutfitPic } from "@/lib/outfit";
import "./mannequin.css";

/** 그림 폭 : 높이 = 540 : 900 → 0.6. 이름표 칸은 그림 오른쪽 0.66 높이 자리부터. */
const PIC_W = 60;
const TAG_X = 66;

export function Mannequin({ pic, alt, tags }: { pic: OutfitPic | null; alt: string; tags: readonly MannequinTag[] }) {
  const ty = (index: number) => ((index + 0.5) * 100) / tags.length;
  // 맞는 그림이 아직 없으면(비 오는 밤 · 눈 · 폭염 그림 전) 그림 · 선 없이 이름표만 — 빈칸 · 깨진 그림 0.
  if (!pic) {
    return (
      <ol className="mq-tags mq-list" aria-label={alt}>
        {tags.map((tag) => <li key={tag.key} data-k={tag.key} data-none={tag.none || undefined}><span>{tag.label}</span><b>{tag.text}</b></li>)}
      </ol>
    );
  }
  return (
    <div className="mq">
      <div className="mq-fig">
        {/* eslint-disable-next-line @next/next/no-img-element -- 정적 배포라 next/image 최적화를 쓰지 않는다. */}
        <img src={pic.src} width={pic.size[0]} height={pic.size[1]} alt={alt} loading="lazy" decoding="async" draggable={false} />
      </div>
      <svg className="mq-lines" viewBox={`0 0 ${TAG_X} 100`} aria-hidden="true" focusable="false">
        {tags.map((tag, index) => {
          const x = PIC_W * tag.at[0];
          const y = 100 * tag.at[1];
          return (
            <g key={tag.key} data-none={tag.none || undefined}>
              <path d={`M${x.toFixed(1)} ${y.toFixed(1)} L${TAG_X - 3} ${ty(index).toFixed(1)} H${TAG_X}`} />
              <circle cx={x.toFixed(1)} cy={y.toFixed(1)} r="1.5" />
            </g>
          );
        })}
      </svg>
      <ol className="mq-tags">
        {tags.map((tag, index) => (
          <li key={tag.key} data-k={tag.key} data-none={tag.none || undefined} style={{ top: `${ty(index)}%` }}>
            <span>{tag.label}</span><b>{tag.text}</b>
          </li>
        ))}
      </ol>
    </div>
  );
}
