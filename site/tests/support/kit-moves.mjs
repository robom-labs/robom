// ⚠ 임시 동작 자료(lib/kit 시험용) — 자료 방의 moves.json 판 2(21-D1)가 나오면 이 파일 대신 그 자료를 읽어요.
// 지금 사전 60동작(site/data/moves/moves.json 판 1) + §64-5 새 70동작 + 옛 근력에서 옮긴 3 = 133동작에
// §64-4 · 64-5 표대로 꼬리표(stance · gear · need · aid · space · jump · part · pattern · ★)를 붙였어요.
// 기준(횟수 · 초 · 세트)은 판 1 그대로, 새 동작은 비슷한 동작에 맞춘 어림값. ★ 은 data/train-gym.ts 값이 있으면 그 값.
// 이름 · 글은 계산에 안 써요(읽기 편하라고 이름만 둠). 시험 값 40개(fixtures/kit-cases.json)도 이 자료로 뽑은 값이에요.

/** 꼬리표 글 "자리/도구/꼭필요/짚기/곳/뜀/부위/꼴/★" → 값. "-" = 없음. */
function tags(text) {
  const [stance, gear, need, aid, space, jump, part, pattern, stars] = text.split("/");
  return { stance, gear, need: need === "-" ? null : need, aid: aid === "aid", space, jump: jump === "jump", part, pattern: pattern === "-" ? null : pattern, stars: Number(stars) };
}
/** 기준 글 "reps 10x2 side t3" → dose. */
function dose(text) {
  const [unit, amount, ...rest] = text.split(" ");
  const [value, sets] = amount.split("x").map(Number);
  const tempo = rest.find((item) => item.startsWith("t"));
  return { unit, value, sets, perSide: rest.includes("side"), ...(tempo ? { tempoSec: Number(tempo.slice(1)) } : {}) };
}
const m = (id, name, group, tagText, doseText, easier) => ({
  id,
  name,
  group,
  ...tags(tagText),
  dose: dose(doseText),
  easier: easier == null ? null : easier.startsWith("~") ? { text: easier.slice(1) } : { move: easier },
});

