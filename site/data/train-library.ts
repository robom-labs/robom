// 훈련 쪽(/train/) 전용 자료: 달리기 훈련법 40가지와 예시 러너 피리의 페이스.
// 훈련법은 널리 알려진 방법만 담는다(이름·만든 사람·방법은 공개된 훈련 지식). 좋아요 수는 출시 전 "미리 보기 숫자"다(보드 PcTrain 값).
// 페이스는 피리의 10K 52:10 기준(보드 PcTrain 과 같은 숫자). 새 앱이 나오면 내 기록으로 바뀐다.
import { previewRunner } from "./preview-runner";

export type Purpose = "speed" | "endu" | "rec" | "hill" | "base";
export type Place = "track" | "park" | "mill" | "any";
/** 0 아주 쉬움(회복) · 1 쉬움 · 2 보통 · 3 힘듦 */
export type Effort = 0 | 1 | 2 | 3;
/** 페이스 단계(초/km 표는 PACE). */
export type Zone = "E" | "RC" | "JOG" | "LSD" | "M" | "SS" | "TP" | "T" | "GOAL" | "G10" | "CV" | "I" | "R" | "F" | "HILL";

/** 구조 그림을 만드는 방법(train-compose.ts). */
export type Shape =
  | { kind: "easy"; z: Zone; zm?: number }
  | { kind: "runwalk" }
  | { kind: "stride"; n: number; on: number; off: number }
  | { kind: "hillspr" }
  | { kind: "steady"; z: Zone; cap: number }
  | { kind: "reps"; z: Zone | "HILL"; d?: number; s?: number; off: number | "same"; n: number; zm?: number; wm?: number }
  | { kind: "seq"; z: Zone; seq: number[]; rest: number; rep: number; label: string }
  | { kind: "tabata" }
  | { kind: "tt"; d: number }
  | { kind: "steps"; st?: [number, number, string, "e" | "m"][]; tail?: number }
  | { kind: "mix"; pat: [number, number][]; label: string; fast?: Zone; slow?: Zone };

export type Workout = {
  /** 주소 조각(/train/#id). 찾기(search-index)가 쓰는 예전 id 와 같게 둔다. */
  id: string;
  name: string;
  purpose: Purpose;
  place: Place;
  effort: Effort;
  /** 기본·최소·최대 길이(분) */
  minutes: number;
  min: number;
  max: number;
  /** 한 줄 설명 */
  desc: string;
  /** 이런 분께 */
  who: string;
  /** 널리 알려진 만든 사람·방식 */
  by?: string;
  premium?: boolean;
  /** 좋아요 미리 보기 숫자(진짜 숫자가 아니다) */
  likes: number;
  shape: Shape;
};

export const PURPOSES: Record<Purpose, string> = { speed: "속도", endu: "지구력", rec: "회복", hill: "언덕", base: "기초" };
export const PURPOSE_ORDER: readonly Purpose[] = ["speed", "endu", "rec", "hill", "base"];
export const PLACES: Record<Place, string> = { track: "트랙", park: "공원", mill: "러닝머신", any: "어디서나" };
export const EFFORT_LABEL = ["쉬움", "쉬움", "보통", "힘듦"] as const;
/** 난이도 점(1~3) */
export const effortDots = (effort: Effort) => (effort <= 1 ? 1 : effort);

