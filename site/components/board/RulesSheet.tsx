"use client";
// 소통 규칙 동의(62-6): 처음 글 · 댓글을 쓸 때 한 번(서버 RULES_REQUIRED). 지금 COMMUNITY_RULES 동의 그대로 — 이미 한 사람은 안 물음.
import { useState } from "react";
import { Button, Sheet } from "@/components/ui/ds";

const RULES = ["욕설 · 비방 없이", "연락처 · 광고 없이", "진단 · 처방은 병원에서"] as const;

export function RulesSheet({ open, onClose, onAgree }: { open: boolean; onClose: () => void; onAgree: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <Sheet open={open} onClose={onClose} title="소통 규칙" className="bd-sheet"
      footer={<Button variant="primary" block busy={busy} onClick={async () => { setBusy(true); await onAgree(); setBusy(false); }}>동의하고 올리기</Button>}>
      <ol className="bd-rules">{RULES.map((rule, index) => <li key={rule}><span aria-hidden="true">{index + 1}</span>{rule}</li>)}</ol>
    </Sheet>
  );
}
