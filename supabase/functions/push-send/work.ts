// 보낼 알림을 받아 FCM 으로 하나씩 보내고, 보낸 것과 없어진 기기를 알린다. 바깥 것(db, send)을 받아 써서 시험할 수 있다.
export type PushRow = { id: number; token: string; title: string; body: string; url: string; topic: string };
export type PushDb = { rpc(name: string, args: Record<string, unknown>): Promise<{ data: unknown; error: unknown }> };
/** ok = 보냄 · gone = 앱을 지운 기기 · retry = 잠깐 안 됨(다음에 다시) · bad = 보내도 안 되는 것 */
export type Sent = "ok" | "gone" | "retry" | "bad";
const SIZE = 100, ROUNDS = 5, AT_ONCE = 20;

/** 한 번 쓰는 표가 맞을 때만. 응답과 기록에 토큰이나 알림 글을 넣지 않는다. */
export async function work(db: PushDb, send: (row: PushRow) => Promise<Sent>, capability: unknown): Promise<{ status: number; sent: number; gone: number; left: number }> {
  const none = (status: number) => ({ status, sent: 0, gone: 0, left: 0 });
  if (typeof capability !== "string" || !/^[a-f0-9]{64}$/.test(capability)) return none(401);
  const claim = await db.rpc("push_claim", { p_capability: capability });
  if (claim.error) return none(503);
  if (claim.data !== true) return none(401);
  let sent = 0, gone = 0, left = 0;
  for (let round = 0; round < ROUNDS; round += 1) {
    const taken = await db.rpc("push_take", { p_limit: SIZE });
    if (taken.error) return { status: 503, sent, gone, left };
    const rows = (taken.data as PushRow[] | null) ?? [];
    if (!rows.length) break;
    const done: number[] = [], dead: number[] = [];
    for (let at = 0; at < rows.length; at += AT_ONCE) await Promise.all(rows.slice(at, at + AT_ONCE).map(async (row) => {
      const how = await send(row).catch((): Sent => "retry");
      if (how === "ok" || how === "bad") done.push(row.id);
      if (how === "gone") dead.push(row.id);
      if (how === "ok") sent += 1; else if (how === "gone") gone += 1; else left += 1;
    }));
    if ((await db.rpc("push_done", { p_sent: done, p_gone: dead })).error) return { status: 503, sent, gone, left };
    if (rows.length < SIZE) break;
  }
  return { status: 200, sent, gone, left };
}

/** FCM v1 에 보낼 꼴. 방마다 알림 하나로 모인다(tag). 누르면 앱이 url 을 연다. */
export const messageOf = (row: PushRow) => ({
  message: {
    token: row.token, notification: { title: row.title, body: row.body }, data: { url: row.url },
    android: { priority: "HIGH", ttl: "21600s", notification: { channel_id: row.topic === "talk" ? "talk" : "meetup", tag: row.url } },
  },
});
export const resultOf = (status: number, code: string): Sent => (status >= 200 && status < 300 ? "ok" : status === 404 || code === "UNREGISTERED" ? "gone" : status === 429 || status >= 500 || status === 401 ? "retry" : "bad");