export const WORKOUT_LIBRARY: readonly Workout[] = [
  // ── 기초·회복 ──
  { id: "easy-run", name: "이지런", purpose: "base", place: "any", effort: 1, minutes: 40, min: 20, max: 60, desc: "대화하며 달릴 만큼 편하게", who: "매일 꾸준히 달리고 싶은 분", likes: 3412, shape: { kind: "easy", z: "E" } },
  { id: "recovery-run", name: "회복런", purpose: "rec", place: "any", effort: 0, minutes: 30, min: 20, max: 40, desc: "힘든 훈련 다음 날, 아주 천천히", who: "어제 세게 달려 다리가 무거운 분", likes: 2210, shape: { kind: "easy", z: "RC" } },
  { id: "long-run", name: "롱런", purpose: "endu", place: "park", effort: 1, minutes: 90, min: 60, max: 150, desc: "평소보다 길게, 편한 속도로", who: "10K·하프 완주 체력을 키울 분", likes: 2986, shape: { kind: "easy", z: "E" } },
  { id: "lsd", name: "LSD", purpose: "endu", place: "park", effort: 1, minutes: 120, min: 75, max: 180, desc: "아주 느리게, 아주 오래 (Long Slow Distance)", who: "첫 하프·풀코스를 준비하는 분", likes: 1288, shape: { kind: "easy", z: "LSD" } },
  { id: "run-walk", name: "걷뛰기", purpose: "base", place: "any", effort: 0, minutes: 30, min: 20, max: 45, desc: "달리기 4분, 걷기 1분을 번갈아", who: "막 시작했거나 쉬다 돌아온 분", by: "제프 갤러웨이 방식", likes: 1640, shape: { kind: "runwalk" } },
  { id: "shakeout", name: "쉐이크아웃 런", purpose: "rec", place: "any", effort: 0, minutes: 20, min: 15, max: 30, desc: "대회 전날·아침, 가볍게 달리고 20초씩 몇 번 빠르게", who: "대회를 하루 앞둔 분", likes: 902, shape: { kind: "stride", n: 4, on: 20, off: 40 } },
  { id: "treadmill-easy", name: "트레드밀 이지", purpose: "base", place: "mill", effort: 1, minutes: 30, min: 20, max: 45, desc: "러닝머신 경사 1%로 편하게", who: "비·추위로 밖에 못 나가는 날", likes: 1356, shape: { kind: "easy", z: "E" } },

  // ── 속도 ──
  { id: "interval-vo2max", name: "VO2max 인터벌", purpose: "speed", place: "track", effort: 3, minutes: 45, min: 40, max: 55, desc: "3분 빠르게, 2분 30초 조깅을 5번", who: "숨이 먼저 차서 속도를 못 내는 분", likes: 1175, shape: { kind: "reps", z: "I", s: 180, off: 150, n: 5 } },
  { id: "repeat-1k", name: "1km 반복", purpose: "speed", place: "track", effort: 3, minutes: 50, min: 45, max: 65, desc: "5K 목표 속도로 1km씩", who: "10K 기록을 줄이고 싶은 분", likes: 1904, shape: { kind: "reps", z: "I", d: 1000, off: 150, n: 6 } },
  { id: "repeat-800", name: "800m 반복", purpose: "speed", place: "track", effort: 3, minutes: 45, min: 40, max: 60, desc: "트랙 두 바퀴씩 고른 속도로", who: "5K·10K 속도 감각을 익힐 분", likes: 1532, shape: { kind: "reps", z: "I", d: 800, off: 120, n: 8, zm: 0.983 } },
  { id: "repeat-400", name: "400m 반복", purpose: "speed", place: "track", effort: 3, minutes: 40, min: 35, max: 50, desc: "트랙 한 바퀴 빠르게, 쉬고 다시", who: "트랙이 가까운 중급 러너", likes: 1418, shape: { kind: "reps", z: "R", d: 400, off: 90, n: 12 } },
  { id: "yasso-800", name: "야소 800", purpose: "speed", place: "track", effort: 3, minutes: 55, min: 50, max: 80, desc: "800m 뛰고 같은 시간만큼 조깅 · 4번에서 10번까지", who: "풀코스 목표 기록을 가늠할 분", by: "바트 야소", likes: 1766, shape: { kind: "reps", z: "I", d: 800, off: "same", n: 10 } },
  { id: "repeat-200", name: "200m 반복", purpose: "speed", place: "track", effort: 3, minutes: 35, min: 30, max: 45, desc: "200m 빠르게, 200m 천천히 조깅", who: "다리가 느려졌다고 느끼는 분", likes: 688, shape: { kind: "reps", z: "F", d: 200, off: 90, n: 12 } },
  { id: "repeat-1600", name: "1600m 반복", purpose: "speed", place: "track", effort: 3, minutes: 60, min: 50, max: 75, desc: "1.6km씩 10K 속도로", who: "10K 후반에 처지는 분", premium: true, likes: 842, shape: { kind: "reps", z: "CV", d: 1600, off: 180, n: 4 } },
  { id: "pyramid", name: "피라미드 인터벌", purpose: "speed", place: "any", effort: 3, minutes: 45, min: 40, max: 55, desc: "1·2·3·2·1분, 올렸다 내리기", who: "인터벌이 지루하게 느껴지는 분", premium: true, likes: 1120, shape: { kind: "seq", z: "I", seq: [60, 120, 180, 120, 60], rest: 0.5, rep: 2, label: "1-2-3-2-1분" } },
  { id: "ladder", name: "사다리 인터벌", purpose: "speed", place: "any", effort: 3, minutes: 50, min: 45, max: 60, desc: "1·2·3·4분, 점점 길게", who: "긴 반복을 버티고 싶은 분", premium: true, likes: 734, shape: { kind: "seq", z: "I", seq: [60, 120, 180, 240], rest: 0.5, rep: 2, label: "1-2-3-4분" } },
  { id: "billat-30-30", name: "30-30 인터벌", purpose: "speed", place: "any", effort: 3, minutes: 35, min: 25, max: 45, desc: "30초 빠르게, 30초 천천히", who: "인터벌을 처음 해 보는 분", by: "베로니크 빌라트", premium: true, likes: 1287, shape: { kind: "reps", z: "R", s: 30, off: 30, n: 20 } },
  { id: "tabata-run", name: "타바타 런", purpose: "speed", place: "any", effort: 3, minutes: 25, min: 20, max: 30, desc: "20초 전력, 10초 쉬기를 8번", who: "시간이 20분뿐인 날", by: "다바타 이즈미", premium: true, likes: 960, shape: { kind: "tabata" } },
  { id: "strides", name: "스트라이드", purpose: "speed", place: "any", effort: 1, minutes: 30, min: 20, max: 40, desc: "편하게 달린 뒤 20초 가볍게 빠르게", who: "이지런만 해서 다리가 무딘 분", likes: 1478, shape: { kind: "stride", n: 6, on: 20, off: 40 } },
  { id: "time-trial", name: "기록 측정", purpose: "speed", place: "track", effort: 3, minutes: 40, min: 40, max: 55, desc: "5K를 지금 할 수 있는 만큼 빠르게", who: "지금 내 실력을 알고 싶은 분", likes: 1365, shape: { kind: "tt", d: 5000 } },
  { id: "fartlek", name: "파틀렉", purpose: "speed", place: "park", effort: 2, minutes: 40, min: 25, max: 50, desc: "느낌대로 빠르게·편하게 섞기", who: "시계 보는 달리기가 지겨운 분", by: "스웨덴 방식", likes: 1530, shape: { kind: "mix", pat: [[120, 120]], label: "빠르게 2분 + 편하게 2분" } },
  { id: "mona-fartlek", name: "모나 파틀렉", purpose: "speed", place: "any", effort: 3, minutes: 40, min: 40, max: 50, desc: "90·60·30·15초, 뛴 만큼 쉬며 20분", who: "대회 중 속도 변화에 대비할 분", by: "스티브 모네게티", premium: true, likes: 640, shape: { kind: "seq", z: "G10", seq: [90, 90, 60, 60, 60, 60, 30, 30, 30, 30, 15, 15, 15, 15], rest: 1, rep: 1, label: "90초×2 · 60초×4 · 30초×4 · 15초×4" } },
  { id: "lamppost-run", name: "가로등 런", purpose: "speed", place: "park", effort: 2, minutes: 30, min: 25, max: 45, desc: "가로등 하나는 빠르게, 하나는 편하게", who: "밤에 동네를 달리는 분", likes: 1094, shape: { kind: "mix", pat: [[40, 40]], label: "가로등 하나 빠르게 + 하나 편하게" } },

  // ── 지구력 ──
  { id: "tempo-run", name: "템포런", purpose: "endu", place: "any", effort: 2, minutes: 35, min: 30, max: 55, desc: "숨이 차지만 짧은 말은 되는 속도로", who: "10K 50분을 깨고 싶은 분", likes: 2740, shape: { kind: "steady", z: "TP", cap: 30 } },
  { id: "cruise-intervals", name: "크루즈 인터벌", purpose: "endu", place: "track", effort: 2, minutes: 50, min: 40, max: 65, desc: "역치 속도로 1.6km씩, 1분 쉬기", who: "템포를 길게 못 버티는 분", by: "잭 대니얼스", likes: 1210, shape: { kind: "reps", z: "T", d: 1600, off: 60, n: 5, wm: 8 } },
  { id: "threshold-run", name: "역치런", purpose: "endu", place: "any", effort: 3, minutes: 45, min: 35, max: 55, desc: "1시간 대회 속도로 20분 쭉", who: "하프 기록을 줄이고 싶은 분", likes: 1056, shape: { kind: "steady", z: "T", cap: 22 } },
  { id: "build-up", name: "빌드업", purpose: "endu", place: "any", effort: 2, minutes: 45, min: 30, max: 60, desc: "구간마다 한 단계씩 빨라지기", who: "후반에 속도를 올리고 싶은 분", likes: 1384, shape: { kind: "steps", st: [[0.34, 387, "편하게", "e"], [0.33, 344, "조금 빠르게", "m"], [0.33, 330, "템포까지", "m"]] } },
  { id: "progression-run", name: "프로그레션런", purpose: "endu", place: "any", effort: 2, minutes: 50, min: 30, max: 75, desc: "편하게 시작해 마지막은 빠르게", who: "처음에 너무 빨리 나가는 분", likes: 1598, shape: { kind: "steps", st: [[0.6, 387, "편하게", "e"], [0.25, 344, "마라톤 속도", "m"], [0.15, 330, "템포로 마무리", "m"]] } },
  { id: "negative-split", name: "네거티브 스플릿 런", purpose: "endu", place: "any", effort: 2, minutes: 45, min: 30, max: 70, desc: "후반을 전반보다 빠르게", who: "대회 후반에 무너지는 분", likes: 1012, shape: { kind: "steps", st: [[0.5, 395, "전반 여유 있게", "e"], [0.5, 370, "후반 조금 빠르게", "m"]] } },
  { id: "race-pace-run", name: "레이스 페이스런", purpose: "endu", place: "track", effort: 3, minutes: 45, min: 35, max: 55, desc: "10K 목표 속도를 몸에 익히기", who: "대회 목표 속도가 낯선 분", premium: true, likes: 1446, shape: { kind: "steady", z: "GOAL", cap: 25 } },
  { id: "marathon-pace-run", name: "마라톤 페이스런", purpose: "endu", place: "park", effort: 2, minutes: 80, min: 60, max: 120, desc: "풀코스 목표 속도로 길게", who: "풀코스를 준비하는 분", premium: true, likes: 1190, shape: { kind: "steady", z: "M", cap: 60 } },
  { id: "fast-finish-long-run", name: "패스트 피니시 롱런", purpose: "endu", place: "park", effort: 2, minutes: 90, min: 70, max: 140, desc: "롱런 마지막 20분을 마라톤 속도로", who: "대회 막판을 버티고 싶은 분", premium: true, likes: 868, shape: { kind: "steps", tail: 1200 } },
  { id: "steady-state", name: "스테디 스테이트 런", purpose: "endu", place: "any", effort: 2, minutes: 45, min: 35, max: 60, desc: "마라톤과 역치 사이 속도로 꾸준히", who: "템포는 벅차고 이지는 심심한 분", premium: true, likes: 774, shape: { kind: "steady", z: "SS", cap: 35 } },
  { id: "norwegian-threshold", name: "노르웨이식 역치 인터벌", purpose: "endu", place: "track", effort: 2, minutes: 60, min: 45, max: 70, desc: "역치보다 살짝 느리게 1km씩, 1분 쉬기", who: "주 5회 넘게 달리는 상급자", by: "노르웨이 방식", premium: true, likes: 1622, shape: { kind: "reps", z: "T", d: 1000, off: 60, n: 10, zm: 1.025 } },
  { id: "over-under", name: "오버언더 인터벌", purpose: "endu", place: "any", effort: 3, minutes: 45, min: 35, max: 55, desc: "역치보다 조금 빠르게 1분, 조금 느리게 2분", who: "역치 속도 근처에서 버티는 힘을 기를 분", likes: 1702, shape: { kind: "mix", pat: [[60, 120]], label: "조금 빠르게 1분 + 조금 느리게 2분", fast: "CV", slow: "SS" } },

  // ── 언덕 ──
  { id: "hill-sprints", name: "언덕 스프린트", purpose: "hill", place: "park", effort: 2, minutes: 30, min: 25, max: 40, desc: "가파른 오르막 10초 전력, 걸어 내려오기", who: "다리 힘과 자세를 기를 분", likes: 812, shape: { kind: "hillspr" } },
  { id: "hill-repeats", name: "언덕 반복", purpose: "hill", place: "park", effort: 3, minutes: 40, min: 35, max: 55, desc: "오르막 60~90초 힘 있게, 내려오며 쉬기", who: "오르막 많은 대회를 준비하는 분", likes: 1148, shape: { kind: "reps", z: "HILL", s: 75, off: 90, n: 10 } },
  { id: "hilly-long-run", name: "언덕 롱런", purpose: "hill", place: "park", effort: 2, minutes: 80, min: 60, max: 120, desc: "오르내리막 있는 길로 길게", who: "코스에 언덕이 많은 대회 준비", premium: true, likes: 596, shape: { kind: "easy", z: "E", zm: 1.03 } },
  { id: "stair-climb", name: "계단 오르기", purpose: "hill", place: "park", effort: 3, minutes: 30, min: 25, max: 40, desc: "계단을 힘 있게 오르고 걸어 내려오기", who: "근처에 언덕이 없는 분", likes: 1032, shape: { kind: "reps", z: "HILL", s: 45, off: 75, n: 12 } },
  { id: "trail-run", name: "트레일 런", purpose: "hill", place: "park", effort: 2, minutes: 60, min: 45, max: 120, desc: "산길·흙길을 속도 대신 느낌으로", who: "무릎 충격을 줄이고 싶은 분", likes: 1268, shape: { kind: "easy", z: "E", zm: 1.12 } },
];

