// 장소 안내 칸(주소·개방 시간·쉬는 날·요금·주차·화장실·문의) — 값(info) · 안내 줄(facts) · 출처 글(meta)은 부르는 쪽이 넘긴다.
// 서버 쪽은 place-parts.tsx 의 PlaceInfoList(원본 전체), 찾기 화면의 고른 코스 칸은 시·도 몫만 받은 값(data/place-panel.ts, v2 6+7 2차).
import { noDot } from "@/lib/no-dot";
import { IconExternal, IconInfo } from "@/components/icons";
import { A } from "@/components/ui";
import type { PlaceFact, PlaceInfo, PlaceInfoMeta } from "@/data/place-info";
import type { Place } from "@/data/places";

/** 공식 안내가 없는 줄(주소 말고)은 둘 넘으면 맨 아래 한 줄로 모은다: "쉬는 날·주차·문의 · 공식 안내 없음"(12/9 점검: '없음' 줄이 두세 개씩).
 *  주소 줄은 시·군·구가 들어 있어 따로 둔다. 자료(placeFacts)는 그대로 — 화면에서만 모은다. */
function mergeEmpty(facts: readonly PlaceFact[]) {
  const bare = facts.filter((fact) => fact.empty && fact.key !== "address");
  if (bare.length < 2) return { rows: facts, none: null };
  return { rows: facts.filter((fact) => !bare.includes(fact)), none: bare.map((fact) => fact.label).join(", ") };
}

/** 긴 안내 원문(자료 값 그대로)을 화면에서만 읽기 좋게 나눈다: "[공원] … [물놀이터] …" 는 [ 앞에서, 전화번호 뒤에 바로 붙은 다음 곳 이름
 *  ("…2613빛가람전망대 …") 은 번호 뒤에서, "· ※ 안내" 는 ※ 앞에서 줄을 바꾼다. 44자가 넘는 긴 글은 " · " 에서도 바꾼다(474). 나눌 데가 없으면 한 덩이. */
export function factParts(value: string): string[] {
  return (value.length > 44 ? value.replace(/\s+·\s+/g, "\n") : value)
    .replace(/(\d{3,4}-\d{4})(?=[가-힣A-Za-z])/g, "$1\n")
    .replace(/\s+(?=\[)/g, "\n")
    .replace(/\s+·\s+(?=※)/g, "\n")
    .split("\n")
    .map((part) => part.trim())
    .filter(Boolean);
}

function FactValue({ value }: { value: string }) {
  const parts = factParts(value);
  if (parts.length < 2) return <>{noDot(value)}</>;
  return <>{parts.map((part, i) => <span key={i} className="pl-info-part">{noDot(part)}</span>)}</>;
}

/**
 * 장소 안내(주소·개방 시간·쉬는 날·요금·주차·화장실·문의, 모든 장소에 같은 차례). 공식 안내가 없는 줄이 둘 넘으면 맨 아래 한 줄로 모은다.
 * 출처는 한국관광공사 TourAPI(공공누리 제1유형) · 관리 기관 공식 안내 · 행정동 경계 · 공공 표준데이터.
 */
export function PlaceInfoView({ place, info: given, facts, meta }: { place: Pick<Place, "name">; info: PlaceInfo | null; facts: readonly PlaceFact[]; meta: PlaceInfoMeta }) {
  const info: PlaceInfo = given ?? { found: false, checked: meta.asOf };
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
            <dt>{meta.empty}</dt>
            <dd>{none}</dd>
          </div>
        )}
      </dl>
      {/* 칸마다 어디서 온 값인지(TourAPI · 관리 기관 공식 안내 · 행정동 경계 · 공공 표준데이터): 출처 표기 의무라 지우지 않고 ⓘ 하나로 접는다(v2 C 표). */}
      <details className="pl-info-src">
        <summary aria-label="안내 출처" title="안내 출처"><IconInfo size={16} /></summary>
        <p>
          {info.found
            ? <>안내 출처 <A href={meta.url}>{meta.text}</A>, {meta.license}{info.homepage && <>, <A href={info.homepage}>공식 누리집<IconExternal size={12} /></A></>}</>
            : officialUrl ? null : <>공식 안내 없음, 가기 전 현장 확인</>}
          {officialUrl && <>{info.found ? ", " : "안내 출처 "}<A href={officialUrl}>관리 기관 공식 안내<IconExternal size={12} /></A></>}
          {byArea && <>, 주소 일대: {meta.area}</>}
          {byNear && <>, 가까운 곳: {meta.facility}</>}
        </p>
      </details>
    </section>
  );
}
