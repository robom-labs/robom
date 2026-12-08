// 훈련 쪽에서 여러 번 쓰는 작은 그림: 난이도 별 5개, 목적 칩.
import { PURPOSES, STAR_LABEL, type Purpose } from "@/data/train-library";

const STAR = "M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4L2.8 9.3l6.4-.8z";

/** 난이도 별(채운 별 n개 + 빈 별). 그림이라 화면 읽기에는 "난이도 별 n개 · 말"로 읽힌다. */
export function Stars({ n, size }: { n: number; size?: "lg" }) {
  const px = size === "lg" ? 16 : 13;
  return (
    <span className="tr-stars" role="img" aria-label={`난이도 별 ${n}개 · ${STAR_LABEL[n]}`} title={STAR_LABEL[n]}>
      {[1, 2, 3, 4, 5].map((index) => (
        <svg key={index} width={px} height={px} viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-on={index <= n || undefined}><path d={STAR} /></svg>
      ))}
    </span>
  );
}

export function PurposeChip({ purpose }: { purpose: Purpose }) {
  return <span className="tr-pur" data-p={purpose}>{PURPOSES[purpose]}</span>;
}
