// 옛 주소 /train/ → 진짜 주소로 넘김(v2 틀 1차). 정적 배포라 서버 넘김 대신 맨 먼저 도는 한 줄:
//   /train/#strength → /train/strength/(근력, ㉑ 키트) · /train/#gym → /train/gym/(헬스) · /train/#diet → /train/diet/ ·
//   /train/#<훈련> → /train/run/#<훈련> · /train/ → /train/run/
//   물음 줄(?run=<줄 id> 차례대로 진행 등)은 그대로 들고 간다.
// 자바스크립트가 꺼져 있으면 noscript 새로 고침과 링크 하나. 검색엔진에는 /train/run/ 이 대표(canonical).
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({ title: "훈련", description: "로봄 훈련: 러닝 · 근력 · 식단", path: "/train/run/", index: false });

const MOVE = `try{var h=decodeURIComponent(location.hash.slice(1)),q=location.search;location.replace(h==="strength"?"/train/strength/"+q:h==="gym"?"/train/gym/"+q:h==="diet"?"/train/diet/"+q:"/train/run/"+q+(h?"#"+encodeURIComponent(h):""))}catch(e){location.replace("/train/run/"+location.search)}`;

export default function TrainMovedPage() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: MOVE }} />
      <noscript dangerouslySetInnerHTML={{ __html: '<meta http-equiv="refresh" content="0;url=/train/run/">' }} />
      <main id="main"><a href="/train/run/">훈련</a></main>
    </>
  );
}
