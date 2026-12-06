// 기기마다 "가져오는 항목"(R7 §1 표, MASTER_PLAN §17-1·§17-8). yes = 있음, calc = 로봄이 계산, no = 이 기기는 안 줌.
// 갤럭시는 출시 때 헬스 커넥트 범위만(삼성 데이터 SDK 는 파트너 승인 뒤): 케이던스·HRV·안정 시 심박·러닝 다이내믹스·달린 길 없음.
import type { DeviceKind } from "./types";

export type Availability = "yes" | "calc" | "no";
export type MetricItem = { key: string; label: string; group: "기본" | "심폐" | "달리기 자세" | "훈련" | "회복" | "몸" };

export const METRIC_ITEMS: readonly MetricItem[] = [
  { key: "distance", label: "거리 · 페이스", group: "기본" },
  { key: "hr", label: "심박", group: "기본" },
  { key: "cadence", label: "케이던스", group: "기본" },
  { key: "route", label: "달린 길", group: "기본" },
  { key: "elev", label: "고도", group: "기본" },
  { key: "kcal", label: "칼로리", group: "기본" },
  { key: "vo2max", label: "VO2max", group: "심폐" },
  { key: "rhr", label: "안정 시 심박", group: "심폐" },
  { key: "hrv", label: "심박 변이(HRV)", group: "심폐" },
  { key: "spo2", label: "산소포화도", group: "심폐" },
  { key: "resp", label: "호흡수", group: "심폐" },
  { key: "gct", label: "지면 접촉 시간", group: "달리기 자세" },
  { key: "vo", label: "수직 진폭 · 비율", group: "달리기 자세" },
  { key: "balance", label: "좌우 균형", group: "달리기 자세" },
  { key: "stride", label: "보폭", group: "달리기 자세" },
  { key: "power", label: "러닝 파워", group: "달리기 자세" },
  { key: "zones", label: "심박 구간", group: "훈련" },
  { key: "effect", label: "훈련 효과", group: "훈련" },
  { key: "sleep", label: "수면 · 단계", group: "회복" },
  { key: "stress", label: "스트레스 · 바디 배터리", group: "회복" },
  { key: "weight", label: "체중 · 체지방", group: "몸" },
];

type Row = Record<string, Availability>;
const GALAXY: Row = { distance: "yes", hr: "yes", cadence: "no", route: "no", elev: "no", kcal: "yes", vo2max: "yes", rhr: "no", hrv: "no", spo2: "yes", resp: "no", gct: "no", vo: "no", balance: "no", stride: "no", power: "no", zones: "calc", effect: "no", sleep: "yes", stress: "no", weight: "yes" };
const GARMIN: Row = { distance: "yes", hr: "yes", cadence: "yes", route: "yes", elev: "yes", kcal: "yes", vo2max: "yes", rhr: "yes", hrv: "yes", spo2: "yes", resp: "yes", gct: "yes", vo: "yes", balance: "yes", stride: "yes", power: "yes", zones: "calc", effect: "yes", sleep: "yes", stress: "yes", weight: "yes" };
const APPLE: Row = { distance: "yes", hr: "yes", cadence: "calc", route: "yes", elev: "yes", kcal: "yes", vo2max: "yes", rhr: "yes", hrv: "yes", spo2: "yes", resp: "yes", gct: "yes", vo: "yes", balance: "no", stride: "yes", power: "yes", zones: "calc", effect: "no", sleep: "yes", stress: "no", weight: "yes" };
/** 로봄 앱(휴대폰)만으로 달릴 때 */
const ROBOM: Row = { distance: "yes", hr: "no", cadence: "yes", route: "yes", elev: "yes", kcal: "calc", vo2max: "no", rhr: "no", hrv: "no", spo2: "no", resp: "no", gct: "no", vo: "no", balance: "no", stride: "calc", power: "no", zones: "no", effect: "no", sleep: "no", stress: "no", weight: "no" };

export const DEVICE_ITEMS: Record<DeviceKind, Row> = { galaxy: GALAXY, garmin: GARMIN, apple: APPLE, robom: ROBOM };

export const DEVICE_NAMES: Record<DeviceKind, string> = { galaxy: "갤럭시 워치 · 삼성 헬스", garmin: "가민", apple: "애플워치", robom: "로봄 앱" };
/** 자료 출처 짧은 이름(기록 카드용). 가민은 "Garmin 기기명"을 꼭 보인다(R2 §0-5). */
export const SOURCE_NAMES: Record<DeviceKind, string> = { galaxy: "갤럭시 워치", garmin: "Garmin", apple: "애플워치", robom: "로봄 휴대폰" };

export const availability = (device: DeviceKind, key: string): Availability => DEVICE_ITEMS[device][key] ?? "no";
export const NOT_GIVEN = "이 기기는 안 줌";
