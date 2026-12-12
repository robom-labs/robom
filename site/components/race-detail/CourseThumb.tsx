import { THUMB_H as H, THUMB_W as W, thumbPoints, type LatLng } from "@/lib/race-course";
import { pathD } from "@/lib/course-flow";

/** 종목 버튼 안 작은 코스 그림(종목 색). 선이 없으면 점선 원(장소만). 글자 없음. */
export function CourseThumb({ line }: { line: readonly LatLng[] | null }) {
  const pts = line ? thumbPoints(line) : [];
  return (
    <svg className="rcx-thumb" viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true" focusable="false">
      {pts.length > 1 ? (
        <>
          <path d={pathD(pts)} className="rcx-thumb-line" />
          <circle cx={pts[0][0]} cy={pts[0][1]} r="2.6" className="rcx-thumb-start" />
        </>
      ) : (
        <circle cx={W / 2} cy={H / 2} r="8" className="rcx-thumb-ring" />
      )}
    </svg>
  );
}
