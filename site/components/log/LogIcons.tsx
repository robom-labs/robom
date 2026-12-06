// 기록 화면에만 쓰는 선 아이콘(24px 격자, 둥근 선 1.75 — 공통 아이콘과 같은 모양 규칙).
import type { ReactNode, SVGProps } from "react";

type Props = Omit<SVGProps<SVGSVGElement>, "children"> & { size?: number };
const make = (body: ReactNode) => function LogIcon({ size = 18, ...rest }: Props) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...rest}>{body}</svg>;
};

export const IconWatch = make(<><rect x="6.5" y="6.5" width="11" height="11" rx="3" /><path d="M9 6.5l.6-3h4.8l.6 3M9 17.5l.6 3h4.8l.6-3M12 9.6V12l1.6 1" /></>);
export const IconRobom = make(<><rect x="7" y="2.75" width="10" height="18.5" rx="2.5" /><path d="M9.5 13.5l2-3 1.6 2 1.6-2.6" /><path d="M11 18h2" /></>);
export const IconHeart = make(<path d="M12 19.5s-7-4.3-7-9.4A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.1c0 5.1-7 9.4-7 9.4z" />);
export const IconShare = make(<><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5" /><path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13" /></>);
export const IconGarmin = make(<><circle cx="12" cy="12" r="8" /><path d="M12 7.5l3.5 7h-7z" /></>);
export const IconApple = make(<><rect x="6.5" y="6.5" width="11" height="11" rx="3.4" /><path d="M9 6.5l.6-3h4.8l.6 3M9 17.5l.6 3h4.8l.6-3" /><circle cx="12" cy="12" r="1.6" /></>);
export const IconGym = make(<path d="M3.5 9.5v5M6.5 7.5v9M17.5 7.5v9M20.5 9.5v5M6.5 12h11" />);
