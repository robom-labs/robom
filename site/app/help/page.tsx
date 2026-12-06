// 고객센터(LAYOUT_MAP 14, 틀 D 목차 + 내용): 머리줄(메일·답하는 때·코랄 "문의하기") → 넓은 찾기 + 많이 찾는 말 → 왼쪽 분류 · 오른쪽 펼침 답 → 문의하기 · 환불 안내.
import type { Metadata } from "next";
import { IconCheck, IconChevronRight, IconClock, IconMail, IconRefund } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { OfflineBand } from "@/components/states/OfflineBand";
import { A, Card, CardTitle, PageHeader } from "@/components/ui";
import { pageMeta } from "@/lib/seo";
import { REFUND_PROMISE, SUPPORT_EMAIL } from "@/lib/site";
import { AskForm } from "./AskForm";
import { ContactButton } from "./ContactButton";
import { HelpCenter } from "./HelpCenter";
import "./help.css";

export const metadata: Metadata = pageMeta({
  title: "고객센터",
  description: "로봄 앱 출시, 계정, 워치 연결, 플랜, 프리미엄 결제와 환불, 대회·장소, 모임까지 자주 묻는 질문을 찾아보고 메일로 문의하세요. 평일 2일 안에 답해요.",
  path: "/help/",
});

export default function HelpPage() {
  return (
    <AppShell active="help">
      <OfflineBand />
      <PageHeader
        title="고객센터"
        meta={<>{SUPPORT_EMAIL} · 평일 2일 안에 답해요</>}
        action={<ContactButton />}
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
