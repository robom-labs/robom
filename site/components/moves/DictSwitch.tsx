// 러닝 사전 안 넘김(⑱-17): 낱말 · 동작 · 루틴. 주소가 다른 쪽 사이라 LinkTabs(지금 쪽은 aria-current).
import { LinkTabs } from "@/components/ui/ds";
import { TERMS } from "@/data/dict/terms";
import { MOVES, MOVES_PATH, ROUTINE_LIST, ROUTINES_PATH } from "@/lib/moves";

export function DictSwitch({ current }: { current: "/dict/" | typeof MOVES_PATH | typeof ROUTINES_PATH }) {
  return (
    <LinkTabs
      className="dict-switch"
      label="러닝 사전 묶음"
      current={current}
      items={[
        { href: "/dict/", label: `낱말 ${TERMS.length}` },
        { href: MOVES_PATH, label: `동작 ${MOVES.length}` },
        { href: ROUTINES_PATH, label: `루틴 ${ROUTINE_LIST.length}` },
      ]}
    />
  );
}
