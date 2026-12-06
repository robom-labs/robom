// 계정 지우기 안내(Google Play 가 요구하는 공개 주소). 지금 앱에는 계정이 없다는 사실을 먼저 알린다.
import type { Metadata } from "next";
import { IconInfo, IconMail } from "@/components/icons";
import { PublicLayout } from "@/components/shell";
import { A, Button } from "@/components/ui";
import { pageMeta } from "@/lib/seo";
import { SUPPORT_EMAIL, mailto } from "@/lib/site";
import "./delete.css";

export const metadata: Metadata = pageMeta({
  title: "계정 지우기",
  description: "로봄 계정과 기록·플랜·모임 글·프로필을 지우는 방법이에요. 탈퇴하면 30일 보관 뒤 완전히 지우고, 법으로 정한 기록만 정해진 기간 동안 남겨요.",
  path: "/account/delete/",
});

export default function AccountDeletePage() {
  return (
    <PublicLayout>
      <article className="doc">
        <h1>계정 지우기</h1>
        <p className="doc-lead">로봄 계정과 그 안의 자료를 지우는 방법이에요.</p>
        <p className="doc-date">2026년 12월 6일 기준 · 개발자 로봄</p>
        <div className="doc-note" role="note">
          <IconInfo size={20} />
          <p><b>최종 문구는 검토 중이에요.</b> 새 로봄 앱이 나오기 전에 확정해서 이곳에 올려요.</p>
        </div>
        <div className="doc-note" role="note">
          <IconInfo size={20} />
          <p><b>지금 앱에는 지울 계정이 없어요.</b> Google Play에 올라와 있는 앱(대회 달력 앱)은 회원 계정이 없어서, 서버에 저장된 내 자료도 없어요. 아래 내용은 새 로봄 앱에 계정이 생기면 적용돼요.</p>
        </div>

        <section aria-labelledby="ad-how">
          <h2 id="ad-how">지우는 방법</h2>
          <ol className="steps">
            <li><b>앱에서</b> — 설정 → 계정 → 탈퇴를 눌러요.</li>
            <li><b>메일로</b> — <a href={mailto("계정 지우기")}>{SUPPORT_EMAIL}</a> 에 제목 “계정 지우기”로 보내요. 가입한 방법(카카오·네이버·Google)과 닉네임을 적어 주세요.</li>
            <li><b>확인</b> — 평일 2일 안에 접수했다고 메일로 알려요.</li>
          </ol>
          <p className="ad-quiet">비밀번호나 인증번호는 적지 마세요. 계정은 두고 기록만 지우고 싶을 때도 같은 메일로 알려 주세요.</p>
        </section>

        <section aria-labelledby="ad-what">
          <h2 id="ad-what">지워지는 것</h2>
          <ul className="ad-list">
            <li><b>기록</b><span>달린 기록, 경로, 페이스·심박</span></li>
            <li><b>플랜</b><span>진행 중인 플랜, 내가 만든 훈련</span></li>
            <li><b>모임 글</b><span>글, 댓글, 톡방 메시지</span></li>
            <li><b>프로필</b><span>닉네임, 동네, 사진, 레벨·배지</span></li>
          </ul>
        </section>

        <section aria-labelledby="ad-when">
          <h2 id="ad-when">지워지는 때</h2>
          <p>탈퇴하면 30일 동안 보관한 뒤 완전히 지워요. 30일 안에 다시 로그인하면 되돌릴 수 있어요.</p>
          <p>프리미엄 구독은 탈퇴와 따로 구글 플레이의 정기 결제에서 해지해야 해요.</p>
        </section>

        <section aria-labelledby="ad-law">
          <h2 id="ad-law">법에 따라 남는 것</h2>
          <p>결제·환불 기록처럼 법으로 보관 기간이 정해진 자료는 그 기간 동안만 따로 보관한 뒤 지워요. 예를 들어 전자상거래법은 결제 기록을 5년 동안 보관하도록 정하고 있어요.</p>
        </section>

        <div className="doc-actions">
          <Button variant="primary" href={mailto("계정 지우기")} external={false}><IconMail size={18} />메일로 계정 지우기 요청</Button>
        </div>
        <p className="ad-foot">함께 보기: <A href="/privacy/">개인정보 처리방침</A> · <A href="/help/">고객센터</A></p>
      </article>
    </PublicLayout>
  );
}
