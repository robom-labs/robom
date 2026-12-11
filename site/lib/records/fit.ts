// FIT(가민 · 코로스 · 순토 · 와후 시계 파일) 읽기. 공개된 FIT 규격의 "기록(record, 20)" 과 "세션(session, 18)" 만 읽어요.
// 바깥 꾸러미 없이: 머리 12/14바이트 → 정의 줄 → 자료 줄. 모르는 줄은 길이만큼 건너뛰어요.
import type { ParsedTrack, TrackPoint } from "./types";

/** FIT 시각의 0 = 1989-12-31 00:00:00 UTC. */
const FIT_EPOCH_MS = Date.UTC(1989, 11, 31);
const SEMICIRCLE = 180 / 2 ** 31;
const MSG_SESSION = 18;
const MSG_RECORD = 20;
const MSG_FILE_ID = 0;
/** 세션의 sport 값(규격 표의 일부). */
const SPORTS: Record<number, string> = { 0: "generic", 1: "running", 2: "cycling", 5: "swimming", 11: "walking", 17: "hiking" };
const MAKERS: Record<number, string> = { 1: "Garmin", 23: "Suunto", 32: "Wahoo", 123: "Polar", 265: "Strava", 294: "Coros" };

type Field = { num: number; size: number; base: number };
type Definition = { little: boolean; global: number; fields: Field[]; skip: number };

export class FitError extends Error {}

/** 한 칸 읽기. 기기가 "값 없음"으로 채운 칸(전부 1인 비트 · 부호 있는 수의 가장 큰 값)은 null. */
function readField(view: DataView, at: number, field: Field, little: boolean): number | null {
  const type = field.base & 0x1f;
  switch (type) {
    case 0: // enum
    case 2: // uint8
    case 10: { // uint8z
      if (field.size < 1) return null;
      const v = view.getUint8(at);
      return v === (type === 10 ? 0 : 0xff) ? null : v;
    }
    case 1: { // sint8
      const v = view.getInt8(at);
      return v === 0x7f ? null : v;
    }
    case 3: { // sint16
      if (field.size < 2) return null;
      const v = view.getInt16(at, little);
      return v === 0x7fff ? null : v;
    }
    case 4: // uint16
    case 11: { // uint16z
      if (field.size < 2) return null;
      const v = view.getUint16(at, little);
      return v === (type === 11 ? 0 : 0xffff) ? null : v;
    }
    case 5: { // sint32
      if (field.size < 4) return null;
      const v = view.getInt32(at, little);
      return v === 0x7fffffff ? null : v;
    }
    case 6: // uint32
    case 12: { // uint32z
      if (field.size < 4) return null;
      const v = view.getUint32(at, little);
      return v === (type === 12 ? 0 : 0xffffffff) ? null : v;
    }
    default:
      return null; // 글자 · 실수 · 64비트는 여기서 안 써요
  }
}

/** FIT 바이트 → 점들. 규격에 안 맞으면 FitError. */
export function parseFit(bytes: Uint8Array): ParsedTrack {
  if (bytes.length < 14) throw new FitError("short");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const headerSize = view.getUint8(0);
  if (headerSize < 12 || String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) !== ".FIT") throw new FitError("not-fit");
  const dataSize = view.getUint32(4, true);
  const end = Math.min(bytes.length, headerSize + dataSize);

  const defs = new Map<number, Definition>();
  const points: TrackPoint[] = [];
  let sport: string | null = null;
  let creator: string | null = null;
  let lastTime: number | null = null; // FIT 초
  let at = headerSize;

  while (at < end) {
    const head = view.getUint8(at);
    at += 1;
    const compressed = (head & 0x80) !== 0;
    if (!compressed && (head & 0x40) !== 0) {
      // 정의 줄
      if (at + 5 > end) throw new FitError("cut");
      const little = view.getUint8(at + 1) === 0;
      const global = view.getUint16(at + 2, little);
      const count = view.getUint8(at + 4);
      at += 5;
      if (at + count * 3 > end) throw new FitError("cut");
      const fields: Field[] = [];
      for (let i = 0; i < count; i += 1) fields.push({ num: view.getUint8(at + i * 3), size: view.getUint8(at + i * 3 + 1), base: view.getUint8(at + i * 3 + 2) });
      at += count * 3;
      let skip = 0;
      if ((head & 0x20) !== 0) {
        // 개발자 칸: 길이만 더해요
        if (at + 1 > end) throw new FitError("cut");
        const devCount = view.getUint8(at);
        at += 1;
        if (at + devCount * 3 > end) throw new FitError("cut");
        for (let i = 0; i < devCount; i += 1) skip += view.getUint8(at + i * 3 + 1);
        at += devCount * 3;
      }
      defs.set(head & 0x0f, { little, global, fields, skip });
      continue;
    }
    // 자료 줄
    const local = compressed ? (head >> 5) & 0x03 : head & 0x0f;
    const def = defs.get(local);
    if (!def) throw new FitError("no-definition");
    const size = def.fields.reduce((sum, field) => sum + field.size, 0) + def.skip;
    if (at + size > end) throw new FitError("cut");
    const wanted = def.global === MSG_RECORD || def.global === MSG_SESSION || def.global === MSG_FILE_ID;
    const values = new Map<number, number | null>();
    let cursor = at;
    for (const field of def.fields) {
      if (wanted) values.set(field.num, readField(view, cursor, field, def.little));
      else if (field.num === 253 && field.size === 4) values.set(253, readField(view, cursor, field, def.little));
      cursor += field.size;
    }
    at += size;

    let stamp = values.get(253) ?? null;
    if (compressed && lastTime !== null) {
      // 줄인 시각: 아래 5비트만 적혀 있어요
      const offset = head & 0x1f;
      stamp = lastTime - (lastTime & 0x1f) + offset + (offset < (lastTime & 0x1f) ? 0x20 : 0);
    }
    if (stamp !== null) lastTime = stamp;

    if (def.global === MSG_RECORD) {
      const lat = values.get(0) ?? null;
      const lon = values.get(1) ?? null;
      const alt = values.get(78) ?? values.get(2) ?? null;
      const dist = values.get(5) ?? null;
      const cad = values.get(4) ?? null;
      const frac = values.get(53) ?? null;
      points.push({
        t: stamp === null ? null : FIT_EPOCH_MS + stamp * 1000,
        lat: lat === null || lon === null ? null : lat * SEMICIRCLE,
        lon: lat === null || lon === null ? null : lon * SEMICIRCLE,
        ele: alt === null ? null : alt / 5 - 500,
        dist: dist === null ? null : dist / 100,
        hr: values.get(3) ?? null,
        // 기록 줄의 케이던스는 한 발 기준(회전/분) + 소수(1/128) → 두 발 걸음/분
        cad: cad === null || cad === 0 ? null : (cad + (frac ?? 0) / 128) * 2,
      });
    } else if (def.global === MSG_SESSION) {
      const value = values.get(5);
      if (value !== null && value !== undefined) sport = SPORTS[value] ?? `sport-${value}`;
    } else if (def.global === MSG_FILE_ID) {
      const maker = values.get(1);
      if (maker !== null && maker !== undefined && MAKERS[maker]) creator = MAKERS[maker];
    }
  }
  return { source: "fit", points, sport, creator };
}
