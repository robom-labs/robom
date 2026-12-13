"use client";
// 바뀌기 전 약관 접힘. 빌드한 날로 이름을 먼저 그리고, 화면을 연 날(한국 날짜)로 다시 맞춰요 — 시행일에 다시 빌드하지 않아도 "이전 약관"으로 바뀌어요.
// effect 안에서 setState 하지 않고 useSyncExternalStore 로 읽어요: 서버 · 첫 그림은 빌드한 날 이름, 브라우저에서는 연 날 이름.
import { useSyncExternalStore, type ReactNode } from "react";
import { kstToday, prevFoldWord } from "./fold-label";

const noSubscribe = () => () => {};

export function TermsPrevFold({ effective, until, builtWord, children }: { effective: string; until: string; builtWord: string; children: ReactNode }) {
  const word = useSyncExternalStore(noSubscribe, () => prevFoldWord(kstToday(), effective), () => builtWord);
  return (
    <details className="lgl-prev" data-legal-prev="">
      <summary>{`${word}(${until}까지 적용)`}</summary>
      {children}
    </details>
  );
}
