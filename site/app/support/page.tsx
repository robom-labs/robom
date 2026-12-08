// 예전부터 있던 지원 주소(/support). 로봄 문의 창구를 안내한다.
// 예전 패밀리 앱(야외봄·청약봄·자격증봄) 안내는 12/8 피리님 결정으로 뺐다. 그 앱들의 설치 안내(/get/<id>/)도 지웠고, 방침 주소(/privacy/<id>/)만 Play 등록 정보 때문에 검색 제외로 살아 있다.
import { BreadcrumbLd } from "@/components/seo/JsonLd";
import type { Metadata } from "next";
import { IconArrowRight, IconMail } from "@/components/icons";
import { Button } from "@/components/ui";
import { PageShell } from "../components";
import { contactHref, SITE_VERSION } from "../app-data";
import "./support.css";

export const metadata: Metadata = {
  title: "고객 지원",
  description: "로봄 사용 중 궁금한 점, 오류, 틀린 대회 정보, 광고·제휴 문의를 hello.robom@gmail.com 한곳에서 받아요.",
  alternates: { canonical: "/support/" },
};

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
        <p className="version-note">로봄 웹 v{SITE_VERSION} · 개발자 로봄</p>
      </section>
      <BreadcrumbLd items={[{ name: "고객 지원", path: "/support/" }]} />
    </PageShell>
  );
}
