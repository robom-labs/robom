// 단위 시험 전용: 빌드 없이 .ts 모듈을 바로 불러오도록 "@/…" 별칭과 확장자 없는 경로를 .ts 로 풀어 준다.
// (Node 22.18+ 의 타입 지우기로 실행한다. JSX(.tsx)는 다루지 않는다.)
import { statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = new URL("../../", import.meta.url);

function withTs(url) {
  const path = fileURLToPath(url);
  for (const candidate of [path, `${path}.ts`, `${path}/index.ts`]) if (statSync(candidate, { throwIfNoEntry: false })?.isFile()) return pathToFileURL(candidate).href;
  return null;
}

export async function resolve(specifier, context, next) {
  if (specifier.startsWith("@/")) {
    const found = withTs(new URL(specifier.slice(2), root));
    if (found) return { url: found, shortCircuit: true };
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.endsWith(".ts") && !/\.[a-z]+$/.test(specifier)) {
    const found = withTs(new URL(specifier, context.parentURL));
    if (found) return { url: found, shortCircuit: true };
  }
  return next(specifier, context);
}

// .ts 가 `import raw from "./x.json"` 으로 자료를 읽을 때(번들러는 속성 없이 받음) — 시험에서도 JSON 으로 읽게.
export async function load(url, context, next) {
  if (url.endsWith(".json") && context.importAttributes?.type !== "json") return next(url, { ...context, importAttributes: { ...context.importAttributes, type: "json" } });
  return next(url, context);
}
