// 대회 자료 자동 PR(라벨 data-auto)을 필수 검사가 모두 통과하면 합친다(.github/workflows/data-auto-merge.yml).
// - 이 파일은 언제나 main 의 것이 돈다(pull_request_target·workflow_run). PR 의 코드는 내려받지도 실행하지도 않는다.
// - 합치는 조건(모두):
//   1) 열린 PR, 초안 아님, 받는 가지 main, 같은 저장소에서 온 가지(포크 아님), 라벨 data-auto.
//   2) 바뀐 파일이 모두 대회 자료 허용 목록 안(아래 ALLOWED). 지운 파일·이름 바꾼 파일은 허용 안 함.
//   3) 지금 머리 커밋에서 필수 검사 4개(main 보호 규칙과 같은 이름)가 GitHub Actions 로 돌아 모두 success.
// - 조건 밖이면 합치지 않고 PR 에 한 번 까닭을 남긴다(사람이 보면 됨). 검사가 아직 돌면 조용히 기다린다(Guardrails 가 끝나면 다시 불림).
// - 합친 뒤에는 배포 워크플로를 바로 돌린다(GITHUB_TOKEN 으로 합친 push 는 배포를 저절로 깨우지 않기 때문).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const LABEL = "data-auto";
/** main 보호 규칙의 필수 검사(Settings › Branches). 바뀌면 여기도 같이 바꾼다. */
export const REQUIRED_CHECKS = ["portfolio-structure", "site", "version-single-source", "secret-scan"];
/** 자동으로 합쳐도 되는 파일: 대회 자료뿐. 코드·워크플로·설명서·ROUTINE.md·장소 자료는 사람이 본다. */
export const ALLOWED = [
  /^race-factory\/batches\/[a-z0-9_-]+\.json$/,
  /^race-factory\/races-2027\.json$/,
  /^race-factory\/reports\/(blocked|unconfirmed)\.json$/,
  /^race-factory\/courses\/[a-z0-9_-]+\.json$/,
  /^race-factory\/detail\/race-weather(-skipped)?\.json$/,
  /^site\/data\/(races|races-meta|races-search|race-weather|race-courses|race-venues)\.json$/,
  /^site\/data\/corrections\/races\.json$/,
  /^site\/public\/sitemap\.xml$/, // 대회 순서·개수·확인한 날(lastmod)이 바뀌면 같이 바뀐다(npm run sitemap:generate)
];

export const pathAllowed = (file) => ALLOWED.some((pattern) => pattern.test(file));

/** PR 파일 목록(GitHub API pulls/:n/files 모양)에서 문제를 돌려준다. 빈 배열이면 통과. */
export function policyProblems(files) {
  const problems = [];
  if (!files.length) problems.push("바뀐 파일이 없음");
  for (const file of files) {
    if (file.status === "removed") problems.push(`지운 파일: ${file.filename}`);
    else if (file.status === "renamed") problems.push(`이름 바꾼 파일: ${file.previous_filename} → ${file.filename}`);
    else if (!pathAllowed(file.filename)) problems.push(`허용 밖 파일: ${file.filename}`);
  }
  return problems;
}

/** 필수 검사 상태: "success" | "pending" | "failure". GitHub Actions 가 만든 check run 만 센다(이름만 같은 가짜 막기). */
export function requiredChecksState(checkRuns, required = REQUIRED_CHECKS) {
  let pending = false;
  for (const name of required) {
    const runs = checkRuns.filter((run) => run.name === name && run.app?.slug === "github-actions");
    if (!runs.length) { pending = true; continue; }
    // 같은 이름이 여러 번 돌았으면(다시 돌리기) 가장 나중 것(id 가 가장 큰 것)을 본다.
    const latest = runs.reduce((a, b) => (b.id > a.id ? b : a));
    if (latest.status !== "completed") { pending = true; continue; }
    if (latest.conclusion !== "success") return "failure";
  }
  return pending ? "pending" : "success";
}

