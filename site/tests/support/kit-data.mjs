// lib/kit 시험 · 시험 값 만들기에 쓰는 동작 목록 = 진짜 사전 data/moves/moves.json 판 2(21-D1).
// 꼬리표 이름 · 값이 lib/kit 의 KitMove 와 같아 바꾸지 않고 그대로 넘겨요(lib/kit 은 data/ 를 직접 안 읽음).
import { readFileSync } from "node:fs";

const doc = JSON.parse(readFileSync(new URL("../../data/moves/moves.json", import.meta.url), "utf8"));
if (doc.version !== 2) throw new Error(`moves.json 판 ${doc.version} — lib/kit 은 판 2(꼬리표 있음)가 필요해요`);

export const KIT_MOVES = doc.moves;
