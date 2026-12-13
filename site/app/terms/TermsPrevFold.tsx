"use client";
// 바뀌기 전 약관 접힘. 빌드한 날로 이름을 먼저 그리고, 화면을 연 날(한국 날짜)로 다시 맞춰요 — 시행일에 다시 빌드하지 않아도 "이전 약관"으로 바뀌어요.
import { useEffect, useState, type ReactNode } from "react";
import { kstToday, prevFoldWord } from "./fold-label";

export function TermsPrevFold({ effective, until, builtWord, children }: { effective: string; until: string; builtWord: string; children: ReactNode }) {
  const [word, setWord] = useState(builtWord);
  useEffect(() => setWord(prevFoldWord(kstToday(), effective)), [effective]);
  return (
    <details className="lgl-prev" data-legal-prev="">
      <summary>{`${word}(${until}까지 적용)`}</summary>
      {children}
    </details>
  );
}
