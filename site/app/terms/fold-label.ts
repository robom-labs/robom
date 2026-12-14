// 바뀌기 전 약관 접힘의 이름(§65-5): 시행일 전에는 "지금 약관", 시행일부터는 "이전 약관". 날짜는 한국 날짜로 세요.
// 다른 모듈을 부르지 않아요(화면 쪽 작은 부품과 시험이 같이 읽음).
export const kstToday = (now = Date.now()) => new Date(now + 9 * 3_600_000).toISOString().slice(0, 10);
export const prevFoldWord = (todayIso: string, effectiveIso: string) => (todayIso >= effectiveIso ? "이전 약관" : "지금 약관");
