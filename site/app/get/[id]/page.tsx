// 로봄 설치 안내 주소(/get/runningbom/ — QR·바깥에 적힌 바뀌지 않는 주소라 살린다).
// 결정 2(12/10): 새 앱이 나올 때까지 "앱 받기"는 내리고 웹만으로 끝까지 → 이 쪽은 "홈 화면에 두기" 안내.
// 브라우저가 설치 창을 줄 수 있으면 진짜 [홈 화면에 두기] 버튼(InstallNow), 아니면 기기별 방법 글. 예전 러닝봄 앱 사용자는 그대로 써도 된다고만 알린다(옛 앱은 계정이 없어 "같은 계정" 말은 하지 않는다).
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconArrowRight } from "@/components/icons";
import { HomeSteps, InstallNow } from "@/components/landing/AddToHome";
import "@/components/landing/landing.css";
import { AppShell } from "@/components/shell";
import { Button, Card } from "@/components/ui/ds";
import { jsonLdSafe } from "@/lib/seo";
import { OG_IMAGE } from "@/lib/site";
import { familyApps, getFamilyApp } from "../../app-data";
import { installLandingStructuredData } from "../../structured-data";
import "./get.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return familyApps.map((app) => ({ id: app.id }));
}

// 사이트에는 로봄(러닝봄) 설치 안내만 있다. 예전 패밀리 앱의 /get/<id>/ 는 12/8 피리님 결정으로 지웠다(없는 주소 = 404).
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const app = getFamilyApp((await params).id);
  if (!app) return {};
  const title = "로봄을 홈 화면에 두기 · 앱처럼 바로 열기 | 로봄";
  const description = "따로 받을 것 없이 robom.kr 을 휴대폰 홈 화면에 두면 앱처럼 바로 열려요. 아이폰 사파리·안드로이드·PC 방법. 오늘 러닝 점수·마라톤 대회·러닝 코스·훈련.";
  return {
    title: { absolute: title }, description,
    alternates: { canonical: `${app.installPath}/` },
    openGraph: { title, description, url: `${app.installPath}/`, siteName: "로봄", locale: "ko_KR", type: "website", images: [OG_IMAGE] },
  };
}

export default async function InstallLanding({ params }: { params: Promise<{ id: string }> }) {
  const app = getFamilyApp((await params).id);
  if (!app) notFound();
  return (
    <AppShell>
      <section className="gt" aria-labelledby="gt-title">
        <h1 id="gt-title">로봄을 홈 화면에 두기</h1>
        <p className="gt-lead">따로 받을 것 없이 이 사이트 그대로예요. 한 번 두면 아이콘을 눌러 앱처럼 바로 열려요.</p>
        <InstallNow />
        <Card as="section" className="gt-steps" aria-labelledby="gt-steps-title">
          <h2 id="gt-steps-title">기기마다 이렇게 해요</h2>
          <HomeSteps />
        </Card>
        <p className="gt-note">예전 러닝봄 앱(안드로이드)을 쓰던 분은 그대로 써도 돼요.</p>
        <Button variant="secondary" size="lg" href="/" iconEnd={<IconArrowRight size={18} />}>로봄 첫 화면으로</Button>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdSafe(installLandingStructuredData(app)) }} />
    </AppShell>
  );
}
