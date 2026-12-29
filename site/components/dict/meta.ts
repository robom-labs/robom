// 러닝 사전 쪽 제목·설명(검색·공유용, 대개편 14). 낱말 쪽 설명은 한 줄 뜻 + 긴 설명 첫 문장(160자 안쪽).
import type { Metadata } from "next";
import type { GlyphName } from "@/components/icons";
import type { DictTerm, DictTopic } from "@/data/dict/types";
import { DICT_LEVEL_LABEL, DICT_TOPICS } from "@/data/dict/types";
import { pageMeta } from "@/lib/seo";
import { termDescription, termTitle } from "./describe";
import { SITE_ORIGIN } from "@/lib/site";

export const DICT_PATH = "/dict/";
export const DICT_SET_ID = `${SITE_ORIGIN}${DICT_PATH}#set`;
export const termPath = (id: string) => `${DICT_PATH}${id}/`;
/** 주제 아이콘(서버 부품용 — ds 의 TERM_TOPIC 은 "use client" 파일이라 서버에서는 값으로 못 읽는다). */
export const TOPIC_GLYPH: Record<DictTopic, GlyphName> = { training: "dictTraining", record: "dictRecord", gear: "dictGear", race: "dictRace", body: "dictBody" };
export const topicLabel = (term: Pick<DictTerm, "topic">) => DICT_TOPICS.find((topic) => topic.id === term.topic)?.label ?? "";

export function dictListMeta(): Metadata {
  return pageMeta({
    title: "러닝 용어 사전, 쉬운 말로 풀이",
    description: "페이스, 롱런, 인터벌, 케이던스, 하프, 족저근막염… 달리기 용어를 쉬운 한국어로 풀었어요. 초성으로 찾고, 초보 먼저 볼 낱말과 훈련, 기록, 장비, 대회, 몸 주제별로 봐요.",
    path: DICT_PATH,
  });
}

export function termMeta(term: DictTerm): Metadata {
  return pageMeta({ title: termTitle(term), description: termDescription(term), path: termPath(term.id) });
}

export const levelLabel = (term: Pick<DictTerm, "level">) => DICT_LEVEL_LABEL[term.level];
