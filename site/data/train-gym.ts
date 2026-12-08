// 훈련 › 헬스 탭 자료(REVISION §50, 보드 PcTrain25Gym). 러너에게 널리 쓰이는 근력·안정 동작 27개만 담는다.
// 몸 지도는 부위 13곳(밝은 판 3D 근육 그림 public/train/muscle/*.webp). 근육 그림: BodyParts3D, © DBCLS, CC BY 4.0 · 로봄이 다시 그림
// (부위별로 묶고 다시 렌더, 원본 기록은 작업 폴더 muscle3d/CREDITS.txt).
// 모든 동작은 같은 틀: 왜 해요 · 어떻게(steps) · 속도·숨 · 맞게 하나 · 쉽게/어렵게 · 언제 · 멈춰요 · 실수(pairs).
// 글은 널리 쓰이는 자세 요령만(tests/data-coverage.test.mjs). 스쿼트 그림 3장은 outfit-art/exercise 의 squat_1~3(+근육 빛 판)을 줄인 것.
import { previewRunner } from "./preview-runner";

export type Muscle = "gmax" | "gmed" | "hipf" | "quads" | "hams" | "add" | "calf" | "shin" | "foot" | "core" | "lowb" | "lats" | "sho";
export type Tool = "맨몸" | "밴드" | "덤벨" | "케틀벨" | "박스";
export type MoveStars = 1 | 2 | 3 | 4 | 5;

/** 몸 지도 부위: 이름 · 근육 이름 · 달릴 때 하는 일 · 확대 빛 가운데(%) · 앞/뒤 · 전신 위 점 자리(%) · 이름표 쪽 */
export type MusclePart = { key: Muscle; name: string; sci: string; role: string; glow: [number, number]; view: "front" | "back"; dot: [number, number]; side: "L" | "R" };
export const MUSCLES: readonly MusclePart[] = [
  { key: "gmax", name: "큰 엉덩이", sci: "대둔근", role: "땅을 뒤로 밀어 앞으로 나가게 해요, 오르막에서 특히", glow: [52, 48], view: "back", dot: [46.5, 45], side: "R" },
  { key: "gmed", name: "옆 엉덩이", sci: "중둔근", role: "한 발로 설 때 골반이 내려가지 않게 잡아 줘요", glow: [51, 45], view: "back", dot: [42.5, 41.5], side: "L" },
  { key: "hipf", name: "엉덩이 앞", sci: "장요근", role: "무릎을 앞으로 끌어올려 보폭을 만들어요", glow: [50, 48], view: "front", dot: [45.5, 45], side: "L" },
  { key: "quads", name: "허벅지 앞", sci: "대퇴사두근", role: "착지 충격을 받고, 내리막에서 버텨요", glow: [49, 50], view: "front", dot: [44.5, 58], side: "L" },
  { key: "hams", name: "허벅지 뒤", sci: "햄스트링", role: "다리를 뒤로 끌고, 막판 스퍼트를 내요", glow: [50, 47], view: "back", dot: [45.5, 58], side: "L" },
  { key: "add", name: "안쪽 허벅지", sci: "내전근", role: "다리가 옆으로 흔들리지 않게 잡아요", glow: [49.5, 50], view: "front", dot: [52.5, 53], side: "R" },
  { key: "calf", name: "종아리", sci: "비복근 · 가자미근", role: "마지막에 땅을 박차고, 아킬레스를 지켜요", glow: [50, 49], view: "back", dot: [54.5, 72], side: "R" },
  { key: "shin", name: "정강이", sci: "전경골근", role: "발끝을 들어 걸려 넘어지지 않게, 정강이 통증 예방", glow: [47, 51], view: "front", dot: [45, 76], side: "L" },
  { key: "foot", name: "발 · 발목", sci: "발바닥 · 발목", role: "발 아치를 받치고 착지 균형을 잡아요", glow: [59, 33], view: "front", dot: [55.5, 93], side: "R" },
  { key: "core", name: "코어", sci: "복근", role: "후반에 자세가 무너지지 않게 몸통을 잡아요", glow: [49, 46], view: "front", dot: [52, 34], side: "R" },
  { key: "lowb", name: "허리", sci: "척추세움근", role: "곧은 자세를 지키고 허리를 보호해요", glow: [50, 59], view: "back", dot: [52, 36.5], side: "R" },
  { key: "lats", name: "등", sci: "광배근", role: "팔치기를 뒤로 당기고 등을 곧게", glow: [50, 52], view: "back", dot: [43.5, 29], side: "L" },
  { key: "sho", name: "어깨 · 팔", sci: "삼각근", role: "팔치기 리듬으로 다리 박자를 맞춰요", glow: [62, 48], view: "front", dot: [39.5, 22], side: "L" },
];
export const muscleOf = (key: Muscle) => MUSCLES.find((item) => item.key === key)!;
export const muscleImg = (key: Muscle | "front" | "back") => `/train/muscle/${key}.webp`;
export const TOOLS: readonly Tool[] = ["맨몸", "밴드", "덤벨", "케틀벨", "박스"];
export const MOVE_STAR_LABEL = ["", "아주 가볍게", "편하게", "조금 힘들게", "힘들게", "아주 힘들게"] as const;

