// 아픈 낱말 알림 줄(대개편 14): 통증 낱말은 "아프면 쉬고 병원", 응급 낱말은 "바로 119" 를 뜻 바로 아래에 눈에 띄게.
// 색만으로 말하지 않게 아이콘·제목 글자를 같이 쓴다. 119 는 폰에서 바로 걸리게 전화 링크.
import { IconInfo, IconPhone } from "@/components/icons";
import { Button } from "@/components/ui/ds";
import type { DictCare } from "@/data/dict/types";

export const CARE_TEXT: Record<DictCare, { title: string; text: string }> = {
  clinic: { title: "아프면 쉬고, 병원에 가요", text: "통증이 며칠 넘게 가거나 점점 심해지면 달리기를 멈추고 진료를 받아요." },
  emergency: { title: "응급이면 바로 119", text: "쓰러지거나 정신이 흐리거나 숨쉬기 힘들면 달리기를 멈추고 바로 119에 전화해요. 아프면 쉬고 병원에 가요." },
};

export function CareNote({ care }: { care: DictCare }) {
  const copy = CARE_TEXT[care];
  return (
    <div className="dict-care" data-care={care} role="note" aria-label={copy.title}>
      <span className="dict-care-ic" aria-hidden="true">{care === "emergency" ? <IconPhone size={22} /> : <IconInfo size={22} />}</span>
      <div className="dict-care-body">
        <b className="dict-care-title">{copy.title}</b>
        <p className="dict-care-text">{copy.text}</p>
        {care === "emergency" && <Button href="tel:119" variant="secondary" size="sm" icon={<IconPhone size={18} />} className="dict-care-call">119 전화하기</Button>}
      </div>
    </div>
  );
}
