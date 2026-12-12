// 실사 동작 그림(⑰, 이 맥 안 무료 생성 · 스쿼트 사진과 같은 사람 · 같은 크기 480 · 같은 배경)이 있는 동작과 장 수.
// 파일: public/train/<id>-<n>.webp(n = 1 … 장 수, 시작 → 끝) + <id>-<n>-glow.webp(힘 주는 근육 코랄 빛 판, 같은 크기 · 투명).
// 장 수는 코드 그림 컷 수(poses.ts)와 같음 — 스쿼트만 예전 사진 3장(시작 · 중간 · 끝).
// 여기 있는 id 는 부품이 실사를 쓰고, 없는 id 는 코드 그림(자리표)을 쓴다. 파일 빠짐은 tests/move-photo.test.mjs 가 막음.
// 한 동작은 모든 컷 사진이 다 있을 때만 여기에 넣는다(한 컷이라도 빠지면 통째로 코드 그림 — 한 동작 안에서 사진 · 그림 섞지 않기).
// 아직 그림으로 남은 근력 동작: clamshell · band-walk · bridge · single-leg-bridge(다시 그리는 중).
export const MOVE_PHOTOS: Readonly<Record<string, number>> = {
  squat: 3,
  lunge: 2, "step-up": 2, rdl: 2, "single-leg-balance": 2, "hip-thrust": 2, "bulgarian-split-squat": 2,
  "calf-raise": 2, "single-calf-raise": 2, "bent-knee-calf-raise": 2, "toe-raise": 2,
  plank: 2, "side-plank": 2, "dead-bug": 2, "bird-dog": 2, "side-leg-raise": 2,
};
export const hasMovePhoto = (id: string): boolean => Object.hasOwn(MOVE_PHOTOS, id);
export const movePhotoCount = (id: string): number => MOVE_PHOTOS[id] ?? 0;
export const movePhotoSrc = (id: string, n: number, glow = false): string => `/train/${id}-${n}${glow ? "-glow" : ""}.webp`;
/** 코드 그림 컷 번호(0부터, 컷 수 cuts) → 실사 번호(1부터). 장 수가 같으면 그대로, 다르면 처음 · 끝을 맞춤. */
export function photoOfCut(id: string, cut: number, cuts: number): number {
  const n = movePhotoCount(id);
  if (n === cuts) return cut + 1;
  return cut <= 0 ? 1 : cut >= cuts - 1 ? n : Math.round((cut / (cuts - 1)) * (n - 1)) + 1;
}