export const KIT_MOVES = [
  // ── 판 1 준비 10 ──
  m("brisk-walk", "빠르게 걷기", "warmup", "stand/none/-/-/both/-/whole/-/1", "sec 120x1", "~천천히 걷기"),
  m("easy-jog", "가볍게 조깅", "warmup", "stand/none/-/-/lane/-/whole/-/1", "sec 300x1", "brisk-walk"),
  m("leg-swing-front", "다리 앞뒤 흔들기", "warmup", "stand/none/-/aid/spot/-/leg/-/1", "reps 10x1 side t1.5", "~작게 흔들기"),
  m("leg-swing-side", "다리 옆으로 흔들기", "warmup", "stand/none/-/aid/spot/-/glute/abduct/1", "reps 10x1 side t1.5", "~벽 짚고 작게"),
  m("hip-circle", "고관절 열기", "warmup", "stand/none/-/-/spot/-/glute/-/1", "reps 8x1 side t3", "~벽 짚고 하기"),
  m("walking-lunge", "걷는 런지", "warmup", "stand/none/-/-/lane/-/leg/lunge/2", "reps 8x1 side t3", "~보폭 작게"),
  m("lunge-twist", "런지 비틀기", "warmup", "stand/none/-/-/spot/-/core/rotate/2", "reps 6x1 side t4", "walking-lunge"),
  m("inchworm", "인치웜", "warmup", "floor/none/-/-/spot/-/core/-/2", "reps 5x1 t8", "~무릎 조금 굽히기"),
  m("worlds-greatest", "런지 팔 뻗기", "warmup", "floor/none/-/-/spot/-/glute/-/2", "reps 4x1 side t8", "~뒷무릎 바닥에"),
  m("ankle-circle", "발목 돌리기", "warmup", "stand/none/-/aid/spot/-/calf/foot/1", "reps 10x1 side t1.5", "~앉아서 돌리기"),
  // ── 판 1 드릴 6 ──
  m("a-march", "A 마치", "drill", "stand/none/-/-/both/-/glute/knee-drive/1", "m 20x2", "~제자리 무릎 올리기"),
  m("a-skip", "A 스킵", "drill", "stand/none/-/-/lane/jump/glute/knee-drive/2", "m 20x2", "a-march"),
  m("high-knees", "하이 니", "drill", "stand/none/-/-/spot/jump/glute/knee-drive/2", "sec 20x2", "a-march"),
  m("butt-kicks", "엉덩이 차기", "drill", "stand/none/-/-/spot/-/leg/-/1", "sec 20x2", "~걸으며 뒤꿈치 올리기"),
  m("carioca", "카리오카", "drill", "stand/none/-/-/lane/-/glute/-/2", "m 20x2", "~옆으로 걷기"),
  m("strides", "가속 달리기", "drill", "stand/none/-/-/lane/-/whole/-/2", "m 80x4", "~60m 짧게"),
  // ── 판 1 근력 20 ──
  m("squat", "스쿼트", "strength", "stand/none/-/-/spot/-/leg/squat/2", "reps 12x2 t3", "~의자에 앉았다 서기"),
  m("lunge", "런지", "strength", "stand/none/-/-/spot/-/leg/lunge/2", "reps 10x2 side t3", "squat"),
  m("step-up", "스텝업", "strength", "stand/none/step/-/spot/-/leg/lunge/2", "reps 10x2 side t3", "~낮은 계단"),
  m("bridge", "브리지", "strength", "floor/none/-/-/spot/-/glute/extend/1", "reps 12x2 t3", "~작게 올리기"),
  m("single-leg-bridge", "한 발 브리지", "strength", "floor/none/-/-/spot/-/glute/extend/3", "reps 10x2 side t3", "bridge"),
  m("clamshell", "클램쉘", "strength", "floor/band/-/-/spot/-/glute/abduct/1", "reps 15x2 side t3", "~밴드 없이"),
  m("side-leg-raise", "옆으로 누워 다리 들기", "strength", "floor/none/-/-/spot/-/glute/abduct/1", "reps 15x2 side t3", "clamshell"),
  m("band-walk", "밴드 옆걸음", "strength", "stand/band/-/-/spot/-/glute/abduct/2", "reps 10x2 side t2", "~밴드를 무릎 위에"),
  m("hip-thrust", "힙 스러스트", "strength", "floor/dumbbell/chair/-/spot/-/glute/extend/3", "reps 10x3 t3", "bridge"),
  m("rdl", "루마니안 데드리프트", "strength", "stand/dumbbell/-/-/spot/-/leg/hinge/3", "reps 10x3 t3", "~맨몸으로"),
  m("bulgarian-split-squat", "불가리안 스플릿 스쿼트", "strength", "stand/dumbbell/chair/-/spot/-/leg/lunge/4", "reps 8x3 side t3", "lunge"),
  m("calf-raise", "카프레이즈", "strength", "stand/none/-/aid/spot/-/calf/heel-raise/1", "reps 15x2 t3", "~의자 잡고"),
  m("single-calf-raise", "한 발 카프레이즈", "strength", "stand/none/-/aid/spot/-/calf/heel-raise/3", "reps 12x2 side t3", "calf-raise"),
  m("bent-knee-calf-raise", "무릎 굽혀 카프레이즈", "strength", "stand/none/-/aid/spot/-/calf/heel-raise/3", "reps 15x2 t3", "calf-raise"),
  m("toe-raise", "발끝 들기", "strength", "stand/none/-/aid/spot/-/calf/toe-raise/1", "reps 20x2 t3", "~벽에 기대고"),
  m("single-leg-balance", "한 발 서기", "strength", "stand/none/-/aid/spot/-/calf/balance/2", "sec 30x2 side", "~손가락으로 벽 짚기"),
  m("plank", "플랭크", "strength", "floor/none/-/-/spot/-/core/front-hold/2", "sec 30x2", "~무릎 대고"),
  m("side-plank", "사이드 플랭크", "strength", "floor/none/-/-/spot/-/core/side-hold/2", "sec 20x2 side", "~무릎 대고"),
  m("dead-bug", "데드버그", "strength", "floor/none/-/-/spot/-/core/front-hold/1", "reps 8x2 side t4", "~팔만 · 다리만"),
  m("bird-dog", "버드독", "strength", "floor/none/-/-/spot/-/core/rotate/1", "reps 8x2 side t4", "~팔만 · 다리만"),
  // ── 판 1 스트레칭 16 ──
  m("calf-stretch", "종아리 늘이기", "stretch", "stand/none/-/aid/spot/-/calf/-/1", "sec 30x1 side", "~보폭 작게"),
  m("soleus-stretch", "무릎 굽혀 종아리 늘이기", "stretch", "stand/none/-/aid/spot/-/calf/-/1", "sec 30x1 side", "calf-stretch"),
  m("quad-stretch", "서서 허벅지 앞 늘이기", "stretch", "stand/none/-/aid/spot/-/leg/-/1", "sec 30x1 side", "~옆으로 누워서"),
  m("hamstring-stretch", "누워 허벅지 뒤 늘이기", "stretch", "floor/none/-/-/spot/-/leg/-/1", "sec 30x1 side", "~무릎 조금 굽히기"),
  m("hip-flexor-stretch", "엉덩이 앞 늘이기", "stretch", "floor/none/-/-/spot/-/glute/-/1", "sec 30x1 side", "~무릎 아래 수건"),
  m("figure-four", "누워 4자 엉덩이 늘이기", "stretch", "floor/none/-/-/spot/-/glute/-/1", "sec 30x1 side", "~의자에 앉아서"),
  m("pigeon", "비둘기 자세", "stretch", "floor/none/-/-/spot/-/glute/-/2", "sec 30x1 side", "figure-four"),
  m("butterfly", "나비 자세", "stretch", "floor/none/-/-/spot/-/leg/-/1", "sec 30x1", "~발을 몸에서 멀리"),
  m("adductor-stretch", "안쪽 허벅지 늘이기", "stretch", "stand/none/-/-/spot/-/leg/-/1", "sec 30x1 side", "~얕게 앉기"),
  m("side-bend-stretch", "서서 옆구리 늘이기", "stretch", "stand/none/-/-/spot/-/core/-/1", "sec 20x1 side", "~의자에 앉아서"),
  m("childs-pose", "아기 자세", "stretch", "floor/none/-/-/spot/-/core/-/1", "sec 30x1", "~무릎 넓게"),
  m("cat-cow", "고양이 · 소", "stretch", "floor/none/-/-/spot/-/core/-/1", "reps 8x1 t5", "~작게 움직이기"),
  m("supine-twist", "누워 몸통 비틀기", "stretch", "floor/none/-/-/spot/-/core/-/1", "sec 30x1 side", "~두 무릎 같이"),
  m("foot-stretch", "발바닥 늘이기", "stretch", "floor/none/-/-/spot/-/calf/-/1", "sec 30x1 side", "~손으로 발가락 당기기"),
  m("shin-stretch", "정강이 늘이기", "stretch", "floor/none/-/-/spot/-/calf/-/1", "sec 20x1", "~한 발씩 서서"),
  m("chest-stretch", "문틀 가슴 늘이기", "stretch", "stand/none/frame/-/spot/-/upper/-/1", "sec 30x1 side", "~팔 낮게"),
  // ── 판 1 폼롤러 8 ──
  m("roll-calf", "종아리 굴리기", "foam", "floor/foam/-/-/spot/-/calf/-/1", "sec 45x1 side", null),
  m("roll-quad", "허벅지 앞 굴리기", "foam", "floor/foam/-/-/spot/-/leg/-/1", "sec 45x1 side", null),
  m("roll-hams", "허벅지 뒤 굴리기", "foam", "floor/foam/-/-/spot/-/leg/-/1", "sec 45x1 side", null),
  m("roll-glute", "엉덩이 굴리기", "foam", "floor/foam/-/-/spot/-/glute/-/1", "sec 45x1 side", null),
  m("roll-adductor", "안쪽 허벅지 굴리기", "foam", "floor/foam/-/-/spot/-/leg/-/1", "sec 45x1 side", null),
  m("roll-upper-back", "등 위 굴리기", "foam", "floor/foam/-/-/spot/-/upper/-/1", "sec 45x1", null),
  m("roll-lats", "옆구리 등 굴리기", "foam", "floor/foam/-/-/spot/-/upper/-/1", "sec 45x1 side", null),
  m("roll-foot", "발바닥 굴리기", "foam", "stand/foam/-/aid/spot/-/calf/-/1", "sec 45x1 side", null),
  // ── 새 준비 10 · 드릴 1 ──
  m("arm-circle", "팔 돌리기", "warmup", "stand/none/-/-/spot/-/upper/-/1", "reps 10x1 side t1.5", "~작게 돌리기"),
  m("torso-twist", "몸통 돌리기", "warmup", "stand/none/-/-/spot/-/core/rotate/1", "reps 10x1 t1.5", "~작게 돌리기"),
  m("knee-hug", "무릎 당겨 안기", "warmup", "stand/none/-/aid/spot/-/glute/-/1", "reps 6x1 side t3", "~벽 짚고"),
  m("quad-pull", "뒤꿈치 당겨 걷기", "warmup", "stand/none/-/aid/both/-/leg/-/1", "reps 6x1 side t3", "~벽 짚고"),
  m("toy-soldier", "다리 곧게 차기", "warmup", "stand/none/-/-/both/-/leg/-/2", "reps 8x1 side t1.5", "leg-swing-front"),
  m("side-shuffle", "옆으로 걷기", "warmup", "stand/none/-/-/both/-/glute/abduct/1", "reps 10x1 side t1.5", "~천천히"),
  m("calf-pump", "뒤꿈치 번갈아 들기", "warmup", "stand/none/-/aid/spot/-/calf/heel-raise/1", "reps 20x1 t1", "~벽 짚고"),
  m("leg-cradle", "다리 안아 올리기", "warmup", "stand/none/-/aid/spot/-/glute/-/2", "reps 6x1 side t3", "knee-hug"),
  m("lunge-reach", "런지 팔 위로", "warmup", "stand/none/-/-/spot/-/glute/lunge/2", "reps 5x1 side t4", "~얕게"),
  m("step-jack", "팔 벌려 딛기", "warmup", "stand/none/-/-/spot/-/whole/-/1", "sec 60x1", "~천천히"),
  m("fast-feet", "잔발", "drill", "stand/none/-/-/spot/-/calf/-/2", "sec 15x2", "~천천히"),
  // ── 새 마무리 14 ──
  m("slow-walk", "천천히 걷기", "stretch", "stand/none/-/-/both/-/whole/-/1", "sec 120x1", null),
  m("deep-breath", "숨 고르기", "stretch", "stand/none/-/-/spot/-/whole/-/1", "sec 60x1", null),
  m("standing-hamstring-stretch", "서서 허벅지 뒤 늘이기", "stretch", "stand/none/-/-/spot/-/leg/-/1", "sec 30x1 side", "~무릎 조금 굽히기"),
  m("standing-figure-four", "서서 4자 엉덩이 늘이기", "stretch", "stand/none/-/aid/spot/-/glute/-/2", "sec 30x1 side", "it-band-stretch"),
  m("standing-hip-flexor-stretch", "서서 엉덩이 앞 늘이기", "stretch", "stand/none/-/-/spot/-/glute/-/1", "sec 30x1 side", "~보폭 작게"),
  m("it-band-stretch", "다리 꼬고 옆으로 기울이기", "stretch", "stand/none/-/-/spot/-/glute/-/1", "sec 30x1 side", "~작게 기울이기"),
  m("forward-fold", "서서 앞으로 숙이기", "stretch", "stand/none/-/-/spot/-/leg/-/1", "sec 30x1", "~무릎 굽히기"),
  m("wide-fold", "다리 벌려 숙이기", "stretch", "stand/none/-/-/spot/-/leg/-/1", "sec 30x1", "~손은 허벅지에"),
  m("standing-shin-stretch", "서서 정강이 늘이기", "stretch", "stand/none/-/aid/spot/-/calf/-/1", "sec 20x1 side", "~벽 짚고"),
  m("standing-toe-stretch", "서서 발바닥 늘이기", "stretch", "stand/none/-/aid/spot/-/calf/-/1", "sec 20x1 side", "~벽 짚고"),
  m("chest-opener", "뒤로 깍지 가슴 열기", "stretch", "stand/none/-/-/spot/-/upper/-/1", "sec 30x1", "~손을 허리에"),
  m("cross-arm-stretch", "팔 가로 당기기", "stretch", "stand/none/-/-/spot/-/upper/-/1", "sec 20x1 side", "~작게 당기기"),
  m("standing-twist", "서서 몸통 비틀기", "stretch", "stand/none/-/-/spot/-/core/-/1", "sec 20x1 side", "~작게 비틀기"),
  m("standing-cat-cow", "서서 등 말기 · 펴기", "stretch", "stand/none/-/-/spot/-/core/-/1", "reps 6x1 t5", "~작게 움직이기"),
  // ── 새 근력 · 서서 맨몸 20 ──
  m("reverse-lunge", "뒤로 런지", "strength", "stand/none/-/-/spot/-/leg/lunge/2", "reps 10x2 side t3", "squat"),
  m("side-lunge", "옆 런지", "strength", "stand/none/-/-/spot/-/leg/lunge/2", "reps 8x2 side t3", "squat"),
  m("split-squat", "제자리 런지", "strength", "stand/none/-/aid/spot/-/leg/lunge/2", "reps 10x2 side t3", "squat"),
  m("good-morning", "엉덩이 접기", "strength", "stand/none/-/-/spot/-/leg/hinge/1", "reps 12x2 t3", "~작게 숙이기"),
  m("standing-abduction", "서서 다리 옆으로", "strength", "stand/none/-/aid/spot/-/glute/abduct/1", "reps 12x2 side t2", "~작게 들기"),
  m("standing-kickback", "서서 다리 뒤로", "strength", "stand/none/-/aid/spot/-/glute/extend/1", "reps 12x2 side t2", "~작게 차기"),
  m("single-leg-rdl", "한 발 엉덩이 접기", "strength", "stand/none/-/aid/spot/-/glute/hinge/3", "reps 8x2 side t4", "good-morning"),
  m("hip-hike", "골반 들기", "strength", "stand/none/-/aid/spot/-/glute/abduct/2", "reps 10x2 side t3", "standing-abduction"),
  m("standing-knee-elbow", "서서 무릎 · 팔꿈치", "strength", "stand/none/-/-/spot/-/core/rotate/1", "reps 10x2 side t2", "~천천히"),
  m("knee-drive-hold", "무릎 들고 버티기", "strength", "stand/none/-/aid/spot/-/core/front-hold/2", "sec 20x2 side", "~벽 짚고"),
  m("standing-side-crunch", "서서 옆구리 접기", "strength", "stand/none/-/-/spot/-/core/side-hold/1", "reps 10x2 side t2", "~작게 접기"),
  m("standing-wood-chop", "서서 대각선 내리기", "strength", "stand/none/-/-/spot/-/core/rotate/2", "reps 10x2 side t2", "standing-knee-elbow"),
  m("arm-swing", "러너 팔치기", "strength", "stand/none/-/-/spot/-/upper/push/1", "sec 30x2", "~천천히"),
  m("ytw-raise", "숙여 Y · T · W", "strength", "stand/none/-/-/spot/-/upper/pull/2", "reps 6x2 t6", "w-pull"),
  m("w-pull", "등 조이기", "strength", "stand/none/-/-/spot/-/upper/pull/1", "reps 12x2 t2", "~작게 조이기"),
  m("palm-press", "손바닥 맞대 밀기", "strength", "stand/none/-/-/spot/-/upper/push/1", "sec 20x2", "~살살 밀기"),
  m("short-foot", "발 아치 세우기", "strength", "stand/none/-/-/spot/-/calf/foot/1", "reps 10x2 t5", "~앉아서"),
  m("toe-yoga", "발가락 따로 들기", "strength", "stand/none/-/-/spot/-/calf/foot/2", "reps 10x2 t3", "short-foot"),
  m("heel-toe-walk", "뒤꿈치 · 발끝 걷기", "strength", "stand/none/-/-/both/-/calf/toe-raise/1", "sec 30x1", "~벽 짚고"),
  m("pogo", "발목 뛰기", "strength", "stand/none/-/-/spot/jump/calf/heel-raise/3", "reps 20x2 t1", "calf-raise"),
  // ── 새 근력 · 서서 밴드 11 ──
  m("monster-walk", "밴드 앞뒤 걸음", "strength", "stand/band/-/-/spot/-/glute/abduct/2", "reps 10x2 side t2", "band-walk"),
  m("band-standing-abduction", "밴드 다리 옆으로", "strength", "stand/band/-/aid/spot/-/glute/abduct/2", "reps 12x2 side t2", "standing-abduction"),
  m("band-kickback", "밴드 다리 뒤로", "strength", "stand/band/-/aid/spot/-/glute/extend/2", "reps 12x2 side t2", "standing-kickback"),
  m("band-knee-drive", "밴드 무릎 올리기", "strength", "stand/band/-/aid/spot/-/glute/knee-drive/2", "reps 10x2 side t2", "~밴드 없이"),
  m("band-squat", "밴드 스쿼트", "strength", "stand/band/-/-/spot/-/leg/squat/2", "reps 12x2 t3", "squat"),
  m("band-hamstring-curl", "밴드 뒤꿈치 당기기", "strength", "stand/band/-/aid/spot/-/leg/hinge/2", "reps 10x2 side t2", "~밴드 없이"),
  m("band-overhead-march", "밴드 머리 위 행진", "strength", "stand/band/-/-/spot/-/core/front-hold/2", "reps 10x2 side t2", "knee-drive-hold"),
  m("band-pull-apart", "밴드 벌리기", "strength", "stand/band/-/-/spot/-/upper/pull/1", "reps 15x2 t2", "~밴드 짧게 잡기"),
  m("band-pull-down", "밴드 위에서 내리기", "strength", "stand/band/-/-/spot/-/upper/pull/2", "reps 12x2 t2", "band-pull-apart"),
  m("band-external-rotation", "밴드 바깥 돌리기", "strength", "stand/band/-/-/spot/-/upper/pull/1", "reps 12x2 t2", "~밴드 없이"),
  m("band-row", "밴드 활 당기기", "strength", "stand/band/-/-/spot/-/upper/pull/2", "reps 10x2 side t2", "band-pull-apart"),
  // ── 새 근력 · 바닥 맨몸 12 ──
  m("fire-hydrant", "네발 다리 옆으로", "strength", "floor/none/-/-/spot/-/glute/abduct/1", "reps 12x2 side t2", "~작게 들기"),
  m("donkey-kick", "네발 뒤로 차기", "strength", "floor/none/-/-/spot/-/glute/extend/1", "reps 12x2 side t2", "~작게 차기"),
  m("bridge-march", "브리지 행진", "strength", "floor/none/-/-/spot/-/glute/extend/3", "reps 8x2 side t3", "bridge"),
  m("side-plank-abduction", "사이드 플랭크 다리 들기", "strength", "floor/none/-/-/spot/-/glute/abduct/4", "reps 8x2 side t3", "side-leg-raise"),
  m("hamstring-walkout", "브리지 발 걸어 나가기", "strength", "floor/none/-/-/spot/-/leg/hinge/3", "reps 6x2 t5", "bridge"),
  m("side-lying-adductor", "누워 안쪽 다리 들기", "strength", "floor/none/-/-/spot/-/leg/abduct/1", "reps 12x2 side t2", "~작게 들기"),
  m("bear-hold", "곰 자세 버티기", "strength", "floor/none/-/-/spot/-/core/front-hold/2", "sec 20x2", "~무릎 살짝만"),
  m("leg-lower", "누워 다리 내리기", "strength", "floor/none/-/-/spot/-/core/front-hold/3", "reps 8x2 t4", "dead-bug"),
  m("superman", "엎드려 상체 들기", "strength", "floor/none/-/-/spot/-/core/extend/1", "reps 10x2 t3", "~팔만 들기"),
  m("push-up", "푸시업", "strength", "floor/none/-/-/spot/-/upper/push/3", "reps 10x2 t3", "~무릎 대고"),
  m("prone-y", "엎드려 Y 들기", "strength", "floor/none/-/-/spot/-/upper/pull/1", "reps 10x2 t3", "~팔 낮게"),
  m("shoulder-tap", "플랭크 어깨 터치", "strength", "floor/none/-/-/spot/-/upper/push/3", "reps 10x2 side t2", "~무릎 대고"),
  // ── 새 근력 · 바닥 밴드 2 ──
  m("band-bridge", "밴드 브리지", "strength", "floor/band/-/-/spot/-/glute/extend/2", "reps 12x2 t3", "bridge"),
  m("band-dead-bug", "밴드 데드버그", "strength", "floor/band/-/-/spot/-/core/front-hold/2", "reps 8x2 side t4", "dead-bug"),
  // ── 옛 근력에서 옮긴 3(사전에만 · 자동 아님) ──
  m("pallof-press", "팔로프 프레스", "strength", "stand/band/anchor/-/spot/-/core/rotate/3", "reps 10x2 side t3", null),
  m("nordic-curl", "노르딕 컬", "strength", "floor/none/anchor/-/spot/-/leg/hinge/5", "reps 5x2 t5", "hamstring-walkout"),
  m("copenhagen-plank", "코펜하겐 플랭크", "strength", "floor/none/chair/-/spot/-/leg/side-hold/5", "sec 15x2 side", "side-plank"),
];
