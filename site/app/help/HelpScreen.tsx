// 고객센터 한 화면(LAYOUT_MAP 14, 틀 D 목차 + 내용). /help/ 와 예전 주소 /support/ 가 같은 화면을 쓴다(대개편 11a "고객센터 한 곳").
// 머리줄(메일·답하는 때·코랄 "문의하기" 창: 주소·복사·메일 앱) → 넓은 찾기 → 왼쪽 분류 · 오른쪽 펼침 답 → 문의하기 · 환불 안내.
import { BreadcrumbLd } from "@/components/seo/JsonLd";
import { IconCheck, IconChevronRight, IconClock, IconMail, IconRefund } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { A, Card, CardTitle, PageHeader } from "@/components/ui";
import { PREMIUM_VISIBLE, REFUND_PROMISE, SUPPORT_EMAIL } from "@/lib/site";
import { AskForm } from "./AskForm";
import { ContactButton } from "./ContactButton";
import { HelpCenter } from "./HelpCenter";
import "./help.css";

/** ㉒ §65-3: open 단계 검색 설명에는 프리미엄 · 결제 · 환불 말이 없다. */
export const HELP_DESCRIPTION = PREMIUM_VISIBLE
  ? "로봄 고객센터 · 계정 · 홈 화면에 두기 · 워치 연결 · 플랜 · 프리미엄 결제·환불 · 대회·장소 · 모임 안전 자주 묻는 질문 · 메일 문의 평일 2일 안 답변."
  : "로봄 고객센터 · 계정 · 홈 화면에 두기 · 워치 연결 · 플랜 · 대회·장소 · 모임 안전 자주 묻는 질문 · 메일 문의 평일 2일 안 답변.";

/** path: 이 화면이 열린 주소(빵 부스러기 끝). /help/ 와 예전 주소 /support/ 가 같은 화면을 쓴다. */
export function HelpScreen({ path = "/help/" }: { path?: "/help/" | "/support/" }) {
  return (
    <AppShell active="help">
      <PageHeader
        title="고객센터"
        meta={<>{SUPPORT_EMAIL} · 평일 2일 안 답변</>}
        action={<ContactButton />}
      />
      <HelpCenter />

      <div className="grid hp-more">
        <Card className={PREMIUM_VISIBLE ? "col-7 col-md-12" : "col-12"} as="section" id="ask" aria-labelledby="hp-ask">
          <div className="hp-card-head">
            <span className="hp-ic" aria-hidden="true"><IconMail size={22} /></span>
            <div><CardTitle id="hp-ask" as="h2">문의하기</CardTitle><p className="ui-meta"><IconClock size={14} />평일 2일 안 답변</p></div>
          </div>
          <AskForm />
        </Card>

        {/* ㉒ §65-3: open 단계에는 결제가 없어 환불 카드 없음(/refund/ 로 들어오는 링크 0). */}
        {PREMIUM_VISIBLE && <Card className="col-5 col-md-12 hp-refund" as="section" id="refund" aria-labelledby="hp-refund">
          <div className="hp-card-head">
            <span className="hp-ic hp-ic--green" aria-hidden="true"><IconRefund size={22} /></span>
            <div><CardTitle id="hp-refund" as="h2">환불 안내</CardTitle><p className="ui-meta">{REFUND_PROMISE} · 월·연·평생</p></div>
          </div>
          <ol className="hp-steps">
            <li><b>결제 후 7일 안</b><span>요청하면 전액 환불 · 3영업일 안 처리</span></li>
            <li><b>메일 또는 Google Play</b><span>Google이 거절해도 7일 안이면 로봄이 환불</span></li>
            <li data-off><b>7일 뒤</b><span>환불 없음 · 다음 결제만 멈춤</span></li>
          </ol>
          <ul className="hp-points">
            <li><IconCheck size={17} />환불되면 프리미엄 자동 꺼짐</li>
            <li><IconCheck size={17} />평생 환불은 창립 번호 반납</li>
            <li><IconCheck size={17} />기록·레벨·배지 그대로</li>
          </ul>
          <A className="hp-tlink" href="/refund/">환불 안내 보기<IconChevronRight size={15} /></A>
        </Card>}
      </div>
      <BreadcrumbLd items={[{ name: path === "/help/" ? "고객센터" : "고객 지원", path }]} />
    </AppShell>
  );
}
