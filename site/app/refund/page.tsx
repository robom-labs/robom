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
  description: "로봄 프리미엄은 결제 후 7일 안이면 월·연·평생 모두 전액 환불해요. 구글 플레이 48시간, 메일 접수, 7일 뒤 해지 기준을 안내해요.",
  path: "/refund/",
});

export default function RefundPage() {
  return (
    <PublicLayout>
      <article className="doc">
        <h1>환불 안내</h1>
        <p className="doc-lead">{PREMIUM_NAME}은 {REFUND_PROMISE}해요. 월·연·평생 모두 같아요.</p>
        <p className="doc-date">2026년 12월 6일 기준</p>
        <div className="doc-note" role="note">
          <IconInfo size={20} />
          <p><b>최종 문구는 검토 중이에요.</b> 새 로봄 앱이 나오기 전에 확정해서 이곳에 올려요. 지금 웹에서는 결제하지 않아요.</p>
        </div>

        <section aria-labelledby="rf-rule">
          <h2 id="rf-rule">환불 기준</h2>
          <ol className="rf-time">
            <li data-s="1"><b>결제 후 48시간 안</b><span>구글 플레이에서 바로 전액 환불</span></li>
            <li data-s="2"><b>결제 후 7일 안</b><span>메일로 접수하면 전액 환불</span></li>
            <li data-s="3"><b>7일 뒤</b><span>환불 없이 다음 결제만 멈춤</span></li>
          </ol>
          <ul className="dots">
            <li>프리미엄 월, 프리미엄 연, 프리미엄 평생 모두 같은 기준이에요.</li>
            <li>프리미엄 평생을 환불하면 창립 러너 번호를 반납해요.</li>
            <li>환불되면 프리미엄은 꺼지고, 기록·레벨·배지는 그대로 남아요.</li>
          </ul>
        </section>

        <section aria-labelledby="rf-how">
          <h2 id="rf-how">환불받는 순서</h2>
          <ol className="steps">
            <li><b>결제 후 48시간 안</b> — 구글 플레이의 주문 내역에서 환불을 요청하면 바로 받을 수 있어요.</li>
            <li><b>그 뒤 7일까지 · 접수</b> — <a href={mailto("환불 요청")}>{SUPPORT_EMAIL}</a> 으로 구글 플레이 주문 번호를 보내 주세요.</li>
            <li><b>확인</b> — 평일 2일 안에 결제 내용을 확인하고 메일로 알려요.</li>
            <li><b>환불 완료</b> — 결제한 수단으로 돌려드리고, 프리미엄은 꺼져요.</li>
          </ol>
        </section>

        <section aria-labelledby="rf-after">
          <h2 id="rf-after">7일이 지난 뒤</h2>
          <p>7일이 지나면 환불은 없어요. 해지하면 다음 결제만 멈추고, 이미 낸 기간이 끝날 때까지 프리미엄을 그대로 써요.</p>
          <p>해지는 구글 플레이의 정기 결제에서 해요. 프리미엄 평생은 자동 결제가 없어서 해지할 것이 없어요.</p>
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
