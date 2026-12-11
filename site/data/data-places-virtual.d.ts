// build/data-places-plugin.ts 가 만드는 가상 모듈(자료로만 있는 곳: 시·도 점 파일 · 선 칸 파일을 받는 함수).
declare module "virtual:data-places" {
  const loaders: {
    points: Readonly<Record<string, { public?: () => Promise<{ default: unknown }>; osm?: () => Promise<{ default: unknown }> }>>;
    lines: Readonly<Record<"public" | "osm", Readonly<Record<string, () => Promise<{ default: unknown }>>>>>;
  };
  export default loaders;
}