export const workoutById = (id: string) => WORKOUT_LIBRARY.find((workout) => workout.id === id);

/**
 * 피리의 페이스(초/km). 10K 52:10 기준, 보드 PcTrain 과 같은 숫자.
 * 편하게 6:20~6:50(가운데 6:27) · 회복 7:06 · 템포 5:25~5:35(가운데 5:30) · 역치 5:16 · 10K 5:13 · 인터벌 4:45.
 */
export const PACE: Record<Zone | "WU" | "CD" | "QW" | "QC" | "REST", number> = {
  E: 387, RC: 426, JOG: 440, LSD: 444, WU: 420, CD: 440, QW: 390, QC: 410, M: 344, SS: 336, TP: 330, T: 316, GOAL: 300, G10: 313, CV: 300, I: 285, R: 277, F: 266, HILL: 330, REST: 460,
};
/** 화면에 범위로 보여 주는 페이스(예시 러너 자료). */
export const PACE_BAND: Partial<Record<Zone, string>> = { E: previewRunner.paces.easy, TP: previewRunner.paces.tempo };

/** 느낌(10점) · 말하기 */
export const FEEL: Record<string, [number, string]> = {
  RC: [2, "콧노래 가능"], JOG: [2, "콧노래 가능"], LSD: [3, "대화 가능"], E: [4, "대화 가능"], M: [5, "문장 가능"], SS: [6, "짧은 문장"], TP: [7, "짧은 말 가능"],
  T: [8, "한두 마디"], GOAL: [8, "한두 마디"], CV: [9, "말하기 어려움"], I: [9, "말하기 어려움"], R: [9, "말하기 어려움"], F: [10, "전력"], HILL: [9, "말하기 어려움"], G10: [8, "한두 마디"],
};

