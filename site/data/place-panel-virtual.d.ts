// build/place-panel-plugin.ts 가 만드는 가상 모듈(시·도마다 고른 코스 칸의 사진 출처·장소 안내 조각).
declare module "virtual:place-panel" {
  export const meta: import("./place-panel").PanelMeta;
  const loaders: Readonly<Record<string, () => Promise<{ default: import("./place-panel").SidoPanel }>>>;
  export default loaders;
}
