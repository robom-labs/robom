// 로그인 공급자에서 돌아오는 곳. 코드를 세션으로 바꾼 다음에 주소를 지우고(R5 §1-5), 가입 단계 또는 오늘로 보낸다.
// 로그인 값이 없는 빌드에서는 지금처럼 민감 값을 보이지 않고 손님 사용으로 돌려보낸다.
import type { Metadata } from "next";
import { CallbackView } from "@/components/auth/CallbackView";
import "@/components/auth/auth.css";
import { A } from "@/components/ui";
import { PageShell } from "../../components";

export const metadata: Metadata = {
  title: { absolute: "로봄 계정 연결" },
  robots: { index: false, follow: false },
};

export default function AuthCallbackPage() {
  return (
    <PageShell current="about">
      <CallbackView>
        <section className="legal-page auth-callback-page">
          <p className="eyebrow"><span aria-hidden="true" /> GUEST FIRST</p>
          <h1>계정 없이도<br />계속 사용할 수 있어요.</h1>
          <p className="info-lead">로그인 준비 중이거나 연결 요청이 끝나지 않았어요. 이 화면은 인증 코드·토큰·이메일을 표시하거나 저장하지 않아요.</p>
          <div className="policy-actions">
            <A className="button primary" href="/">로봄 첫 화면으로 돌아가기</A>
            <A className="button secondary" href="/support/">계정 연결 도움 받기</A>
          </div>
        </section>
      </CallbackView>
    </PageShell>
  );
}
