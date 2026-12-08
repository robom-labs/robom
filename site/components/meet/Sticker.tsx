"use client";
// 러닝 이모티콘 한 장과 고르는 판(세트 탭 · 4×4 · 최근). 그림 파일이 오기 전에는 로봄 색의 자리표시 그림을 그린다.
import { useState } from "react";
import { STICKER_CELL, STICKER_FILES_READY, STICKER_RECENT, STICKER_SETS, findSticker, stickerSrc, type Sticker as StickerItem, type StickerGlyph, type StickerSetId } from "@/data/meet-stickers";

function Glyph({ glyph }: { glyph: StickerGlyph }) {
  const s = { fill: "none", stroke: "#1d3047", strokeWidth: 4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (glyph) {
    case "shoe": return <><path d="M22 66 C22 52 30 44 40 44 L52 46 C58 54 70 58 82 60 C90 62 94 68 92 74 L24 74 Z" {...s} fill="#fff" /><path d="M24 74 H92" {...s} /><circle cx="44" cy="58" r="3" fill="#1d3047" /><circle cx="56" cy="60" r="3" fill="#1d3047" /></>;
    case "run": return <><circle cx="62" cy="28" r="8" {...s} fill="#fff" /><path d="M58 38 L48 58 L60 66 L54 84 M50 50 L36 54 M56 44 L72 52 M48 58 L34 74" {...s} /></>;
    case "sun": return <><circle cx="60" cy="56" r="18" {...s} fill="#ffd25e" />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M60 26 V18" {...s} transform={`rotate(${a} 60 56)`} />)}</>;
    case "cloud": return <path d="M34 74 C22 74 22 56 36 56 C38 42 58 38 64 50 C78 44 90 56 82 66 C92 70 88 76 80 74 Z" {...s} fill="#fff" />;
    case "rain": return <><path d="M34 60 C22 60 22 44 36 44 C38 30 58 26 64 38 C78 32 90 44 82 54 C92 58 88 62 80 60 Z" {...s} fill="#fff" /><path d="M42 70 L38 80 M58 70 L54 80 M74 70 L70 80" stroke="#2c5bd6" strokeWidth={4} strokeLinecap="round" /></>;
    case "snow": return <>{[0, 60, 120].map((a) => <path key={a} d="M60 32 V80" {...s} transform={`rotate(${a} 60 56)`} />)}<circle cx="60" cy="56" r="6" {...s} fill="#fff" /></>;
    case "wind": return <path d="M24 48 H72 A9 9 0 1 0 63 39 M24 62 H84 A9 9 0 1 1 75 71 M24 76 H56" {...s} />;
    case "dust": return <><circle cx="60" cy="56" r="22" {...s} fill="#e8e2d8" />{[[50, 50], [66, 48], [58, 62], [70, 64], [46, 64]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3" fill="#1d3047" />)}</>;
    case "bib": return <><rect x="34" y="36" width="52" height="40" rx="6" {...s} fill="#fff" /><circle cx="42" cy="44" r="2.5" fill="#1d3047" /><circle cx="78" cy="44" r="2.5" fill="#1d3047" /><path d="M48 62 H72" {...s} /></>;
    case "medal": return <><path d="M46 22 L56 46 M74 22 L64 46" stroke="#f35f46" strokeWidth={6} strokeLinecap="round" /><circle cx="60" cy="60" r="18" {...s} fill="#ffd25e" /><path d="M54 60 L59 65 L68 55" {...s} /></>;
    case "flag": return <><path d="M38 84 V24" {...s} /><path d="M38 26 H82 V54 H38" {...s} fill="#fff" /><path d="M38 40 H82 M52 26 V54 M67 26 V54" stroke="#1d3047" strokeWidth={2} /></>;
    case "cup": return <><path d="M42 34 H78 L72 82 H48 Z" {...s} fill="#fff" /><path d="M45 50 H75" stroke="#5b8dff" strokeWidth={4} /></>;
    case "wave": return <><path d="M48 82 C40 70 38 58 42 46 L46 38 C48 34 54 36 52 42 L50 52 L58 30 C60 25 67 27 65 33 L60 50 L68 28 C70 23 77 25 75 31 L70 50 L76 36 C78 31 85 33 83 39 L76 62 C72 74 66 82 56 84 Z" {...s} fill="#fff" /><path d="M86 26 L92 20 M90 40 L98 40" {...s} /></>;
    case "clock": return <><circle cx="60" cy="58" r="22" {...s} fill="#fff" /><path d="M60 44 V58 L70 64" {...s} /><path d="M52 30 H68" {...s} /></>;
    case "pin": return <><path d="M60 86 C60 86 38 64 38 48 A22 22 0 0 1 82 48 C82 64 60 86 60 86 Z" {...s} fill="#fff" /><circle cx="60" cy="48" r="7" fill="#f35f46" /></>;
    case "heart": return <path d="M60 82 C60 82 30 64 30 44 A15 15 0 0 1 60 38 A15 15 0 0 1 90 44 C90 64 60 82 60 82 Z" {...s} fill="#ff8a7a" />;
    case "check": return <><circle cx="60" cy="56" r="24" {...s} fill="#fff" /><path d="M48 57 L57 66 L73 48" {...s} strokeWidth={5} /></>;
    case "star": return <path d="M60 28 L68 48 L90 49 L73 62 L79 84 L60 72 L41 84 L47 62 L30 49 L52 48 Z" {...s} fill="#ffd25e" />;
  }
}

/** 이모티콘 그림. 파일이 준비되면 그 SVG 를, 아니면 자리표시 그림을 그린다. */
export function StickerArt({ sticker, size, withText = true }: { sticker: StickerItem; size: number; withText?: boolean }) {
  const color = STICKER_SETS.find((set) => set.id === sticker.set)?.color ?? "#f35f46";
  if (STICKER_FILES_READY) {
    // eslint-disable-next-line @next/next/no-img-element -- 정적 사이트의 작은 고정 크기 SVG.
    return <img src={stickerSrc(sticker)} alt={sticker.name} width={size} height={size} className="mt-sticker" />;
  }
  return (
    <svg className="mt-sticker" viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`이모티콘 ${sticker.name}`}>
      <rect x="6" y="6" width="108" height="108" rx="30" fill={color} opacity=".16" />
      <g transform={withText && sticker.text ? "translate(0 -6)" : undefined}><Glyph glyph={sticker.glyph} /></g>
      {withText && sticker.text && (
        <g>
          <rect x={60 - Math.min(52, 9 + sticker.text.length * 8)} y="88" width={Math.min(104, 18 + sticker.text.length * 16)} height="24" rx="12" fill="#1d3047" />
          <text x="60" y="105" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fff">{sticker.text}</text>
        </g>
      )}
    </svg>
  );
}

/** 같은 이모티콘인가. */
export const sameSticker = (a: Pick<StickerItem, "set" | "n"> | null | undefined, b: Pick<StickerItem, "set" | "n">) => Boolean(a && a.set === b.set && a.n === b.n);

/** 카톡처럼(§55): 한 번 누르면 고르기(입력창 위 큰 미리 보기), 고른 그림을 한 번 더 누르면(두 번 누르기 포함) 보내기.
 *  두 번 누르기는 click 두 번으로 오므로 dblclick 은 따로 받지 않는다 — 그래야 딱 1개만 간다. */
export function stickerTap(selected: Pick<StickerItem, "set" | "n"> | null, item: StickerItem): "select" | "send" {
  return sameSticker(selected, item) ? "send" : "select";
}

/** 입력창 옆 이모티콘 고르는 판: 최근 줄(72px) · 세트 탭 · 4×4 판(칸 88px). 한 번 = 고르기, 고른 것 한 번 더 = 보내기. */
export function StickerPicker({ recent, selected, onSelect, onPick, onClose, blockedNote }: { recent: { set: StickerSetId; n: number }[]; selected: StickerItem | null; onSelect: (sticker: StickerItem) => void; onPick: (sticker: StickerItem) => void; onClose: () => void; blockedNote?: string }) {
  const [tab, setTab] = useState<StickerSetId>(selected?.set ?? "shoe");
  const recentItems = recent.map((item) => findSticker(item.set, item.n)).filter((item): item is StickerItem => Boolean(item));
  const current = STICKER_SETS.find((set) => set.id === tab)!;
  const cell = (item: StickerItem, size: number) => {
    const on = sameSticker(selected, item);
    return (
      <button key={`${item.set}-${item.n}`} type="button" aria-pressed={on} data-on={on || undefined}
        onClick={() => { if (stickerTap(selected, item) === "send") onPick(item); else onSelect(item); }}
        aria-label={on ? `${item.name} 보내기` : `${item.name} 고르기`} disabled={Boolean(blockedNote)}>
        <StickerArt sticker={item} size={size} withText={false} />
      </button>
    );
  };
  return (
    <div className="mt-picker" role="dialog" aria-label="이모티콘" onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}>
      {blockedNote && <p className="mt-picker-note" role="status">{blockedNote}</p>}
      {recentItems.length > 0 && (
        <div className="mt-picker-recent" role="group" aria-label="최근">
          <span className="mt-picker-recent-lb">최근</span>
          <div className="mt-picker-recent-row">{recentItems.map((item) => cell(item, STICKER_RECENT - 12))}</div>
        </div>
      )}
      <div className="mt-picker-tabs" role="tablist" aria-label="이모티콘 세트">
        {/* 보드 PcChat: 세트마다 첫 이모티콘 작은 그림(28px), 고른 탭만 이름을 옆에. 12세트라 가로로 밀어 본다. */}
        {STICKER_SETS.map((set) => {
          const on = tab === set.id;
          return (
            <button key={set.id} type="button" role="tab" aria-selected={on} aria-label={set.name} title={set.name} onClick={() => setTab(set.id)}>
              {set.items[0] && <StickerArt sticker={set.items[0]} size={28} withText={false} />}
              {on && <span>{set.name}</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-picker-grid" role="tabpanel" aria-label={current.name}>
        {current.items.map((item) => cell(item, STICKER_CELL - 12))}
      </div>
    </div>
  );
}
