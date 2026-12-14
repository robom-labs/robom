// "나" 화면(폰) 전체 메뉴 고르기(⑲ 62-2 ④ — 옛 "전체" 시트를 합침). 메뉴 목록(nav.tsx NAV_*)은 읽기만 한다.
// = 아래 탭에 없는 칸(러닝 코스 · 러닝 도구 · 러닝 사전 · 게시판 …) + 모임 안의 칸(톡방 · 피드 …). "나" 묶음(내 정보 · 설정 · 고객센터)은 ⑤ 줄에 따로.
export type HubEntry = { key: string; label: string; href: string; icon?: string; subs?: readonly { key: string; label: string; href: string; gate?: string }[] };
export type HubGroup = { label: string; items: readonly HubEntry[] };
/** gate = 서버 스위치를 따르는 칸(⑲ 게시판). 그리는 쪽이 useGateOpen 으로 거른다. */
export type HubItem = { key: string; label: string; href: string; icon?: string; sub?: string; gate?: string };

export function hubMenu(groups: readonly HubGroup[], tabs: readonly string[], opts: { skip: readonly string[]; subsOf: readonly string[] }): HubItem[] {
  const out: HubItem[] = [];
  for (const group of groups) {
    for (const entry of group.items) {
      if (opts.skip.includes(entry.key)) continue;
      if (!tabs.includes(entry.key)) { out.push({ key: entry.key, label: entry.label, href: entry.href, icon: entry.icon }); continue; }
      if (!opts.subsOf.includes(entry.key)) continue;
      for (const sub of entry.subs ?? []) if (sub.href !== entry.href) out.push({ key: `${entry.key}-${sub.key}`, label: sub.label, href: sub.href, sub: sub.key, ...(sub.gate ? { gate: sub.gate } : {}) });
    }
  }
  return out;
}
