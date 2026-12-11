// build/place-lines-plugin.ts 가 만드는 가상 모듈(시·도마다 장소 코스 선 조각).
declare module "virtual:place-lines" {
  const loaders: Readonly<Record<string, () => Promise<{ default: Readonly<Record<string, import("./place-lines").PlaceLine>> }>>>;
  export default loaders;
}
