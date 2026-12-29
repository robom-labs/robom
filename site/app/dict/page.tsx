// 러닝 사전(/dict/, 대개편 14): 검색(초성 포함) · 오늘의 러닝 용어 · 초보 먼저 + 주제 5 탭. 손님·회원 모두 같은 화면.
// 머리의 [낱말 | 동작](21-W1 · #moves) — 동작 칸은 자리 · 도구 · 부위 · 묶음 · 뜀 없음 거르기와 동작 카드.
// 목록·뜻은 서버에서 굽고, 검색·탭만 브라우저에서 움직인다. 긴 설명은 낱말 쪽(/dict/<id>/)에만 실어 이 쪽을 가볍게.
import { JsonLd } from "@/components/seo/JsonLd";
import { DictBrowser } from "@/components/dict/DictBrowser";
import { DictKinds } from "@/components/kit/DictKinds";
import { DICT_PATH, DICT_SET_ID, dictListMeta } from "@/components/dict/meta";
import { toListItem } from "@/components/dict/search";
import { AppShell } from "@/components/shell";
import { PageHeader } from "@/components/ui";
import { pickTermOfDay } from "@/data/dict/today";
import { BEGINNER_TERMS, TERMS } from "@/data/dict/terms";
import { breadcrumbList } from "@/lib/seo";
import { SITE_ORIGIN } from "@/lib/site";
import "@/components/dict/dict.css";
import "@/components/kit/kit.css"; // ㉑ 키트 CSS 는 쪽에서만 부른다(부품이 여럿 부르면 CSS 만 든 조각 → 배포 404, tests/css-chunk).

export const metadata = dictListMeta();

export default function DictPage() {
  const items = TERMS.map(toListItem);
  // 쪽은 굽는 날 기준으로 하나를 그려 두고, 브라우저가 오늘(한국 날짜) 것으로 다시 고른다.
  const todayId = pickTermOfDay(TERMS, new Date())?.id ?? TERMS[0].id;
  return (
    <AppShell active="dict">
      <PageHeader title="러닝 사전" />
      <DictKinds>
        <p className="dict-lead">러닝 용어 {TERMS.length}개를 쉬운 말로 풀었어요. 초보 먼저 {BEGINNER_TERMS.length}개, 가입 없이 무료</p>
        <DictBrowser items={items} todayId={todayId} />
      </DictKinds>
      <p className="dict-foot">뜻풀이는 로봄이 쉬운 말로 새로 썼어요. 몸이 아프면 쉬고 병원에 가고, 쓰러지거나 숨쉬기 힘들면 바로 119에 전화해요.</p>
      <JsonLd graph={[
        {
          "@type": "DefinedTermSet", "@id": DICT_SET_ID, name: "로봄 러닝 사전", inLanguage: "ko-KR", url: `${SITE_ORIGIN}${DICT_PATH}`,
          description: `러닝 용어 ${TERMS.length}개(훈련, 기록, 장비, 대회, 몸)를 쉬운 한국어로 풀이한 사전`,
          hasDefinedTerm: TERMS.map((term) => ({ "@type": "DefinedTerm", name: term.word, url: `${SITE_ORIGIN}${DICT_PATH}${term.id}/` })),
        },
        breadcrumbList([{ name: "러닝 사전", path: DICT_PATH }]),
      ]} />
    </AppShell>
  );
}
