// 로그인 묶음 한곳에서 꺼내 쓰기. 화면 코드는 이 파일만 부른다.
export { AUTH_CONFIGURED, NAVER_ENABLED, SESSION_STORAGE_KEY, LAST_PROVIDER_KEY, welcomeDraftKey } from "./config";
export { getAuthBackend, authAvailable, type AuthBackend, type AuthUser, type MockSeed } from "./backend";
export { PROVIDERS, providerInfo, providerFromIdentity, type ProviderKey, type ProviderInfo } from "./providers";
export { CONSENTS, WEB_CONSENTS, REQUIRED_CONSENTS, CONSENT_VERSION, LOCATION_TERMS_HREF, ageCheck, missingRequiredConsents, type ConsentItem, type ConsentId } from "./consents";
export * from "./steps";
export { RPC, getOnboardingStep, recordConsents, checkNickname, completeSignup, saveQuizAnswers, saveFirstPlan, markAppSeen, requestDeletion, loadMemberToday, parseSignupState, type MemberToday, type OnboardingResult } from "./data";
