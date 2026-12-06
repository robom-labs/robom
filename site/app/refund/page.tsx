// 환불 안내: 결제 후 7일 안 전액 환불 기준과 순서. 최종 문구는 검토 중이라고 분명히 적는다.
import type { Metadata } from "next";
import { IconInfo, IconMail } from "@/components/icons";
import { PublicLayout } from "@/components/shell";
import { A, Button } from "@/components/ui";
import { pageMeta } from "@/lib/seo";
import { PREMIUM_NAME, REFUND_PROMISE, SUPPORT_EMAIL, mailto } from "@/lib/site";
import "./refund.css";

export const metadata: Metadata = pageMeta({
  title: "환불 안내",
  description: "로봄 프리미엄 환불 안내 · 결제 후 7일 안 전액 환불 · 월·연·평생 같음 · 구글 플레이 48시간 · 메일 접수 · 7일 뒤 해지.",
  path: "/refund/",
});

export default function RefundPage() {
  return (
    <PublicLayout>
      <article className="doc">
        <h1>환불 안내</h1>
        <p className="doc-lead">{PREMIUM_NAME} · {REFUND_PROMISE} · 월·연·평생 같음</p>
        <p className="doc-date">2026년 12월 6일 기준</p>
        <div className="doc-note" role="note">
          <IconInfo size={20} />
          <p><b>최종 문구 검토 중</b> · 새 로봄 앱 출시 전 확정 · 지금 웹 결제 없음</p>
        </div>

        <section aria-labelledby="rf-rule">
          <h2 id="rf-rule">환불 기준</h2>
          <ol className="rf-time">
            <li data-s="1"><b>결제 후 48시간 안</b><span>구글 플레이에서 바로 전액 환불</span></li>
            <li data-s="2"><b>결제 후 7일 안</b><span>메일로 접수하면 전액 환불</span></li>
            <li data-s="3"><b>7일 뒤</b><span>환불 없이 다음 결제만 멈춤</span></li>
          </ol>
          <ul className="dots">
            <li>프리미엄 월 · 연 · 평생 같은 기준</li>
            <li>평생 환불은 창립 러너 번호 반납</li>
            <li>환불되면 프리미엄 꺼짐</li>
            <li>기록·레벨·배지는 그대로</li>
          </ul>
        </section>

        <section aria-labelledby="rf-how">
          <h2 id="rf-how">환불받는 순서</h2>
          <ol className="steps">
            <li><b>결제 후 48시간 안</b> — 구글 플레이 주문 내역에서 바로 환불</li>
            <li><b>그 뒤 7일까지 · 접수</b> — <a href={mailto("환불 요청")}>{SUPPORT_EMAIL}</a> 에 구글 플레이 주문 번호</li>
            <li><b>확인</b> — 평일 2일 안 메일 답변</li>
            <li><b>환불 완료</b> — 결제한 수단으로 환불 · 프리미엄 꺼짐</li>
          </ol>
        </section>

        <section aria-labelledby="rf-after">
          <h2 id="rf-after">7일 뒤</h2>
          <ul className="dots">
            <li>환불 없음 · 해지하면 다음 결제만 멈춤</li>
            <li>낸 기간 끝까지 프리미엄 그대로</li>
            <li>해지: 구글 플레이 › 정기 결제</li>
            <li>평생은 자동 결제 없음</li>
          </ul>
        </section>

        <div className="doc-actions">
          <Button variant="primary" href={mailto("환불 요청")} external={false}><IconMail size={18} />메일로 환불 요청</Button>
          <Button href="/premium/">프리미엄 보기</Button>
          <Button href="/help/">고객센터</Button>
        </div>
        <p className="rf-foot">함께 보기: <A href="/terms/">이용약관</A> · <A href="/privacy/">개인정보 처리방침</A></p>
      </article>
    </PublicLayout>
  );
}
