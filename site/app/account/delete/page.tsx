// 계정 지우기 안내(Google Play 가 요구하는 공개 주소). 서버 실제 동작과 같은 말: 탈퇴 요청 → 보통 15분 안 삭제, 되살리기 없음
// (deletion_jobs + 15분 cron, MASTER_PLAN §2-7 · §7-4). 웹은 설정 › 계정(components/auth/AccountActions)에서 바로 지운다.
// 가입 방법: 운영 웹은 카카오·Google(네이버는 운영 빌드 값 NEXT_PUBLIC_AUTH_NAVER=0 이라 꺼짐 — 켜면 여기에 더함), 앱은 이메일 로그인도 있음.
import type { Metadata } from "next";
import { IconInfo, IconMail, IconSettings } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { A, Button } from "@/components/ui";
import { LEGAL_EFFECTIVE, LEGAL_NUMBERS } from "@/data/legal";
import { pageMeta } from "@/lib/seo";
import { PREMIUM_VISIBLE, SUPPORT_EMAIL, mailto } from "@/lib/site";
import "./delete.css";

const { deleteMinutes, deleteMaxDays, backupDays, loginLogMonths } = LEGAL_NUMBERS;

export const metadata: Metadata = pageMeta({
  title: "계정 지우기",
  description: `로봄 계정 지우기 안내 · 웹 설정 › 계정 · 앱 내 계정 › 계정 지우기 · 메일 · 요청 뒤 보통 ${deleteMinutes}분 안 삭제 · 되살리기 없음 · 기록·플랜·톡·정모·러닝 온도 · 법정 보관 기록만 기간 동안.`,
  path: "/account/delete/",
});

export default function AccountDeletePage() {
  return (
    <AppShell>
      <article className="doc">
        <h1>계정 지우기</h1>
        <p className="doc-lead">로봄 계정과 자료 지우는 방법 · 웹과 앱은 같은 계정 · 한 곳에서 지우면 둘 다</p>
        <p className="doc-date">{`시행일 ${LEGAL_EFFECTIVE} · 운영 로봄`}</p>
        <div className="doc-note" role="note">
          <IconInfo size={20} />
          <p><b>지우면 되살릴 수 없음</b>{` · 요청 뒤 보통 ${deleteMinutes}분 안 삭제 · 필요한 기록은 먼저 내려받기`}</p>
        </div>

        <section aria-labelledby="ad-how">
          <h2 id="ad-how">지우는 방법</h2>
          <ol className="steps">
            <li><b>웹에서</b> — 로그인 › <A href="/settings/">설정</A> › 계정 › 계정 지우기</li>
            <li><b>앱에서</b> — 로봄 앱 › 내 계정 › 계정 지우기</li>
            <li><b>메일로</b> — <a href={mailto("계정 지우기")}>{SUPPORT_EMAIL}</a> · 제목 “계정 지우기” · 가입 방법(카카오·Google · 앱은 이메일도) · 닉네임 · 평일 2일 안 처리</li>
          </ol>
          <p className="ad-quiet">비밀번호·인증번호는 빼고 · 기록만 지우기는 기록 화면 또는 같은 메일로</p>
        </section>

        <section aria-labelledby="ad-what">
          <h2 id="ad-what">지워지는 것</h2>
          <ul className="ad-list">
            <li><b>프로필</b><span>닉네임, 동네, 출생연도, 설정, 동의 기록</span></li>
            <li><b>기록·플랜</b><span>달린 기록, 목표 답, 플랜, 내가 만든 훈련, 훈련 블록 줄, 쉬는 날</span></li>
            <li><b>모임</b><span>톡·이모티콘, 정모 참석, 칭찬, 방장 기록</span></li>
            <li><b>성장·온도</b><span>레벨, 배지, 러닝 온도와 기록, 제재 기록</span></li>
          </ul>
        </section>

        <section aria-labelledby="ad-when">
          <h2 id="ad-when">지워지는 때</h2>
          <ul className="dots">
            <li>요청하면 바로 로그아웃</li>
            <li>{`서버 탈퇴 처리 ${deleteMinutes}분마다 · 보통 ${deleteMinutes}분 안 삭제`}</li>
            <li>{`서버 장애 때도 늦어도 ${deleteMaxDays}일 안`}</li>
            <li>되살리기 없음 · 같은 로그인으로 다시 오면 새 빈 계정</li>
            <li>휴대폰 안 앱 기록·달린 길: 앱 지우기 또는 앱 데이터 삭제 때</li>
            {/* ㉒ §65-3: open 단계에는 정기 결제가 없어 이 줄이 없음. */}
            {PREMIUM_VISIBLE && <li>프리미엄 정기 결제는 Google Play › 정기 결제에서 따로 해지</li>}
          </ul>
        </section>

        <section aria-labelledby="ad-law">
          <h2 id="ad-law">따로 남는 것</h2>
          <ul className="dots">
            <li>{`로그인 기록(접속 일시·IP): 통신비밀보호법 ${loginLogMonths}개월`}</li>
            {/* ㉒ 22-W1: open 단계에는 결제가 없어 남는 결제 기록도 없음(이 줄 없음 · paid 는 옛 줄 그대로). */}
            {PREMIUM_VISIBLE && <li>결제·환불 기록: 유료 판매 시작 뒤 전자상거래법 5년 · 지금은 결제 없음</li>}
            <li>{`사고 대비 암호화 백업: 최대 ${backupDays}일 뒤 자동 삭제`}</li>
            <li>로그인 연결 끊기: 카카오·Google 계정 설정 › 연결된 서비스 › 로봄</li>
          </ul>
        </section>

        <div className="doc-actions">
          <Button variant="primary" href="/settings/"><IconSettings size={18} />설정에서 지우기</Button>
          <Button href={mailto("계정 지우기")} external={false}><IconMail size={18} />메일로 요청</Button>
        </div>
        <p className="ad-foot">함께 보기: <A href="/privacy/">개인정보 처리방침</A> · <A href="/help/">고객센터</A></p>
      </article>
    </AppShell>
  );
}
