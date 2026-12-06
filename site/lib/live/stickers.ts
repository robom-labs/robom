// 사이트 이모티콘(세트 × 번호, public/stickers/<set>/<nn>.svg) ↔ 서버 stickers.id.
// 서버 세트 id: migration 이 넣은 1단계 4세트는 그 이름(shoe-friends · weather-friends · race-day · meetup-hello),
// 그 뒤 사이트가 더한 세트(땀범벅 러너 등)는 "<사이트 세트>-set". 씨앗 SQL 이 없는 세트 줄을 같이 넣는다(자료 줄만, 표 모양은 그대로).
// 그림 줄 id 는 "<사이트 세트>-<두 자리 번호>"(예 shoe-01). LIVE_WIRING_NOTES.md · robom-site-work/live/sticker-seed.sql.

/** 사이트 세트 이름(data/meet-stickers.json 의 set). 소문자 영어만. */
export type SiteStickerSet = string;

/** migration 씨앗에 이미 있는 세트. */
const MIGRATION_SETS: Record<string, string> = { shoe: "shoe-friends", weather: "weather-friends", race: "race-day", meetup: "meetup-hello" };

export function serverStickerSet(set: SiteStickerSet): string {
  return MIGRATION_SETS[set] ?? `${set}-set`;
}
/** 앞의 4세트(시험·문서에서 쓰는 표). */
export const SERVER_STICKER_SET = MIGRATION_SETS;

const pad = (n: number) => String(n).padStart(2, "0");

export function stickerServerId(set: SiteStickerSet, n: number): string {
  return `${set}-${pad(n)}`;
}

export function stickerFromServerId(id: string | null | undefined): { set: SiteStickerSet; n: number } | null {
  const match = /^([a-z]{2,20})-(\d{2})$/.exec(id ?? "");
  return match ? { set: match[1], n: Number(match[2]) } : null;
}

export const stickerAssetPath = (set: SiteStickerSet, n: number) => `stickers/${set}/${pad(n)}.svg`;

/**
 * 스테이징·운영 SQL 편집기(관리자 연결)에서 한 번 돌릴 SQL. admin_upsert_sticker 와 같은 줄을 직접 넣는다(SQL 편집기에는 auth.uid() 가 없음).
 * setTitles 는 사이트 세트 → 이름(새 세트 줄에 씀). 새 세트의 sort_order 는 9 부터(migration 은 1~8).
 */
export function stickerSeedSql(items: { set: SiteStickerSet; n: number; label: string | null }[], setTitles: Record<string, string> = {}): string {
  const quote = (text: string) => `'${text.replace(/'/g, "''")}'`;
  const values = items.map((item) => `  (${quote(stickerServerId(item.set, item.n))}, ${quote(serverStickerSet(item.set))}, ${quote(stickerAssetPath(item.set, item.n))}, ${item.label ? quote(item.label.slice(0, 12)) : "null"}, ${item.n}, 'ACTIVE')`);
  const sets = [...new Set(items.map((item) => item.set))];
  const newSets = sets.filter((set) => !MIGRATION_SETS[set]);
  const setRows = newSets.map((set, index) => `  (${quote(serverStickerSet(set))}, ${quote((setTitles[set] ?? set).slice(0, 30))}, ${9 + index}, 1, 'HIDDEN')`);
  return [
    ...(setRows.length ? ["insert into public.sticker_sets(id, title, sort_order, stage, status) values", `${setRows.join(",\n")}`, "on conflict (id) do nothing;"] : []),
    "insert into public.stickers(id, set_id, asset_path, label, sort_order, status) values",
    `${values.join(",\n")}`,
    "on conflict (id) do update set set_id = excluded.set_id, asset_path = excluded.asset_path, label = excluded.label, sort_order = excluded.sort_order, status = excluded.status;",
    `update public.sticker_sets set status = 'ACTIVE' where id in (${sets.map((set) => quote(serverStickerSet(set))).join(", ")});`,
  ].join("\n");
}
