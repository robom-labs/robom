// 로봄 공식 사이트의 최소 개인정보 처리 원칙을 설명한다.
import type { Metadata } from "next";
import { PageShell } from "../components";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: "robom.kr의 개인정보 처리 기준: 회원가입·결제·광고 추적 없음, 고른 동네는 브라우저에만 저장, 날씨 요청과 이메일 문의 보관 기준을 설명합니다.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <PageShell current="privacy">
      <article className="legal-page">
        <p className="eyebrow"><span aria-hidden="true" /> PRIVACY</p>
        <h1>개인정보처리방침</h1>
        <p className="legal-date">시행일 2026년 7월 17일 · 2026년 12월 6일 고침</p>
        <section><h2>1. 이 사이트가 하는 일</h2><p>robom.kr은 러닝 코치 서비스 로봄을 소개하고, 전국 달리기 대회와 달리기 장소, 내 동네의 러닝 점수를 보여 줍니다. 이 사이트에는 지금 회원가입, 로그인, 결제, 위치 추적, 광고 추적 기능이 없습니다. 회원 화면은 예시 자료로 만든 미리 보기입니다.</p></section>
        <section><h2>2. 브라우저에만 저장하는 정보</h2><p>사용자가 고른 동네(시·군·구 이름)는 이 브라우저의 저장 공간에만 저장하고 로봄 서버로 보내지 않습니다. 브라우저의 사이트 데이터 삭제 기능으로 언제든 지울 수 있습니다.</p></section>
        <section><h2>3. 날씨 요청</h2><p>러닝 점수를 보여 주려고 고른 동네의 시·군·구 대표 좌표로 날씨 제공처(Open-Meteo)에 예보를 요청합니다. 기기의 실제 위치는 쓰지 않습니다. 이 요청 과정에서 접속 IP 주소가 제공처에 전달될 수 있습니다.</p></section>
        <section><h2>4. 문의 이메일</h2><p>사용자가 이메일로 문의하면 답변에 필요한 이메일 주소와 사용자가 직접 적은 내용을 처리합니다. 문의 해결과 분쟁 대응에 필요한 기간 동안 보관한 뒤 관련 법령에 따른 의무가 없으면 삭제합니다.</p></section>
        <section><h2>5. 외부 서비스</h2><p>대회의 공식 사이트, 네이버 지도, Google Play로 가는 링크를 누르면 각 서비스로 이동하며, 그곳의 개인정보 처리는 해당 서비스의 기준을 따릅니다. 로봄이 만든 다른 앱(야외봄·청약봄·러닝봄·자격증봄)의 처리 기준은 앱별 개인정보처리방침에 있습니다.</p></section>
        <section><h2>6. 문의</h2><p>개인정보 관련 문의는 <a href="mailto:hello.robom@gmail.com">hello.robom@gmail.com</a>으로 보내주세요.</p></section>
      </article>
    </PageShell>
  );
}
