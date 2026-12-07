// e2e 공용: 다음 쪽으로 가기(page.goto) 전에 지금 쪽이 받던 것(쪽 코드 조각·자료)을 다 받을 때까지 기다린다.
// 시험의 open() 은 레이아웃이 하이드레이션되면 바로 다음 일을 하는데, 그때 쪽 코드 조각이 아직 오는 중일 수 있다.
// 그 상태로 떠나면 WebKit(사파리)은 받던 모듈을 끊으며 떠나는 쪽에 "Importing a module script failed." 와
// React 의 "The above error occurred…" 를 남긴다(Chromium 은 조용히 끊음) → 사이트 문제가 아닌 시험 순서 문제로 실패.
// 거르지 않고 기다리므로 남는 콘솔 오류는 모두 진짜다. 기다림은 받는 것이 150ms 동안 0개일 때까지, 길어도 5초.
const QUIET_MS = 150;
const LIMIT_MS = 5000;

export function settleBeforeLeaving(page) {
  const inflight = new Set();
  page.on("request", (request) => inflight.add(request));
  page.on("requestfinished", (request) => inflight.delete(request));
  page.on("requestfailed", (request) => inflight.delete(request));
  const goto = page.goto.bind(page);
  page.goto = async (...args) => {
    const end = Date.now() + LIMIT_MS;
    let calmSince = inflight.size === 0 ? Date.now() : 0;
    while (Date.now() < end && !(calmSince && Date.now() - calmSince >= QUIET_MS)) {
      await new Promise((done) => setTimeout(done, 25));
      if (inflight.size) calmSince = 0; else if (!calmSince) calmSince = Date.now();
    }
    return goto(...args);
  };
  return page;
}
