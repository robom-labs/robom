// 얼굴 그림(판 Easy ②③): 숨 3단계 · 끝난 뒤 느낌 3가지. SVG 선 그림 하나(글자 없이 이름표는 화면이 따로 둔다).
export type FaceKind = "talk" | "short" | "none" | "easy" | "good" | "hard";

const MOUTH: Record<FaceKind, string> = {
  talk: "M14 25 Q20 31 26 25", // 웃으며 말함
  short: "M17 26 Q20 28 23 26", // 짧게
  none: "M16 27 Q20 22 24 27 Q20 30 16 27", // 숨참
  easy: "M15 25 Q20 28 25 25", // 편안
  good: "M13 24 Q20 32 27 24 Z", // 활짝
  hard: "M14 27 Q17 24 20 27 Q23 30 26 27", // 물결
};

export function Face({ kind, size = 40 }: { kind: FaceKind; size?: number }) {
  const closed = kind === "easy";
  return (
    <svg className={`ez-face ez-face--${kind}`} width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="17" />
      {closed ? (
        <>
          <path d="M11 17 Q14 19 17 17" />
          <path d="M23 17 Q26 19 29 17" />
        </>
      ) : kind === "hard" ? (
        <>
          <path d="M11 15 L16 17" />
          <path d="M29 15 L24 17" />
          <circle cx="14" cy="19" r="1.6" className="ez-face-dot" />
          <circle cx="26" cy="19" r="1.6" className="ez-face-dot" />
          <path d="M31 9 q2 3 0 5 q-2 -2 0 -5" className="ez-face-drop" />
        </>
      ) : kind === "none" ? (
        <>
          <path d="M11 17 L16 15 M11 13 L16 15" />
          <path d="M29 17 L24 15 M29 13 L24 15" />
        </>
      ) : (
        <>
          <circle cx="14" cy="17" r="1.8" className="ez-face-dot" />
          <circle cx="26" cy="17" r="1.8" className="ez-face-dot" />
        </>
      )}
      <path d={MOUTH[kind]} className={kind === "good" ? "ez-face-fill" : undefined} />
    </svg>
  );
}