type Advice = { why: string[]; warn: string[] };
/** 좋은 점 · 주의할 점 (훈련 종류별) */
export const ADVICE: Record<string, Advice> = {
  easy: { why: ["같은 속도가 점점 편해짐", "근육·힘줄이 거리에 천천히 적응", "힘든 훈련 사이 회복"], warn: ["숨이 차면 속도 낮추기", "시계보다 ‘대화 가능’ 기준"] },
  long: { why: ["오래 달리는 힘이 가장 크게 늚", "지방을 연료로 쓰는 몸", "10K 후반 자세 유지"], warn: ["첫 30분은 답답할 만큼 천천히", "45분 넘으면 물 꼭 마시기", "다음 날은 회복런 또는 쉬기"] },
  rec: { why: ["뭉친 다리가 빨리 풀림", "다음 훈련 날 가벼운 몸", "주간 거리를 무리 없이 채움"], warn: ["평소보다 1km에 30초 넘게 느려도 괜찮음", "숨이 차면 바로 걷기"] },
  runwalk: { why: ["숨이 덜 차서 더 오래 움직임", "다리 충격을 나눠 부상 위험 줄임", "쉬다 돌아올 때 안전한 첫걸음"], warn: ["걷는 1분 건너뛰지 않기", "아픈 곳이 있으면 걷기 늘리기"] },
  stride: { why: ["빠른 발놀림 유지", "힘을 덜 쓰는 빠른 자세", "피로는 거의 없음"], warn: ["전력 질주 말고 80% 힘", "몸이 데워진 뒤, 이지런 끝에만"] },
  hillspr: { why: ["헬스처럼 다리 힘이 늚", "무릎을 높이 드는 자세", "평지 전력보다 낮은 부상 위험"], warn: ["내려올 때는 반드시 걷기", "종아리·아킬레스가 당기면 그날은 그만"] },
  steady: { why: ["숨이 차기 시작하는 선이 높아짐", "같은 속도를 더 오래 버팀", "10K 기록에 가장 바로 이어짐"], warn: ["목표보다 빨라지면 다음 날까지 피로", "일주일에 한 번이면 충분"] },
  reps: { why: ["숨 쉬는 힘(최대 산소 섭취량) 향상", "빠른 속도에 익숙해져 대회 속도가 쉬워짐", "쉬는 구간 덕에 빠른 거리를 많이 쌓음"], warn: ["첫 반복을 가장 느리게", "자세가 무너지면 남은 개수는 버리기", "다음 날은 쉬기 또는 회복런"] },
  threshold: { why: ["숨이 차기 시작하는 선이 높아짐", "끊어 달려 역치 속도를 더 오래 쌓음", "하프·10K 후반이 강해짐"], warn: ["빨리 가고 싶어도 정한 속도 지키기", "쉬는 1분 줄이지 않기"] },
  hill: { why: ["오르막에 쓰는 엉덩이·종아리 힘", "평지에서 시원한 보폭", "평지보다 적은 무릎 충격"], warn: ["내리막은 걷거나 아주 천천히", "무릎이 아프면 바로 멈춤"] },
  seq: { why: ["길이가 바뀌어도 속도를 지키는 감각", "짧게 나뉘어 지루하지 않음", "숨 쉬는 힘 향상"], warn: ["짧은 구간에서 달려들지 않기", "쉬는 시간 줄이지 않기"] },
  tabata: { why: ["짧은 시간에 심장을 크게 깨움", "바쁜 날에도 흐름 유지", "막판 스퍼트 힘"], warn: ["워밍업 없이 하지 않기", "일주일에 한 번까지"] },
  tt: { why: ["지금 실력에 맞춘 페이스 다시 정하기", "너무 쉽거나 어렵지 않은 플랜", "달라진 실력을 숫자로 확인"], warn: ["몸이 무거운 날엔 미루기", "첫 1km는 목표보다 5초 느리게"] },
  steps: { why: ["지친 몸으로 속도를 올리는 연습", "처음에 너무 빨리 나가는 버릇 고치기", "대회 후반이 강해짐"], warn: ["첫 구간에서 욕심내지 않기", "마지막 구간만 빠르게"] },
  mix: { why: ["빠른 구간을 지루하지 않게 섞음", "대회 중 속도 변화에 익숙해짐", "시계 없이 몸의 느낌 익히기"], warn: ["빠른 구간은 10K 속도면 충분", "차·사람 많은 길은 피하기"] },
};

