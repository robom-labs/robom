"use client";
// 동네 고르기 창(v2 ⑯-3): 폰 = 아래에서 올라오는 시트, PC(≥1024) = 윗줄 알약 아래 팝오버. 몸통은 RegionChooser 하나.
// 제목 옆 ⓘ = 위치 약관(설명 글은 여기에만). 맨 아래 [○○구로 정하기] 하나. 한 번 정하면 이 브라우저에 남아 다시 묻지 않는다.
import { useState } from "react";
import { findRegion } from "@/data/regions";
import { setRegion, useLocation, useRegion } from "@/lib/region-store";
import { IconInfo } from "../icons";
import { Modal } from "../ui/Modal";
import { toast } from "../ui/Toast";
import { RegionChooser, RegionConfirm } from "./RegionChooser";
import { withRo } from "./region-model";

function LocInfo() {
  const [open, setOpen] = useState(false);
  return (
    <span className="rg-info">
      <button type="button" className="rg-info-btn" aria-label="위치 안내" aria-expanded={open} onClick={() => setOpen((now) => !now)}><IconInfo size={20} /></button>
      {open && <span className="rg-info-pop" role="note">위치는 이 기기 안에서만 · 기억은 찾은 동네 이름(대략의 위치는 이 창에서 30분) · <a href="/terms/location/">위치기반서비스 이용약관</a></span>}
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
