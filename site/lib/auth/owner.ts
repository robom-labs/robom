// 이 기기에 둔 것(기록 · 훈련 · 설정)이 누구 것인지 정하는 곳. 로그아웃 없이 로그인이 풀린 뒤 다른 계정으로 들어오면
// 앞사람 것을 지우지 않고 그 회원 번호가 붙은 한 칸(robom:kept:<회원 번호>)으로 통째로 옮긴다. 그 계정으로 돌아오면 그대로 되돌린다.
//
// 지키는 것: ① 한 칸에 먼저 적고 다시 읽어 맞을 때만 원래 자리를 비운다. ② 못 적으면 아무것도 안 바꾸고 false(부르는 쪽이 로그인을 멈춘다).
// ③ 중간에 꺼져도 잃지 않는다: 주인 칸(robom:owner:v1)이 "-번호"면 "그 번호의 칸이 다 있고 원래 자리는 치우는 중"이라 다음에 이어서 치운다.
export const OWNER_KEY = "robom:owner:v1";
export const KEPT_PREFIX = "robom:kept:";

type Area = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;
type Values = Record<string, string>;
type Kept = { v: 1; local: Values; tab: Values };
export type Areas = { local: Area; tab: Area; /** 사람에 딸린 것인가(로그인 표시와 주인 칸은 빼고). */ mine: (key: string) => boolean };
export type Settled = "same" | "changed" | "full";

const MOVED = "-";
const keptKey = (user: string) => `${KEPT_PREFIX}${user}`;
export const ownerId = (value: string | null) => (value?.startsWith(MOVED) ? value.slice(MOVED.length) : value) || null;

function keysOf(area: Area) {
  const keys: string[] = [];
  for (let index = 0; index < area.length; index += 1) { const key = area.key(index); if (key) keys.push(key); }
  return keys;
}
function take(area: Area, mine: Areas["mine"]): Values {
  const out: Values = {};
  for (const key of keysOf(area)) if (mine(key)) out[key] = area.getItem(key) ?? "";
  return out;
}
const clear = (area: Area, mine: Areas["mine"]) => { for (const key of keysOf(area)) if (mine(key)) area.removeItem(key); };

/** 적고 다시 읽어 같은지 본다. */
function put(area: Area, key: string, value: string) {
  try { area.setItem(key, value); return area.getItem(key) === value; } catch { return false; }
}
function readKept(local: Area, user: string): Kept | null {
  try {
    const data = JSON.parse(local.getItem(keptKey(user)) ?? "null") as Kept | null;
    return data && typeof data === "object" && data.local && typeof data.local === "object" ? { v: 1, local: data.local, tab: data.tab ?? {} } : null;
  } catch { return null; }
}

/** 기록과 날짜별 훈련: 따로 둔 것에 손님 때 적은 것을 더한다(같은 번호는 따로 둔 쪽). 다른 칸은 따로 둔 쪽이 이긴다. */
function join(kept: string, guest: string) {
  try {
    const a = JSON.parse(kept) as Record<string, unknown>, b = JSON.parse(guest) as Record<string, unknown>;
    for (const [name, list] of Object.entries(b)) {
      const own = a[name];
      if (!Array.isArray(list) || (own !== undefined && !Array.isArray(own))) continue;
      const base = (own ?? []) as { id?: unknown }[], ids = new Set(base.map((item) => item?.id));
      a[name] = [...base, ...(list as { id?: unknown }[]).filter((item) => item?.id !== undefined && !ids.has(item.id))];
    }
    return JSON.stringify(a);
  } catch { return kept; }
}
const JOINED = new Set(["robom:log:v1", "robom:days:v1"]);

/** 옮기다 꺼졌으면(주인 칸이 "-번호") 그 번호의 칸이 온전하니 자리만 치운다. */
function finish({ local, mine }: Areas): boolean {
  const owner = local.getItem(OWNER_KEY);
  if (!owner?.startsWith(MOVED)) return false;
  if (readKept(local, ownerId(owner) ?? "")) clear(local, mine);
  local.removeItem(OWNER_KEY);
  return true;
}

