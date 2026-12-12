// 인증 카드(러닝 공유 카드) 계산 한 벌 — 사이트 · 앱이 같이 써요(20-P1 · REVISION_v24 §63-A · §63-3 · §63-4).
// 순수 TypeScript: React · Next · DOM · window · fetch · Node 전용 기능 없음 · 시계를 읽지 않음(날짜는 넘겨받음) · 이 폴더 밖을 불러오지 않음.
// 그리기(SVG · 그림 파일)는 시안 오케이(20-C3) 뒤에 따로.
export * from "./types";
export { dayText, kmCardText, kmTitleText, minutesText, paceText, parseDay, timeText, weekdayKo } from "./format";
export { autoTitle, cleanText, clipTitle, KIND_LABEL, raceTitleText, TITLE_MAX, type TitleInput, type TitleItem } from "./title";
export { extraTrim, fnv1a, maskRoute, DEFAULT_TRIM, ROUTE_MAX_POINTS, ROUTE_MIN_LEFT, ROUTE_MIN_M, SIMPLIFY_M, type DevicePoint, type MaskOptions, type MaskReason, type MaskResult } from "./route";
export { CARD_MAX_BYTES, checkCard, DATE_MIN, forbiddenKey, koreaDay, LABEL_MAX, utf8Bytes, type CheckOptions, type CheckResult } from "./check";
export { CARD_SIZES, layoutCard, ROUTE_FILL, routeToCard, sideInk, type CardLayout, type LayoutFace, type CardSize, type LayoutInput, type Rect } from "./layout";
