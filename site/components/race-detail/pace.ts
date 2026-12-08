// 페이스 계산기가 쓰는 종목 거리(서버·브라우저 같이 쓴다).
import type { DistanceGroup } from "@/data/races";

export type PaceDistance = { label: string; group: DistanceGroup; km: number };

export const STANDARD_DISTANCES: readonly PaceDistance[] = [
  { label: "풀", group: "full", km: 42.195 },
  { label: "하프", group: "half", km: 21.0975 },
  { label: "10K", group: "10k", km: 10 },
  { label: "5K", group: "5k", km: 5 },
];

/** 종목 이름에서 거리(km)를 읽는다. 못 읽으면 null. */
export function kmOf(label: string, group: DistanceGroup): number | null {
  if (group === "full" || /풀|42\.195/.test(label)) return 42.195;
  if (group === "half" || /하프/.test(label)) return 21.0975;
  const found = label.match(/(\d+(?:\.\d+)?)\s*(?:k|km)\b/i);
  if (found) return Number(found[1]);
  if (group === "10k") return 10;
  if (group === "5k") return 5;
  return null;
}

/** 대회 종목을 계산기 종목으로. 하나도 못 읽으면 흔한 4종목. */
export function paceDistances(distances: readonly { label: string; group: DistanceGroup }[]): readonly PaceDistance[] {
  const list: PaceDistance[] = [];
  for (const item of distances) {
    const km = kmOf(item.label, item.group);
    if (km && km <= 200 && !list.some((done) => done.km === km)) list.push({ ...item, km });
  }
  return list.length ? list : STANDARD_DISTANCES;
}
