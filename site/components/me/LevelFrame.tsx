// 레벨 테두리를 두른 프로필 그림(사진 대신 이름 첫 글자). 테두리 색은 10레벨마다 바뀌고, 둥근 띠는 다음 레벨까지 온 만큼 찬다.
import { LEVEL_TIERS } from "@/data/me-preview";

export function tierOf(level: number) {
  return [...LEVEL_TIERS].reverse().find((tier) => level >= tier.from) ?? LEVEL_TIERS[0];
}

export function LevelFrame({ level, initial, size = 120, pct = 0, muted = false }: { level: number; initial: string; size?: number; pct?: number; muted?: boolean }) {
  const tier = tierOf(level);
  const color = muted ? "#c3ccd7" : tier.color;
  const r = 52;
  const len = 2 * Math.PI * r;
  // 레벨 숫자 띠는 화면에서 12px 이상일 때만(작은 테두리 미리 보기는 옆에 "Lv.N" 글자가 있다).
  const showTab = (16 * size) / 120 >= 12;
  return (
    <svg className="me-frame" width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle cx="60" cy="58" r={r} fill="none" stroke={color} strokeOpacity=".18" strokeWidth="7" />
      <circle cx="60" cy="58" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(len * Math.min(100, Math.max(0, pct))) / 100} ${len}`} transform="rotate(-90 60 58)" />
      <circle cx="60" cy="58" r="43" fill={muted ? "#f1f4f8" : "#ffe7de"} />
      <circle cx="60" cy="58" r="43" fill="none" stroke="#fff" strokeWidth="3" />
      <text x="60" y="71" textAnchor="middle" fontSize="36" fontWeight="900" fill={muted ? "#7d8a9c" : "#c2321a"} fontFamily="'Noto Sans KR',sans-serif">{initial}</text>
      {showTab && <rect x="37" y="97" width="46" height="22" rx="11" fill={color} stroke="#fff" strokeWidth="2.5" />}
      {showTab && <text x="60" y="114" textAnchor="middle" fontSize="16" fontWeight="700" fontStyle="italic" fill="#fff" fontFamily="'Barlow Condensed','Arial Narrow',sans-serif">{level}</text>}
    </svg>
  );
}
