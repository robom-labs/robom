// ㉒(REVISION §65-3 나): open 단계의 /premium/ · /refund/ 화면. 그리자마자 넘긴다(lib/launch.ts — 손님 "/" · 회원 "/today/" · 환불은 "/help/").
// 넘기기 전 화면(스크립트가 꺼진 브라우저용)은 로봄 러너(세 사람 묶음 그대로) + [오늘로 가기] 하나. 글 · 틀(메뉴 · 바닥글) 없음.
import { RobomMascot } from "@/components/brand/RobomLogo";
import { A, buttonClass } from "@/components/ui";
import { SITE_NAME } from "@/lib/site";
import { launchRedirectScript, type LaunchRedirect } from "@/lib/launch";
import "./launch.css";

export function LaunchRedirectScreen({ kind }: { kind: LaunchRedirect }) {
  return (
    <main id="main" className="lr" data-launch-redirect={kind}>
      <script dangerouslySetInnerHTML={{ __html: launchRedirectScript(kind) }} />
      <h1 className="lr-mark"><RobomMascot height={120} alt={SITE_NAME} /></h1>
      <A className={buttonClass({ variant: "primary", size: "lg" })} href="/today/">오늘로 가기</A>
    </main>
  );
}
