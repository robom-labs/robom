"use client";
// [공유] 지금 값이 담긴 주소를 보낸다(대개편 11b). 폰 기본 공유 → 안 되면 주소 복사 → 그것도 막히면 주소를 보여 줘서 직접 복사.
// "복사했어요"는 실제로 된 뒤에만 말한다(가짜 동작 금지).
import { useState } from "react";
import { Button } from "@/components/ui/ds";
import { IconShare } from "@/components/icons";

export function ShareButton({ title, getUrl }: { title: string; getUrl: () => string }) {
  const [note, setNote] = useState<{ text: string; url?: string } | null>(null);
  const share = async () => {
    const url = getUrl();
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: `${title} · 로봄`, url }); setNote(null); return; } catch (error) {
        if ((error as Error)?.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote({ text: "주소를 복사했어요. 카톡·메시지에 붙여 넣으면 같은 값으로 열려요." });
    } catch {
      setNote({ text: "이 주소를 길게 눌러 복사해 주세요.", url });
    }
  };
  return (
    <div className="tl-share">
      <Button variant="secondary" size="md" icon={<IconShare size={18} />} onClick={share}>공유</Button>
      <p className="tl-share-note" aria-live="polite">
        {note?.text}
        {note?.url && <input className="tl-share-url" readOnly value={note.url} aria-label="공유 주소" onFocus={(event) => event.target.select()} />}
      </p>
    </div>
  );
}
