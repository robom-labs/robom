// 사이트 이모티콘(세트 × 번호, public/stickers/<set>/<nn>.svg) ↔ 서버 stickers.id.
// 서버 세트 id 는 migration 이 넣은 8개 중 1단계 4개: shoe-friends · weather-friends · race-day · meetup-hello.
// 그림 줄은 운영자가 admin_upsert_sticker(id, set_id, asset_path, label) 로 넣는다 — id 는 "<세트>-<두 자리 번호>"(예 shoe-01).
// LIVE_WIRING_NOTES.md 에 넣을 SQL 이 있다(stickerSeedSql).

export type SiteStickerSet = "shoe" | "weather" | "race" | "meetup" | "sweaty" | "react" | "excuse";
export const SERVER_STICKER_SET: Record<SiteStickerSet, string> = {
  shoe: "shoe-friends", weather: "weather-friends", race: "race-day", meetup: "meetup-hello",
  sweaty: "sweaty-runner", react: "reaction-king", excuse: "excuse-boss",
};
/** migration 씨앗에 없는 세트(사이트가 12/6 에 더한 3세트). 씨앗 SQL 이 세트 줄도 같이 넣는다(자료 줄만, 표 모양은 그대로). */
const NEW_SETS: Partial<Record<SiteStickerSet, { title: string; sort: number }>> = {
  sweaty: { title: "땀범벅 러너", sort: 9 }, react: { title: "리액션 왕", sort: 10 }, excuse: { title: "핑계 대장", sort: 11 },
};

const pad = (n: number) => String(n).padStart(2, "0");

export function stickerServerId(set: SiteStickerSet, n: number): string {
  return `${set}-${pad(n)}`;
}

export function stickerFromServerId(id: string | null | undefined): { set: SiteStickerSet; n: number } | null {
  const match = /^(shoe|weather|race|meetup|sweaty|react|excuse)-(\d{2})$/.exec(id ?? "");
  return match ? { set: match[1] as SiteStickerSet, n: Number(match[2]) } : null;
}

export const stickerAssetPath = (set: SiteStickerSet, n: number) => `stickers/${set}/${pad(n)}.svg`;

/** 스테이징·운영 SQL 편집기(관리자 연결)에서 한 번 돌릴 SQL. admin_upsert_sticker 와 같은 줄을 직접 넣는다(SQL 편집기에는 auth.uid() 가 없음). */
export function stickerSeedSql(items: { set: SiteStickerSet; n: number; label: string | null }[]): string {
  const quote = (text: string) => `'${text.replace(/'/g, "''")}'`;
  const values = items.map((item) => `  (${quote(stickerServerId(item.set, item.n))}, ${quote(SERVER_STICKER_SET[item.set])}, ${quote(stickerAssetPath(item.set, item.n))}, ${item.label ? quote(item.label.slice(0, 12)) : "null"}, ${item.n}, 'ACTIVE')`);
  const sets = [...new Set(items.map((item) => SERVER_STICKER_SET[item.set]))];
  const newSets = [...new Set(items.map((item) => item.set))].filter((set) => NEW_SETS[set]);
  const setRows = newSets.map((set) => `  (${quote(SERVER_STICKER_SET[set])}, ${quote(NEW_SETS[set]!.title)}, ${NEW_SETS[set]!.sort}, 1, 'HIDDEN')`);
  return [
    ...(setRows.length ? ["insert into public.sticker_sets(id, title, sort_order, stage, status) values", `${setRows.join(",\n")}`, "on conflict (id) do nothing;"] : []),
    "insert into public.stickers(id, set_id, asset_path, label, sort_order, status) values",
    `${values.join(",\n")}`,
    "on conflict (id) do update set set_id = excluded.set_id, asset_path = excluded.asset_path, label = excluded.label, sort_order = excluded.sort_order, status = excluded.status;",
    `update public.sticker_sets set status = 'ACTIVE' where id in (${sets.map(quote).join(", ")});`,
  ].join("\n");
}
