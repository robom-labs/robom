// 단위 시험 전용: 작은 화면 부품(.tsx)을 빌드 없이 불러와 그려 보게 한다(esbuild 로 JSX → JS · CSS 가져오기는 빈 모듈).
// tests/support/ts-resolve.mjs 다음에 등록한다. 큰 화면(쪽 전체)은 빌드 결과(dist)를 보는 시험이 맡는다.
import { readFile, stat } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { transform } from "esbuild";

const root = new URL("../../", import.meta.url);
const isFile = async (path) => (await stat(path).catch(() => null))?.isFile() ?? false;

async function withTsx(url) {
  const path = fileURLToPath(url);
  for (const candidate of [`${path}.tsx`, `${path}/index.tsx`]) if (await isFile(candidate)) return pathToFileURL(candidate).href;
  return null;
}

export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (error) {
    // ts-resolve 가 .ts 만 찾는다: "@/…" 나 .tsx 안의 상대 경로가 .tsx 파일이면 여기서 찾는다.
    const base = specifier.startsWith("@/") ? new URL(specifier.slice(2), root) : (specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL ? new URL(specifier, context.parentURL) : null;
    const found = base && !/\.[a-z]+$/.test(specifier) ? await withTsx(base) : null;
    if (found) return { url: found, shortCircuit: true };
    if (base && context.parentURL?.endsWith(".tsx") && !/\.[a-z]+$/.test(specifier) && (await isFile(`${fileURLToPath(base)}.ts`))) return { url: pathToFileURL(`${fileURLToPath(base)}.ts`).href, shortCircuit: true };
    throw error;
  }
}

export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "export default {};", shortCircuit: true };
  if (!url.endsWith(".tsx")) return next(url, context);
  const source = await readFile(new URL(url), "utf8");
  const { code } = await transform(source, { loader: "tsx", jsx: "automatic", format: "esm", target: "es2022", sourcefile: fileURLToPath(url) });
  return { format: "module", source: code, shortCircuit: true };
}
