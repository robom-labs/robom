"use client";
// 불러오기 창(⑱-7 표): 파일(GPX · TCX · FIT)만 지금 진짜로 읽어요(브라우저 안, 어디에도 안 올림).
// 헬스 커넥트 · 스트라바 · 가민 · 애플 건강은 "앱에서" · "나중" 딱지만(누르는 가짜 버튼 없음).
import { useId, useState } from "react";
import { IconGarmin, IconApple, IconWatch } from "@/components/log/LogIcons";
import { IconDownload } from "@/components/icons";
import { Chip, Sheet } from "@/components/ui/ds";
import { addRecord, readLog } from "@/lib/records/quick";
import { hasHash, importedRecord, kmText, bigTime } from "@/lib/records/screen";
import { IMPORT_ACCEPT, importBlob } from "@/lib/records/summary";

const LATER = [
  { key: "hc", name: "헬스 커넥트", tag: "앱에서", icon: <IconWatch size={20} /> },
  { key: "strava", name: "스트라바", tag: "나중", icon: <IconDownload size={20} /> },
  { key: "garmin", name: "가민 직접 연결", tag: "나중", icon: <IconGarmin size={20} /> },
  { key: "apple", name: "애플 건강", tag: "나중", icon: <IconApple size={20} /> },
] as const;

type Note = { tone: "ok" | "same" | "error"; text: string } | null;

export function LogImport({ open, onClose }: { open: boolean; onClose: () => void }) {
  const inputId = useId();
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);

  const read = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setNote(null);
    try {
      const result = await importBlob(file);
      if (!result.ok) return setNote({ tone: "error", text: result.error });
      if (hasHash(readLog(), result.hash)) return setNote({ tone: "same", text: "이미 있어요" });
      const saved = addRecord(importedRecord(result.run, result.hash));
      if (!saved) return setNote({ tone: "error", text: "이 기기에 저장하지 못했어요." });
      setNote({ tone: "ok", text: `넣었어요 · ${kmText(saved.km)}km · ${bigTime(saved.sec)}` });
    } catch {
      setNote({ tone: "error", text: "파일을 읽지 못했어요." });
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    setNote(null);
    onClose();
  };

  return (
    <Sheet open={open} onClose={close} title="불러오기" className="lgs-import">
      <ul className="lgs-ways">
        <li className="lgs-way lgs-way--file">
          <span className="lgs-way-ic" aria-hidden="true"><IconDownload size={20} /></span>
          <span className="lgs-way-tx"><b>파일</b><span>GPX · TCX · FIT</span></span>
          <label className="lgs-file" htmlFor={inputId} aria-busy={busy || undefined}>
            고르기
            <input id={inputId} className="lgs-file-in" type="file" accept={IMPORT_ACCEPT} disabled={busy} onChange={(event) => { void read(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
          </label>
        </li>
        {LATER.map((way) => (
          <li key={way.key} className="lgs-way" data-later>
            <span className="lgs-way-ic" aria-hidden="true">{way.icon}</span>
            <span className="lgs-way-tx"><b>{way.name}</b></span>
            <Chip tone={way.tag === "앱에서" ? "info" : "neutral"} className="lgs-way-tag">{way.tag}</Chip>
          </li>
        ))}
      </ul>
      <p className={`lgs-note lgs-note--${note?.tone ?? "none"}`} role={note?.tone === "error" ? "alert" : "status"} data-copy={note?.tone === "error" ? "error" : undefined}>{note?.text ?? ""}</p>
    </Sheet>
  );
}
