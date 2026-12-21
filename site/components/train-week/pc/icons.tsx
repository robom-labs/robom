// PC 훈련 화면에서 쓰는 선 아이콘(메뉴 아이콘과 같은 굵기).
const PATH = {
  plus: <path d="M12 5v14M5 12h14" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  left: <path d="M15 5l-7 7 7 7" />,
  right: <path d="M9 5l7 7-7 7" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  trash: <path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" />,
  phone: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
} as const;
export type PcIcon = keyof typeof PATH;

export function Ic({ name, size = 20, w = 1.9 }: { name: PcIcon; size?: number; w?: number }) {
  return <svg className="twp-ic" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATH[name]}</svg>;
}
