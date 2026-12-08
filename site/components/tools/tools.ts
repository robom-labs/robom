// 러닝 도구(REVISION §56, 12/8 피리님 "대회 아래 도구는 대회와 상관없으니 따로 묶음"). 왼쪽 메뉴 "러닝 도구" = /tools/.
// 도구가 늘면 이 목록에만 더한다(모음 쪽 카드 · 도구 쪽 아래 줄이 같이 바뀜).
export type RunningTool = { href: string; title: string; sub: string; about: string };

export const RUNNING_TOOLS: readonly RunningTool[] = [
  { href: "/tools/pace/", title: "페이스 계산기", sub: "목표 기록 → 1km 페이스 · 구간 시각", about: "풀·하프·10K·5K 목표 기록을 넣으면 1km 평균 페이스와 5km마다 지나는 시각이 나와요." },
  { href: "/guide/what-to-wear/", title: "기온별 러닝 복장", sub: "체감 온도 12단계 옷차림", about: "체감 온도에 맞춘 윗옷·아래옷·장갑·모자. 로봄 오늘 화면과 같은 기준이에요." },
];
