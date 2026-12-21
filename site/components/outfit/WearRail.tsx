"use client";
// 시안 2판 옷걸이 줄(사람 없는 옷 그림). 칸 폭에 맞춰 그림을 다시 그린다. layout="grid" 는 진열 타일.
import { useEffect, useRef, useState } from "react";
import { outfit, wear, WEAR_NAME } from "@/lib/wear-art";
import type { WearKey } from "@/lib/outfit-v3";

export function WearRail({ items, layout = "rail", big = 1, label = true, dark = false, start = 292, className }: { items: WearKey[]; layout?: "rail" | "grid"; big?: number; label?: boolean; dark?: boolean; start?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(start);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => { const next = Math.round(el.clientWidth); if (next > 120) setW((prev) => (Math.abs(prev - next) > 2 ? next : prev)); };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const html = outfit(items, { layout, w, big, label, dark });
  const names = items.map((key) => WEAR_NAME[key]).join(", ");
  return <div ref={box} className={className} role="img" aria-label={names} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** 옷 하나(큰 그림 칸 · 타일). */
export function WearOne({ name, size = 96, dark = false }: { name: WearKey; size?: number; dark?: boolean }) {
  return <span aria-hidden="true" style={{ display: "inline-block", lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: wear(name, { s: size, dark }) }} />;
}
export { WEAR_NAME };
