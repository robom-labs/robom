// 톡방·정모 글의 연락처 가리기(브라우저에서 바로, 서버도 같은 규칙을 쓴다).
// 휴대폰·전화번호, 이메일, 계좌번호, 오픈채팅·텔레그램·카톡 아이디, 바깥 링크를 찾아 가린다.
// 이 파일은 다른 모듈을 부르지 않는다(시험에서 node 로 바로 읽는다).

export type MaskKind = "phone" | "email" | "account" | "link" | "id";
export type MaskPart = { t: "text"; v: string } | { t: "mask"; kind: MaskKind; label: string };

export const MASK_NAMES: Record<MaskKind, string> = {
  phone: "전화번호",
  email: "이메일",
  account: "계좌번호",
  link: "링크",
  id: "아이디",
};

type Rule = { kind: MaskKind; re: RegExp; label: (hit: string) => string; accept?: (hit: string) => boolean };

const RULES: Rule[] = [
  // 링크: 오픈채팅·텔레그램·카카오 링크와 http(s)·www 주소
  { kind: "link", re: /(?:https?:\/\/|www\.)[^\s]+|(?:open\.kakao\.com|qr\.kakao\.com|pf\.kakao\.com|t\.me|telegram\.me|band\.us|discord\.gg|instagram\.com)\/[^\s]*/gi, label: () => "링크 가림" },
  // 이메일
  { kind: "email", re: /[A-Za-z0-9._%+-]+\s*@\s*[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, label: () => "이메일 가림" },
  // 휴대폰·전화번호(띄어쓰기·점·하이픈·+82 포함)
  {
    kind: "phone",
    re: /(?<![\d-])(?:\+?82[\s.-]?0?|0)(?:1[016789]|[2-6]\d?)[\s.)-]?\d{3,4}[\s.-]?\d{4}(?![\d-])/g,
    label: (hit) => {
      const digits = hit.replace(/\D/g, "").replace(/^82/, "0");
      return /^01[016789]/.test(digits) ? `${digits.slice(0, 3)}-****-****` : "***-****-****";
    },
  },
  // 계좌번호: 하이픈 묶음 3~4개(숫자 10~16자) 또는 붙여 쓴 숫자 10~16자
  {
    kind: "account",
    re: /(?<!\d)\d{2,6}-\d{2,6}-\d{2,8}(?:-\d{1,6})?(?!\d)|(?<!\d)\d{10,16}(?!\d)/g,
    label: () => "계좌번호 가림",
    // 날짜(2026-12-05) 같은 짧은 숫자 묶음은 계좌가 아니다.
    accept: (hit) => hit.replace(/\D/g, "").length >= 10,
  },
  // 아이디: "카톡 아이디 abc", "카카오톡: abc", "텔레그램 @abc", "오픈채팅 abc", "라인 id abc", 낱말 앞 @핸들
  {
    kind: "id",
    re: /(?<![A-Za-z])(?:카톡|카카오톡|카카오|텔레그램|텔레|오픈채팅|오픈톡|라인|kakao(?:talk)?|telegram|line)\s*(?:아이디|id)?\s*[:：]?\s*@?[A-Za-z][A-Za-z0-9._-]{2,}|(?<![A-Za-z0-9.])@[A-Za-z][A-Za-z0-9._]{2,}/gi,
    label: () => "아이디 가림",
  },
];

/** 글 하나를 연락처 가린 조각으로 나눈다. kinds 는 가린 종류(중복 없음, 처음 나온 순서). */
export function maskContacts(text: string): { parts: MaskPart[]; kinds: MaskKind[] } {
  type Hit = { start: number; end: number; kind: MaskKind; label: string };
  const hits: Hit[] = [];
  for (const rule of RULES) {
    for (const match of text.matchAll(rule.re)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      if (rule.accept && !rule.accept(match[0])) continue;
      // 앞 규칙(링크 → 이메일 → 전화 → 계좌 → 아이디)이 이미 가린 곳과 겹치면 건너뛴다.
      if (hits.some((hit) => start < hit.end && end > hit.start)) continue;
      hits.push({ start, end, kind: rule.kind, label: rule.label(match[0]) });
    }
  }
  hits.sort((a, b) => a.start - b.start);
  const parts: MaskPart[] = [];
  const kinds: MaskKind[] = [];
  let last = 0;
  for (const hit of hits) {
    if (hit.start > last) parts.push({ t: "text", v: text.slice(last, hit.start) });
    parts.push({ t: "mask", kind: hit.kind, label: hit.label });
    if (!kinds.includes(hit.kind)) kinds.push(hit.kind);
    last = hit.end;
  }
  if (last < text.length) parts.push({ t: "text", v: text.slice(last) });
  return { parts, kinds };
}

/** 가린 뒤 글(화면 읽기·목록 미리 보기용). */
export function maskedText(text: string) {
  return maskContacts(text).parts.map((part) => (part.t === "text" ? part.v : part.label)).join("");
}

/** 보낸 사람에게 보여 주는 한 줄 경고. */
export function maskWarning(kinds: MaskKind[]) {
  return kinds.length ? `연락처는 톡방 안에서만 · ${kinds.map((kind) => MASK_NAMES[kind]).join("·")} 가림` : "";
}
