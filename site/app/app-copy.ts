// registry와 분리해 관리하는 로봄(러닝봄) 앱의 고유 역할·마케팅 문구·대표 지표다. 예전 패밀리 앱(야외봄·청약봄·자격증봄)은 사이트에서 뺐다(12/8).
export const appCopy = [
  {
    id: "runningbom",
    prefix: "러닝",
    tagline: "다시 출발선에 서는 날",
    description: "전국 러닝 대회를 빠르게 찾고 접수 시작·마감과 대회일을 챙기는 앱",
    metadataTitle: "러닝봄 | 마라톤 대회 접수 일정과 알림",
    metadataDescription: "전국 마라톤·러닝 대회를 지역과 거리로 찾고, 공식 접수 일정과 시작 알림을 확인하세요.",
    mobileValue: "전국 대회와 접수 일정",
    mobileAction: "대회 찾기",
    tone: "run",
    eyebrow: "저 앞, 다가오는 출발선",
    heroTitle: "대회와 접수 상태를 빠르게 찾습니다.",
    heroBody: "지역과 거리, 접수 상태로 전국 대회를 좁히고 접수 시작·마감과 대회일을 헷갈리지 않게 구분합니다.",
    metrics: [
      { value: "전국", label: "대회 탐색" },
      { value: "지역·거리", label: "빠른 필터" },
      { value: "접수", label: "시작 알림" },
    ],
    highlights: ["빠른 대회 검색", "지역·거리·상태", "공식 접수처"],
  },
] as const;
