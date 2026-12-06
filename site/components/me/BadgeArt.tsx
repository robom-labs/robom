// 배지 그림(손으로 그린 SVG). 묶음마다 모양·색이 다르고, 아직 못 받은 배지는 회색이다. 글자는 그림 안에서만 쓰고 화면 읽기에는 숨긴다.
import { familyOf, type Badge, type BadgeFamilyKey } from "@/data/me-preview";

type Shape = "medal" | "shield" | "hex" | "square" | "oct";

const SHAPE: Record<BadgeFamilyKey, Shape> = {
  first: "medal", race: "shield", distance: "hex", streak: "medal", explore: "square",
  time: "oct", record: "hex", gym: "square", together: "medal", season: "oct",
};

function outline(shape: Shape, inset = 0) {
  const c = 30;
  switch (shape) {
    case "shield":
      return `M32 ${5 + inset} L${54 - inset} ${13 + inset} V31 C${54 - inset} ${44 - inset * 0.6} ${44 - inset * 0.4} ${52 - inset} 32 ${57 - inset} C${20 + inset * 0.4} ${52 - inset} ${10 + inset} ${44 - inset * 0.6} ${10 + inset} 31 V${13 + inset} Z`;
    case "hex": {
      const r = 25 - inset;
      return Array.from({ length: 6 }, (_, i) => {
        const a = ((-90 + 60 * i) * Math.PI) / 180;
        return `${i ? "L" : "M"}${(32 + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`;
      }).join(" ") + " Z";
    }
    case "oct": {
      const r = 25 - inset;
      return Array.from({ length: 8 }, (_, i) => {
        const a = ((-112.5 + 45 * i) * Math.PI) / 180;
        return `${i ? "L" : "M"}${(32 + r * Math.cos(a)).toFixed(2)} ${(c + r * Math.sin(a)).toFixed(2)}`;
      }).join(" ") + " Z";
    }
    case "square": {
      const s = 46 - inset * 2;
      const x = 9 + inset;
      const y = 7 + inset;
      const r = 14 - inset / 2;
      return `M${x + r} ${y} H${x + s - r} Q${x + s} ${y} ${x + s} ${y + r} V${y + s - r} Q${x + s} ${y + s} ${x + s - r} ${y + s} H${x + r} Q${x} ${y + s} ${x} ${y + s - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
    }
    default: {
      const r = 24 - inset;
      return `M32 ${c - r} A${r} ${r} 0 1 1 31.99 ${c - r} Z`;
    }
  }
}

export function BadgeArt({ badge, size = 56, earned }: { badge: Badge; size?: number; earned?: boolean }) {
  const family = familyOf(badge.family);
  const shape = SHAPE[badge.family];
  const got = earned ?? Boolean(badge.date);
  const hue = got ? family.hue : "#d3dbe5";
  // 그림 안 글자는 화면에서 12px 이상일 때만 그린다(작은 배지는 이름이 옆에 있어 꾸밈만).
  const fs = badge.mark.length <= 2 ? 16 : badge.mark.length === 3 ? 14 : 13;
  const showMark = (fs * size) / 64 >= 12;
  return (
    <svg className="me-art" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false" data-got={got || undefined}>
      {shape === "medal" && (
        <g fill={got ? family.ink : "#c6cfda"}>
          <path d="M21 44 L16 61 L23.5 57.5 L28 63 L31 49 Z" />
          <path d="M43 44 L48 61 L40.5 57.5 L36 63 L33 49 Z" />
        </g>
      )}
      <path d={outline(shape)} fill={hue} />
      <path d={outline(shape, 3.2)} fill="none" stroke="#fff" strokeOpacity={got ? 0.55 : 0.9} strokeWidth="1.4" strokeDasharray={got ? undefined : "2.5 2.5"} />
      <circle cx="32" cy="30" r="15.5" fill="#fff" fillOpacity={got ? 0.95 : 1} />
      {got && <path d="M18 19 A17 17 0 0 1 30 12" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2.4" strokeLinecap="round" />}
      {showMark && <text x="32" y={30 + fs * 0.36} textAnchor="middle" fontFamily="'Barlow Condensed','Arial Narrow','Noto Sans KR',sans-serif" fontStyle="italic" fontWeight="700" fontSize={fs} fill={got ? family.ink : "#7d8a9c"}>{badge.mark}</text>}
    </svg>
  );
}
