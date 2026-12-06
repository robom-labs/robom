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
  description: "로봄 계정 지우기 안내 · 기록·플랜·모임 글·프로필 삭제 · 탈퇴 뒤 30일 보관 → 완전 삭제 · 법정 보관 기록만 기간 동안.",
  path: "/account/delete/",
});

export default function AccountDeletePage() {
  return (
    <PublicLayout>
      <article className="doc">
        <h1>계정 지우기</h1>
        <p className="doc-lead">로봄 계정과 자료 지우는 방법</p>
        <p className="doc-date">2026년 12월 6일 기준 · 개발자 로봄</p>
        <div className="doc-note" role="note">
          <IconInfo size={20} />
          <p><b>최종 문구 검토 중</b> · 새 로봄 앱 출시 전 확정</p>
        </div>
        <div className="doc-note" role="note">
          <IconInfo size={20} />
          <p><b>지금 앱에는 지울 계정 없음</b> · Google Play의 대회 달력 앱은 회원 계정·서버 저장 자료 없음 · 아래는 새 로봄 앱 계정부터 적용</p>
        </div>

        <section aria-labelledby="ad-how">
          <h2 id="ad-how">지우는 방법</h2>
          <ol className="steps">
            <li><b>앱에서</b> — 설정 › 계정 › 탈퇴</li>
            <li><b>메일로</b> — <a href={mailto("계정 지우기")}>{SUPPORT_EMAIL}</a> · 제목 “계정 지우기” · 가입 방법(카카오·네이버·Google) · 닉네임</li>
            <li><b>확인</b> — 평일 2일 안 접수 메일</li>
          </ol>
          <p className="ad-quiet">비밀번호·인증번호는 빼고 · 기록만 지우기도 같은 메일로</p>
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
          <ul className="dots">
            <li>탈퇴 뒤 30일 보관 → 완전 삭제</li>
            <li>30일 안 다시 로그인하면 되돌리기</li>
            <li>프리미엄 구독 해지는 따로</li>
            <li>해지: 구글 플레이 › 정기 결제</li>
          </ul>
        </section>

        <section aria-labelledby="ad-law">
          <h2 id="ad-law">법에 따라 남는 것</h2>
          <ul className="dots">
            <li>결제·환불 기록 등 법정 보관 자료만 그 기간 동안 따로 보관 뒤 삭제</li>
            <li>예: 전자상거래법 결제 기록 5년</li>
          </ul>
        </section>

        <div className="doc-actions">
          <Button variant="primary" href={mailto("계정 지우기")} external={false}><IconMail size={18} />메일로 계정 지우기 요청</Button>
        </div>
        <p className="ad-foot">함께 보기: <A href="/privacy/">개인정보 처리방침</A> · <A href="/help/">고객센터</A></p>
      </article>
    </PublicLayout>
  );
}
