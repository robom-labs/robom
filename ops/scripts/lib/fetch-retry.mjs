// 바깥 서버에 물을 때 5xx 와 끊김만 몇 초씩 쉬며 다시 묻는다. 4xx 와 받은 값은 그대로 돌려줘서 틀린 것은 틀린 대로 실패한다.
export const RETRY_WAITS = [3_000, 6_000, 12_000];

/** 답의 상태와 글. 네 번 다 안 되면 마지막 까닭으로 실패한다. */
export async function fetchText(url, init = {}, { waits = RETRY_WAITS, timeout = 20_000, fetcher = fetch, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) } = {}) {
  for (let attempt = 0; ; attempt += 1) {
    let failure;
    try {
      const response = await fetcher(url, { ...init, signal: AbortSignal.timeout(timeout) });
      if (response.status < 500) return { ok: response.ok, status: response.status, text: await response.text() };
      failure = new Error(`HTTP ${response.status}`);
    } catch (error) {
      failure = error instanceof Error ? error : new Error(String(error));
    }
    if (attempt >= waits.length) throw failure;
    await sleep(waits[attempt]);
  }
}
