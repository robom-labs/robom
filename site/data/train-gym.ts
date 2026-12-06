// 훈련 › 헬스 탭 자료(보드 PcTrain 헬스). 러너에게 널리 쓰이는 근력·안정 동작만 담는다.
// 동작 설명은 사진 묶음: 자세 순서 3장 · 잘된 자세 | 실수 짝. 사진이 아직 없는 동작은 "사진 준비 중" 자리를 둔다.
// 스쿼트 사진(정면 코치 "봄")은 outfit-art/exercise 의 squat_1~3(+근육 빛 판)을 줄여 public/train/ 에 둔 것이다.
import { previewRunner } from "./preview-runner";

export type BodyPart = "hip" | "thigh" | "lower" | "core" | "upper";
export type Tool = "맨몸" | "밴드" | "덤벨" | "케틀벨" | "박스";
export type MoveLevel = 1 | 2 | 3;

export const BODY_PARTS: readonly { key: BodyPart; label: string; muscles: string }[] = [
  { key: "hip", label: "엉덩이", muscles: "큰 엉덩이 · 옆 엉덩이" },
  { key: "thigh", label: "허벅지", muscles: "허벅지 앞 · 뒤 · 안쪽" },
  { key: "lower", label: "종아리 · 발", muscles: "종아리 · 정강이 · 발목" },
  { key: "core", label: "몸통", muscles: "복근 · 허리" },
  { key: "upper", label: "상체", muscles: "등 · 어깨 · 팔" },
];
export const TOOLS: readonly Tool[] = ["맨몸", "밴드", "덤벨", "케틀벨", "박스"];
export const MOVE_LEVEL = ["", "쉬움", "보통", "어려움"] as const;

export type Move = {
  id: string;
  name: string;
  part: BodyPart;
  /** 주로 쓰는 근육 · 돕는 근육 */
  main: string;
  helper: string;
  tool: Tool;
  level: MoveLevel;
  reps: string;
  /** 한 줄 요령 */
  cue: string;
  /** 달릴 때 좋아지는 것 */
  forRun: string;
  /** 순서(있는 동작만) */
  steps?: string[];
  /** 잘된 자세 | 실수 짝 */
  pairs?: { good: string; bad: string }[];
  photos?: boolean;
};

