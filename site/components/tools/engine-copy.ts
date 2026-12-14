// 러닝 도구 칸 · 쪽의 글(⑱-9). 화면에 나오는 글(sub · how · basis)은 설명 문장 없이 짧은 조각(④-1 · check-copy).
// metaTitle · metaDescription 은 검색 결과용(쪽 본문에는 안 나옴).
import type { GlyphName } from "@/components/icons";

export type ToolCopy = {
  glyph: GlyphName;
  /** 칸 아래 한 줄(조각) */
  sub: string;
  metaTitle?: string;
  metaDescription?: string;
  /** "어떻게 계산" 조각들 */
  how?: readonly string[];
  /** 근거(논문 · 공개 자료) */
  basis?: readonly { label: string; href?: string }[];
};

const NO_SERVER = "가입 없이 무료, 브라우저 안에서만 계산해요.";

export const TOOL_COPY: Record<string, ToolCopy> = {
  pace: { glyph: "calc", sub: "거리 · 시간 · 페이스" },
  predict: { glyph: "predict", sub: "최근 기록 → 다른 거리" },
  splits: { glyph: "split", sub: "구간마다 지나는 시각" },
  convert: { glyph: "interval", sub: "km · 마일 · 400m 랩" },
  vdot: { glyph: "pace", sub: "이지 · 템포 · 인터벌" },
  "heart-rate": { glyph: "zones", sub: "심박 5구간" },
  vo2max: {
    glyph: "zones", sub: "12분 달리기 · 대회 기록",
    metaTitle: "VO2max 추정 · 12분 달리기(쿠퍼)와 대회 기록으로",
    metaDescription: `12분 동안 달린 거리(쿠퍼 시험)나 최근 대회 기록으로 VO2max(최대 산소 섭취량)를 어림해요. ${NO_SERVER}`,
    how: ["쿠퍼 12분: (달린 m − 504.9) ÷ 44.73", "대회 기록: 다니엘스 · 길버트 식(VDOT)"],
    basis: [{ label: "Cooper KH. JAMA 1968;203(3):201–204", href: "https://pubmed.ncbi.nlm.nih.gov/5694044/" }, { label: "Daniels J, Gilbert J. Oxygen Power, 1979" }],
  },
  load: {
    glyph: "lsd", sub: "지난주와 이번 주",
    metaTitle: "주간 거리 · 훈련 부하 · 이번 주 거리가 알맞은지",
    metaDescription: `지난 1~4주 평균과 이번 주 거리를 견줘 알맞음 · 빨리 느는 중 · 급히 늘어남을 보여 주고, 다음 주 상한을 어림해요. ${NO_SERVER}`,
    how: ["이번 주 ÷ 지난 주 평균", "0.8 아래 줄어듦 · 1.1까지 알맞음 · 1.3까지 빨리 느는 중", "다음 주 상한: 최근 가장 많은 주 + 10%"],
    basis: [{ label: "Gabbett TJ. Br J Sports Med 2016;50:273–280", href: "https://pubmed.ncbi.nlm.nih.gov/26758673/" }],
  },
  fuel: { glyph: "fuel", sub: "젤 몇 개 · 언제" },
  "carb-load": {
    glyph: "fuel", sub: "대회 3일 전 탄수",
    metaTitle: "카보로딩 계산기 · 몸무게로 대회 전 하루 탄수화물",
    metaDescription: `몸무게를 넣으면 대회 3일 전부터 하루 탄수화물(몸무게 × 8~10g)과 밥 공기로 어림해요. 몸무게는 이 기기에만 두고 주소에 넣지 않아요. ${NO_SERVER}`,
    how: ["하루 탄수 g: 몸무게 × 8~10", "밥 한 공기(210g) 탄수 약 65g"],
    basis: [{ label: "Thomas DT 외. ACSM/AND/DC 2016", href: "https://pubmed.ncbi.nlm.nih.gov/26891166/" }, { label: "Burke LM 외. J Sports Sci 2011;29 Suppl 1:S17–27", href: "https://pubmed.ncbi.nlm.nih.gov/21660838/" }],
  },
  taper: {
    glyph: "race", sub: "남은 날 · 줄이는 주",
    metaTitle: "D-day · 테이퍼 계산기 · 대회 전 몇 주 동안 얼마나 줄일까",
    metaDescription: `대회 날과 거리, 가장 많이 달린 주 거리를 넣으면 남은 날과 마지막 2~3주의 주간 거리를 보여 줘요. ${NO_SERVER}`,
    how: ["하프까지: 2주 75% · 50%", "더 긴 거리: 3주 80% · 60% · 40%"],
    basis: [{ label: "Bosquet L 외. Med Sci Sports Exerc 2007;39(8):1358–1365", href: "https://pubmed.ncbi.nlm.nih.gov/17762369/" }],
  },
  cutoff: {
    glyph: "calc", sub: "내 페이스로 통과?",
    metaTitle: "마라톤 제한시간 체크 · 내 페이스로 완주할 수 있을까",
    metaDescription: `대회 거리와 내 페이스, 제한시간을 넣으면 완주 예상 시각과 남는 시간, 필요한 페이스를 보여 줘요. ${NO_SERVER}`,
    how: ["완주 예상: 페이스 × 거리", "필요한 페이스: 제한시간 ÷ 거리"],
    basis: [{ label: "산수 계산 · 대회 요강의 제한시간" }],
  },
  heat: { glyph: "heat", sub: "기온 · 습도 → 페이스" },
  sweat: {
    glyph: "water", sub: "달리기 전후 몸무게",
    metaTitle: "땀 손실 계산기 · 달리기 전후 몸무게로 시간당 땀",
    metaDescription: `달리기 전후 몸무게와 마신 물, 달린 시간으로 시간당 땀 손실과 다음에 마실 양을 어림해요. 몸무게는 이 기기에만 두고 주소에 넣지 않아요. ${NO_SERVER}`,
    how: ["땀(L): 전 몸무게 − 뒤 몸무게 + 마신 물", "시간당 땀 ÷ 달린 시간", "다음에 마실 양: 땀의 60~80%"],
    basis: [{ label: "Sawka MN 외. ACSM Exercise and Fluid Replacement 2007", href: "https://pubmed.ncbi.nlm.nih.gov/17277604/" }],
  },
  calorie: { glyph: "kcal", sub: "몸무게 · 거리 → kcal" },
  "age-grade": { glyph: "zones", sub: "나이 · 성별 보정" },
  cadence: { glyph: "cadence", sub: "보폭 · 박자 소리" },
  treadmill: { glyph: "treadmill", sub: "km/h ↔ 페이스" },
  gap: {
    glyph: "surface", sub: "오르막 페이스 → 평지",
    metaTitle: "언덕 보정 페이스(GAP) · 오르막 · 내리막을 평지 페이스로",
    metaDescription: `경사와 그때 페이스를 넣으면 같은 힘이 드는 평지 페이스를 보여 줘요(미네티 2002 달리기 힘 식). ${NO_SERVER}`,
    how: ["경사별 달리기 힘(J/kg/m) ÷ 평지 3.6", "평지 페이스: 그때 페이스 ÷ 힘 비율"],
    basis: [{ label: "Minetti AE 외. J Appl Physiol 2002;93:1039–1046", href: "https://pubmed.ncbi.nlm.nih.gov/12183501/" }],
  },
  shoes: {
    glyph: "shoes", sub: "남은 km · 몇 주",
    metaTitle: "러닝화 주행거리 · 교체까지 남은 거리와 주",
    metaDescription: `지금까지 달린 거리와 한 주 거리를 넣으면 800km 까지 남은 거리와 몇 주 뒤인지 보여 줘요. ${NO_SERVER}`,
    how: ["600km 부터 곧 바꿀 때 · 800km 부터 바꿀 신호", "남은 주: 남은 km ÷ 한 주 km"],
    basis: [{ label: "러닝화 업계 흔한 교체 거리 500~800km(로봄 기록 화면과 같은 선)" }],
  },
  "walk-run": {
    glyph: "interval", sub: "달리기 : 걷기 번갈아",
    metaTitle: "걷뛰 타이머 · 1분 뛰고 2분 걷기 웹에서 바로 시작",
    metaDescription: "전체 시간과 달리기 : 걷기 비율(30초:2분 · 1:2 · 1:1 · 2:1 · 3:1 · 5:1)을 고르면 웹에서 바로 걷뛰 타이머가 시작돼요. 소리로 바뀔 때를 알려 줘요. 가입 없이 무료.",
    how: ["반복 수: 전체 시간 ÷ (달리기 + 걷기)", "남는 시간은 마지막 걷기에"],
    basis: [{ label: "로봄 초보 프로그램 걷뛰 비율(⑱-2)" }],
  },
  "easy-pace": {
    glyph: "easy", sub: "숨으로 찾는 속도",
    metaTitle: "내 편한 속도 찾기 · 말하기 시험으로 천천히 달리기",
    metaDescription: "3분 뛰어 본 뒤 숨(말 술술 · 짧은 말 · 말 못 함)을 고르면 지금 속도 그대로인지, 더 천천히인지 알려 줘요. 심박계 · 시계 없이. 가입 없이 무료.",
    how: ["말 술술 → 편한 속도", "짧은 말 → 더 천천히", "말 못 함 → 걷기 섞기"],
    basis: [{ label: "Foster C 외. talk test. J Sports Sci Med 2008;7:24–30", href: "https://pubmed.ncbi.nlm.nih.gov/24150130/" }],
  },
  "walk-tap": {
    glyph: "cadence", sub: "두드려 재는 걸음",
    metaTitle: "내 걷기 빠르기 · 화면을 두드려 분당 걸음 재기",
    metaDescription: "걸으면서 발 디딜 때마다 화면을 두드리면 분당 걸음 수와 걷기 빠르기(편하게 · 빠르게 · 아주 빠르게)를 알려 줘요. 걷기 케이던스 소리도 있어요. 가입 없이 무료.",
    how: ["분당 걸음: 60초 ÷ 두드린 사이(가운데 값)", "100걸음부터 빠르게 · 130걸음부터 아주 빠르게"],
    basis: [{ label: "Tudor-Locke C 외. CADENCE-Adults. Int J Behav Nutr Phys Act 2019;16:8", href: "https://pubmed.ncbi.nlm.nih.gov/30654810/" }],
  },
  "week-days": {
    glyph: "rest", sub: "달리는 요일 고르기",
    metaTitle: "일주일에 몇 번 달리기 · 무슨 요일에 뛸까",
    metaDescription: "주 2 · 3 · 4번과 안 되는 요일을 고르면 이틀 연달아 뛰지 않게 달리는 요일을 골라 줘요. 가입 없이 무료.",
    how: ["이틀 연달아 없음", "사이가 가장 고르게", "주말 하루 넣기"],
    basis: [{ label: "로봄 초보 프로그램 쉬는 날 규칙(⑱-2)" }],
  },
  "first-kit": {
    glyph: "outfit", sub: "꼭 · 있으면 · 밤에",
    metaTitle: "달리기 처음 준비물 · 뭐가 있어야 할까",
    metaDescription: "처음 달리기에 꼭 필요한 것(운동화 · 양말 · 편한 옷)과 있으면 좋은 것, 밤에 챙길 것을 그림 체크로 보여 줘요. 시계는 없어도 돼요. 가입 없이 무료.",
  },
  "shoe-pick": {
    glyph: "shoes", sub: "어디서 · 몇 번 · 발볼",
    metaTitle: "첫 러닝화 고르기 · 어떤 신발을 사야 할까",
    metaDescription: "어디서 달리는지, 주 몇 번인지, 발볼이 넓은지 고르면 신발 종류와 매장에서 볼 것을 그림으로 알려 줘요. 브랜드 추천은 없어요. 가입 없이 무료.",
    how: ["산길 → 트레일화 · 길 · 러닝머신 → 러닝화", "주 4번부터 두 켤레 번갈아", "편한 느낌이 먼저"],
    basis: [{ label: "Nigg BM 외. Br J Sports Med 2015;49:1290–1294", href: "https://pubmed.ncbi.nlm.nih.gov/26221015/" }, { label: "Malisoux L 외. Scand J Med Sci Sports 2015;25:110–115", href: "https://pubmed.ncbi.nlm.nih.gov/24286345/" }],
  },
  laps: {
    glyph: "interval", sub: "운동장 바퀴 수",
    metaTitle: "운동장 몇 바퀴 · 트랙 레인별 바퀴 수 계산",
    metaDescription: "트랙 레인과 목표(1 · 2 · 3 · 5km 또는 20 · 30분)를 고르면 몇 바퀴인지 트랙 그림으로 보여 줘요. 가입 없이 무료.",
    how: ["1레인 400m", "레인마다 2π × 1.22m 더"],
    basis: [{ label: "세계육상 트랙 규격(레인 폭 1.22m)" }],
  },
  "to-30min": {
    glyph: "lsd", sub: "안 쉬고 30분까지",
    metaTitle: "30분 달리기까지 몇 주 · 초보 달리기 프로그램",
    metaDescription: "지금 이어 달리는 시간과 주 몇 번을 고르면 쉬지 않고 30분 달리기까지 몇 주 걸리는지 계단 그림으로 보여 줘요. 가입 없이 무료.",
    how: ["아직: 걷기부터 4주 + 처음 달리기 8주", "1~5분: 처음 달리기 8주", "10~20분: 8주의 뒤 절반"],
    basis: [{ label: "로봄 초보 프로그램 길이(⑱-2)" }],
  },
  "my-5k": {
    glyph: "pace", sub: "3K · 5K · 10K 시간",
    metaTitle: "내 속도로 5K는 몇 분 · 1km 시간으로 5K · 10K",
    metaDescription: "1km에 걸리는 시간이나 러닝머신 속도를 넣으면 3K · 5K · 10K에 걸리는 시간을 보여 줘요. 가입 없이 무료.",
    how: ["걸리는 시간: 1km 시간 × 거리", "km/h → 1km 시간: 60 ÷ 속도"],
    basis: [{ label: "산수 계산" }],
  },
  "first-race": {
    glyph: "race", sub: "언제 · 어떤 5K",
    metaTitle: "첫 대회 고르기 · 몇 주 뒤 어떤 5K 대회에 나갈까",
    metaDescription: "지금 이어 달리는 시간과 주 몇 번을 고르면 5K 완주 준비까지 몇 주인지와 그 뒤에 열리는 5K 대회 3개를 보여 줘요. 가입 없이 무료.",
    how: ["아직: 걷기부터 4주 + 5K 첫 완주 8주", "1~5분: 5K 첫 완주 8주", "10~20분: 8주의 뒤 절반"],
    basis: [{ label: "로봄 초보 프로그램 길이(⑱-2) · 로봄 대회 자료" }],
  },
  "rest-signs": { glyph: "rest", sub: "오늘 뛰어도 될까" },
  daylight: {
    glyph: "light", sub: "해 짐 → 출발 시각",
    metaTitle: "해 지기 전에 달리기 · 오늘 해 지는 시각과 출발 시각",
    metaDescription: "동네와 달릴 시간을 고르면 오늘 해 뜨고 지는 시각과 밝을 때 끝나려면 몇 시까지 나가야 하는지 알려 줘요. 가입 없이 무료.",
    how: ["해 뜸 · 해 짐: NOAA 해 위치 식(동네 좌표)", "출발: 해 짐 − 달릴 시간"],
    basis: [{ label: "NOAA Global Monitoring Laboratory · General Solar Position Calculations", href: "https://gml.noaa.gov/grad/solcalc/solareqns.PDF" }],
  },
  "after-meal": {
    glyph: "fuel", sub: "먹고 몇 시간 뒤",
    metaTitle: "밥 먹고 언제 뛰어도 될까 · 식사 뒤 달리기 시각",
    metaDescription: "먹은 시각과 양(간식 · 보통 · 든든히)을 고르면 달리기 좋은 시각을 하루 띠로 보여 줘요. 사람마다 달라요. 가입 없이 무료.",
    how: ["간식 30분~1시간", "보통 2~3시간", "든든히 3~4시간"],
    basis: [{ label: "Thomas DT 외. ACSM/AND/DC 2016(운동 1~4시간 전 식사)", href: "https://pubmed.ncbi.nlm.nih.gov/26891166/" }],
  },
  "walk-vs-run": {
    glyph: "easy", sub: "간 거리 · 쓴 열량",
    metaTitle: "걷기와 달리기 비교 · 30분 걸으면, 뛰면 몇 km · 몇 kcal",
    metaDescription: "시간을 넣으면 걷기 · 빠른 걷기 · 걷뛰 · 달리기의 간 거리와 쓴 열량을 4칸으로 견줘요. 몸무게는 넣지 않으면 60kg, 넣어도 이 기기에만. 가입 없이 무료.",
    how: ["열량: MET × 몸무게 × 시간", "걷기 4.8km/h 3.5 · 빠른 걷기 6.4km/h 5.0 · 걷뛰 6.0 · 달리기 8km/h 8.3"],
    basis: [{ label: "Ainsworth BE 외. Compendium of Physical Activities 2011", href: "https://pubmed.ncbi.nlm.nih.gov/21681120/" }],
  },
  "steps-km": {
    glyph: "dist", sub: "걸음 수 → km",
    metaTitle: "만 보는 몇 km · 걸음 수를 거리와 시간으로",
    metaDescription: "걸음 수(와 키)를 넣으면 몇 km인지, 분당 100걸음으로 몇 분인지 보여 줘요. 키는 넣지 않으면 165cm, 넣어도 이 기기에만. 가입 없이 무료.",
    how: ["보폭: 키 × 0.413", "분당 100걸음(보통 빠르기)"],
    basis: [{ label: "Tudor-Locke C 외. 2019(분당 100걸음)", href: "https://pubmed.ncbi.nlm.nih.gov/30654810/" }],
  },
  warmup: {
    glyph: "strength", sub: "5분 따라 하기",
    metaTitle: "달리기 전 준비 운동 · 뒤 마무리 5분 따라 하기",
    metaDescription: "달리기 전 몸 데우기, 뒤 천천히 풀기를 동작 6개 · 5분 타이머로 따라 해요. 가입 없이 무료.",
  },
  water: {
    glyph: "water", sub: "들고 뛸까?",
    metaTitle: "달릴 때 물 얼마나 · 물을 들고 뛰어야 할까",
    metaDescription: "달릴 시간과 기온을 넣으면 전후 한 컵이면 되는지, 들고 뛸지, 중간에 마실지 물병 그림으로 알려 줘요. 가입 없이 무료.",
    how: ["60분 아래 전후 · 90분까지 들고 · 그 뒤 시간당 0.4~0.8L", "26℃부터 한 단계 위"],
    basis: [{ label: "Sawka MN 외. ACSM Exercise and Fluid Replacement 2007", href: "https://pubmed.ncbi.nlm.nih.gov/17277604/" }],
  },
  "race-day": { glyph: "race", sub: "대회 날 아침 순서" },
  cheer: {
    glyph: "split", sub: "5km마다 지나는 시각",
    metaTitle: "마라톤 응원 시각표 · 가족이 몇 시에 어디서 기다릴까",
    metaDescription: "출발 시각과 거리, 예상 기록을 넣으면 5km마다 지나는 시각을 카드로 만들어 공유해요. 가입 없이 무료.",
    how: ["지나는 시각: 출발 + 페이스 × 거리"],
    basis: [{ label: "산수 계산(고른 페이스)" }],
  },
  "go-out": {
    glyph: "dist", sub: "끝나는 시각 알리기",
    metaTitle: "출발해요 · 달리러 나갈 때 끝나는 시각 알리기",
    metaDescription: "달릴 시간과 어디인지 넣으면 '지금 출발 · 몇 시쯤 끝' 카드를 내 메신저로 보내요. 로봄 서버에는 아무것도 남지 않아요. 가입 없이 무료.",
  },
  "reverse-goal": {
    glyph: "predict", sub: "목표 → 필요한 기록",
    metaTitle: "목표에서 거꾸로 · 서브4 하려면 10K · 하프는 몇 분",
    metaDescription: "목표 거리와 기록을 넣으면 5K · 10K · 하프 · 풀에서 필요한 기록과 훈련 페이스를 보여 줘요. 리겔 식과 다니엘스 식. 가입 없이 무료.",
    how: ["필요 기록: 목표 × (거리 비)^1.06", "훈련 페이스: 다니엘스 · 길버트 식(VDOT)"],
    basis: [{ label: "Riegel PS. American Scientist 1981;69(3):285–290" }, { label: "Daniels J, Gilbert J. Oxygen Power, 1979" }],
  },
  trail: {
    glyph: "surface", sub: "오르막 → 평지 km",
    metaTitle: "트레일 환산 거리 · 산길은 평지 몇 km만큼 힘들까",
    metaDescription: "거리와 오르막 합(m)을 넣으면 평지로 환산한 거리(ITRA 노력 점수)와 평지 페이스로 걸릴 시간을 보여 줘요. 가입 없이 무료.",
    how: ["환산 km: 거리 + 오르막 m ÷ 100"],
    basis: [{ label: "ITRA 노력 점수(km-effort)", href: "https://itra.run/About/FAQ" }],
  },
};

export const copyOf = (slug: string): ToolCopy => TOOL_COPY[slug] ?? { glyph: "calc", sub: "" };
