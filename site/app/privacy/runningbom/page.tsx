// Google Play 로봄 앱(옛 러닝봄 등록 정보, kr.robom.runningbom)의 개인정보처리방침. Play 등록 정보·헬스 커넥트 권한 설명 화면이 이 주소를 가리킨다.
// 앱이 실제로 하는 것만 적는다: 계정(카카오·Google·이메일), 달린 길은 휴대폰 안에만, 앞에서만 위치, 헬스 커넥트 읽기(운동·거리·걸음), 몸 자료·심박은 서버에 안 둠.
// 기록: 지금은 이 기기에만 저장(앱 저장소 + 앱 안 웹 화면 robom:log:v1, 서버 log_run 을 부르는 화면 없음) · 달린 길·심박은 기기에만. 계정 저장이 실제로 켜지는 날 이 글도 같이 고친다. 헬스 커넥트는 운동·거리·걸음 읽기만.
// 웹(robom.kr) 화면에서 입력·저장하는 정보는 공통 처리방침(/privacy/, data/legal.ts)을 따른다. 다른 옛 앱 방침(app-privacy.tsx)과 틀은 같고 글만 따로 둔다.
import type { Metadata } from "next";
import { BreadcrumbLd } from "@/components/seo/JsonLd";
import { LEGAL_EMAIL, LEGAL_NUMBERS, LEGAL_OFFICER } from "@/data/legal";
import { PageShell } from "../../components";

const { deleteMinutes, deleteMaxDays, backupDays, loginLogMonths } = LEGAL_NUMBERS;

export const metadata: Metadata = {
  title: "로봄 앱 개인정보처리방침",
  description: "Google Play 로봄 앱의 계정(카카오·Google·이메일), 달리기 중 위치(휴대폰 안에만 저장), 헬스 커넥트 읽기(운동·거리·걸음), 기록 저장, 삭제 방법을 설명합니다.",
  alternates: { canonical: "/privacy/runningbom/" },
};

