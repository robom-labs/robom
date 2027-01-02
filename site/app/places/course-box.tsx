// 코스 칸(모든 장소에 같은 모양) — 서버 쪽(코스 상세)과 찾기 화면의 고른 코스 칸(PlacePanel, 늦게 받음)이 같이 쓴다.
// 코스 칸 값(card)은 부르는 쪽이 만든다 — 이 파일은 코스 선 · 안내 자료 묶음을 부르지 않는다(v2 6+7 1차 · 2차).
import { courseSourceText, type CourseBoxCard } from "@/data/course-credits";
import { CourseLenText } from "./units";

/**
 * 코스 칸(모든 장소에 같은 모양): 지도 선과 같은 색 표시 + "코스 4.2km · 한 바퀴"(편도 구간이면 "편도"), 그 아래 달리는 법 · 선 출처,
 * 넓은 화면은 "코스 전체 보기"·"크게 보기". 실내 트랙은 선 대신 "실내 트랙 · 한 바퀴 400m"와 건물 위치(같은 자리, 같은 단추).
 */
export function CourseBox({ card, onFitCourse, onBig }: { card: CourseBoxCard | null; onFitCourse?: () => void; onBig?: () => void }) {
  if (!card) return null;
  const line = card.kind === "line" ? card.course : null;
  return (
    <section className="pl-coursebox" aria-label="코스" data-kind={card.kind}>
      {line
        ? <p className="pl-course" data-loop={line.loop || undefined}><i aria-hidden="true" />코스 <CourseLenText len={{ km: line.km, loop: line.loop, open: line.open }} /></p>
        : <p className="pl-course" data-indoor=""><i aria-hidden="true" />{card.kind === "indoor" && card.text}</p>}
      <p className="pl-course-src">{line ? courseSourceText(line) : card.kind === "indoor" && card.note}</p>
      {onFitCourse && onBig && (
        <div className="pl-course-actions">
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm pl-course-fit" onClick={onFitCourse}>{line ? "코스 전체 보기" : "건물 위치 보기"}</button>
          <button type="button" className="ui-btn ui-btn--secondary ui-btn--sm pl-course-big" aria-haspopup="dialog" onClick={onBig}>크게 보기</button>
        </div>
      )}
    </section>
  );
}
