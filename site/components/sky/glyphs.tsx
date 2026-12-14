// 오늘 2차 작은 그림(24 격자 · 선 1.9 · 색은 부모 color). 하늘 창 알약 · 하루 띠 줄 · 챙길 것 알약이 같이 쓴다.
const PATHS = {
  thermo: <><path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z" /><path d="M12 16.5V9" /></>,
  wind: <><path d="M3 9h11a3 3 0 1 0-3-3" /><path d="M3 15h15a3 3 0 1 1-3 3" /></>,
  drop: <path d="M12 3.5s6 6.3 6 10.5a6 6 0 0 1-12 0c0-4.2 6-10.5 6-10.5z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
  moon: <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" />,
  cloud: <path d="M7.25 18a4.25 4.25 0 0 1-.4-8.48A5.6 5.6 0 0 1 17.6 10.6a3.75 3.75 0 0 1-.1 7.4z" />,
  rain: <><path d="M7.25 14.5a4.25 4.25 0 0 1-.4-8.48A5.6 5.6 0 0 1 17.6 7.1a3.75 3.75 0 0 1-.1 7.4z" /><path d="M8.5 17.5l-.75 2.5M12.25 17.5l-.75 2.5M16 17.5l-.75 2.5" /></>,
  snow: <><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" /></>,
  fog: <><path d="M4 9h16M6 13h12M4 17h16" /></>,
  water: <><path d="M8 3h8l-1 3H9z" /><path d="M9 6c-1.5 1.5-2 3-2 5v8a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-8c0-2-.5-3.5-2-5" /></>,
  light: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></>,
  phone: <><rect x="7" y="2.75" width="10" height="18.5" rx="2" /><path d="M11 18h2" /></>,
  heat: <><path d="M12 21c-3.3 0-6-2.4-6-5.6 0-3.6 3.2-5.2 3.8-9.4 2.7 1.6 4 3.7 4.2 5.6.9-.6 1.4-1.6 1.6-2.7 1.5 1.5 2.4 3.6 2.4 5.9 0 3.6-2.7 6.2-6 6.2z" /></>,
  bag: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  flag: <><path d="M6 21V4" /><path d="M6 4.5h10.5l-2 4 2 4H6" /></>,
} as const;
export type GlyphName = keyof typeof PATHS;

export function Glyph({ name, size = 16, strokeWidth = 1.9, className }: { name: GlyphName; size?: number; strokeWidth?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}

/** 하늘 6가지 + 밤 → 그림 이름. */
export const skyGlyph = (cond: "clear" | "cloud" | "overcast" | "rain" | "snow" | "fog", dark: boolean): GlyphName =>
  cond === "rain" ? "rain" : cond === "snow" ? "snow" : cond === "fog" ? "fog" : cond === "clear" ? (dark ? "moon" : "sun") : "cloud";

/** 챙길 것 이름 → 그림(물 · 불빛 · 해 · 휴대폰 · 핫팩, 나머지는 가방). */
export function carryGlyph(name: string): GlyphName {
  if (/물|음료/.test(name)) return "water";
  if (/손전등|라이트|LED|헤드랜턴/.test(name)) return "light";
  if (/선크림|선글라스|모자/.test(name)) return "sun";
  if (/휴대폰/.test(name)) return "phone";
  if (/핫팩/.test(name)) return "heat";
  if (/우산|지퍼백/.test(name)) return "drop";
  return "bag";
}
