"use client";
// ⑳ 오늘 칩 "오늘 운동 인증"(20-P2 · REVISION_v24 §63-4 다). 이 기기의 오늘 기록(robom:log:v1)이 있고 인증이 켜져 있을 때만.
// 그날 밤 12시까지(날이 바뀌면 오늘 기록이 없어 저절로 사라짐) · ✕ 하면 오늘은 안 떠요(이 화면 안 · 새 저장 칸 없음) · 알림은 안 보내요.
// 오늘 기록이 2개 이상이면 칩 줄로 묶어요(처음엔 다 켜짐). 누르면 글쓰기(말머리 인증 · 카드 붙음).
import { useMemo, useState, useSyncExternalStore } from "react";
import { fromDeviceRun, todayCertRecords } from "@/lib/board/cert-records";
import { LOG_STORAGE_KEY, parseLog, subscribeLog } from "@/lib/records/quick";
import { useToday } from "@/lib/use-today";
import { CertBox } from "./CertBox";

const readRaw = () => { try { return window.localStorage.getItem(LOG_STORAGE_KEY); } catch { return null; } };

export function TodayCertChip({ className }: { className?: string }) {
  const today = useToday();
  const raw = useSyncExternalStore(subscribeLog, readRaw, () => null);
  const [closed, setClosed] = useState<string | null>(null);
  // parseLog 는 새 것이 앞 → 카드 · 칩은 옛 것부터.
  const records = useMemo(() => todayCertRecords(parseLog(raw).reverse().map(fromDeviceRun), today, closed), [raw, today, closed]);
  if (records.length === 0) return null;
  return <CertBox key={records.map((record) => record.id).join(",")} mode="today" records={records} today={today} onClose={() => setClosed(today)} className={className} />;
}