/** 지금 자리에 있는 것을 주인의 칸으로 옮기고 자리를 비운다. 주인이 없으면 할 일 없음. */
export function setAside(areas: Areas): boolean {
  if (finish(areas)) return true;
  const { local, tab, mine } = areas, who = local.getItem(OWNER_KEY), owner = who;
  if (!who) return true;
  const before = local.getItem(keptKey(who));
  const blob = JSON.stringify({ v: 1, local: take(local, mine), tab: take(tab, mine) } satisfies Kept);
  if (!put(local, keptKey(who), blob) || !put(local, OWNER_KEY, MOVED + who)) {
    try {
      if (before === null) local.removeItem(keptKey(who)); else local.setItem(keptKey(who), before);
      if (owner === null) local.removeItem(OWNER_KEY); else local.setItem(OWNER_KEY, owner);
    } catch { /* 원래 자리는 그대로 */ }
    return false;
  }
  clear(local, mine);
  clear(tab, mine);
  local.removeItem(OWNER_KEY);
  return true;
}

/** user 의 칸에 둔 것을 원래 자리로. 그 사이 손님으로 적은 기록은 더한다. */
function bringBack({ local, tab, mine }: Areas, user: string, kept: Kept): boolean {
  const guest = take(local, mine);
  const all: Values = { ...guest, ...kept.local };
  for (const key of JOINED) if (guest[key] !== undefined && kept.local[key] !== undefined) all[key] = join(kept.local[key], guest[key]);
  const tabAll: Values = { ...take(tab, mine), ...kept.tab };
  // 합친 것을 칸에 먼저 적어 두면 되돌리다 꺼져도 다시 할 수 있다.
  if (Object.keys(guest).length && !put(local, keptKey(user), JSON.stringify({ v: 1, local: all, tab: tabAll } satisfies Kept))) return false;
  if (!put(local, OWNER_KEY, MOVED + user)) return false;
  clear(local, mine);
  const done = Object.entries(all).every(([key, value]) => put(local, key, value)) && put(local, OWNER_KEY, user);
  if (!done) { clear(local, mine); local.removeItem(OWNER_KEY); return false; } // 칸에 그대로 있다
  clear(tab, mine);
  for (const [key, value] of Object.entries(tabAll)) put(tab, key, value);
  local.removeItem(keptKey(user));
  return true;
}

/** 이 탭에만 둔 것(쓰다 만 글)이 다른 사람 것이면: 그 사람의 칸이 있으면 거기에 더하고 이 탭에서는 치운다. */
export function leaveTab({ local, tab, mine }: Areas, user: string | null): boolean {
  const who = tab.getItem(OWNER_KEY);
  if (!who || who === user) return false;
  const values = take(tab, mine), kept = readKept(local, who);
  if (kept && Object.keys(values).length) put(local, keptKey(who), JSON.stringify({ ...kept, tab: { ...kept.tab, ...values } } satisfies Kept));
  clear(tab, mine);
  tab.removeItem(OWNER_KEY);
  return true;
}

/** 로그인한 사람에게 자리를 맞춘다. 손님이 쓰던 것은 처음 로그인한 사람 것이 된다. */
export function settle(areas: Areas, user: string): Settled {
  const { local, tab } = areas;
  let changed = finish(areas), owner = local.getItem(OWNER_KEY);
  if (owner && owner !== user) {
    if (!setAside(areas)) return "full";
    tab.removeItem(OWNER_KEY);
    owner = null;
    changed = true;
  }
  if (leaveTab(areas, user)) changed = true;
  const kept = readKept(local, user);
  if (owner === user) { if (kept) local.removeItem(keptKey(user)); } // 원래 자리가 온전한 때만 주인 칸이 이 번호다
  else if (kept) {
    if (!bringBack(areas, user, kept)) return "full";
    changed = true;
  } else if (!put(local, OWNER_KEY, user)) return "full"; // 누구 것인지 못 적으면 다음 계정이 물려받는다
  put(tab, OWNER_KEY, user);
  return changed ? "changed" : "same";
}
