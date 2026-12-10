// 장소 사진과 출처(대개편 0-B 에서 data/places.ts 에서 떼어 냄). 사진 출처 목록이 커서(원본 788KB, 묶음 347KB)
// 장소 목록·거리만 쓰는 화면(오늘·모임·알림 종 등)에는 싣지 않는다. 사진을 그리는 화면만 이 파일을 부른다.
import photosRaw from "./place-photos.json";

// ── 장소 사진(§15-21): 258곳 모두 3~4장. 라이선스가 분명한 사진만 — 위키미디어 공용(CC0·퍼블릭 도메인·CC BY·CC BY-SA),
// 한국관광공사 관광정보·관광사진(공공누리 제1유형, 제3유형은 자르지 않고 크기만 줄임), Flickr(CC0·CC BY·CC BY-SA, Openverse로 찾음).
// 원본 기록은 data/place-photos.json, 파일은 public/places/photos/(가로 800px webp + 사진마다 160px 작은 사진).
// 사람이 한 장씩 보고 고름(robom-site-work/place-photos/CHECK_NOTES.md · REPORT.md). 네이버·카카오·구글 사진은 쓰지 않는다.
// 사진마다 지은이·라이선스·원본 주소를 같이 보여 준다(/places/photo-credits/).
export const PHOTO_LICENSES = ["CC0 1.0", "Public Domain", "CC BY 2.0", "CC BY 2.5", "CC BY 3.0", "CC BY 4.0", "CC BY-SA 2.0", "CC BY-SA 2.5", "CC BY-SA 3.0", "CC BY-SA 3.0 de", "CC BY-SA 4.0", "KOGL Type 1", "KOGL Type 3"] as const;
export type PhotoLicense = (typeof PHOTO_LICENSES)[number];
export const PHOTO_SOURCES = ["wikimedia", "kto", "kto-gallery", "flickr", "public"] as const;
export type PhotoSource = (typeof PHOTO_SOURCES)[number];

export type PlacePhoto = {
  /** 사이트 안 주소(/places/photos/<장소>-<n>.webp). 남의 서버에 직접 걸지 않는다. */
  src: string;
  w: number;
  h: number;
  /** 목록 카드·작은 사진 줄용 160px 작은 사진(/places/photos/<장소>-<n>-t.webp). */
  thumb: string;
  /** 어디서 왔나: 위키미디어 공용 · 한국관광공사 관광정보 · 한국관광공사 관광사진 · Flickr · 공공기관 누리집(공공누리 제1유형). */
  source: PhotoSource;
  author: string;
  license: PhotoLicense;
  licenseUrl: string;
  /** 원본 쪽(위키미디어 파일 쪽 · 한국관광공사 원본 사진 주소 · Flickr 사진 쪽). */
  page: string;
  title: string;
  /** "contain" = 자르지 말고 통째로(공공누리 제3유형: 변경 금지). */
  fit?: "contain";
};

const photoData = photosRaw as { source: string; checkedAt: string; photos: Record<string, PlacePhoto[]> };
export const PLACE_PHOTOS: Readonly<Record<string, readonly PlacePhoto[]>> = photoData.photos;
export const PLACE_PHOTOS_CHECKED_AT = photoData.checkedAt;
const NO_PHOTOS: readonly PlacePhoto[] = [];

/** 그 장소의 사진(첫 장 = 달리는 곳이 가장 넓게 보이는 사진). 없으면 빈 목록. */
export function placePhotos(id: string): readonly PlacePhoto[] {
  return PLACE_PHOTOS[id] ?? NO_PHOTOS;
}

/** 라이선스 표시 이름. */
export function photoLicenseText(license: PhotoLicense) {
  if (license === "Public Domain") return "퍼블릭 도메인";
  if (license === "KOGL Type 1") return "공공누리 제1유형";
  if (license === "KOGL Type 3") return "공공누리 제3유형";
  return license;
}

/** 출처 이름. */
export const PHOTO_SOURCE_NAME: Readonly<Record<PhotoSource, string>> = {
  wikimedia: "위키미디어 공용",
  kto: "한국관광공사",
  "kto-gallery": "한국관광공사 관광사진",
  flickr: "Flickr",
  public: "공공기관 누리집",
};

/**
 * 사진 아래 출처 한 줄.
 * 위키미디어·Flickr: "사진 © 지은이 · CC BY-SA 4.0 · 위키미디어 공용"(저작권을 내려놓은 CC0·퍼블릭 도메인은 © 없이).
 * 한국관광공사: "사진 한국관광공사 · 공공누리 제1유형", 관광사진은 "사진 한국관광공사 관광사진 (촬영 이름) · 공공누리 제1유형".
 * 공공기관 누리집: "사진 기관 이름 · 공공누리 제1유형".
 */
export function photoCredit(photo: Pick<PlacePhoto, "author" | "license" | "source">) {
  const license = photoLicenseText(photo.license);
  if (photo.source === "kto") return `사진 한국관광공사 · ${license}`;
  if (photo.source === "public") return `사진 ${photo.author} · ${license}`;
  if (photo.source === "kto-gallery") return `사진 한국관광공사 관광사진${photo.author && photo.author !== "한국관광공사" ? ` (촬영 ${photo.author})` : ""} · ${license}`;
  const free = photo.license === "CC0 1.0" || photo.license === "Public Domain";
  return `사진 ${free ? "" : "© "}${photo.author} · ${license} · ${PHOTO_SOURCE_NAME[photo.source]}`;
}
