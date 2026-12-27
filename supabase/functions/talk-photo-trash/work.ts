// 지울 톡 사진과 피드 사진을 받아 저장소에서 지우고, 지운 것만 끝났다고 알린다. 바깥 것(db)을 받아 써서 시험할 수 있다.
export type TrashDb = {
  rpc(name: string, args: Record<string, unknown>): Promise<{ data: unknown; error: unknown }>;
  remove(bucket: string, paths: string[]): Promise<{ error: unknown }>;
};
export const BUCKET = "runningbom-talk", FEED_BUCKET = "runningbom-posts";
const SIZE = 100, ROUNDS = 10;

/** 한 번 쓰는 표가 맞을 때만 일한다. 응답과 기록에 파일 이름을 넣지 않는다. */
export async function work(db: TrashDb, capability: unknown): Promise<{ status: number; removed: number; failed: number }> {
  if (typeof capability !== "string" || !/^[a-f0-9]{64}$/.test(capability)) return { status: 401, removed: 0, failed: 0 };
  const claim = await db.rpc("photo_trash_claim", { p_capability: capability });
  if (claim.error) return { status: 503, removed: 0, failed: 0 };
  if (claim.data !== true) return { status: 401, removed: 0, failed: 0 };
  let removed = 0;
  const bad = new Set<string>();
  // 피드 사진은 지운 것을 따로 알리지 않는다: 파일이 남아 있으면 다음 번 목록에 다시 나온다.
  for (const [bucket, take, done] of [[BUCKET, "photo_trash_take", "photo_trash_done"], [FEED_BUCKET, "feed_photo_trash_take", ""]] as const) {
    const seen = new Set<string>();
    for (let round = 0; round < ROUNDS; round += 1) {
      const taken = await db.rpc(take, { p_limit: SIZE });
      // 피드 쪽 SQL 이 아직 없는 서버에서도 톡 사진 지우기는 끝난 것으로 친다.
      if (taken.error) { if (done) return { status: 503, removed, failed: bad.size }; break; }
      const paths = ((taken.data as string[] | null) ?? []).filter((path) => !seen.has(path));
      if (!paths.length) break;
      paths.forEach((path) => seen.add(path));
      // 이미 없는 파일도 저장소는 오류로 치지 않는다. 오류면 목록에 남아 다음에 다시 한다.
      if ((await db.remove(bucket, paths)).error || (done && (await db.rpc(done, { p_paths: paths })).error)) paths.forEach((path) => bad.add(path));
      else removed += paths.length;
    }
  }
  return { status: bad.size ? 502 : 200, removed, failed: bad.size };
}
