// 워치·건강 자료 분석(MASTER_PLAN §17)의 자료 모양. 미리 보기(data/insights-preview.ts)와
// 로그인한 사람의 진짜 자료(s4-live 의 자료 층)가 같은 모양을 채운다. 화면은 이 모양만 읽는다.

/** 자료를 준 곳. robom = 로봄 앱(휴대폰)만으로 달린 기록. */
export type DeviceKind = "galaxy" | "garmin" | "apple" | "robom";

export type RunKind = "easy" | "tempo" | "long" | "recovery" | "interval" | "test" | "race";

/** 기록 하나의 기기 숫자. 기기가 주지 않는 값은 null. */
export type RunMetrics = {
  /** 기록 id(data/log 의 기록과 같은 id, 없으면 날짜로 만든 id) */
  id: string;
  /** yyyy-mm-dd */
  date: string;
  kind: RunKind;
  km: number;
  /** 움직인 시간(초) */
  sec: number;
  device: DeviceKind;
  shoe: string | null;
  hrAvg: number | null;
  hrMax: number | null;
  /** 걸음/분 */
  cadence: number | null;
  /** 케이던스를 잰 곳: robom = 로봄 타이머(휴대폰 걸음 센서), 기기 이름 = 그 기기. 화면에 출처로 보인다(MASTER_PLAN §17-8). */
  cadenceSource: DeviceKind | null;
  /** 보폭(m) */
  strideM: number | null;
  /** 지면 접촉 시간(ms) */
  gctMs: number | null;
  /** 수직 진폭(cm) */
  vertOscCm: number | null;
  /** 수직 비율(%) = 수직 진폭 ÷ 보폭. 기기가 안 주면 계산한다. */
  vertRatio: number | null;
  /** 왼발 지면 접촉 비율(%), 50 = 고름 */
  balanceL: number | null;
  /** 러닝 파워 평균(W) */
  powerW: number | null;
  /** 오르막(m) */
  elevGainM: number | null;
  /** 달린 시각의 기온·이슬점(°C) */
  tempC: number | null;
  dewC: number | null;
  /** 기기가 주는 훈련 효과(유산소·무산소, 0~5) */
  effect: { aerobic: number; anaerobic: number } | null;
  /** 1km 마다(마지막 칸은 남은 거리): 걸린 초·오르내림(m). 구간 기록 찾기와 오르막 보정에 쓴다. */
  splits: readonly { sec: number; elev: number }[] | null;
};

/** 하루 몸 상태(기기가 밤사이·하루 동안 잰 값). */
export type DailyHealth = {
  date: string;
  /** 안정 시 심박(가민·애플). 갤럭시는 헬스 커넥트로 안 와서 null */
  restingHr: number | null;
  /** 잠잘 때 심박: 수면 시간 안 심박의 가장 낮은 30분 평균(갤럭시는 이것으로 준비도, R7 F7) */
  sleepHrLow: number | null;
  /** 밤사이 심박 변이(ms). 방식이 다르면 기준선을 섞지 않는다(R7 §0-5) */
  hrvMs: number | null;
  hrvMethod: "rmssd" | "sdnn" | "garmin_night" | null;
  /** 잔 시간(분) */
  sleepMin: number | null;
  /** 기기 추정 VO2max(ml/kg/분) */
  vo2max: number | null;
  spo2: number | null;
  respRate: number | null;
  weightKg: number | null;
};

export type RunnerProfile = {
  nickname: string;
  /** 출생연도(나이 공식 최대 심박용) */
  birthYear: number;
  sex: "f" | "m" | null;
  /** 정해 둔 최대 심박(없으면 나이 공식) */
  hrMax: number | null;
};

/** 내 대회 목표 */
export type GoalRace = {
  raceId: string;
  name: string;
  /** 종목 이름("하프") */
  label: string;
  meters: number;
  /** yyyy-mm-dd */
  date: string;
  goalSec: number;
};

export type DeviceLink = {
  kind: Exclude<DeviceKind, "robom">;
  /** connected = 연결됨, waiting = 승인·앱 대기, off = 안 함 */
  state: "connected" | "backfilling" | "off";
  /** 마지막 가져온 시각(ISO) */
  lastSync: string | null;
  /** 기기 이름(가민은 "Garmin Forerunner 265"처럼 화면에 꼭 보인다) */
  model: string | null;
};

/** 화면이 읽는 자료 한 묶음. 미리 보기와 진짜 자료가 같은 모양. */
export type InsightsSource = {
  /** preview = 예시 러너, live = 로그인한 사람 */
  mode: "preview" | "live";
  /** 이 자료 속 오늘(yyyy-mm-dd) */
  today: string;
  profile: RunnerProfile;
  /** 오래된 것 → 새것 */
  runs: readonly RunMetrics[];
  /** 오래된 것 → 새것, 하루 한 칸 */
  days: readonly DailyHealth[];
  /** 지난 대회·기록 측정(가장 빠른 기록) */
  results: readonly { date: string; label: string; meters: number; sec: number }[];
  goal: GoalRace | null;
  devices: readonly DeviceLink[];
  /** 신발: 앱 쓰기 전 이미 달린 거리와 바꿀 거리(km) */
  shoes: readonly { id: string; name: string; startKm: number; retireKm: number }[];
};