export type Move = {
  id: string;
  name: string;
  /** 주로 쓰는 부위 · 돕는 부위(몸 지도 키) */
  muscle: Muscle;
  help: Muscle;
  /** 주로 쓰는 근육 · 돕는 근육(글) */
  main: string;
  helper: string;
  tool: Tool;
  stars: MoveStars;
  reps: string;
  /** 한 줄 요령 */
  cue: string;
  /** 달릴 때 좋아지는 것 */
  forRun: string;
  /** 어떻게(모든 동작) */
  steps: string[];
  /** 잘된 자세 | 실수 짝 */
  pairs: { good: string; bad: string }[];
  photos?: boolean;
};

export const MOVES: readonly Move[] = [
  { id: "bridge", name: "브리지", muscle: "gmax", help: "hams", main: "큰 엉덩이 · 대둔근", helper: "허벅지 뒤", tool: "맨몸", stars: 1, reps: "12회", cue: "누워 무릎 세우기 · 엉덩이를 조이며 어깨~무릎 일직선까지 들기", forRun: "땅을 미는 힘 · 오르막", steps: ["무릎 세우고 누워 발은 골반 너비", "발뒤꿈치로 바닥을 누르기", "엉덩이를 조이며 어깨~무릎 일직선까지 들기", "1초 멈췄다 천천히 내리기"], pairs: [{ good: "엉덩이 힘으로 들기", bad: "허리를 꺾어 들기" }, { good: "무릎은 발 방향 그대로", bad: "무릎이 안쪽으로 모임" }] },
  { id: "single-leg-bridge", name: "한 발 브리지", muscle: "gmax", help: "gmed", main: "큰 엉덩이 · 대둔근", helper: "옆 엉덩이", tool: "맨몸", stars: 3, reps: "양쪽 10회", cue: "한 다리를 뻗은 채 브리지 · 골반 수평 유지", forRun: "한 발로 버티는 힘", steps: ["누워 한 다리는 세우고 다른 다리는 곧게 뻗기", "세운 발뒤꿈치로 바닥 누르기", "골반이 기울지 않게 엉덩이 들기", "천천히 내리고 반대쪽"], pairs: [{ good: "골반 수평 유지", bad: "한쪽 골반이 처짐" }, { good: "엉덩이 조이며 들기", bad: "허리를 꺾어 들기" }] },
  { id: "clamshell", name: "클램쉘", muscle: "gmed", help: "gmax", main: "옆 엉덩이 · 중둔근", helper: "큰 엉덩이", tool: "밴드", stars: 1, reps: "양쪽 15회", cue: "옆으로 누워 발을 붙인 채 위 무릎만 열기", forRun: "골반 흔들림 · 무릎 안쪽 통증 예방", steps: ["옆으로 누워 무릎을 45도로 굽히기", "두 발은 붙이고 골반은 앞뒤로 기울지 않게", "위 무릎만 천천히 열기", "1초 멈췄다 천천히 닫기"], pairs: [{ good: "골반은 그대로, 무릎만 열기", bad: "골반이 뒤로 젖혀짐" }, { good: "천천히 열고 닫기", bad: "반동으로 빨리 열기" }] },
  { id: "side-leg-raise", name: "옆으로 누워 다리 들기", muscle: "gmed", help: "core", main: "옆 엉덩이 · 중둔근", helper: "몸통", tool: "맨몸", stars: 1, reps: "양쪽 15회", cue: "옆으로 누워 위 다리를 곧게 편 채 몸보다 살짝 뒤로 들기", forRun: "골반이 내려가지 않게 · 무릎 바깥 통증 예방", steps: ["옆으로 누워 아래 무릎은 살짝 굽히기", "위 다리는 곧게 펴고 발끝은 앞으로", "위 다리를 몸보다 살짝 뒤쪽으로 천천히 들기", "1초 멈췄다 천천히 내리기"], pairs: [{ good: "발끝은 앞을 향하게", bad: "발끝이 천장으로 돌아감" }, { good: "골반은 바닥과 수직", bad: "골반이 뒤로 젖혀짐" }] },
  { id: "band-walk", name: "밴드 옆걸음", muscle: "gmed", help: "quads", main: "옆 엉덩이 · 중둔근", helper: "허벅지 앞", tool: "밴드", stars: 2, reps: "10걸음 × 2", cue: "무릎 살짝 굽히고 발끝은 앞으로 · 옆으로 걷기", forRun: "착지 때 무릎이 안으로 모이지 않게", steps: ["밴드를 무릎 위나 발목에 걸기", "무릎 살짝 굽히고 발끝은 앞으로", "한 발씩 옆으로 걷기", "밴드가 늘 팽팽하게"], pairs: [{ good: "발끝은 앞으로", bad: "발끝이 바깥으로 돌아감" }, { good: "상체는 곧게", bad: "몸이 좌우로 흔들림" }] },
  { id: "hip-thrust", name: "힙 스러스트", muscle: "gmax", help: "quads", main: "큰 엉덩이 · 대둔근", helper: "허벅지 앞", tool: "덤벨", stars: 3, reps: "10회", cue: "등 윗부분은 의자에, 덤벨은 골반에 · 엉덩이 밀어 올리기", forRun: "땅을 미는 힘", steps: ["등 윗부분을 의자에 기대고 앉기", "덤벨은 골반 위에 두 손으로", "발로 밀며 엉덩이를 무릎 높이까지", "턱은 당기고 천천히 내리기"], pairs: [{ good: "정강이는 바닥과 수직", bad: "발이 너무 멀거나 가까움" }, { good: "엉덩이를 조이며 마무리", bad: "허리를 꺾어 마무리" }] },
  { id: "side-plank-abduction", name: "사이드 플랭크 다리 들기", muscle: "gmed", help: "core", main: "옆 엉덩이 · 중둔근", helper: "몸통", tool: "맨몸", stars: 4, reps: "양쪽 10회", cue: "사이드 플랭크로 버티며 위 다리 천천히 올리고 내리기", forRun: "골반 안정", steps: ["팔꿈치와 아래 발 옆날로 사이드 플랭크", "머리부터 발까지 일직선", "위 다리를 천천히 들어 올리기", "천천히 내리고 버티기를 이어 가기"], pairs: [{ good: "골반을 높이 유지", bad: "골반이 바닥으로 처짐" }, { good: "다리는 몸과 같은 선으로", bad: "다리가 앞으로 나옴" }] },

  {
    id: "squat", name: "스쿼트", muscle: "quads", help: "gmax", main: "허벅지 앞 · 대퇴사두근", helper: "큰 엉덩이", tool: "맨몸", stars: 2, reps: "12회", photos: true,
    cue: "엉덩이 뒤로 빼며 앉기 · 발바닥으로 밀며 일어서기", forRun: "착지 충격 · 내리막",
    steps: ["발은 어깨너비, 발끝은 살짝 바깥으로", "엉덩이를 뒤로 빼며 앉기 시작", "허벅지가 바닥과 나란할 때까지 내려가기", "발바닥 전체로 밀고 엉덩이를 조이며 일어서기"],
    pairs: [{ good: "무릎은 발끝 방향으로", bad: "무릎이 안쪽으로 모임" }, { good: "가슴 펴고 등은 곧게", bad: "허리가 둥글게 말림" }],
  },
  { id: "lunge", name: "런지", muscle: "quads", help: "gmax", main: "허벅지 앞 · 대퇴사두근", helper: "큰 엉덩이", tool: "맨몸", stars: 2, reps: "양쪽 10회", cue: "한 발 앞으로 내딛고 두 무릎 90도까지 내려가기", forRun: "한 발 착지 힘", steps: ["발은 골반 너비로 서기", "한 발 크게 앞으로 내딛기", "두 무릎이 90도가 될 때까지 내려가기", "앞발로 밀고 처음 자리로"], pairs: [{ good: "앞 무릎은 발끝 방향", bad: "앞 무릎이 안쪽으로 모임" }, { good: "상체는 곧게", bad: "상체가 앞으로 쏠림" }] },
  { id: "step-up", name: "스텝업", muscle: "quads", help: "gmax", main: "허벅지 앞 · 대퇴사두근", helper: "큰 엉덩이", tool: "박스", stars: 2, reps: "양쪽 10회", cue: "앞발로만 밀어 올라서고, 내려올 때는 천천히", forRun: "오르막 · 계단", steps: ["박스 앞에 서서 한 발을 올리기", "올린 발 전체로 박스 누르기", "앞발로만 밀어 올라서기", "내려올 때는 천천히"], pairs: [{ good: "앞발 힘으로 오르기", bad: "뒷발로 튕겨 오르기" }, { good: "무릎은 발끝 방향", bad: "무릎이 안쪽으로 모임" }] },
  { id: "rdl", name: "루마니안 데드리프트", muscle: "hams", help: "gmax", main: "허벅지 뒤 · 햄스트링", helper: "큰 엉덩이", tool: "덤벨", stars: 3, reps: "10회", cue: "무릎은 살짝만 굽히고 엉덩이를 뒤로 · 덤벨은 정강이까지", forRun: "다리 뒤로 끌기 · 막판 스퍼트", steps: ["덤벨 들고 발은 골반 너비", "무릎은 살짝만 굽히기", "엉덩이를 뒤로 빼며 덤벨을 정강이까지", "엉덩이를 앞으로 밀며 일어서기"], pairs: [{ good: "등은 곧게", bad: "등이 둥글게 말림" }, { good: "덤벨은 다리에 붙여서", bad: "덤벨이 몸에서 멀어짐" }] },
  { id: "bulgarian-split-squat", name: "불가리안 스플릿 스쿼트", muscle: "quads", help: "gmax", main: "허벅지 앞 · 대퇴사두근", helper: "큰 엉덩이", tool: "덤벨", stars: 4, reps: "양쪽 8회", cue: "뒷발은 의자에 · 앞다리로 앉았다 일어서기", forRun: "한 다리 힘 · 좌우 균형", steps: ["의자 앞에 서서 뒷발을 의자에 올리기", "덤벨은 양손에", "앞다리로 천천히 앉기", "앞발로 밀며 일어서기"], pairs: [{ good: "앞 무릎은 발끝 방향", bad: "앞 무릎이 안쪽으로 모임" }, { good: "상체는 살짝 앞으로, 등은 곧게", bad: "허리가 꺾임" }] },
  { id: "nordic-curl", name: "노르딕 컬", muscle: "hams", help: "calf", main: "허벅지 뒤 · 햄스트링", helper: "종아리", tool: "맨몸", stars: 5, reps: "5회", cue: "무릎 꿇고 발목 고정 · 몸을 곧게 천천히 앞으로", forRun: "햄스트링 부상 예방", steps: ["무릎 꿇고 발목을 고정하기", "무릎부터 머리까지 일직선", "몸을 곧게 편 채 아주 천천히 앞으로", "버틸 수 없으면 손으로 받고 다시 올라오기"], pairs: [{ good: "엉덩이를 편 채 내려가기", bad: "엉덩이가 뒤로 빠짐" }, { good: "천천히 버티며 내려가기", bad: "털썩 떨어짐" }] },
  { id: "copenhagen-plank", name: "코펜하겐 플랭크", muscle: "add", help: "core", main: "안쪽 허벅지 · 내전근", helper: "몸통", tool: "맨몸", stars: 5, reps: "양쪽 20초", cue: "위 다리를 의자에 올린 사이드 플랭크", forRun: "사타구니 부상 예방", steps: ["옆으로 누워 위 다리를 의자에 올리기", "아래 팔꿈치로 바닥 짚기", "몸을 들어 일직선으로 버티기", "천천히 내리고 반대쪽"], pairs: [{ good: "머리부터 발까지 일직선", bad: "골반이 처짐" }, { good: "숨은 편하게", bad: "숨을 참음" }] },

  { id: "calf-raise", name: "카프레이즈", muscle: "calf", help: "foot", main: "종아리 · 비복근", helper: "발 · 발목", tool: "맨몸", stars: 1, reps: "15회", cue: "발끝으로 천천히 올라가 1초 멈춤 · 천천히 내려오기", forRun: "마지막 박차기 · 아킬레스", steps: ["발은 골반 너비, 벽을 가볍게 짚기", "발끝으로 천천히 올라가기", "가장 높은 곳에서 1초 멈춤", "천천히 내려오기"], pairs: [{ good: "엄지발가락 쪽으로 곧게", bad: "발목이 바깥으로 꺾임" }, { good: "천천히 오르내리기", bad: "반동으로 튕기기" }] },
  { id: "single-calf-raise", name: "한 발 카프레이즈", muscle: "calf", help: "gmed", main: "종아리 · 비복근", helper: "옆 엉덩이", tool: "맨몸", stars: 3, reps: "양쪽 12회", cue: "벽을 가볍게 짚고 한 발로 끝까지", forRun: "한 발로 버티는 종아리", steps: ["벽을 가볍게 짚고 한 발로 서기", "발끝으로 끝까지 올라가기", "1초 멈춤", "천천히 내리고 반대쪽"], pairs: [{ good: "발목은 곧게", bad: "발목이 바깥으로 꺾임" }, { good: "끝까지 올라가기", bad: "반만 올라감" }] },
  { id: "bent-knee-calf-raise", name: "무릎 굽혀 카프레이즈", muscle: "calf", help: "foot", main: "종아리 · 가자미근", helper: "발 · 발목", tool: "덤벨", stars: 3, reps: "15회", cue: "무릎을 살짝 굽힌 채 발끝으로 올라가기", forRun: "긴 거리에서 버티는 종아리", steps: ["덤벨 들고 무릎을 살짝 굽히기", "굽힌 무릎 그대로 발끝으로 올라가기", "1초 멈춤", "천천히 내려오기"], pairs: [{ good: "무릎 각도 그대로", bad: "올라갈 때 무릎을 폄" }, { good: "천천히 오르내리기", bad: "반동으로 튕기기" }] },
  { id: "toe-raise", name: "발끝 들기", muscle: "shin", help: "foot", main: "정강이 · 전경골근", helper: "발 · 발목", tool: "맨몸", stars: 1, reps: "20회", cue: "벽에 등 대고 서서 발끝만 들었다 내리기", forRun: "정강이 통증 예방", steps: ["벽에 등 대고 서기", "발뒤꿈치는 바닥에", "발끝만 들어 올리기", "천천히 내리기"], pairs: [{ good: "발뒤꿈치는 바닥에", bad: "몸이 앞으로 쏠림" }, { good: "정강이 힘으로 들기", bad: "반동으로 들기" }] },
  { id: "single-leg-balance", name: "한 발 서기", muscle: "foot", help: "gmed", main: "발 · 발목", helper: "옆 엉덩이", tool: "맨몸", stars: 2, reps: "양쪽 30초", cue: "한 발로 30초 · 쉬우면 눈 감기", forRun: "착지 균형 · 발목 삠 예방", steps: ["한 발로 서고 다른 발은 살짝 들기", "선 무릎은 살짝 굽히기", "30초 버티기", "쉬우면 눈 감거나 쿠션 위에서"], pairs: [{ good: "골반 수평 유지", bad: "한쪽 골반이 처짐" }, { good: "발바닥 전체로 서기", bad: "발목이 흔들려 꺾임" }] },

  { id: "plank", name: "플랭크", muscle: "core", help: "sho", main: "복근", helper: "어깨", tool: "맨몸", stars: 2, reps: "40초", cue: "팔꿈치는 어깨 아래 · 머리부터 발뒤꿈치까지 일직선", forRun: "후반 자세 · 흔들림 줄임", steps: ["팔꿈치는 어깨 바로 아래", "다리는 뒤로 곧게 뻗기", "머리부터 발뒤꿈치까지 일직선", "배에 힘 주고 숨은 편하게"], pairs: [{ good: "몸은 일직선", bad: "허리가 처짐" }, { good: "엉덩이는 어깨 높이", bad: "엉덩이가 너무 높음" }] },
  { id: "dead-bug", name: "데드버그", muscle: "core", help: "hipf", main: "복근", helper: "엉덩이 앞", tool: "맨몸", stars: 1, reps: "양쪽 8회", cue: "허리는 바닥에 · 반대쪽 팔과 다리 천천히 뻗기", forRun: "골반 안정 · 허리 보호", steps: ["누워 팔은 위로, 무릎은 90도로 들기", "허리를 바닥에 붙이기", "반대쪽 팔과 다리를 천천히 뻗기", "돌아와서 반대쪽"], pairs: [{ good: "허리는 바닥에", bad: "허리가 바닥에서 뜸" }, { good: "천천히 뻗기", bad: "빠르게 휘두름" }] },
  { id: "side-plank", name: "사이드 플랭크", muscle: "core", help: "gmed", main: "옆구리 · 복사근", helper: "옆 엉덩이", tool: "맨몸", stars: 2, reps: "양쪽 30초", cue: "팔꿈치와 발 옆날로 버티고 골반이 처지지 않게", forRun: "좌우 흔들림 줄임", steps: ["옆으로 누워 팔꿈치는 어깨 아래", "발 옆날을 겹치거나 나란히", "골반을 들어 일직선으로 버티기", "천천히 내리고 반대쪽"], pairs: [{ good: "골반을 높이 유지", bad: "골반이 처짐" }, { good: "몸이 앞뒤로 기울지 않게", bad: "몸이 앞으로 넘어감" }] },
  { id: "bird-dog", name: "버드독", muscle: "lowb", help: "core", main: "허리 · 척추세움근", helper: "복근", tool: "맨몸", stars: 1, reps: "양쪽 8회", cue: "네발 자세 · 반대쪽 팔·다리 뻗고 2초 멈춤", forRun: "곧은 자세 · 허리 보호", steps: ["네발 자세, 손은 어깨 아래", "등은 평평하게", "반대쪽 팔과 다리를 뻗고 2초 멈춤", "천천히 돌아와 반대쪽"], pairs: [{ good: "등은 평평하게", bad: "허리가 꺾임" }, { good: "골반은 바닥과 나란히", bad: "골반이 옆으로 돌아감" }] },
  { id: "pallof-press", name: "팔로프 프레스", muscle: "core", help: "sho", main: "복근", helper: "어깨", tool: "밴드", stars: 3, reps: "양쪽 10회", cue: "옆에서 당기는 밴드를 가슴 앞으로 곧게 밀고 버티기", forRun: "몸통이 비틀리지 않게", steps: ["밴드를 옆쪽 기둥에 걸고 옆으로 서기", "두 손으로 밴드를 가슴 앞에", "가슴 앞으로 곧게 밀고 버티기", "천천히 당겨 오기"], pairs: [{ good: "몸통은 앞을 본 채", bad: "몸이 밴드 쪽으로 돌아감" }, { good: "팔은 곧게 앞으로", bad: "팔이 밴드 쪽으로 끌려감" }] },

  { id: "push-up", name: "푸시업", muscle: "sho", help: "core", main: "가슴 · 어깨", helper: "몸통", tool: "맨몸", stars: 3, reps: "10회", cue: "몸은 일직선 · 힘들면 무릎 대고", forRun: "팔치기 · 곧은 상체", steps: ["손은 어깨보다 조금 넓게", "머리부터 발까지 일직선", "가슴이 바닥 가까이 갈 때까지 내려가기", "바닥을 밀며 올라오기"], pairs: [{ good: "몸은 일직선", bad: "허리가 처짐" }, { good: "팔꿈치는 몸 쪽 45도", bad: "팔꿈치가 옆으로 벌어짐" }] },
  { id: "band-row", name: "밴드 로우", muscle: "lats", help: "sho", main: "등 · 광배근", helper: "어깨", tool: "밴드", stars: 2, reps: "15회", cue: "어깨 내리고 팔꿈치를 몸 옆으로 당기기", forRun: "곧은 등 · 후반 자세", steps: ["밴드를 앞에 걸고 서거나 앉기", "어깨를 내리고 가슴 펴기", "팔꿈치를 몸 옆으로 당기기", "천천히 돌려 보내기"], pairs: [{ good: "어깨는 내린 채", bad: "어깨가 귀 쪽으로 올라감" }, { good: "등 힘으로 당기기", bad: "몸을 뒤로 젖혀 당기기" }] },
  { id: "arm-swing", name: "덤벨 팔치기", muscle: "sho", help: "lats", main: "어깨 · 삼각근", helper: "등", tool: "덤벨", stars: 2, reps: "30초", cue: "팔꿈치 90도로 앞뒤로 흔들되 몸 가운데를 넘지 않게", forRun: "팔치기 리듬", steps: ["가벼운 덤벨 들고 서기", "팔꿈치는 90도", "앞뒤로 흔들되 몸 가운데를 넘지 않게", "어깨는 힘 빼고 30초"], pairs: [{ good: "앞뒤로 곧게", bad: "팔이 몸 앞을 가로지름" }, { good: "어깨 힘 빼기", bad: "어깨가 올라감" }] },
];

