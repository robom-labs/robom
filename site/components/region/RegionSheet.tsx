"use client";
// 동네 고르기 창(⑲ 62-3 · 판 Locate): 폰 = 아래에서 올라오는 시트, PC = 가운데 창. 몸통은 RegionPicker 하나.
// 고르면(맞아요 · 근처 칩 · 동 줄 · "중구 전체") 바로 내 동네로 고정하고 닫힌다. 맨 아래 작은 줄: [전국으로 보기] · 위치 약관 ⓘ.
import { useEffect, useRef, useState } from "react";
import { findRegion } from "@/data/regions";
import { fullName, useWhere } from "@/lib/here";
import { setHome, setView } from "@/lib/region-store";
import { IconInfo, IconMap } from "../icons";
import { Modal } from "../ui/Modal";
import { toast } from "../ui/Toast";
import { RegionPicker, type RegionChoice } from "./RegionPicker";
import { withRo } from "./region-model";

// ⓘ 위치 약관: 맨 아래 줄 위로 한 줄 펼친다(겹쳐 뜨지 않음). 닫기: ⓘ 다시 누르기 · 바깥 누르기 · Esc(창 전체가 아니라 안내만 먼저 닫힘).
function LocInfo() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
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
      <button type="button" className="rg-info-btn" aria-expanded={open} aria-controls="rg-info-note" onClick={() => setOpen((now) => !now)}>위치 약관<IconInfo size={16} /></button>
      {open && <span id="rg-info-note" className="rg-info-pop" role="note">위치는 이 기기 안에서만 · 찾은 위치는 이 탭에서 30분만 · 내 동네는 [맞아요]·직접 고를 때만 저장 · <a href="/terms/location/">위치기반서비스 이용약관</a></span>}
    </span>
  );
}

function SheetBody({ onClose }: { onClose: () => void }) {
  const where = useWhere();
  const pick = ({ key, dong }: RegionChoice) => {
    const region = findRegion(key);
    if (!region) return;
    const before = where.home;
    const changed = !before || before.region.key !== key || (before.dong?.id ?? null) !== (dong?.id ?? null) || where.view !== "home";
    setHome(key, dong);
    onClose();
    if (changed) toast(`동네를 ${withRo(fullName({ region, dong }) ?? region.label)} 정했어요`);
  };
  return (
    <>
      <RegionPicker variant="sheet" onPick={pick} value={where.home ? { key: where.home.region.key, dong: where.home.dong } : null} />
      <div className="rg-foot">
        <button type="button" className="rg-nation" onClick={() => { setView("nation"); onClose(); }}><IconMap size={16} />전국으로 보기</button>
        <LocInfo />
      </div>
    </>
  );
}

export function RegionSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="동네" labelledBy="region-title" className="rg-sheet">
      {open && <SheetBody onClose={onClose} />}
    </Modal>
  );
}
