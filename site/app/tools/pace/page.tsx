// 러닝 도구 · 페이스 계산기(/tools/pace/, 대개편 11b). 계산기(값 기억·공유·마일) + 아래 페이스별 완주 기록 표(서버에서 그림 — 계산한 값, 지어낸 기록 없음).
import { PaceTool } from "@/components/tools/PaceTool";
import { ToolPage, toolMeta } from "@/components/tools/ToolPage";
import { ChipRows } from "@/components/seo/ChipRows";
import { GOAL_LINKS, PACE_LINKS } from "@/lib/search-links";
import { RACE_DISTANCES, clockText } from "@/lib/tools/formulas";

export const metadata = toolMeta("pace");

/** 1km 4:00 ~ 8:00, 30초 간격. 완주 기록 = 페이스 × 거리(오르막·급수 보정 없음). */
const PACES = Array.from({ length: 9 }, (_, index) => 240 + index * 30);

export default function Page() {
  return (
    <ToolPage id="pace" after={<>
      <section className="tl-sec" aria-labelledby="tl-table-t">
        <h2 className="tl-sec-t" id="tl-table-t">페이스별 완주 기록</h2>
        <p className="tl-sec-lead">1km를 이 페이스로 끝까지 달렸을 때의 기록이에요. 대회 날에는 출발 줄, 급수대에서 조금 더 걸려요.</p>
        <div className="tl-table-wrap tl-table-card" tabIndex={0} role="group" aria-label="페이스별 완주 기록 표">
          <table className="tl-table tl-table--wide">
            <caption className="sr-only">1km 페이스별 5K, 10K, 하프, 풀코스 완주 기록</caption>
            <thead><tr><th scope="col">1km 페이스</th>{RACE_DISTANCES.map((item) => <th key={item.key} scope="col" data-num="">{item.label}</th>)}</tr></thead>
            <tbody>
              {PACES.map((pace) => (
                <tr key={pace}>
                  <th scope="row"><span className="tl-num">{clockText(pace)}</span></th>
                  {RACE_DISTANCES.map((item) => <td key={item.key} data-num=""><span className="tl-num">{clockText(pace * item.km)}</span></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <ChipRows rows={[{ name: "페이스", links: PACE_LINKS }, { name: "목표", links: GOAL_LINKS }]} />
    </>}>
      <PaceTool />
    </ToolPage>
  );
}
