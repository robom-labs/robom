// 코스 칸 · 장소 안내 — 서버 쪽(코스 상세)에서 그리면 화면 스크립트 없이 HTML 로만 나간다(대개편 6+7 1단계: 코스 선·안내 자료를 쪽 스크립트에 싣지 않기).
// 찾기 화면의 고른 코스 칸(PlacePanel, 늦게 받음)도 같은 부품을 쓴다. 단추(onFitCourse·onBig)는 그 칸에서만 넘긴다.
// 코스 칸 값(card)은 부르는 쪽이 만든다 — 이 파일은 코스 선 자료 묶음(places-courses)을 부르지 않는다(v2 6+7 1차).
// 안내 값(info)·출처(credits)도 부르는 쪽이 넘긴다 — 서버는 data/place-info-data.ts, 찾기 화면은 그 시·도 조각(data/place-panel.ts).
import { IconExternal, IconInfo } from "@/components/icons";
import { A } from "@/components/ui";
import { PLACE_FACT_EMPTY, placeFactsOf, type PlaceFact, type PlaceInfo, type PlaceInfoCredits } from "@/data/place-info";
import type { Place } from "@/data/places";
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
        ? <p className="pl-course" data-loop={line.loop || undefined}><i aria-hidden="true" />코스 <CourseLenText len={{ km: line.km, loop: line.loop }} /></p>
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

/** 공식 안내가 없는 줄(주소 말고)은 둘 넘으면 맨 아래 한 줄로 모은다: "쉬는 날·주차·문의 · 공식 안내 없음"(12/9 점검: '없음' 줄이 두세 개씩).
 *  주소 줄은 시·군·구가 들어 있어 따로 둔다. 자료(placeFacts)는 그대로 — 화면에서만 모은다. */
function mergeEmpty(facts: readonly PlaceFact[]) {
  const bare = facts.filter((fact) => fact.empty && fact.key !== "address");
  if (bare.length < 2) return { rows: facts, none: null };
  return { rows: facts.filter((fact) => !bare.includes(fact)), none: bare.map((fact) => fact.label).join("·") };
}

/** 긴 안내 원문(자료 값 그대로)을 화면에서만 읽기 좋게 나눈다: "[공원] … [물놀이터] …" 는 [ 앞에서, 전화번호 뒤에 바로 붙은 다음 곳 이름
 *  ("…2613빛가람전망대 …") 은 번호 뒤에서, "· ※ 안내" 는 ※ 앞에서 줄을 바꾼다. 나눌 데가 없으면 한 덩이. */
export function factParts(value: string): string[] {
  return value
    .replace(/(\d{3,4}-\d{4})(?=[가-힣A-Za-z])/g, "$1\n")
    .replace(/\s+(?=\[)/g, "\n")
    .replace(/\s+·\s+(?=※)/g, "\n")
    .split("\n")
    .map((part) => part.trim())
    .filter(Boolean);
}

function FactValue({ value }: { value: string }) {
  const parts = factParts(value);
  if (parts.length < 2) return <>{value}</>;
  return <>{parts.map((part, i) => <span key={i} className="pl-info-part">{part}</span>)}</>;
}

/**
 * 장소 안내(주소·개방 시간·쉬는 날·요금·주차·화장실·문의, 모든 장소에 같은 차례). 공식 안내가 없는 줄이 둘 넘으면 맨 아래 한 줄로 모은다.
 * 출처는 한국관광공사 TourAPI(공공누리 제1유형) · 관리 기관 공식 안내 · 행정동 경계 · 공공 표준데이터.
 */
export function PlaceInfoList({ place, info, credits }: { place: Pick<Place, "id" | "name" | "sido" | "city" | "fee" | "hours">; info: PlaceInfo; credits: PlaceInfoCredits }) {
  const facts = placeFactsOf(place, info, credits.facility);
  const { rows, none } = mergeEmpty(facts);
  const officialUrl = Object.values(info.official ?? {})[0];
  const byArea = facts.some((fact) => fact.basis === "area");
  const byNear = facts.some((fact) => fact.basis === "near");
  return (
    <section className="pl-info" aria-label={`${place.name} 안내`}>
      <dl>
        {rows.map((fact) => (
          <div key={fact.key} data-key={fact.key} data-empty={fact.empty || undefined} data-basis={fact.basis}>
            <dt>{fact.label}</dt>
            <dd title={fact.value}><FactValue value={fact.value} /></dd>
          </div>
        ))}
        {none && (
          <div data-key="none" data-empty>
            <dt>{PLACE_FACT_EMPTY}</dt>
            <dd>{none}</dd>
          </div>
        )}
      </dl>
      {/* 칸마다 어디서 온 값인지(TourAPI · 관리 기관 공식 안내 · 행정동 경계 · 공공 표준데이터): 출처 표기 의무라 지우지 않고 ⓘ 하나로 접는다(v2 C 표). */}
      <details className="pl-info-src">
        <summary aria-label="안내 출처" title="안내 출처"><IconInfo size={16} /></summary>
        <p>
          {info.found
            ? <>안내 출처 <A href={credits.info.url}>{credits.info.text}</A> · {credits.info.license}{info.homepage && <> · <A href={info.homepage}>공식 누리집<IconExternal size={12} /></A></>}</>
            : officialUrl ? null : <>공식 안내 없음 · 가기 전 현장 확인</>}
          {officialUrl && <>{info.found ? " · " : "안내 출처 "}<A href={officialUrl}>관리 기관 공식 안내<IconExternal size={12} /></A></>}
          {byArea && <> · 주소 일대: {credits.area}</>}
          {byNear && <> · 가까운 곳: {credits.facility}</>}
        </p>
      </details>
    </section>
  );
}