export function adviceOf(workout: Workout): Advice {
  const shape = workout.shape;
  if (shape.kind === "easy") return ADVICE[shape.z === "RC" || shape.z === "JOG" ? "rec" : workout.minutes >= 75 ? "long" : "easy"];
  if (shape.kind === "reps" && shape.z === "HILL") return ADVICE.hill;
  if (shape.kind === "reps" && shape.z === "T") return ADVICE.threshold;
  if (shape.kind === "hillspr") return ADVICE.hillspr;
  if (shape.kind === "stride" && workout.purpose === "rec") return ADVICE.rec;
  return ADVICE[shape.kind] ?? ADVICE.easy;
}

// ── 지금 나에게 맞는 훈련 3개: 이유는 예시 러너(preview-runner)의 플랜·기록에서 계산한다 ──
const SPEED_WORDS = ["반복", "인터벌", "파틀렉", "스트라이드", "기록 측정"];
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;
const toSec = (text: string) => text.split(":").reduce((total, part) => total * 60 + Number(part), 0);

export type Recommendation = { id: string; reason: string; icon: "plan" | "feel" | "goal" };
/** 가입 질문 Q1 목표(여러 개, MASTER_PLAN §15-3). 예시 러너에 아직 없으면 플랜·기록 기준으로만 고른다. */
export type Goal = "완주" | "기록" | "건강" | "다이어트" | "대회";

