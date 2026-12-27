// 톡 사진과 피드 사진 지우기 일꾼(supabase/functions/talk-photo-trash): 표가 맞을 때만, 지운 것만 끝냄으로.
import assert from "node:assert/strict";
import test from "node:test";
import { work } from "../../supabase/functions/talk-photo-trash/work.ts";

const KEY = "a".repeat(64);
const fake = ({ claim = true, trash = [], feed = [], old = false, broken = false } = {}) => {
  const left = new Set(trash), pics = new Set(feed), calls = [];
  return { left, pics, calls, db: {
    rpc: async (name, args) => {
      calls.push(name);
      if (name === "photo_trash_claim") return { data: claim, error: null };
      if (name === "photo_trash_take") return { data: [...left].slice(0, args.p_limit), error: null };
      if (name === "feed_photo_trash_take") return old ? { data: null, error: { code: "PGRST202" } } : { data: [...pics].slice(0, args.p_limit), error: null };
      args.p_paths.forEach((path) => left.delete(path));
      return { data: args.p_paths.length, error: null };
    },
    remove: async (bucket, paths) => { calls.push(`remove ${bucket}`); if (!broken) paths.forEach((path) => pics.delete(path)); return { error: broken ? { message: "x" } : null }; },
  } };
};

test("표가 없거나 틀리면 아무것도 지우지 않는다", async () => {
  const none = fake({ trash: ["a"] });
  assert.equal((await work(none.db, "short")).status, 401);
  assert.deepEqual(none.calls, []);
  const wrong = fake({ claim: false, trash: ["a"] });
  assert.equal((await work(wrong.db, KEY)).status, 401);
  assert.deepEqual(wrong.calls, ["photo_trash_claim"]);
});

test("250개를 나눠 다 지우고, 톡 사진 통에서만 지운다", async () => {
  const all = fake({ trash: Array.from({ length: 250 }, (_, i) => `u/r/${i}.jpg`) });
  assert.deepEqual(await work(all.db, KEY), { status: 200, removed: 250, failed: 0 });
  assert.equal(all.left.size, 0);
  assert.ok(all.calls.filter((c) => c.startsWith("remove")).every((c) => c === "remove runningbom-talk"));
});

test("저장소가 안 되면 목록에 남기고 끝없이 돌지 않는다", async () => {
  const down = fake({ trash: ["a", "b"], broken: true });
  assert.deepEqual(await work(down.db, KEY), { status: 502, removed: 0, failed: 2 });
  assert.equal(down.left.size, 2);
});

test("피드 사진은 피드 통에서 지우고, 그 SQL 이 아직 없는 서버에서도 톡 사진은 지운다", async () => {
  const both = fake({ trash: ["u/r/a.jpg"], feed: Array.from({ length: 130 }, (_, i) => `u/p/${i}.jpg`) });
  assert.deepEqual(await work(both.db, KEY), { status: 200, removed: 131, failed: 0 });
  assert.equal(both.pics.size, 0);
  assert.deepEqual([...new Set(both.calls.filter((c) => c.startsWith("remove")))], ["remove runningbom-talk", "remove runningbom-posts"]);
  assert.deepEqual(await work(fake({ trash: ["a"], old: true }).db, KEY), { status: 200, removed: 1, failed: 0 });
  assert.deepEqual(await work(fake({ feed: ["a"], broken: true }).db, KEY), { status: 502, removed: 0, failed: 1 });
});
