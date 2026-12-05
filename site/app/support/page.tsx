// 예전부터 있던 지원 주소(/support). 문의 창구를 안내하고, 로봄이 만든 다른 앱의 설치·정책 안내를 맨 아래에 조용히 둔다.
/* eslint-disable @next/next/no-img-element -- 빌드 타임 QR SVG는 고정 크기이며 이미지 런타임을 싣지 않는다. */
import type { Metadata } from "next";
import { IconArrowRight, IconMail } from "@/components/icons";
import { A, Button } from "@/components/ui";
import { PageShell } from "../components";
import { contactHref, familyApps, SITE_VERSION } from "../app-data";
import { appsItemList } from "../structured-data";
import "./support.css";

export const metadata: Metadata = {
  title: "고객 지원",
  description: "로봄 사용 중 궁금한 점, 오류, 틀린 대회 정보, 광고·제휴 문의를 hello.robom@gmail.com 한곳에서 받아요.",
  alternates: { canonical: "/support" },
};

// 출시된 앱을 먼저, 준비 중인 앱을 뒤에 둔다(registry 상태 기준).
const apps = [...familyApps.filter((app) => app.status === "live"), ...familyApps.filter((app) => app.status !== "live")];

export default function SupportPage() {
  return (
    <PageShell current="help">
      <section className="info-page sp">
        <p className="eyebrow"><span aria-hidden="true" /> SUPPORT</p>
        <h1>고객 지원</h1>
        <p className="info-lead">사용 방법, 오류, 틀린 대회 정보, 광고·제휴 제안을 한 메일에서 받아요. 개인정보나 인증번호는 메일에 적지 마세요.</p>
        <div className="sp-actions">
          <Button variant="primary" href={contactHref()}><IconMail size={18} />hello.robom@gmail.com</Button>
          <Button variant="secondary" href="/help/">자주 묻는 질문 보기 <IconArrowRight size={16} /></Button>
        </div>
        <p className="sp-meta">평일 2일 안에 답해요 · 사이트에는 광고가 없어요</p>

        <details className="sp-family" id="family">
          <summary>다른 앱 안내</summary>
          <p>로봄이 만든 다른 앱의 공식 설치 주소와 개인정보처리방침이에요.</p>
          <ul>
            {apps.map((app) => (
              <li key={app.id} data-app-id={app.id}>
                <img src={`/install/qr/${app.id}.svg`} alt={`${app.name} 공식 설치 주소 ${app.stableInstallUrl} QR 코드`} width={72} height={72} loading="lazy" />
                <div>
                  <b>{app.name}</b>
                  <span>{app.statusLabel} · {app.launchWindow}</span>
                  <A href={`${app.installPath}/`}>robom.kr/get/{app.id}</A>
                  <A href={`/privacy/${app.id}/`}>개인정보처리방침</A>
                </div>
              </li>
            ))}
          </ul>
        </details>
        <p className="version-note">로봄 웹 v{SITE_VERSION} · 개발자 로봄</p>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appsItemList()) }} />
    </PageShell>
  );
}
