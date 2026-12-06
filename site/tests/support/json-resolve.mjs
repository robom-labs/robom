// 단위 시험 전용: .ts 모듈이 `import x from "./a.json"` 처럼 속성 없이 JSON 을 불러와도 되게 한다(번들러와 같은 동작).
// tests/support/ts-resolve.mjs 와 함께 등록한다.
export async function resolve(specifier, context, next) {
  const result = await next(specifier, context);
  if (result.url.endsWith(".json") && context.importAttributes?.type !== "json") return { ...result, importAttributes: { ...context.importAttributes, type: "json" } };
  return result;
}
