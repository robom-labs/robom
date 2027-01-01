// 로봄이 쓰는 오픈소스와 라이선스 확인 경로를 안내한다(예전 /licenses 주소 유지).
// 예전 패밀리 앱(야외봄·청약봄·자격증봄) 저장소 안내는 12/8 피리님 결정으로 뺐다(SEO_PLAN 5-8).
import { BreadcrumbLd } from "@/components/seo/JsonLd";
import type { Metadata } from "next";
import { A } from "@/components/ui";
import { DURUNUBI_CREDIT } from "@/data/course-credits";
import { DURUNUBI_LICENSE, DURUNUBI_URL } from "@/data/places-courses";
import { PageShell } from "../components";

/** 근육 그림 출처(원본 라이선스 쪽: dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html — CC BY 4.0). 훈련 화면 크레딧과 같은 저작권자. */
const BODYPARTS3D_CREDIT = "근육 그림 BodyParts3D © The Database Center for Life Science(DBCLS), 로봄이 다시 그림";

export const metadata: Metadata = {
  title: "오픈소스 라이선스",
  description: "로봄 웹과 로봄 앱이 쓰는 오픈소스 의존성, 지도, 자료 출처의 라이선스를 확인하는 곳을 안내해요.",
  alternates: { canonical: "/licenses/" },
  robots: { index: false, follow: true }, // 네이버가 이 쪽을 로봄 대신 보여 주어 검색에서 뺀다(PLAN_354)
};

export default function LicensesPage() {
  return (
    <PageShell current="licenses">
      <article className="legal-page">
        <p className="eyebrow"><span aria-hidden="true" /> OPEN SOURCE</p>
        <h1>오픈소스 라이선스</h1>
        <p className="info-lead">로봄 웹과 앱이 쓰는 오픈소스의 라이선스는 아래에서 확인할 수 있어요.</p>
        <section>
          <h2>로봄 앱</h2>
          <p>Android 앱(Google Play 로봄, 예전 이름 러닝봄)의 소스와 의존성 라이선스예요.</p>
          <p><A href="https://github.com/robom-labs/runningbom">GitHub 저장소에서 라이선스 확인하기</A></p>
        </section>
        <section>
          <h2>로봄 웹(robom.kr)</h2>
          <p>React, Next.js, vinext, Supabase 클라이언트, three.js 등 MIT 라이선스 오픈소스를 써요. 글꼴은 Noto Sans KR, Barlow Condensed(SIL Open Font License 1.1)예요.</p>
          <p><A href="/fonts/LICENSE.txt">글꼴 라이선스 보기</A></p>
        </section>
        <section>
          <h2>지도, 자료</h2>
          <p>코스 선과 정모 자리의 건물 이름은 © OpenStreetMap contributors(ODbL), 장소 안내는 한국관광공사 TourAPI(공공누리 제1유형), 지도는 네이버 지도예요. 장소 사진의 지은이와 라이선스는 사진 출처 쪽에 모두 적었어요(가입 목표 칸 사진도 이 장소 사진 중 반포한강, 구덕 운동장, 서울숲, 제황산 365계단, 안양 종합운동장이에요).</p>
          <p data-copy="legal">현재 위치로 시, 군, 구와 동을 찾는 경계는 통계청 SGIS 행정동 경계(공공누리 제1유형, 가공 vuski/admdongkor, CC BY 4.0)예요.</p>
          <p data-copy="legal">{DURUNUBI_CREDIT}, {DURUNUBI_LICENSE}, <span className="nowrap"><A href={DURUNUBI_URL}>두루누비</A></span></p>
          <p data-copy="legal">{BODYPARTS3D_CREDIT}, <span className="nowrap"><A href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</A></span>, <span className="nowrap"><A href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html">BodyParts3D 원본</A></span></p>
          <p><A href="/places/photo-credits/">장소 사진 출처 보기</A></p>
        </section>
      </article>
      <BreadcrumbLd items={[{ name: "오픈소스 라이선스", path: "/licenses/" }]} />
    </PageShell>
  );
}