/** PR 자체 조건(라벨·같은 저장소·main·열림). 빈 배열이면 통과. */
export function prProblems(pr, repo) {
  const problems = [];
  if (pr.state !== "open") problems.push("열린 PR 아님");
  if (pr.draft) problems.push("초안 PR");
  if (pr.base?.ref !== "main") problems.push(`받는 가지가 main 아님(${pr.base?.ref})`);
  if (pr.head?.repo?.full_name !== repo) problems.push("다른 저장소(포크)에서 온 PR");
  if (!(pr.labels ?? []).some((label) => label.name === LABEL)) problems.push(`라벨 ${LABEL} 없음`);
  return problems;
}

// ───────────── 실행(GitHub Actions 안) ─────────────
const gh = (args, input) => execFileSync("gh", args, { encoding: "utf8", input, stdio: [input ? "pipe" : "ignore", "pipe", "pipe"] });
const ghJson = (args) => JSON.parse(gh(args));
const ghPaged = (path) => JSON.parse(gh(["api", "--paginate", "--slurp", path])).flat();

function prNumbers(repo, event, payload) {
  if (event === "pull_request_target") return [payload.pull_request.number];
  if (event === "workflow_run") {
    const run = payload.workflow_run;
    const listed = (run.pull_requests ?? []).map((pr) => pr.number);
    if (listed.length) return listed;
    return ghJson(["api", `repos/${repo}/commits/${run.head_sha}/pulls`]).map((pr) => pr.number);
  }
  if (event === "workflow_dispatch" && process.env.PR_NUMBER) return [Number(process.env.PR_NUMBER)];
  return [];
}

const MARK = "<!-- data-auto-merge -->";
function sayOnce(repo, number, text) {
  const comments = ghPaged(`repos/${repo}/issues/${number}/comments`);
  const body = `${MARK}\n${text}`;
  if (comments.some((comment) => comment.body === body)) return;
  gh(["api", "-X", "POST", `repos/${repo}/issues/${number}/comments`, "-f", `body=${body}`]);
}

export async function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  const event = process.env.GITHUB_EVENT_NAME;
  const payload = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  const numbers = [...new Set(prNumbers(repo, event, payload))];
  if (!numbers.length) { console.log("살펴볼 PR 없음"); return; }
  let merged = 0;
  for (const number of numbers) {
    const pr = ghJson(["api", `repos/${repo}/pulls/${number}`]);
    const prIssues = prProblems(pr, repo);
    if (prIssues.length) { console.log(`#${number}: 건너뜀 — ${prIssues.join(", ")}`); continue; }
    const files = ghPaged(`repos/${repo}/pulls/${number}/files?per_page=100`);
    const fileIssues = policyProblems(files);
    if (fileIssues.length) {
      console.log(`#${number}: 자동으로 합치지 않음 — ${fileIssues.join(" / ")}`);
      sayOnce(repo, number, `자동 합치기 안 함: 대회 자료 밖의 파일이 바뀌었어요. 사람이 보고 합쳐 주세요.\n\n${fileIssues.slice(0, 30).map((line) => `- ${line}`).join("\n")}`);
      continue;
    }
    const sha = pr.head.sha;
    const runs = ghPaged(`repos/${repo}/commits/${sha}/check-runs?per_page=100`).flatMap((page) => page.check_runs ?? page);
    const state = requiredChecksState(runs);
    if (state === "pending") { console.log(`#${number}: 필수 검사 기다리는 중 (${sha.slice(0, 7)})`); continue; }
    if (state === "failure") {
      console.log(`#${number}: 필수 검사 실패 — 합치지 않음`);
      sayOnce(repo, number, `자동 합치기 멈춤: 필수 검사가 실패했어요(${sha.slice(0, 7)}). 고쳐서 다시 올리면 다시 봐요.`);
      continue;
    }
    gh(["pr", "merge", String(number), "--repo", repo, "--squash", "--match-head-commit", sha, "--delete-branch"]);
    console.log(`#${number}: 합침 (${sha.slice(0, 7)})`);
    merged += 1;
  }
  if (merged) {
    gh(["workflow", "run", "deploy-site-pages.yml", "--repo", repo, "--ref", "main"]);
    console.log("배포 워크플로 실행 요청");
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) await main();
