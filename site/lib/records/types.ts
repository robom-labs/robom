// 기록 가져오기 · 달 보기 · 연속 주 · 개인 최고(MASTER_PLAN_V2 ⑥-5 · ⑨ 4)의 자료 모양.
// 파일은 브라우저 안에서만 읽고, 저장하는 것은 요약(ImportedRun)뿐이에요.

/** 파일 속 점 하나. 파일이 주지 않는 값은 null. */
export type TrackPoint = {
  /** 시각(ms, UTC) */
  t: number | null;
  lat: number | null;
  lon: number | null;
  /** 높이(m) */
  ele: number | null;
  /** 기기가 적어 둔 누적 거리(m). GPX 는 없어요 */
  dist: number | null;
  /** 심박(회/분) */
  hr: number | null;
  /** 케이던스(걸음/분, 두 발) */
  cad: number | null;
};

export type ImportSource = "gpx" | "tcx" | "fit";

/** 파일에서 읽은 것(점 + 파일이 말한 종목). */
export type ParsedTrack = {
  source: ImportSource;
  points: TrackPoint[];
  /** 파일이 말한 종목(소문자). 없으면 null */
  sport: string | null;
  /** 파일을 만든 기기·앱 이름. 없으면 null */
  creator: string | null;
};

/** 기록 요약: 저장하고 화면에 보이는 것. */
export type ImportedRun = {
  source: ImportSource;
  creator: string | null;
  /** 시작 시각(ISO, UTC) */
  startIso: string;
  /** 한국 날짜 yyyy-mm-dd */
  date: string;
  km: number;
  /** 움직인 시간(초) */
  sec: number;
  /** 처음부터 끝까지(초, 멈춘 시간 포함) */
  elapsedSec: number;
  /** 1km 평균 페이스(초) */
  paceSec: number;
  /** 1km 마다(마지막 칸은 남은 거리): 걸린 초 · 오르내림(m) */
  splits: { sec: number; elev: number }[];
  hrAvg: number | null;
  hrMax: number | null;
  cadence: number | null;
  elevGainM: number | null;
  /** 지도에 그릴 선([위도, 경도], 많아야 200점). 위치가 없는 파일은 빈 배열 */
  line: [number, number][];
};

/** 달 보기 · 연속 주 · 개인 최고가 읽는 가장 작은 기록 모양. */
export type RunLite = { id: string; date: string; km: number; sec: number };

/** 차례대로 진행(⑱-16)으로 한 운동 한 번: 블록마다 요약(달리기 거리 · 시간, 근력 세트, 준비/마무리 시간). */
export type WorkoutLite = {
  id: string;
  /** 오늘 할 것 한 줄(today-<날짜>)로 시작한 운동이면 그 줄 id. */
  lineId?: string;
  title: string;
  blocks: { kind: "warmup" | "run" | "walk" | "drill" | "strength" | "cooldown" | "rest"; title: string; sec: number; m?: number; estimated?: boolean; sets?: number }[];
};
