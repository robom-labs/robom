// 고객센터: 자주 묻는 질문 찾기, 메일로 문의하기, 환불 안내 요약.
import type { Metadata } from "next";
import { IconCheck, IconChevronRight, IconClock, IconMail, IconRefund } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { A, Button, Card, CardTitle, PageHeader } from "@/components/ui";
import { pageMeta } from "@/lib/seo";
import { REFUND_PROMISE, SUPPORT_EMAIL } from "@/lib/site";
import { AskForm } from "./AskForm";
import { HelpCenter } from "./HelpCenter";
import "./help.css";

export const metadata: Metadata = pageMeta({
  title: "고객센터",
  description: "로봄 앱 출시, 로그인, 대회·장소, 프리미엄 결제와 환불까지 자주 묻는 질문을 찾아보고 메일로 문의하세요. 평일 2일 안에 답해요.",
  path: "/help/",
});

export default function HelpPage() {
  return (
    <AppShell active="help">
      <PageHeader
        title="고객센터"
        meta={<>{SUPPORT_EMAIL} · 평일 2일 안에 답해요</>}
        action={<Button variant="primary" href="#ask"><IconMail size={18} />문의하기</Button>}
      />
      <HelpCenter />

      <div className="grid hp-more">
        <Card className="col-7 col-md-12" as="section" id="ask" aria-labelledby="hp-ask">
          <div className="hp-card-head">
            <span className="hp-ic" aria-hidden="true"><IconMail size={22} /></span>
            <div><CardTitle id="hp-ask" as="h2">문의하기</CardTitle><p className="ui-meta"><IconClock size={14} />평일 2일 안 답변</p></div>
          </div>
          <AskForm />
        </Card>

        <Card className="col-5 col-md-12 hp-refund" as="section" id="refund" aria-labelledby="hp-refund">
          <div className="hp-card-head">
            <span className="hp-ic hp-ic--green" aria-hidden="true"><IconRefund size={22} /></span>
            <div><CardTitle id="hp-refund" as="h2">환불 안내</CardTitle><p className="ui-meta">{REFUND_PROMISE} · 월·연·평생 모두</p></div>
          </div>
          <ol className="hp-steps">
            <li><b>48시간 안</b><span>Google Play 주문 내역에서 바로</span></li>
            <li><b>7일 안</b><span>메일로 접수 → 확인 → 환불 완료</span></li>
            <li data-off><b>7일 뒤</b><span>환불 없이 다음 결제만 멈춰요</span></li>
          </ol>
          <ul className="hp-points">
            <li><IconCheck size={17} />환불되면 프리미엄은 자동으로 꺼져요</li>
            <li><IconCheck size={17} />평생을 환불하면 창립 번호를 반납해요</li>
            <li><IconCheck size={17} />기록·레벨·배지는 그대로 남아요</li>
          </ul>
          <A className="hp-tlink" href="/refund/">환불 안내 보기<IconChevronRight size={15} /></A>
        </Card>
      </div>
    </AppShell>
  );
}
