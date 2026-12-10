// 러닝 도구 목록 한 곳(대개편 11b · research/tools-spec.md 순서). 모음 쪽 격자 · 도구 쪽 아래 줄 · 사이트맵(scripts/site-routes.mjs 가 이 파일의
// `href: "/tools/…/"` 를 읽음)이 같이 바뀐다. 도구를 더하면 이 목록 + app/tools/<이름>/page.tsx 만.
// 식·출처·주의 문구는 tools-spec 그대로(검산 2026-12-09). 의료와 닿는 도구(심박·물·칼로리·더위)는 caution 을 결과 바로 아래 늘 보인다.
import type { GlyphName } from "@/components/icons";

export type ToolSource = { label: string; href?: string };
export type RunningTool = {
  id: string;
  href: string;
  /** 목록·쪽 제목 */
  title: string;
  /** 목록 한 줄 */
  sub: string;
  /** 쪽 위 설명 한 줄 */
  about: string;
  glyph: GlyphName;
  /** 검색 제목·설명 */
  metaTitle: string;
  metaDescription: string;
  /** "어떻게 계산했나요" 식(한 줄씩) */
  how: readonly string[];
  sources: readonly ToolSource[];
  /** 결과 아래 주의 한 줄(접지 않음) */
  caution?: string;
};

/** 식·출처를 확인한 날(tools-spec 검산). */
export const TOOLS_CHECKED = "2026-12-09";