export const MOVES: readonly Move[] = [
  { id: "bridge", name: "브리지", part: "hip", main: "큰 엉덩이 · 대둔근", helper: "허벅지 뒤", tool: "맨몸", level: 1, reps: "12회", cue: "누워서 무릎을 세우고, 엉덩이를 조이며 어깨부터 무릎까지 일직선이 되게 들어요", forRun: "땅을 미는 힘 · 오르막" },
  { id: "single-leg-bridge", name: "한 발 브리지", part: "hip", main: "큰 엉덩이 · 대둔근", helper: "옆 엉덩이", tool: "맨몸", level: 2, reps: "양쪽 10회", cue: "한 다리를 뻗은 채 브리지, 골반이 기울지 않게 해요", forRun: "한 발로 버티는 힘" },
  { id: "clamshell", name: "클램쉘", part: "hip", main: "옆 엉덩이 · 중둔근", helper: "큰 엉덩이", tool: "밴드", level: 1, reps: "양쪽 15회", cue: "옆으로 누워 발을 붙인 채 위 무릎만 조개처럼 열어요", forRun: "골반 흔들림 · 무릎 안쪽 통증 예방" },
  { id: "band-walk", name: "밴드 옆걸음", part: "hip", main: "옆 엉덩이 · 중둔근", helper: "허벅지 앞", tool: "밴드", level: 1, reps: "10걸음 × 2", cue: "무릎을 살짝 굽히고 발끝은 앞으로 둔 채 옆으로 걸어요", forRun: "착지 때 무릎이 안으로 모이지 않게" },
  { id: "hip-thrust", name: "힙 스러스트", part: "hip", main: "큰 엉덩이 · 대둔근", helper: "허벅지 앞", tool: "덤벨", level: 2, reps: "10회", cue: "등 윗부분을 의자에 대고, 덤벨을 골반에 올려 엉덩이를 밀어 올려요", forRun: "땅을 미는 힘" },
  { id: "side-plank-abduction", name: "사이드 플랭크 다리 들기", part: "hip", main: "옆 엉덩이 · 중둔근", helper: "몸통", tool: "맨몸", level: 3, reps: "양쪽 10회", cue: "사이드 플랭크로 버티며 위 다리를 천천히 들었다 내려요", forRun: "골반 안정" },

  {
    id: "squat", name: "스쿼트", part: "thigh", main: "허벅지 앞 · 대퇴사두근", helper: "큰 엉덩이", tool: "맨몸", level: 1, reps: "12회", photos: true,
    cue: "엉덩이를 뒤로 빼며 앉고, 발바닥 전체로 바닥을 밀며 일어서요", forRun: "착지 충격 · 내리막",
    steps: ["발은 어깨너비, 발끝은 살짝 바깥으로 서요", "엉덩이를 뒤로 빼며 앉기 시작해요", "허벅지가 바닥과 나란할 때까지 내려가요", "발바닥 전체로 바닥을 밀고, 엉덩이를 조이며 일어서요"],
    pairs: [{ good: "무릎은 발끝 방향으로", bad: "무릎이 안쪽으로 모여요" }, { good: "가슴 펴고 등은 곧게", bad: "허리가 둥글게 말려요" }],
  },
  { id: "lunge", name: "런지", part: "thigh", main: "허벅지 앞 · 대퇴사두근", helper: "큰 엉덩이", tool: "맨몸", level: 1, reps: "양쪽 10회", cue: "한 발 앞으로 내딛고 두 무릎이 90도가 되게 내려가요", forRun: "한 발 착지 힘" },
  { id: "step-up", name: "스텝업", part: "thigh", main: "허벅지 앞 · 대퇴사두근", helper: "큰 엉덩이", tool: "박스", level: 1, reps: "양쪽 10회", cue: "앞발로만 밀어 올라서고, 내려올 때는 천천히", forRun: "오르막 · 계단" },
  { id: "rdl", name: "루마니안 데드리프트", part: "thigh", main: "허벅지 뒤 · 햄스트링", helper: "큰 엉덩이", tool: "덤벨", level: 2, reps: "10회", cue: "무릎은 살짝만 굽히고, 엉덩이를 뒤로 빼며 덤벨을 정강이까지 내려요", forRun: "다리 뒤로 끌기 · 막판 스퍼트" },
  { id: "bulgarian-split-squat", name: "불가리안 스플릿 스쿼트", part: "thigh", main: "허벅지 앞 · 대퇴사두근", helper: "큰 엉덩이", tool: "덤벨", level: 3, reps: "양쪽 8회", cue: "뒷발을 의자에 올리고, 앞다리로 앉았다 일어서요", forRun: "한 다리 힘 · 좌우 균형" },
  { id: "nordic-curl", name: "노르딕 컬", part: "thigh", main: "허벅지 뒤 · 햄스트링", helper: "종아리", tool: "맨몸", level: 3, reps: "5회", cue: "무릎 꿇고 발목을 고정한 채 몸을 곧게 천천히 앞으로 내려요", forRun: "햄스트링 부상 예방" },
  { id: "copenhagen-plank", name: "코펜하겐 플랭크", part: "thigh", main: "안쪽 허벅지 · 내전근", helper: "몸통", tool: "맨몸", level: 3, reps: "양쪽 20초", cue: "위 다리를 의자에 올린 사이드 플랭크로 버텨요", forRun: "사타구니 부상 예방" },

  { id: "calf-raise", name: "카프레이즈", part: "lower", main: "종아리 · 비복근", helper: "발 · 발목", tool: "맨몸", level: 1, reps: "15회", cue: "발끝으로 천천히 올라가 1초 멈추고, 천천히 내려와요", forRun: "마지막 박차기 · 아킬레스" },
  { id: "single-calf-raise", name: "한 발 카프레이즈", part: "lower", main: "종아리 · 비복근", helper: "옆 엉덩이", tool: "맨몸", level: 2, reps: "양쪽 12회", cue: "벽을 가볍게 짚고 한 발로 끝까지 올라가요", forRun: "한 발로 버티는 종아리" },
  { id: "bent-knee-calf-raise", name: "무릎 굽혀 카프레이즈", part: "lower", main: "종아리 · 가자미근", helper: "발 · 발목", tool: "덤벨", level: 2, reps: "15회", cue: "무릎을 살짝 굽힌 채 발끝으로 올라가요", forRun: "긴 거리에서 버티는 종아리" },
  { id: "toe-raise", name: "발끝 들기", part: "lower", main: "정강이 · 전경골근", helper: "발 · 발목", tool: "맨몸", level: 1, reps: "20회", cue: "벽에 등을 대고 서서 발끝만 들었다 내려요", forRun: "정강이 통증 예방" },
  { id: "single-leg-balance", name: "한 발 서기", part: "lower", main: "발 · 발목", helper: "옆 엉덩이", tool: "맨몸", level: 1, reps: "양쪽 30초", cue: "한 발로 30초, 쉬우면 눈을 감아요", forRun: "착지 균형 · 발목 삠 예방" },

  { id: "plank", name: "플랭크", part: "core", main: "복근", helper: "어깨", tool: "맨몸", level: 1, reps: "40초", cue: "팔꿈치는 어깨 아래, 머리부터 발뒤꿈치까지 일직선", forRun: "후반 자세 · 흔들림 줄임" },
  { id: "dead-bug", name: "데드버그", part: "core", main: "복근", helper: "엉덩이 앞", tool: "맨몸", level: 1, reps: "양쪽 8회", cue: "허리를 바닥에 붙인 채 반대쪽 팔과 다리를 천천히 뻗어요", forRun: "골반 안정 · 허리 보호" },
  { id: "side-plank", name: "사이드 플랭크", part: "core", main: "옆구리 · 복사근", helper: "옆 엉덩이", tool: "맨몸", level: 2, reps: "양쪽 30초", cue: "팔꿈치와 발 옆날로 버티고 골반이 처지지 않게", forRun: "좌우 흔들림 줄임" },
  { id: "bird-dog", name: "버드독", part: "core", main: "허리 · 척추세움근", helper: "복근", tool: "맨몸", level: 1, reps: "양쪽 8회", cue: "네발 자세에서 반대쪽 팔·다리를 뻗고 2초 멈춰요", forRun: "곧은 자세 · 허리 보호" },
  { id: "pallof-press", name: "팔로프 프레스", part: "core", main: "복근", helper: "어깨", tool: "밴드", level: 2, reps: "양쪽 10회", cue: "옆에서 당기는 밴드를 가슴 앞에서 곧게 밀어내고 버텨요", forRun: "몸통이 비틀리지 않게" },

  { id: "push-up", name: "푸시업", part: "upper", main: "가슴 · 어깨", helper: "몸통", tool: "맨몸", level: 1, reps: "10회", cue: "몸을 일직선으로, 힘들면 무릎을 대고 해요", forRun: "팔치기 · 곧은 상체" },
  { id: "band-row", name: "밴드 로우", part: "upper", main: "등 · 광배근", helper: "어깨", tool: "밴드", level: 1, reps: "15회", cue: "어깨를 내리고 팔꿈치를 몸 옆으로 당겨요", forRun: "곧은 등 · 후반 자세" },
  { id: "arm-swing", name: "덤벨 팔치기", part: "upper", main: "어깨 · 삼각근", helper: "등", tool: "덤벨", level: 1, reps: "30초", cue: "팔꿈치 90도로 앞뒤로 흔들되 몸 가운데를 넘지 않게", forRun: "팔치기 리듬" },
];

