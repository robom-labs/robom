// 장소 사진 출처(MASTER_PLAN §15-21): 사이트에 띄우는 장소 사진 전부의 지은이·라이선스·원본. CC BY·CC BY-SA 사진의 출처 표시를 한곳에서 찾게 한다.
// 지도 위 코스 선의 출처도 여기에(맨 위 "코스 선" 칸): OpenStreetMap 자료(ODbL 1.0)로 이은 선 · © OpenStreetMap 기여자. 원본은 data/places-courses.json.
// 사진은 라이선스가 분명한 것만: 위키미디어 공용 · Flickr(CC0·퍼블릭 도메인·CC BY·CC BY-SA), 한국관광공사(공공누리 제1유형·제3유형).
// 크기만 줄인 사본(가로 800px)을 사이트에 둔다(자르지 않음). 원본 기록은 data/place-photos.json.
import type { Metadata } from "next";
import { IconExternal } from "@/components/icons";
import { AppShell } from "@/components/shell";
import { A, PageHeader, SectionTitle } from "@/components/ui";
import { DURUNUBI_LICENSE, DURUNUBI_URL, PLACE_COURSES, PLACE_COURSES_AS_OF, PLACE_COURSE_LICENSE_URL } from "@/data/places-courses";
import { PLACES } from "@/data/places";
import { PHOTO_SOURCE_NAME, PLACE_PHOTOS, PLACE_PHOTOS_CHECKED_AT, photoLicenseText, placePhotos, type PlacePhoto } from "@/data/place-photos";
import { SIDO } from "@/data/regions";
import { formatFullDay } from "@/lib/dates";
import { pageMeta } from "@/lib/seo";
import "../places.css";

const withPhotos = PLACES.filter((place) => placePhotos(place.id).length);
const photoCount = Object.values(PLACE_PHOTOS).reduce((sum, list) => sum + list.length, 0);
const courseCount = Object.keys(PLACE_COURSES).length;
const sourceCounts = Object.values(PLACE_PHOTOS).flat().reduce<Record<string, number>>((counts, photo) => ({ ...counts, [photo.source]: (counts[photo.source] ?? 0) + 1 }), {});
const sourceSummary = (Object.keys(PHOTO_SOURCE_NAME) as PlacePhoto["source"][]).filter((source) => sourceCounts[source]).map((source) => `${PHOTO_SOURCE_NAME[source]} ${sourceCounts[source]}`).join(" · ");
const durunubiCount = Object.values(PLACE_COURSES).filter((course) => course.origin === "durunubi").length;
const osmCount = courseCount - durunubiCount;

export const metadata: Metadata = pageMeta({
  title: "장소 사진 출처",
  description: `러닝 코스 사진 ${photoCount}장(${withPhotos.length}곳)의 지은이 · 라이선스 · 원본. 위키미디어 공용 · 한국관광공사(공공누리) · Flickr · 공공기관 누리집. 지도 코스 선 ${courseCount}곳은 © OpenStreetMap 기여자(ODbL) ${osmCount}곳 · 두루누비(한국관광공사) ${durunubiCount}곳.`,
  path: "/places/photo-credits/",
});

export default function PhotoCreditsPage() {
  const groups = SIDO.map((sido) => ({ sido, places: withPhotos.filter((place) => place.sido === sido.name) })).filter((group) => group.places.length);
  return (
    <AppShell active="places">
      <PageHeader
        breadcrumb={[{ label: "러닝 코스", href: "/places/" }, { label: "사진 출처" }]}
        title="장소 사진 출처"
        meta={<>사진 <b className="num">{photoCount}</b>장 · {withPhotos.length}곳 · {sourceSummary}</>}
      />
      <div className="pc-intro">
        <p>사진마다 지은이 · 라이선스 · 원본. 사이트에는 자르지 않고 크기만 줄인 사본(가로 800px).</p>
        <p>CC BY · CC BY-SA는 출처 표시 조건 · CC BY-SA의 같은 조건 공유는 사진 파일에만 · 한국관광공사 사진은 공공누리(제1유형 출처 표시, 제3유형 출처 표시·변경 금지).</p>
        <p>네이버 · 카카오 · 구글 지도 사진은 가져오지 않음.</p>
        <p className="pl-note">확인한 날 {formatFullDay(PLACE_PHOTOS_CHECKED_AT)}</p>
      </div>
      <section className="pc-group" id="courses" aria-labelledby="pc-courses">
        <SectionTitle id="pc-courses">코스 선 <span className="pl-r-n">{courseCount}곳</span></SectionTitle>
        <div className="pc-intro">
          <p>지도 위 코스 선 <span className="num">{osmCount}</span>곳 = OpenStreetMap의 산책로·자전거길·트랙(길이 없으면 경기장 테두리)을 로봄이 이어 그린 선 · © OpenStreetMap 기여자.</p>
          <p>자료 라이선스 <A href={PLACE_COURSE_LICENSE_URL}>ODbL 1.0<IconExternal size={13} /></A> · <A href="https://www.openstreetmap.org/copyright">OpenStreetMap 저작권 안내<IconExternal size={13} /></A> · 다른 지도·앱의 코스는 베끼지 않음.</p>
          <p>코스 선 <span className="num">{durunubiCount}</span>곳 = 한국관광공사 두루누비 코스(공공데이터포털 GPX)의 한 구간 · © 두루누비·한국관광공사 · {DURUNUBI_LICENSE} · <A href={DURUNUBI_URL}>두루누비<IconExternal size={13} /></A></p>
          <p>실내 트랙은 바깥 코스 선 없이 건물 위치만 보임.</p>
          <p className="pl-note">선을 이은 날 {formatFullDay(PLACE_COURSES_AS_OF)}</p>
        </div>
      </section>
      {groups.map(({ sido, places }) => (
        <section key={sido.slug} className="pc-group" aria-labelledby={`pc-${sido.slug}`}>
          <SectionTitle id={`pc-${sido.slug}`}>{sido.name} <span className="pl-r-n">{places.length}곳</span></SectionTitle>
          <ul className="pc-list">
            {places.map((place) => (
              <li key={place.id} className="pc-place" id={`photo-${place.id}`}>
                <h3><A href={`/places/${sido.slug}/#${place.id}`}>{place.name}</A></h3>
                <ol className="pc-photos">
                  {placePhotos(place.id).map((photo, index) => (
                    <li key={photo.src}>
                      <span className="pc-n num">{index + 1}</span>
                      <span className="pc-author">{photo.author}</span>
                      {photo.author !== PHOTO_SOURCE_NAME[photo.source] && <span className="pc-from">{PHOTO_SOURCE_NAME[photo.source]}</span>}
                      <A className="pc-lic" href={photo.licenseUrl}>{photoLicenseText(photo.license)}</A>
                      <A className="pc-src" href={photo.page} aria-label={`${place.name} 사진 ${index + 1} ${PHOTO_SOURCE_NAME[photo.source]} 원본`}>원본<IconExternal size={13} /></A>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </AppShell>
  );
}
