// 환불 안내(2판): 결제 후 7일 안 전액 환불, 요청 받은 날부터 3영업일 안 처리. 지금은 결제 없음(프리미엄 사전 체험 이벤트).
// "결제 후 48시간 안 구글 플레이에서 바로" 줄은 뺐다 — Google 공식 안내에서 확인되지 않은 약속(OPS I9). 약관 제25조와 같은 숫자.
// ㉒(REVISION §65-3 나): open 단계(PREMIUM_VISIBLE 거짓)에는 이 화면 대신 넘기는 화면(→ /help/) + noindex. 아래 옛 화면은 지우지 않고 그대로 둔다.
import { BreadcrumbLd } from "@/components/seo/JsonLd";
import type { Metadata } from "next";
import { IconInfo, IconMail } from "@/components/icons";
import { LaunchRedirectScreen } from "@/components/launch/LaunchRedirect";
import { AppShell } from "@/components/shell";
import { A, Button } from "@/components/ui";
import { LEGAL_EFFECTIVE, LEGAL_NUMBERS } from "@/data/legal";
import { launchRedirectMeta } from "@/lib/launch";
import { pageMeta } from "@/lib/seo";
import { PREMIUM_NAME, PREMIUM_VISIBLE, REFUND_PROMISE, SUPPORT_EMAIL, mailto } from "@/lib/site";
import "./refund.css";

export const metadata: Metadata = !PREMIUM_VISIBLE ? launchRedirectMeta("/refund/") : pageMeta({
  title: "환불 안내",
  description: `로봄 프리미엄 환불 안내 · 결제 후 7일 안 전액 환불 · 월·연·평생 같음 · 요청 뒤 ${LEGAL_NUMBERS.refundBusinessDays}영업일 안 처리 · 메일 또는 Google Play · 7일 뒤 해지.`,
  path: "/refund/",
});

export default function RefundPage() {
  if (!PREMIUM_VISIBLE) return <LaunchRedirectScreen kind="refund" />;
  return (
    <AppShell>
      <article className="doc">
        <h1>환불 안내</h1>
        <p className="doc-lead">{PREMIUM_NAME} · {REFUND_PROMISE} · 월·연·평생 같음</p>
        <p className="doc-date">{`시행일 ${LEGAL_EFFECTIVE}`}</p>
        <div className="doc-note" role="note">
          <IconInfo size={20} />
          <p><b>지금 결제 없음</b> · 프리미엄 사전 체험 이벤트(무료 · 결제 정보 안 받음) · 아래는 유료 오픈 뒤 기준 · 결제는 앱 안 Google Play만</p>
        </div>

        <section aria-labelledby="rf-rule">
          <h2 id="rf-rule">환불 기준</h2>
          <ol className="rf-time">
            <li data-s="1"><b>결제 후 7일 안</b><span>요청하면 전액 환불 · 이미 써도 같음</span></li>
            <li data-s="3"><b>7일 뒤</b><span>환불 없이 다음 결제만 멈춤</span></li>
          </ol>
          <ul className="dots">
            <li>7일 세는 법: 결제한 다음 날부터 · 예) 3월 2일 결제 → 3월 9일까지</li>
            <li>{`처리: 요청 받은 날부터 ${LEGAL_NUMBERS.refundBusinessDays}영업일 안 · 결제한 수단으로`}</li>
            <li>환불되면 프리미엄 꺼짐 · 기록·레벨·배지는 그대로</li>
            <li>평생 환불은 창립 러너 번호 반납</li>
            <li>안내와 다르게 제공됐으면 7일 뒤에도 법에 따라 환불</li>
          </ul>
        </section>

        <section aria-labelledby="rf-how">
          <h2 id="rf-how">환불받는 순서</h2>
          <ol className="steps">
            <li><b>메일 접수</b> — <a href={mailto("환불 요청")}>{SUPPORT_EMAIL}</a> · 제목 “환불 요청” · Google Play 주문 번호(GPA.로 시작)</li>
            <li><b>또는 Google Play</b> — 주문 내역에서 환불 요청 · Google이 거절해도 7일 안이면 로봄이 환불</li>
            <li><b>처리</b>{` — 요청 받은 날부터 ${LEGAL_NUMBERS.refundBusinessDays}영업일 안 · 결제한 수단으로`}</li>
            <li><b>끝</b> — 프리미엄 꺼짐 · 메일로 알림</li>
          </ol>
        </section>

        <section aria-labelledby="rf-after">
          <h2 id="rf-after">7일 뒤 · 해지</h2>
          <ul className="dots">
            <li>환불 없음 · 해지하면 다음 결제만 멈춤</li>
            <li>낸 기간 끝까지 프리미엄 그대로</li>
            <li>해지: Google Play › 결제 및 정기 결제 › 정기 결제 › 로봄</li>
            <li>평생은 자동 결제 없음</li>
            <li>탈퇴해도 정기 결제는 따로 해지</li>
            <li>만 19세 미만: 법정대리인 동의 없는 결제는 본인·법정대리인이 취소 가능</li>
          </ul>
        </section>

        <section aria-labelledby="rf-seller">
          <h2 id="rf-seller">판매자 정보</h2>
          <ul className="dots">
            <li>{`로봄 · ${SUPPORT_EMAIL}`}</li>
            <li>사업자등록번호·주소·통신판매업 신고번호: 사업자등록 뒤 유료 판매 전 기재</li>
          </ul>
        </section>

        <div className="doc-actions">
          <Button variant="primary" href={mailto("환불 요청")} external={false}><IconMail size={18} />메일로 환불 요청</Button>
          <Button href="/premium/">프리미엄 보기</Button>
          <Button href="/help/">고객센터</Button>
        </div>
        <p className="rf-foot">함께 보기: <A href="/terms/">이용약관</A> · <A href="/privacy/">개인정보 처리방침</A></p>
      </article>
      <BreadcrumbLd items={[{ name: "환불 안내", path: "/refund/" }]} />
    </AppShell>
  );
}