/** 사진 묶음 코치(24판 §14: 봄·한결·하늘·도윤을 동작마다 돌아가며). 스쿼트 사진은 봄. */
const COACHES = ["봄", "한결", "하늘", "도윤"] as const;
export const coachOf = (move: Move) => (move.photos ? "봄" : COACHES[MOVES.indexOf(move) % COACHES.length]);

/** 스쿼트 사진(순서 3장 + 근육 빛 판) */
export const SQUAT_PHOTOS = [
  { src: "/train/squat-1.webp", glow: "/train/squat-1-glow.webp", name: "선 자세", cue: "발은 어깨너비로 서요" },
  { src: "/train/squat-2.webp", glow: "/train/squat-2-glow.webp", name: "내려가는 중", cue: "엉덩이를 뒤로 빼며 앉아요" },
  { src: "/train/squat-3.webp", glow: "/train/squat-3-glow.webp", name: "가장 낮은 자세", cue: "무릎은 발끝 방향으로" },
] as const;

// ── 오늘의 헬스(롱런 날 · 가볍게) ──
export const TODAY_GYM = {
  title: "옆 엉덩이",
  when: "롱런 뒤 가볍게",
  moves: [["클램쉘", "양쪽 12회"], ["옆으로 누워 다리 들기", "양쪽 12회"], ["밴드 옆걸음", "8걸음 × 2"], ["사이드 플랭크", "양쪽 25초"], ["파이어 하이드런트", "양쪽 10회"], ["한 발 서기", "양쪽 30초"]] as const,
  /** 분: [동작 수, 세트, 세트 사이 쉼] */
  times: { 10: [2, 2, "30초"], 20: [3, 3, "40초"], 30: [4, 3, "45초"], 45: [5, 3, "60초"], 60: [6, 4, "60초"] } as Record<number, [number, number, string]>,
};

export const PROGRAM = {
  ...previewRunner.strengthProgram,
  stages: ["적응", "적응", "힘", "힘", "파워", "파워 · 측정"],
  next: "A 힘 · 25분",
};

/** 러너 헬스 프로그램(무료 기본 6개 · 24판 §0) */
export const PROGRAMS: readonly { name: string; meta: string; level: string; part: string; tag?: string }[] = [
  { name: "러너 엉덩이 6주", meta: "6주 · 주 2회 · 25분", level: "초급–중급", part: "엉덩이", tag: "진행 중" },
  { name: "처음 헬스 3주", meta: "3주 · 주 2회 · 20분", level: "입문–초급", part: "온몸" },
  { name: "무릎 지키기 루틴", meta: "4주 · 주 2회 · 20분", level: "입문–중급", part: "허벅지·엉덩이" },
  { name: "러너 종아리 강화", meta: "4주 · 주 3회 · 15분", level: "입문–중급", part: "종아리·발" },
  { name: "달린 뒤 스트레칭 8분", meta: "매일 · 8분", level: "모든 단계", part: "다리 전체" },
  { name: "고관절 풀기 매일 10분", meta: "매일 · 10분", level: "모든 단계", part: "엉덩이 앞" },
];
