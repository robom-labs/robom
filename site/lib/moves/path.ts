// 동작 쪽 주소(자료를 부르지 않는 파일 — 사전 › 동작 카드가 가볍게 불러요).
export const DICT_PATH = "/dict/";
/** 동작 목록 = 러닝 사전의 동작 칸(DictKinds 의 #moves). */
export const MOVES_LIST_HREF = "/dict/#moves";
export const MOVES_PATH = "/dict/moves/";
export const movePath = (id: string) => `${MOVES_PATH}${id}/`;
