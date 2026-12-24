// 달린 거리 재기: 브라우저 위치(navigator.geolocation)를 이어 받아 거리, 1km마다, 지금 빠르기를 셈해요.
// 위치는 이 브라우저 안에만 있어요. 서버로 보내는 곳이 없어요.
export type Point = [number, number];
export type Fix = { lat: number; lon: number; acc: number; at: number };
export type TrackState = "wait" | "ok" | "weak" | "denied" | "none";

const RAD = Math.PI / 180;
/** 두 점 사이(m). */
export function metersBetween(a: Point, b: Point): number {
  const dLat = (b[0] - a[0]) * RAD;
  const dLon = (b[1] - a[1]) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** 이보다 흐린 점은 안 써요(m). */
const MAX_ACC = 40;
/** 사람이 달릴 수 없는 빠르기(m/초)는 튄 점. */
const MAX_SPEED = 8.5;

/** 점 → 거리. 순수한 셈(시계와 위치를 밖에서 받아요). */
export function makeMeter() {
  let last: Fix | null = null;
  let meters = 0;
  /** 새로 이은 자리(멈춤 뒤 첫 점)는 앞과 잇지 않아요. */
  let gap = true;
  const path: Point[] = [];
  const recent: { at: number; m: number }[] = [];
  return {
    path,
    get km() { return meters / 1000; },
    restore(km: number, before: readonly Point[]) { meters = Math.max(0, km) * 1000; path.push(...before); gap = true; },
    /** 멈췄다 다시: 멈춘 동안 움직인 거리는 안 넣어요. */
    cut() { gap = true; recent.length = 0; },
    add(fix: Fix): boolean {
      if (!Number.isFinite(fix.lat) || !Number.isFinite(fix.lon) || fix.acc > MAX_ACC) return false;
      const here: Point = [fix.lat, fix.lon];
      if (!last || gap) {
        last = fix; gap = false; path.push(here); recent.push({ at: fix.at, m: meters });
        return true;
      }
      const step = metersBetween([last.lat, last.lon], here);
      const sec = Math.max(0.001, (fix.at - last.at) / 1000);
      // 서 있을 때 흔들리는 점: 정확도에 견줘 충분히 움직였을 때만 더해요.
      if (step < Math.max(4, Math.min(12, fix.acc * 0.45))) return false;
      if (step / sec > MAX_SPEED) { if (sec > 20) { last = fix; path.push(here); } return false; }
      meters += step;
      last = fix;
      path.push(here);
      recent.push({ at: fix.at, m: meters });
      while (recent.length > 2 && fix.at - recent[0].at > 30_000) recent.shift();
      return true;
    },
    /** 마지막으로 움직인 때(ms). 아직 없으면 0. */
    get movedAt() { return last ? last.at : 0; },
    /** 요즘 30초의 1km 빠르기(초). 서 있거나 아직 모르면 0. */
    pace(now: number): number {
      const from = recent[0];
      const to = recent.at(-1);
      if (!from || !to || to.m - from.m < 15 || now - to.at > 12_000) return 0;
      return ((to.at - from.at) / (to.m - from.m));
    },
  };
}

/** 브라우저 위치를 이어 듣기. */
export function makeTracker(onChange: () => void = () => {}) {
  const meter = makeMeter();
  let watch: number | null = null;
  let state: TrackState = "wait";
  let paused = false;
  let lastAt = 0;
  let resumedAt = 0;
  let awake = false;
  let restAt: Fix | null = null;
  const set = (next: TrackState) => { if (state !== next) { state = next; onChange(); } };
  return {
    get km() { return meter.km; },
    get path() { return meter.path; },
    get state(): TrackState { return state === "ok" && lastAt && Date.now() - lastAt > 20_000 ? "weak" : state; },
    pace: () => meter.pace(Date.now()),
    /** 자리를 잘 잡고 있는데 이만큼(초) 그 자리면 서 있는 것. 신호가 흐리면 0(모름). */
    still: () => (state === "ok" && meter.movedAt && Date.now() - lastAt < 8_000 ? Math.max(0, (Date.now() - Math.max(meter.movedAt, resumedAt)) / 1000) : 0),
    /** 멈춘 동안에도 다시 움직였나(저절로 이어 달리기). */
    get moving() { return awake; },
    start() {
      if (watch !== null) return;
      if (typeof navigator === "undefined" || !navigator.geolocation) { set("none"); return; }
      watch = navigator.geolocation.watchPosition((pos) => {
        const { latitude: lat, longitude: lon, accuracy: acc } = pos.coords;
        lastAt = Date.now();
        set(acc > MAX_ACC ? "weak" : "ok");
        const fix = { lat, lon, acc, at: Date.now() };
        if (!paused) { meter.add(fix); return; }
        if (acc > MAX_ACC) return;
        restAt ??= fix;
        if (metersBetween([restAt.lat, restAt.lon], [lat, lon]) > Math.max(10, acc * 0.6)) { awake = true; onChange(); }
      }, (error) => { set(error.code === 1 ? "denied" : state === "ok" ? "weak" : "none"); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 });
    },
    pause() { paused = true; awake = false; restAt = null; },
    resume() { if (paused) { paused = false; awake = false; resumedAt = Date.now(); meter.cut(); } },
    /** 끊긴 달리기 이어 하기: 앞에서 달린 거리와 길을 되살려요. */
    restore(km: number, path: readonly Point[]) { meter.restore(km, path); },
    stop() { if (watch !== null) { navigator.geolocation.clearWatch(watch); watch = null; } },
  };
}
export type Tracker = ReturnType<typeof makeTracker>;
