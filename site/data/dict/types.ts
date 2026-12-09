// 러닝 사전 낱말의 모양. 이 파일은 다른 모듈을 부르지 않는다(시험에서 node 로 바로 읽는다).
// 0-A 의 낱말 팝업 부품 Term 과 약속한 칸 {id, word, short, long?, topic} 을 그대로 포함하고, 사전 쪽에 쓸 칸을 더한다.

/** 주제 5개. 사전 쪽 탭 순서도 이 순서. */
export type DictTopic = "training" | "record" | "gear" | "race" | "body";

/** 초보 먼저(beginner) / 조금 익숙해진 뒤(intermediate). */
export type DictLevel = "beginner" | "intermediate";

/**
 * 몸이 아픈 것과 이어진 낱말 표시.
 * - clinic: 뜻풀이 끝에 "아프면 쉬고, 오래가면 병원" 문장이 들어 있다.
 * - emergency: 뜻풀이 안에 "바로 119" 문장이 들어 있다.
 */
export type DictCare = "clinic" | "emergency";

export type DictTerm = {
  /** 영문 소문자 슬러그. 주소 `/dict/<id>/` 와 팝업 연결(data-term)에 쓴다. 한 번 정하면 바꾸지 않는다. */
  id: string;
  /** 화면에 보이는 낱말(대표 표기). */
  word: string;
  /** 같은 뜻의 다른 표기. 검색과 본문 밑줄 둘 다에 쓴다. */
  aliases: string[];
  /** 검색에서만 찾고 본문 밑줄은 치지 않는 말(다른 뜻으로도 흔히 쓰이는 말). */
  searchOnly?: string[];
  /** 한 줄 뜻(25자 안팎, 해요체). 팝업 첫 줄. */
  short: string;
  /** 3~5문장 풀이: 왜 중요한지 · 예시 숫자 · 초보 팁. 사전 낱말 쪽 본문. */
  long: string;
  topic: DictTopic;
  level: DictLevel;
  /** 이어 보기. 모두 이 사전 안의 id. */
  related: string[];
  care?: DictCare;
  /** 숫자의 근거가 된 곳의 이름만(문장을 옮기지 않는다). */
  source?: string;
  /**
   * 본문 자동 밑줄 여부를 직접 정할 때. 안 적으면 규칙대로:
   * 한글 두 글자 이하 낱말은 밑줄 안 침(다른 말에 잘못 걸리기 쉬움), 나머지는 침.
   */
  autoLink?: boolean;
};

export const DICT_TOPICS: readonly { id: DictTopic; label: string; hint: string }[] = [
  { id: "training", label: "훈련", hint: "어떻게 달리나요" },
  { id: "record", label: "기록", hint: "숫자 읽는 법" },
  { id: "gear", label: "장비", hint: "신발·옷·시계" },
  { id: "race", label: "대회", hint: "신청부터 결승까지" },
  { id: "body", label: "몸", hint: "통증·회복·먹기" },
];

export const DICT_LEVEL_LABEL: Record<DictLevel, string> = {
  beginner: "초보 먼저",
  intermediate: "익숙해지면",
};