/** 지금 나에게 맞는 훈련 3개. 고른 목표 순서대로 먼저, 나머지는 이번 주 플랜·기록에서. */
export function recommendationsFor(runner = previewRunner, goals: readonly Goal[] = ((runner as { goals?: readonly Goal[] }).goals ?? [])): Recommendation[] {
  const week = runner.week;
  const hasSpeed = week.some((day) => SPEED_WORDS.some((word) => day.title.includes(word)));
  const today = week.find((day) => day.state === "today");
  // 10K 목표(플랜 이름의 "50분")와 지금 10K 기록의 1km 차이
  const goalMin = Number(/(\d+)분/.exec(runner.plan.name)?.[1] ?? 0);
  const bestSec = toSec(runner.best10k);
  const gapPerKm = goalMin ? Math.round((bestSec - goalMin * 60) / 10) : 0;
  const gapText = gapPerKm > 0 ? `10K ${goalMin}분까지 1km당 ${gapPerKm}초` : `10K ${runner.best10k} 속도 익히기`;
  const byGoal: Record<Goal, Recommendation> = {
    대회: { id: "race-pace-run", icon: "goal", reason: `목표 대회 · ${runner.myRace.distance} ${runner.myRace.goal}` },
    기록: { id: "repeat-1k", icon: "goal", reason: `목표 기록 · ${gapText}` },
    완주: { id: "long-run", icon: "goal", reason: "목표 완주 · 오래 달리는 힘" },
    건강: { id: "run-walk", icon: "goal", reason: "목표 건강 · 편한 심박으로 꾸준히" },
    다이어트: { id: "easy-run", icon: "goal", reason: "목표 다이어트 · 길고 편하게 + 헬스" },
  };
  const fromPlan: Recommendation[] = [
    { id: "repeat-1k", icon: "plan", reason: hasSpeed ? "이번 주 속도 훈련 한 번 더" : "이번 주 플랜에 속도 훈련 없음" },
    { id: "recovery-run", icon: "feel", reason: today ? `오늘 ${today.title} · 내일은 가볍게` : "힘든 훈련 다음 날은 가볍게" },
    { id: "race-pace-run", icon: "goal", reason: gapText },
  ];
  const picked: Recommendation[] = [];
  for (const rec of [...goals.slice(0, 3).map((goal) => byGoal[goal]), ...fromPlan]) {
    if (rec && !picked.some((item) => item.id === rec.id)) picked.push(rec);
    if (picked.length === 3) break;
  }
  return picked;
}