export default function RobomAppPrivacy() {
  return (
    <>
      <PageShell current="privacy">
        <article className="legal-page" data-copy="legal">
          <p className="eyebrow"><span aria-hidden="true" /> APP PRIVACY</p>
          <h1>로봄 앱 개인정보처리방침</h1>
          <p className="legal-date">시행일 2026년 12월 12일 · 이전 판 2026년 7월 13일(러닝봄 대회 달력)</p>

          <section>
            <h2>1. 적용 범위와 서비스 목적</h2>
            <p>이 방침은 Google Play의 로봄 앱(패키지 kr.robom.runningbom, 예전 이름 러닝봄)에 적용됩니다. 로봄 앱은 달리기 기록, 훈련 안내, 러닝 대회·코스 정보, 모임 기능을 제공합니다.</p>
            <p>이 앱의 새 로봄 판부터 회원 계정이 있습니다. 계정 없이도 달리기 기록과 대회·코스·훈련 보기를 이용할 수 있고, 모임 글쓰기·참여 등 회원 기능에만 로그인이 필요합니다.</p>
          </section>

          <section>
            <h2>2. 계정(선택)</h2>
            <p>로그인 방법은 카카오, Google, 이메일입니다. 로그인하면 이메일, 닉네임, 계정 번호(회원 식별값)를 처리합니다. 이메일 로그인의 비밀번호는 로그인 서버(Supabase 인증)가 처리합니다.</p>
            <p>계정 정보는 회원 확인, 로그인 유지, 모임에서 닉네임 표시, 중요한 안내에 사용하며 탈퇴할 때까지 보관합니다. 앱 아래 탭의 웹 화면(robom.kr)이 같은 로그인을 쓰도록 로그인 열쇠(접속 토큰)를 앱 안 웹 화면에만 넘깁니다.</p>
          </section>

          <section>
            <h2>3. 달리기 기록</h2>
            <p>달리기를 마치면 기록 한 줄(운동 종류(달리기·걷기·근력), 날짜, 시작 시각, 시간, 거리, 구간 시간·오르막, 케이던스(분당 걸음 수), 고른 훈련, 느낌, 근력 동작·세트 수)을 만듭니다. 이 기록은 휴대폰 안 앱 저장소와 앱 안 로봄 웹 화면의 기록(휴대폰 안 저장소)에 저장합니다.</p>
            <p>기록은 이 기기에 저장합니다. 달린 길·심박은 기기에만 둡니다.</p>
            <p>Android 기기 백업이 켜져 있으면 휴대폰 안 기록이 사용자의 Google 계정 백업에 함께 들어갈 수 있습니다. 이 백업은 사용자의 Google 계정에 저장되며 로봄이 받지 않습니다.</p>
          </section>

          <section>
            <h2>4. 위치 정보</h2>
            <p>위치(정밀·대략)는 사용자가 달리기를 시작한 뒤 끝낼 때까지만, 앱을 사용하는 중에만 씁니다. 달리는 동안 화면이 꺼져도 기록이 이어지도록 알림이 떠 있는 포그라운드 서비스로 위치를 받습니다. 백그라운드 위치 권한은 요청하지 않습니다.</p>
            <p>위치는 거리·페이스 계산과 달린 길 그림에만 씁니다. 달린 길(GPS 좌표)은 휴대폰 안에만 저장하며 로봄 서버로 보내지 않습니다. 앱 안 웹 화면은 기기 위치를 받지 않습니다.</p>
          </section>

          <section>
            <h2>5. 헬스 커넥트</h2>
            <p>사용자가 앱의 내 계정 › 워치 기록에서 연결하면, 헬스 커넥트의 운동(운동 세션), 거리, 걸음 수를 읽기만 합니다. 심박수는 읽지 않으며, 헬스 커넥트에 쓰지 않습니다.</p>
            <p>읽은 운동 중 달리기·걷기만 로봄 기록 한 줄(날짜, 시작 시각, 시간, 거리, 걸음 수로 계산한 케이던스)로 바꿔 3번의 기록에 넣습니다. 처음에는 최근 6주를 보고, 그 뒤에는 앱을 열 때 한 시간에 한 번 새 운동을 찾습니다. 경로(GPS)와 심박은 가져오지 않습니다.</p>
            <p>헬스 커넥트에서 받은 정보는 사용자에게 운동 기록을 보여 주는 데만 쓰며, 광고에 쓰거나 판매하거나 제3자에게 제공하지 않습니다. 연결은 헬스 커넥트 설정의 앱 권한에서 언제든 끊을 수 있습니다.</p>
          </section>

          <section>
            <h2>6. 몸 자료</h2>
            <p>몸무게, 키, 나이, 심박 같은 몸 자료는 로봄 서버에 저장하지 않습니다. 기록에 심박 값이 있더라도 휴대폰 안에만 두고 서버나 웹 화면으로 보내지 않습니다.</p>
          </section>

          <section>
            <h2>7. 웹 화면과 모임</h2>
            <p>앱의 오늘·훈련·대회·코스·모임 탭은 로봄 웹사이트(robom.kr)를 앱 안에서 보여 주는 화면입니다. 그 화면에서 입력·저장하는 정보는 <a className="nowrap" href="/privacy/">로봄 개인정보처리방침</a>을 따릅니다.</p>
            <p>모임(톡방·정모)을 이용하면 톡 메시지, 정모 글, 참석 기록, 신고·차단 기록이 로봄 서버에 저장되고, 닉네임과 내가 쓴 글이 다른 회원에게 보입니다. 이메일과 기록은 다른 회원에게 보이지 않습니다.</p>
          </section>

          <section>
            <h2>8. 알림</h2>
            <p>달리는 동안의 진행 알림과 예전 판에서 사용자가 예약한 대회 접수 알림은 휴대폰 안에서만 예약·표시합니다. 알림 예약 정보는 로봄 서버로 보내지 않습니다.</p>
          </section>

          <section>
            <h2>9. 광고·분석·제3자 제공</h2>
            <p>광고 SDK, 사용자 행동 분석 SDK, 오류 수집 SDK를 사용하지 않으며 광고 ID를 쓰지 않습니다. 개인정보를 판매하거나 제3자에게 제공하지 않습니다. 계정 정보는 처리 위탁사 Supabase(서버 위치 대한민국 서울)에 저장하며, 위탁과 국외 이전은 <a className="nowrap" href="/privacy/">로봄 개인정보처리방침</a> 6·7번을 따릅니다. 모든 전송은 암호화 통신(HTTPS)으로 합니다.</p>
          </section>

          <section>
            <h2>10. 보관 기간과 삭제</h2>
            <p>계정 정보와 서버에 저장한 정보는 탈퇴할 때까지 보관합니다. 계정은 웹에서 로그인 › 설정 › 계정 › 계정 지우기로, 앱에서 내 계정 › 계정 지우기로, 또는 메일로 지울 수 있습니다. 자세한 방법은 <a className="nowrap" href="/account/delete/">계정 지우기 안내</a>에 있습니다.</p>
            <p>{`요청하면 바로 로그아웃되고, 서버 정보는 보통 ${deleteMinutes}분 안에, 서버 장애가 있어도 늦어도 ${deleteMaxDays}일 안에 삭제하며 되살릴 수 없습니다. 사고 대비 암호화 백업은 최대 ${backupDays}일 뒤 자동 삭제하고, 로그인 기록(접속 일시·IP)은 통신비밀보호법에 따라 ${loginLogMonths}개월 보관합니다.`}</p>
            <p>휴대폰 안 기록·달린 길은 앱을 지우거나 앱 데이터를 삭제하면 함께 지워집니다.</p>
          </section>

          <section>
            <h2>11. 문의</h2>
            <p>개인정보 보호책임자는 {LEGAL_OFFICER}(로봄 대표)입니다. 개인정보 문의는 <a className="nowrap" href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>으로 보내 주세요.</p>
          </section>
        </article>
      </PageShell>
      <BreadcrumbLd items={[{ name: "개인정보 처리방침", path: "/privacy/" }, { name: "로봄 앱 개인정보처리방침", path: "/privacy/runningbom/" }]} />
    </>
  );
}
