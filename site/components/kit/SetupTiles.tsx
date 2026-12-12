"use client";
// 설정 › 근력 › 자리 · 도구 = 기본값(§64-1 나 · 시안 Kit ⑩): 그림 4칸, 칸마다 그림 + 낱말 하나. 줄마다 하나를 고름(바로 저장 · 이 브라우저 안).
// 그림은 동작 그림(코치)을 그대로: 서서만 = 스쿼트 1컷 · 바닥 OK = 플랭크 · 맨몸 = 스쿼트 2컷 · 밴드 = 밴드 옆걸음.
import { IconCheck } from "@/components/icons";
import { MoveFigure } from "@/components/moves/MoveFigure";
import type { KitSetup } from "@/lib/kit";
import { PLACE_WORD, TOOL_WORD } from "./model";
import { setKitDefault, useKitSetup } from "./store";
import "./kit.css";

type Tile = { key: keyof KitSetup; on: boolean; word: string; move: string; cut: number };
const TILES: readonly Tile[] = [
  { key: "floor", on: false, word: PLACE_WORD.stand, move: "squat", cut: 0 },
  { key: "floor", on: true, word: PLACE_WORD.floor, move: "plank", cut: 0 },
  { key: "band", on: false, word: TOOL_WORD.none, move: "squat", cut: 1 },
  { key: "band", on: true, word: TOOL_WORD.band, move: "band-walk", cut: 0 },
];

export function SetupTiles() {
  // 기본값은 날짜와 상관없음(오늘만은 칩 몫).
  const { state } = useKitSetup(null);
  const base: KitSetup = { floor: state.floor, band: state.band };
  return (
    <div className="kt-tiles">
      {(["floor", "band"] as const).map((key) => (
        <div key={key} className="kt-tiles-row" role="group" aria-label={key === "floor" ? "자리" : "도구"}>
          {TILES.filter((tile) => tile.key === key).map((tile) => {
            const pressed = base[key] === tile.on;
            return (
              <button key={tile.word} type="button" className="kt-tile" aria-pressed={pressed} onClick={() => setKitDefault({ ...base, [key]: tile.on })}>
                <span className="kt-tile-fig" aria-hidden="true"><MoveFigure id={tile.move} cut={tile.cut} decorative /></span>
                <b>{tile.word}</b>
                {pressed && <span className="kt-tile-on" aria-hidden="true"><IconCheck size={14} /></span>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
