// 가입 동의 항목. 종류 이름·판(버전)은 서버 user_consents 줄과 같은 값이다(R5 §2-1, REVISION_v24 §32).
// 판은 약관 시행일. 약관 문안이 승인되면 여기와 서버 표 consent_requirements 의 판을 같이 바꾼다
// (판이 바뀌면 다음 로그인 때 그 줄만 다시 묻는다).
//
// §32 결정: 웹 가입에서는 위치기반서비스 동의(LBS)를 받지 않는다. 웹 "현재 위치"(§47·§48, 12/8 켬)는 브라우저 안에서만 가까운 동네를 찾고
// 좌표를 보내거나 저장하지 않는다 — 처음 물을 때 한 줄 안내와 약관 링크(components/region/LocateChip).
// LBS 는 앱이 처음 GPS 기록을 할 때 같은 종류 이름으로 따로 받는다(이름 체계는 그대로 둔다).

export type ConsentId = "TERMS" | "PRIVACY" | "AGE14" | "LBS" | "HEALTH_DATA" | "MARKETING_PUSH" | "NIGHT_PUSH";

export type ConsentItem = {
  id: ConsentId;
  version: string;
  required: boolean;
  label: string;
  /** 줄 아래 회색 설명 한 줄. */
  note?: string;
  /** "보기"로 여는 본문 주소. */
  href?: string;
  /** 웹 가입 화면에서 묻나. false 면 앱에서만 묻는다. */
  askOnWeb: boolean;
};

/** 이번 판. 서버 seed(consent_requirements)와 똑같아야 한다. */
export const CONSENT_VERSION = "2026-12-v1";

export const CONSENTS: readonly ConsentItem[] = [
  { id: "TERMS", version: CONSENT_VERSION, required: true, askOnWeb: true, label: "이용약관", href: "/terms/" },
  { id: "PRIVACY", version: CONSENT_VERSION, required: true, askOnWeb: true, label: "개인정보 수집·이용", href: "/privacy/" },
  { id: "AGE14", version: CONSENT_VERSION, required: true, askOnWeb: true, label: "만 14세 이상" },
  { id: "HEALTH_DATA", version: CONSENT_VERSION, required: false, askOnWeb: true, label: "건강 정보 · 심박 · 몸무게", href: "/privacy/" },
  { id: "MARKETING_PUSH", version: CONSENT_VERSION, required: false, askOnWeb: true, label: "소식 알림 · 대회 접수 · 새 기능" },
  { id: "NIGHT_PUSH", version: CONSENT_VERSION, required: false, askOnWeb: true, label: "밤 알림 · 21시~08시" },
  // 앱 전용: 처음 GPS 기록할 때 앱이 묻는다. 웹 가입 화면에는 그리지 않는다.
  { id: "LBS", version: CONSENT_VERSION, required: false, askOnWeb: false, label: "위치기반서비스 이용약관", href: "/terms/location/" },
];

export const WEB_CONSENTS = CONSENTS.filter((item) => item.askOnWeb);
/** 웹 가입을 마치는 데 꼭 필요한 동의(서버 complete_signup 이 같은 목록을 확인한다). */
export const REQUIRED_CONSENTS = CONSENTS.filter((item) => item.required);
export const LOCATION_TERMS_HREF = "/terms/location/";

export type ConsentRow = { consent_type: string; consent_version: string; action: "ACCEPTED" | "REVOKED"; occurred_at?: string };

/** 서버 동의 줄에서 "지금 판의 필수 동의가 다 있나"를 계산한다(같은 판의 철회가 더 늦으면 없는 것으로 본다). */
export function missingRequiredConsents(rows: readonly ConsentRow[]): ConsentId[] {
  return REQUIRED_CONSENTS.filter((item) => {
    const same = rows.filter((row) => row.consent_type === item.id && row.consent_version === item.version);
    const accepted = same.filter((row) => row.action === "ACCEPTED").map((row) => row.occurred_at ?? "");
    if (accepted.length === 0) return true;
    const lastAccepted = accepted.sort().at(-1)!;
    return same.some((row) => row.action === "REVOKED" && (row.occurred_at ?? "") >= lastAccepted);
  }).map((item) => item.id);
}

/** 만 14세 확인(§32). 경계 해(올해−14)에 태어났으면 "생일이 지났나요?"를 한 번 더 묻는다. */
export type AgeCheck = "ok" | "ask-birthday" | "too-young";
export function ageCheck(birthYear: number, thisYear: number, birthdayPassed?: boolean | null): AgeCheck {
  const boundary = thisYear - 14;
  if (!Number.isInteger(birthYear) || birthYear > boundary) return "too-young";
  if (birthYear < boundary) return "ok";
  if (birthdayPassed === true) return "ok";
  if (birthdayPassed === false) return "too-young";
  return "ask-birthday";
}
