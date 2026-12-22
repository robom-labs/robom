"use client";
// 최고 기록(시안 2판 LogB · FrameB): 5km · 10km · 하프 · 풀 네 줄(트랙 고리 · 큰 시간 · 날 · 연필 또는 ＋) → 훈련 페이스 세 칸.
// 줄을 누르면 시 · 분 · 초를 돌려 넣고, 저장하면 훈련 페이스도 같이 바뀌어요([되돌리기] 6초). 이 기기에만 저장.
import { useEffect, useState } from "react";
import { Button, Sheet } from "@/components/ui/ds";
import { toast } from "@/components/ui";
import { useMe } from "@/components/train/fit/hooks";
import { clockText } from "@/lib/insights/format";
import { BEST_KM, ME_RANGE, mePaces, saveMe, type BestKey, type MeValues } from "@/lib/me-values";
import { round5 } from "@/lib/plan-engine/paces";
import { BEST_ROWS, bestsOf, withBest, type Best } from "@/lib/records/best";
import type { DeviceRun } from "@/lib/records/quick";
import { saveSettings } from "@/lib/train-week/settings";

const dayText = (iso: string, today: string) => `${iso.slice(0, 4) === today.slice(0, 4) ? "" : `${iso.slice(2, 4)}년 `}${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8))}일`;
/** 아직 없는 줄을 열 때 처음 보일 시간(초). */
const FIRST: Record<BestKey, number> = { k5: 27 * 60, k10: 57 * 60, half: 2 * 3600 + 5 * 60, full: 4 * 3600 + 20 * 60 };

/** 거리만큼 칠한 작은 트랙(5km = 한 조각, 풀 = 한 바퀴). */
function Ring({ part }: { part: number }) {
  return (
    <svg className="b3-ring" width="44" height="28" viewBox="0 0 44 28" fill="none" strokeWidth="5" style={{ transform: "scaleX(-1)" }} aria-hidden="true">
      <rect x="3" y="3" width="38" height="22" rx="11" stroke="var(--c-line)" />
      <rect x="3" y="3" width="38" height="22" rx="11" stroke="var(--c-text)" pathLength="100" strokeDasharray={part >= 1 ? undefined : `${part * 100} 100`} strokeDashoffset={part >= 1 ? undefined : -50} />
    </svg>
  );
}

function Spin({ label, value, max, pad, onChange }: { label: string; value: number; max: number; pad?: boolean; onChange: (value: number) => void }) {
  const show = (n: number) => (pad ? String(n).padStart(2, "0") : String(n));
  const go = (by: number) => onChange((value + by + max + 1) % (max + 1));
  return (
    <div className="b3-spin" role="spinbutton" tabIndex={0} aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}
      onWheel={(event) => { if (Math.abs(event.deltaY) > 4) go(event.deltaY > 0 ? 1 : -1); }}
      onKeyDown={(event) => { if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); go(event.key === "ArrowUp" ? -1 : 1); } }}>
      <button type="button" className="num" tabIndex={-1} aria-hidden="true" onClick={() => go(-1)}>{show((value + max) % (max + 1))}</button>
      <b className="num">{show(value)}<small>{label}</small></b>
      <button type="button" className="num" tabIndex={-1} aria-hidden="true" onClick={() => go(1)}>{show((value + 1) % (max + 1))}</button>
    </div>
  );
}

function Edit({ row, best, onSave, onClose }: { row: (typeof BEST_ROWS)[number]; best: Best | null; onSave: (sec: number | null) => void; onClose: () => void }) {
  const [sec, setSec] = useState(best?.sec ?? FIRST[row.key]);
  const [h, m, s] = [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), sec % 60];
  const pace = sec / BEST_KM[row.key];
  const ok = pace >= ME_RANGE.pace[0] && pace <= ME_RANGE.pace[1];
  return (
    <Sheet open onClose={onClose} title={row.name} className="b3-sheet"
      footer={<div className="b3-foot">
        {best?.typed && <Button variant="secondary" size="lg" onClick={() => onSave(null)}>지우기</Button>}
        <Button variant="primary" size="lg" block disabled={!ok} onClick={() => onSave(sec)}>저장</Button>
      </div>}>
      <div className="b3-wheel">
        <Spin label="시" value={h} max={9} onChange={(v) => setSec(v * 3600 + m * 60 + s)} />
        <Spin label="분" value={m} max={59} pad onChange={(v) => setSec(h * 3600 + v * 60 + s)} />
        <Spin label="초" value={s} max={59} pad onChange={(v) => setSec(h * 3600 + m * 60 + v)} />
      </div>
      <p className="b3-pace num" role="status">{clockText(Math.round(pace))}/km</p>
    </Sheet>
  );
}

export function BestV3({ runs, today }: { runs: readonly DeviceRun[]; today: string }) {
  const me = useMe();
  const bests = bestsOf(runs, me);
  const paces = mePaces(me);
  const [edit, setEdit] = useState<BestKey | null>(null);
  const [undo, setUndo] = useState<{ me: MeValues; key: BestKey } | null>(null);
  useEffect(() => { if (!undo) return; const id = window.setTimeout(() => setUndo(null), 6000); return () => window.clearTimeout(id); }, [undo]);

  const save = (key: BestKey, sec: number | null) => {
    if (!saveMe(withBest(runs, me, key, sec, today)) || !saveSettings({ set: true })) toast("저장하지 못했어요. 저장 공간을 확인해 주세요");
    setEdit(null);
    setUndo({ me, key });
  };
  const row = BEST_ROWS.find((item) => item.key === edit);
  return (
    <section className="b3" aria-label="최고 기록">
      <ul className="b3-list">
        {BEST_ROWS.map(({ key, name, part }) => {
          const best = bests[key];
          return (
            <li key={key} data-new={undo?.key === key || undefined}>
              <button type="button" className="b3-row" onClick={() => setEdit(key)} aria-label={best ? `${name} ${clockText(best.sec)}, ${dayText(best.date, today)}, 고치기` : `${name} 기록 넣기`}>
                <span className="b3-dist"><Ring part={part} /><small>{name}</small></span>
                {best ? <b className="num">{clockText(best.sec)}</b> : <b />}
                {best && <span className="b3-day">{dayText(best.date, today)}</span>}
                <span className="b3-do" data-add={!best || undefined}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={best ? "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" : "M12 5v14M5 12h14"} /></svg>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {paces && (
        <>
          <h2 className="l3-lab">훈련 페이스</h2>
          <dl className="b3-paces" data-new={undo ? "true" : undefined}>
            {([["이지런", (paces.easy[0] + paces.easy[1]) / 2, "easy"], ["템포런", paces.tempo, "tempo"], ["인터벌", paces.interval, "fast"]] as const).map(([name, sec, kind]) => (
              <div key={name}><dt data-kind={kind}>{name}</dt><dd><b className="num">{clockText(round5(sec))}</b><small>/km</small></dd></div>
            ))}
          </dl>
        </>
      )}
      {undo && <div className="lgs-undo t3p-toast" role="status"><span>훈련 페이스를 맞췄어요</span><button type="button" onClick={() => { saveMe(undo.me); setUndo(null); }}>되돌리기</button></div>}
      {row && <Edit key={row.key} row={row} best={bests[row.key]} onClose={() => setEdit(null)} onSave={(sec) => save(row.key, sec)} />}
    </section>
  );
}
