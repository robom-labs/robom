"use client";
// 내 정보 › 모임에서 보이는 나(보드 PcMe "왜 바뀌었나", 로그인 회원 · 만 19세 이상): 러닝 온도 + 바뀐 기록(원장) + 내린 줄 이의 신청 1번.
// 서버 get_meet_eligibility(온도) · get_my_temp_history(원장, appealable) · appeal_temp_change. 서버 창구가 없는 빌드(가짜 로그인)는 그리지 않는다.
import { useCallback, useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { useLiveDb } from "@/components/meet/live-db";
import { TempAppeal } from "@/components/meet/live-source";
import { TempPill } from "@/components/meet/parts";
import { getMeetEligibility, getMyTempHistory, type LiveDb, type TempLine } from "@/lib/live";

type Loaded = { temp: number; lines: TempLine[] } | "teen" | "error";

async function load(db: LiveDb): Promise<Loaded> {
  const [elig, history] = await Promise.all([getMeetEligibility(db), getMyTempHistory(db, { limit: 30 })]);
  if (!elig.ok) return "error";
  if (!elig.data.meetAgeOk) return "teen";
  return { temp: elig.data.temp, lines: history.ok ? history.data : [] };
}

export function MemberTemp() {
  const db = useLiveDb();
  const [data, setData] = useState<Loaded | null>(null);
  const [open, setOpen] = useState(false);
  const [appeal, setAppeal] = useState<TempLine | null>(null);
  useEffect(() => {
    if (!db) return;
    let alive = true;
    void load(db).then((next) => { if (alive) setData(next); });
    return () => { alive = false; };
  }, [db]);
  const reload = useCallback(async () => { if (db) setData(await load(db)); }, [db]);
  if (!db || data === "teen") return null;
  return (
    <Card as="section" className="mb-goals mb-temp" aria-labelledby="mb-temp-h">
      <h2 className="ui-card-title" id="mb-temp-h">모임에서 보이는 나 <small className="ui-meta">정모 · 톡방 · 러너 프로필에서</small></h2>
      {data === null ? <p className="mb-detail" role="status">불러오는 중</p> : data === "error" ? <p className="mb-detail" role="alert">연결 끊김 · 새로 고침</p> : (
        <>
          <p className="mb-temp-now"><TempPill value={data.temp} big label /></p>
          <button type="button" className="mb-why" aria-expanded={open} aria-controls="mb-why-list" onClick={() => setOpen((value) => !value)}>왜 바뀌었나 {data.lines.length ? `· ${data.lines.length}줄` : ""}</button>
          {open && (
            data.lines.length === 0 ? <p className="mb-detail" id="mb-why-list">변화 없음 · 처음 36.5°</p> : (
              <ul className="mb-whyl" id="mb-why-list" aria-label="러닝 온도 바뀐 기록">
                {data.lines.map((line) => (
                  <li key={line.id}>
                    <span>{Number(line.dayKey.slice(5, 7))}월 {Number(line.dayKey.slice(8, 10))}일 · {line.label}{line.note ? ` · ${line.note}` : ""}</span>
                    {line.appealable && <button type="button" className="mb-why-ap" onClick={() => setAppeal(line)}>이의 신청</button>}
                    <b className="num" data-dir={line.delta > 0 ? "up" : "down"}>{line.delta > 0 ? "+" : "−"}{Math.abs(line.delta).toFixed(1)}°</b>
                  </li>
                ))}
              </ul>
            )
          )}
          <p className="mb-detail">하루 최대 +0.6° · 이의 신청 1번</p>
        </>
      )}
      <TempAppeal db={db} line={appeal ? { ledgerId: appeal.id, label: appeal.label, date: appeal.dayKey, applied: appeal.delta } : null} onClose={() => setAppeal(null)} onDone={reload} />
    </Card>
  );
}