/** 스쿼트 그림(순서 3장 + 근육 빛 판). 그림은 마스코트 "봄"이 시범. */
export const SQUAT_PHOTOS = [
  { src: "/train/squat-1.webp", glow: "/train/squat-1-glow.webp", name: "서서 준비", cue: "발은 어깨너비로" },
  { src: "/train/squat-2.webp", glow: "/train/squat-2-glow.webp", name: "엉덩이 뒤로 앉기", cue: "엉덩이를 뒤로 빼며 앉기" },
  { src: "/train/squat-3.webp", glow: "/train/squat-3-glow.webp", name: "허벅지 나란히", cue: "무릎은 발끝 방향으로" },
] as const;

// ── 동작 자세히: 모든 동작이 같은 틀. 글이 따로 있는 동작(클램쉘·스쿼트)은 그 글, 나머지는 부위·요령에서 만든다 ──
export type MoveText = { why: string; how: string[]; tempo: string; feel: string; when: string; stop: string; mistakes: { bad: string; fix: string }[] };
const FULL: Record<string, Omit<MoveText, "how" | "mistakes"> & { how?: string[]; mistakes?: MoveText["mistakes"] }> = {
  clamshell: {
    why: "옆 엉덩이가 약하면 착지 때 골반이 내려가고 무릎이 안으로 들어가요. 무릎 바깥 통증(장경인대)과 무릎 앞 통증을 줄이는 데 좋아요.",
    how: ["옆으로 누워 무릎을 90도쯤 굽혀요. 발뒤꿈치·엉덩이·어깨가 한 줄이에요.", "아래팔로 머리를 받치고, 위 손은 골반 위에 올려요.", "발뒤꿈치를 붙인 채 위 무릎만 천천히 열어요.", "골반이 뒤로 돌아가기 직전에 멈춰요.", "천천히 무릎을 닫아요. 끝나면 반대쪽."],
    tempo: "2초 열고 · 1초 멈추고 · 2초 닫기. 열 때 내쉬어요.",
    feel: "엉덩이 옆이 뻐근하면 맞아요. 허리가 뻐근하면 몸이 뒤로 젖혀진 거예요.",
    when: "롱런 전날에도 괜찮아요(가벼움). 달린 뒤 바로 해도 좋아요.",
    stop: "엉덩이 앞쪽이 찌르듯 아프면 멈춰요.",
    mistakes: [{ bad: "골반이 뒤로 돌아감", fix: "발뒤꿈치를 붙이고 위쪽 골반을 살짝 앞으로 기울여요." }, { bad: "빨리 튕기듯 올림", fix: "반동 없이 2초에 걸쳐 열어요." }],
  },
  squat: {
    why: "허벅지 앞과 엉덩이를 함께 키워 착지 충격을 받아 주고, 내리막과 막판에 다리가 덜 풀려요.",
    how: ["발을 어깨너비로, 발끝은 살짝 바깥으로 둬요.", "가슴을 펴고 엉덩이를 뒤로 빼며 앉아요.", "무릎은 발끝 방향으로, 안으로 모이지 않게.", "허벅지가 바닥과 나란해질 때까지 내려가요.", "발바닥 전체로 밀며 일어나요."],
    tempo: "3초 내려가고 · 1초 멈추고 · 1초에 일어나기. 일어날 때 내쉬어요.",
    feel: "허벅지 앞과 엉덩이가 뻐근하면 맞아요. 무릎 앞만 아프면 엉덩이를 더 뒤로 빼요.",
    when: "센 달리기 전날은 가볍게, 쉬는 날이나 이지런 날에 좋아요.",
    stop: "무릎이 찌르듯 아프면 멈추고 깊이를 줄여요.",
    mistakes: [{ bad: "무릎이 안으로 모임", fix: "무릎을 둘째 발가락 방향으로 밀어요." }, { bad: "발뒤꿈치가 뜸", fix: "무게를 발 가운데와 뒤꿈치에 둬요." }],
  },
};
const HOLD = /초$/;
export function moveText(move: Move): MoveText {
  const part = muscleOf(move.muscle);
  const full = FULL[move.id];
  const hold = HOLD.test(move.reps);
  return {
    why: full?.why ?? `주로 ${part.name}(${part.sci}) 힘을 키워요. 달릴 때 하는 일: ${part.role}. ${move.forRun}에 좋아요.`,
    how: full?.how ?? move.steps,
    tempo: full?.tempo ?? (hold ? "자세를 잡고 버티는 동안 숨은 천천히 고르게 쉬어요." : "2초 움직이고 · 1초 멈추고 · 2초 돌아오기. 힘줄 때 내쉬어요."),
    feel: full?.feel ?? `${part.name} 쪽이 뻐근하면 맞아요. 다른 곳이 아프면 자세를 다시 봐요.`,
    when: full?.when ?? (move.stars >= 4 ? "센 달리기 전날과 대회 주에는 빼요. 쉬는 날이 좋아요." : "센 달리기 전날만 피하면 언제든 괜찮아요."),
    stop: full?.stop ?? "찌르는 듯한 통증이 있으면 멈춰요.",
    mistakes: full?.mistakes ?? move.pairs.map((pair) => ({ bad: pair.bad, fix: `${pair.good}.` })),
  };
}
/** 쉽게 · 어렵게: 같은 부위 동작 중 별이 하나 적은 것 · 많은 것(없으면 가장 가까운 것) */
export function easierHarder(move: Move): { easy: Move | null; hard: Move | null } {
  const same = MOVES.filter((item) => item.muscle === move.muscle && item.id !== move.id);
  const easy = [...same].filter((item) => item.stars < move.stars).sort((a, b) => b.stars - a.stars)[0] ?? null;
  const hard = [...same].filter((item) => item.stars > move.stars).sort((a, b) => a.stars - b.stars)[0] ?? null;
  return { easy, hard };
}
/** 이 부위를 키우는 동작: 주로 쓰는 동작 먼저, 그다음 돕는 동작 */
export const movesFor = (key: Muscle) => [...MOVES.filter((move) => move.muscle === key).sort((a, b) => a.stars - b.stars), ...MOVES.filter((move) => move.help === key && move.muscle !== key).sort((a, b) => a.stars - b.stars)];

