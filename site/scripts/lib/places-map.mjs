// 폰 /places/ 는 목록 먼저(시안 2판 RaceC) → [지도]를 눌러 지도 찾기를 연다. 768 이상은 처음부터 지도라 아무것도 안 함.
// 화면이 다 살아난 표시(ShellOverlays 의 shellKeys)를 보고 누른다. 단추에 React 표식이 붙은 것만으로는 이르다(붙이는 중에 누르면 사라짐 · 12/22).
export async function mapFirst(page) {
  if (page.viewportSize().width >= 768) return;
  await page.waitForFunction(() => document.documentElement.dataset.shellKeys === "ready");
  if (await page.locator('.pl3[data-map="on"]').count()) return; // 지도 자리 주소(?c=)는 이미 열려 있음
  await page.locator(".pl3-map-btn").click();
  await page.locator('.pl3[data-map="on"]').waitFor();
}
