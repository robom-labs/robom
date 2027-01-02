"use client";
// 러닝 코스 화면의 거리 글을 설정 › 표시의 거리 단위(km·마일)대로(useUnits, 12/9 급한 것 5). 서버 렌더는 km, 마일을 고른 사람은 화면이 뜬 뒤 마일로 바뀐다.
// 1km 아래 트랙 한 바퀴(400m)는 단위와 상관없이 m.
import { useUnits } from "@/lib/prefs/display";
import type { PlaceKind } from "@/data/places";
import { courseLine, lengthLine, type CourseLen } from "./card-types";

/** "4.2km · 한 바퀴" / "2.6mi · 편도" */
export function CourseLenText({ len }: { len: { km: number; loop: boolean; open?: boolean } }) {
  const { prefs } = useUnits();
  return <>{courseLine(len, prefs.unit)}</>;
}

/** 카드 코스 줄: "코스 2.3km · 왕복 4.6km" */
export function LengthLine({ len, kind }: { len: CourseLen; kind: PlaceKind }) {
  const { prefs } = useUnits();
  return <>{lengthLine(len, kind, prefs.unit)}</>;
}

/** 곧은 거리: "12km" · "7.5mi"(10 아래는 소수 한 자리). */
export function Km({ km }: { km: number }) {
  const units = useUnits();
  const part = units.km(km);
  return <><b className="num">{part.value}</b>{part.unit}</>;
}

/** "여기서 약 12km"·"약 7.5mi" 같은 곧은 거리 글(1km 안이면 "1km 안"). lib/race-collections kmLabel 과 같은 모양, 단위만 설정대로. */
export function KmAbout({ km }: { km: number }) {
  const units = useUnits();
  if (km < 1) return <>1km 안</>;
  return <>약 {units.kmText(km)}</>;
}