export const RUNNING_TOOLS: readonly RunningTool[] = [
  {
    id: "pace", href: "/tools/pace/", title: "페이스 계산기", glyph: "calc",
    sub: "기록 ↔ 1km 페이스", about: "거리와 기록을 넣으면 1km 페이스, 페이스를 넣으면 완주 기록이 바로 나와요.",
    metaTitle: "러닝 페이스 계산기 · 마라톤 목표 기록과 1km 페이스",
    metaDescription: "풀코스·하프·10K·5K·직접 넣은 거리로 기록 → 1km 페이스, 페이스 → 완주 기록을 바로 계산해요. 넣은 값은 이 브라우저에 기억하고 주소로 공유할 수 있어요. 가입 없이 무료.",
    how: ["페이스(1km) = 기록 ÷ 거리", "시속 = 3600 ÷ 페이스(초)", "1마일 페이스 = 1km 페이스 × 1.609344"],
    sources: [{ label: "단위 바꾸기라 따로 출처가 없어요" }],
  },
  {
    id: "predict", href: "/tools/predict/", title: "기록 예측", glyph: "predict",
    sub: "최근 기록 → 다른 거리 기록", about: "최근 대회 기록으로 다른 거리에서 몇 분쯤 들어올지 두 가지 식으로 범위를 보여 줘요.",
    metaTitle: "마라톤 기록 예측 계산기 · 10K 기록으로 하프·풀코스 예상",
    metaDescription: "5K·10K·하프 기록을 넣으면 리겔 식과 다니엘스 방식으로 다른 거리의 예상 기록을 범위로 보여 줘요. 가입 없이 무료, 브라우저 안에서만 계산해요.",
    how: ["리겔: 예상 기록 = 기록 × (알고 싶은 거리 ÷ 달린 거리)^1.06", "다니엘스: 같은 '달리기 실력 숫자'가 나오는 기록을 거꾸로 찾아요", "두 값 중 빠른 값 ~ 느린 값을 범위로 보여 줘요"],
    sources: [{ label: "Riegel PS. Athletic records and human endurance. American Scientist 1981;69(3):285–290" }, { label: "Daniels J, Gilbert J. Oxygen Power: Performance Tables for Distance Runners. 1979" }],
    caution: "짧은 거리 기록으로 풀코스를 예측하면 실제보다 빠르게 나와요. 풀코스는 하프 기록과 롱런 훈련이 있을 때만 잘 맞아요.",
  },
  {
    id: "training", href: "/tools/training-pace/", title: "훈련 페이스", glyph: "pace",
    sub: "쉬운 달리기 · 역치 · 인터벌", about: "최근 대회 기록으로 달리기 실력 숫자(다니엘스 방식)와 훈련 종류별 페이스를 알려 줘요.",
    metaTitle: "훈련 페이스 계산기 · 다니엘스 방식 이지런·역치·인터벌 페이스",
    metaDescription: "최근 5K·10K·하프·풀 기록으로 달리기 실력 숫자(다니엘스 방식, VDOT 와 같은 식)와 쉬운 달리기·마라톤·역치·인터벌·반복 페이스를 계산해요. 가입 없이 무료.",
    how: ["필요 산소 = −4.60 + 0.182258·v + 0.000104·v² (v = m/분)", "버틸 수 있는 비율 = 0.8 + 0.1894393·e^(−0.012778·t) + 0.2989558·e^(−0.1932605·t) (t = 분)", "실력 숫자 = 필요 산소 ÷ 비율 · 훈련 페이스는 실력 숫자 × 비율(쉬운 0.62~0.70 · 역치 0.88 · 인터벌 0.98 · 반복 1.05)"],
    sources: [{ label: "Daniels J, Gilbert J. Oxygen Power: Performance Tables for Distance Runners. 1979" }, { label: "훈련 비율은 다니엘스 표에 맞춘 근삿값(로봄이 맞춤)" }],
    caution: "기록을 낸 날의 날씨·코스에 따라 숫자가 달라져요. 쉬운 달리기는 표보다 느려도 괜찮아요.",
  },
  {
    id: "heart", href: "/tools/heart-rate/", title: "심박 구간", glyph: "zones",
    sub: "나이·안정 심박 → 5구간", about: "나이(또는 최대 심박)와 안정 심박으로 존2 같은 심박 5구간을 계산해요.",
    metaTitle: "심박 구간 계산기 · 존2 심박수 5구간(카르보넨)",
    metaDescription: "나이 또는 최대 심박, 안정 심박을 넣으면 카르보넨(여유 심박) 방식으로 러닝 심박 5구간과 존2 범위를 바로 계산해요. 값은 이 브라우저에만 저장해요.",
    how: ["최대 심박(모를 때) = 208 − 0.7 × 나이", "목표 심박 = 안정 + (최대 − 안정) × 비율", "1구간 50~60% · 2구간 60~70% · 3구간 70~80% · 4구간 80~90% · 5구간 90~100%"],
    sources: [{ label: "Tanaka H 외. Age-predicted maximal heart rate revisited. J Am Coll Cardiol 2001;37:153–156", href: "https://pubmed.ncbi.nlm.nih.gov/11153730/" }, { label: "Karvonen MJ 외 1957 — 여유 심박 방식" }],
    caution: "나이 공식은 사람마다 10회 넘게 틀릴 수 있어요. 심장 질환이 있거나 혈압약(베타차단제 등)을 먹는다면 '말할 수 있는 정도'로 강도를 정하고 의사와 상의하세요.",
  },
  {
    id: "splits", href: "/tools/splits/", title: "대회 구간표", glyph: "split",
    sub: "고르게 · 후반을 조금 빠르게", about: "목표 기록으로 1km(풀은 5km)마다 지나는 시각을 표로 만들어요. 뒤 절반을 조금 빠르게도 돼요.",
    metaTitle: "마라톤 구간표 만들기 · 이븐·네거티브 스플릿 지나는 시각",
    metaDescription: "풀코스·하프·10K 목표 기록을 넣으면 1km 또는 5km마다 지나는 시각과 하프 지점 시각을 표로 만들어요. 이븐 페이스와 뒤를 1~2% 빠르게 달리는 계획 모두. 가입 없이 무료.",
    how: ["이븐: 매 km 페이스 = 목표 ÷ 거리", "뒤를 빠르게(s = 1~2%): 앞 절반 = 페이스 × (1 + s/2), 뒤 절반 = 페이스 × (1 − s/2) — 합은 목표와 같아요"],
    sources: [{ label: "산수로 계산해요. 뒤를 빠르게 달리기는 일반 코칭 지침(관찰 연구 위주)이라 '권해요' 정도예요" }],
    caution: "출발 그룹이 붐비면 첫 1~2km는 표보다 늦어도 괜찮아요. 시계 거리가 대회 표지판보다 조금 길게 나오는 게 보통이에요.",
  },
  {
    id: "fuel", href: "/tools/fuel/", title: "물·젤 계획", glyph: "fuel",
    sub: "대회 날 젤 몇 개 · 언제", about: "예상 완주 시간으로 젤을 몇 개, 언제 먹을지와 물 양을 어림해요.",
    metaTitle: "마라톤 젤·물 계획 · 하프·풀코스 젤 몇 개 언제 먹을까",
    metaDescription: "예상 완주 시간과 젤 한 개의 탄수화물로 대회 날 젤 개수·먹는 시각·물 양을 어림해요. ACSM 영양·수분 지침 숫자를 써요. 가입 없이 무료.",
    how: ["45분 안쪽: 달리는 중 탄수화물 필요 없음(물만)", "1~2.5시간: 시간당 30~60g · 2.5시간 넘게: 시간당 60~90g(먹어 본 양까지만)", "젤 수 = 올림((시간 − 45분) × 시간당 g ÷ 젤 g) · 첫 젤 45분 · 물 시간당 0.4~0.8L"],
    sources: [{ label: "Thomas DT 외. ACSM/AND/DC Nutrition and Athletic Performance. MSSE 2016;48(3):543–568", href: "https://pubmed.ncbi.nlm.nih.gov/26891166/" }, { label: "Sawka MN 외. ACSM Exercise and Fluid Replacement. MSSE 2007;39(2):377–390", href: "https://pubmed.ncbi.nlm.nih.gov/17277604/" }],
    caution: "대회 날 처음 먹는 젤은 배탈이 날 수 있어요. 롱런에서 미리 먹어 보세요. 몸무게가 늘 만큼 마시지 마세요. 신장·심장 질환, 당뇨가 있으면 의사와 정하세요.",
  },
  {
    id: "treadmill", href: "/tools/treadmill/", title: "러닝머신 속도", glyph: "treadmill",
    sub: "시속 ↔ 페이스", about: "러닝머신 시속을 1km 페이스로, 페이스를 시속으로 바꿔요. 비 오는 날 실내 달리기에.",
    metaTitle: "러닝머신 속도 페이스 변환 · 시속 km ↔ 1km 페이스 표",
    metaDescription: "러닝머신 시속(km/h)을 1km 페이스로, 목표 페이스를 시속으로 바로 바꿔요. 6~16km/h 표와 경사 1% 이야기까지. 가입 없이 무료.",
    how: ["페이스(분/km) = 60 ÷ 시속", "시속 = 60 ÷ 페이스(분)", "경사 1%: 바람이 없는 실내에서 밖과 비슷한 힘이 들도록 흔히 권해요(시속 약 10.5~18km 실험)"],
    sources: [{ label: "Jones AM, Doust JH. A 1% treadmill grade most accurately reflects the energetic cost of outdoor running. J Sports Sci 1996;14(4):321–327", href: "https://pubmed.ncbi.nlm.nih.gov/8887211/" }],
    caution: "러닝머신마다 속도가 조금씩 달라요. 숫자보다 숨이 차는 정도로 맞추세요.",
  },
  {
    id: "heat", href: "/tools/heat/", title: "더위·추위 페이스", glyph: "heat",
    sub: "기온 → 느려지는 폭", about: "기온과 습도에 따라 평소 페이스를 얼마나 늦추면 좋은지 어림 범위로 알려 줘요.",
    metaTitle: "더운 날 러닝 페이스 보정 · 기온·습도별 느려지는 폭",
    metaDescription: "기온·습도를 넣으면 평소 페이스를 얼마나 늦추면 좋은지 어림 범위로 알려 줘요. 31°C 넘으면 빠른 훈련은 미루기. 가입 없이 무료.",
    how: ["10~15°C 0% · 16~20°C +0~2% · 21~25°C +2~4% · 26~30°C +4~8%(습도 70% 넘으면 +6~8%)", "31°C 넘음: 숫자 없이 '빠른 훈련은 미루기' · 0°C 아래: +0~3%", "칸 경계는 연구 흐름에 맞춘 로봄의 어림 범위예요"],
    sources: [{ label: "Ely MR 외. Impact of weather on marathon-running performance. MSSE 2007;39(3):487–493" }, { label: "WBGT 17→25°C 약 2.7% 느려짐(2021 연구)", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8677617" }],
    caution: "더운 날은 페이스보다 몸 느낌이 먼저예요. 어지럽거나 오한이 나면 바로 멈추고 그늘에서 쉬세요. 말이 어눌해지면 119.",
  },
  {
    id: "track", href: "/tools/track/", title: "트랙 한 바퀴", glyph: "interval",
    sub: "페이스 → 400m 시각", about: "목표 페이스로 트랙 200m·400m·800m… 몇 초에 돌아야 하는지 알려 줘요.",
    metaTitle: "트랙 랩타임 계산기 · 페이스별 400m·800m·1000m 시각",
    metaDescription: "목표 페이스를 넣으면 트랙 200m·400m·800m·1000m·1200m·1600m 반복 시각을 바로 계산해요. 인터벌 훈련용, 가입 없이 무료.",
    how: ["반복 시각 = 1km 페이스(초) × 거리(m) ÷ 1000", "400m 한 바퀴는 1레인 기준 · 바깥 레인은 한 바퀴에 약 7.7m씩 길어져요"],
    sources: [{ label: "세계육상 표준 트랙(1레인 400m) — 레인별 거리 차는 근삿값" }],
    caution: "트랙은 시계 반대 방향이에요. 안쪽 1·2레인은 빠른 사람에게 비켜 주세요(규칙은 시설마다 달라요).",
  },
  {
    id: "cadence", href: "/tools/cadence/", title: "케이던스·보폭", glyph: "cadence",
    sub: "페이스·걸음 수 → 보폭", about: "페이스와 1분 걸음 수(케이던스)로 내 보폭을 계산하고, 걸음 수를 조금 올리면 어떻게 되는지 보여 줘요.",
    metaTitle: "케이던스 보폭 계산기 · 페이스와 1분 걸음 수로 보폭",
    metaDescription: "페이스와 케이던스(1분 걸음 수)를 넣으면 보폭을 계산하고, 케이던스를 5~10% 올렸을 때 보폭을 보여 줘요. 워치 숫자 읽기용, 가입 없이 무료.",
    how: ["보폭(m) = 빠르기(m/분) ÷ 케이던스(걸음/분)", "빠르기(m/분) = 1000 ÷ 페이스(분)"],
    sources: [{ label: "Heiderscheit BC 외. Effects of step rate manipulation on joint mechanics during running. MSSE 2011;43(2):296–302", href: "https://pubmed.ncbi.nlm.nih.gov/20581720/" }],
    caution: "'180이 정답'은 아니에요. 키·빠르기마다 달라요. 올린다면 한 번에 말고 조금씩.",
  },
  {
    id: "calories", href: "/tools/calories/", title: "칼로리", glyph: "kcal",
    sub: "몸무게·거리·시간 → kcal", about: "몸무게·거리·시간으로 달리며 쓴 에너지를 어림해요.",
    metaTitle: "러닝 칼로리 계산기 · 몸무게·거리·시간으로 소모 kcal",
    metaDescription: "몸무게·거리·시간을 넣으면 ACSM 달리기 식으로 러닝 소모 칼로리를 어림해요. 몸무게는 이 브라우저에만 저장하고 주소에 넣지 않아요. 가입 없이 무료.",
    how: ["산소(mL/kg/분) = 0.2 × 빠르기(m/분) + 3.5", "kcal/분 = 산소 × 몸무게 ÷ 1000 × 5 → × 분", "쉬운 어림: 평지에서 몸무게(kg) × 거리(km) ≈ kcal"],
    sources: [{ label: "ACSM's Guidelines for Exercise Testing and Prescription — 달리기 대사식" }],
    caution: "시계·앱마다 칼로리가 크게 달라요. 어림값으로만 보세요. 몸무게를 바꾸고 싶다면 먹는 것을 줄이기보다 꾸준함이 먼저예요.",
  },
];

/** 계산기는 아니지만 목록에 같이 보이는 안내(옷차림 · 11a 쪽). */
export const TOOL_LINKS = [
  { id: "outfit", href: "/guide/what-to-wear/", title: "기온별 러닝 복장", glyph: "outfit" as GlyphName, sub: "체감 온도 12단계 옷차림", about: "체감 온도에 맞춘 윗옷·아래옷·장갑·모자. 로봄 오늘 화면과 같은 기준이에요." },
] as const;

export const toolById = (id: string) => RUNNING_TOOLS.find((tool) => tool.id === id);
