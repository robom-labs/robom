"use client";
// 동네 고르기 창(v2 ⑯-3): 폰 = 아래에서 올라오는 시트, PC(≥1024) = 윗줄 알약 아래 팝오버. 몸통은 RegionChooser 하나.
// 제목 옆 ⓘ = 위치 약관(설명 글은 여기에만). 맨 아래 [○○구로 정하기] 하나. 한 번 정하면 이 브라우저에 남아 다시 묻지 않는다.
import { useEffect, useRef, useState } from "react";
import { findRegion } from "@/data/regions";
import { setRegion, useLocation, useRegion } from "@/lib/region-store";
import { IconInfo } from "../icons";
import { Modal } from "../ui/Modal";
import { toast } from "../ui/Toast";
import { RegionChooser, RegionConfirm } from "./RegionChooser";
import { withRo } from "./region-model";

// ⓘ 위치 안내: 제목 줄 아래에 한 줄로 펼친다(겹쳐 뜨지 않음) → 열린 채로도 [현재 위치로 찾기]가 가려지지 않는다.
// 닫기: ⓘ 다시 누르기 · 바깥 누르기 · Esc(창 전체가 아니라 안내만 먼저 닫힘).
function LocInfo() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    // 바깥 누름은 click 끝에 닫는다(pointerdown 에 닫으면 아래 버튼이 눌리는 사이 자리가 바뀌어 클릭이 빗나감).
    const onClick = (event: MouseEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey, true); };
  }, [open]);
  return (
    <span className="rg-info" ref={box}>
      <button type="button" className="rg-info-btn" aria-label="위치 안내" aria-expanded={open} aria-controls="rg-info-note" onClick={() => setOpen((now) => !now)}><IconInfo size={20} /></button>
      {open && <span id="rg-info-note" className="rg-info-pop" role="note">위치는 이 기기 안에서만 · 기억은 찾은 동네 이름(대략의 위치는 이 창에서 30분) · <a href="/terms/location/">위치기반서비스 이용약관</a></span>}
    </span>
  );
}

function SheetBody({ onClose }: { onClose: () => void }) {
  const region = useRegion();
  const located = useLocation();
  // 처음 고른 값: 지금 동네(전국이면 없음). 위치로 찾으면 그 동네로 바뀐다.
  const [value, setValue] = useState<string | null>(() => (findRegion(region.key) ? region.key : null));
  const confirm = (key: string) => {
    const next = findRegion(key);
    if (!next) return;
    const changed = key !== region.key;
    const leavingHere = located.status === "on" && located.key !== key;
    setRegion(key);
    onClose();
    if (changed || leavingHere) toast(`동네를 ${withRo(next.label)} 바꿨어요`);
  };
  return (
    <>
      <RegionChooser value={value} onChange={setValue} />
      <div className="rg-foot"><RegionConfirm value={value} onConfirm={confirm} /></div>
    </>
  );
}

export function RegionSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="동네 고르기" labelledBy="region-title" className="rg-sheet" headExtra={<LocInfo />}>
      <SheetBody onClose={onClose} />
    </Modal>
  );
}