// ── 헬스 루틴 만들기: 부위와 시간을 고르면 동작 수·세트가 정해진다 ──
export const ROUTINE_TIMES = [10, 20, 30, 45, 60] as const;
export function routineFor(key: Muscle, minutes: number) {
  const nMoves = minutes <= 10 ? 3 : minutes <= 30 ? 4 : minutes <= 45 ? 5 : 6;
  const sets = minutes <= 10 ? 2 : 3;
  const extra = MOVES.filter((move) => (move.muscle === "core" || move.muscle === "gmax") && move.stars <= 3);
  const pool = [...movesFor(key), ...extra].filter((move, index, list) => list.indexOf(move) === index);
  const moves = pool.slice(0, nMoves);
  return { moves, sets, rest: "45초", minutes: Math.max(8, Math.round(moves.length * sets * 1.6 + 4)) };
}

// ── 러너 헬스 프로그램(무료 6개 · 주차 칸을 누르면 그 주의 A·B) ──
type Item = [string, string];
export type Program = { id: string; name: string; stars: string; meta: string; weeks: number; weekNames: string[]; phases: [Item[], Item[]][] };
const W6 = ["적응", "적응", "힘", "힘", "파워", "파워 · 측정"];
const easyWeeks = (n: number) => Array.from({ length: n }, (_, index) => (index === 0 ? "익히기" : "늘리기"));
export const PROGRAMS: readonly Program[] = [
  { id: "first", name: "처음 헬스 3주", stars: "★", meta: "주 2번 · 20분 · 맨몸", weeks: 3, weekNames: easyWeeks(3), phases: [
    [[["스쿼트", "10회"], ["브리지", "12회"], ["플랭크", "20초"]], [["런지", "양쪽 8회"], ["데드버그", "양쪽 6회"], ["카프레이즈", "12회"]]],
    [[["스쿼트", "12회"], ["브리지", "15회"], ["플랭크", "30초"]], [["런지", "양쪽 10회"], ["데드버그", "양쪽 8회"], ["카프레이즈", "15회"]]],
  ] },
  { id: "stretch", name: "달린 뒤 스트레칭 8분", stars: "★", meta: "달린 날마다 · 8분", weeks: 1, weekNames: ["매일"], phases: [
    [[["종아리 늘리기", "양쪽 30초"], ["허벅지 앞 늘리기", "양쪽 30초"], ["허벅지 뒤 늘리기", "양쪽 30초"]], [["엉덩이 늘리기", "양쪽 30초"], ["엉덩이 앞 늘리기", "양쪽 30초"], ["등 늘리기", "30초"]]],
  ] },
  { id: "hip", name: "고관절 풀기 매일 10분", stars: "★", meta: "매일 · 10분", weeks: 1, weekNames: ["매일"], phases: [
    [[["엉덩이 앞 늘리기", "양쪽 40초"], ["다리 앞뒤 흔들기", "양쪽 10번"], ["다리 옆 흔들기", "양쪽 10번"]], [["클램쉘", "양쪽 12회"], ["버드독", "양쪽 8회"], ["브리지", "12회"]]],
  ] },
  { id: "knee", name: "무릎 지키기 루틴", stars: "★~★★", meta: "주 2번 · 25분", weeks: 4, weekNames: easyWeeks(4), phases: [
    [[["클램쉘", "양쪽 15회"], ["브리지", "12회"], ["한 발 서기", "양쪽 30초"]], [["밴드 옆걸음", "10걸음"], ["스텝업", "양쪽 8회"], ["옆으로 누워 다리 들기", "양쪽 12회"]]],
    [[["클램쉘", "양쪽 15회"], ["한 발 브리지", "양쪽 8회"], ["한 발 서기", "양쪽 40초"]], [["밴드 옆걸음", "12걸음"], ["스텝업", "양쪽 10회"], ["스쿼트", "12회"]]],
  ] },
  { id: "calf", name: "러너 종아리 강화", stars: "★~★★", meta: "주 2번 · 20분", weeks: 4, weekNames: easyWeeks(4), phases: [
    [[["카프레이즈", "15회"], ["발끝 들기", "20회"], ["한 발 서기", "양쪽 30초"]], [["무릎 굽혀 카프레이즈", "12회"], ["카프레이즈", "15회"], ["발끝 들기", "20회"]]],
    [[["한 발 카프레이즈", "양쪽 10회"], ["발끝 들기", "25회"], ["한 발 서기", "양쪽 45초"]], [["무릎 굽혀 카프레이즈", "15회"], ["한 발 카프레이즈", "양쪽 12회"], ["발끝 들기", "25회"]]],
  ] },
  { id: "glute", name: previewRunner.strengthProgram.name, stars: "★★~★★★", meta: `주 ${previewRunner.strengthProgram.perWeek}번 · 25분 · 밴드`, weeks: previewRunner.strengthProgram.weeks, weekNames: W6, phases: [
    [[["브리지", "12회"], ["클램쉘", "양쪽 15회"], ["데드버그", "양쪽 8회"]], [["밴드 옆걸음", "10걸음"], ["옆으로 누워 다리 들기", "양쪽 15회"], ["플랭크", "30초"]]],
    [[["브리지", "15회"], ["클램쉘", "양쪽 15회"], ["사이드 플랭크", "양쪽 20초"]], [["밴드 옆걸음", "12걸음"], ["스쿼트", "12회"], ["버드독", "양쪽 8회"]]],
    [[["한 발 브리지", "양쪽 10회"], ["클램쉘", "양쪽 15회"], ["옆으로 누워 다리 들기", "양쪽 15회"], ["사이드 플랭크 다리 들기", "양쪽 10회"]], [["밴드 옆걸음", "10걸음"], ["스텝업", "양쪽 10회"], ["사이드 플랭크", "양쪽 30초"], ["플랭크", "40초"]]],
  ] },
];
/** 그 주의 A·B: 주차를 단계 수로 나눠 고른다(6주 → 1·2주 1단계, 3·4주 2단계, 5·6주 3단계) */
export const programWeek = (program: Program, week: number) => program.phases[Math.min(program.phases.length - 1, Math.floor((week * program.phases.length) / program.weeks))];
/** 프리미엄 프로그램(잠김): 6주 넘는 긴 프로그램과 대회 맞춤 프로그램 */
export const PREMIUM_PROGRAMS = ["대회 12주 근력", "하프 · 풀코스 맞춤 근력", "부상 뒤 돌아오기 8주"] as const;
/** 오늘 플랜의 헬스(예시 러너 피리) */
export const TODAY_GYM = { program: "glute", week: previewRunner.strengthProgram.week, day: "A", minutes: 25 } as const;