/** 10K 기록에서 나온 1km 속도(예시 페이스 표 머리) */
export const runnerBasis = () => `10K ${previewRunner.best10k} 기준`;
export const paceText = (sec: number) => mmss(sec);

// ── 내 훈련(미리 보기 · 보드 예시) ──
export type MyWorkout = { id: string; title: string; base: string; minutes: number; source: "made" | "saved"; count: number; km: number; last: string };
export const MY_WORKOUTS: readonly MyWorkout[] = [
  { id: "my-tempo35", title: "출근 전 템포 35분", base: "tempo-run", minutes: 35, source: "made", count: 14, km: 80, last: "10/22" },
  { id: "my-yasso", title: "야소 800", base: "yasso-800", minutes: 55, source: "saved", count: 6, km: 52, last: "10/8" },
  { id: "my-cruise", title: "크루즈 인터벌", base: "cruise-intervals", minutes: 50, source: "saved", count: 3, km: 27, last: "10/29" },
  { id: "my-hangang", title: "한강 왕복 롱런", base: "long-run", minutes: 100, source: "made", count: 12, km: 186, last: "11/28" },
  { id: "my-satfartlek", title: "토요일 파틀렉", base: "fartlek", minutes: 40, source: "made", count: 5, km: 36, last: "9/26" },
];
/** 내가 만든 훈련 저장 한도(24판 §0: 3개씩) */
export const MY_MADE_LIMIT = previewRunner.limits.savedWorkouts;
