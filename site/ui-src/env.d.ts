// scripts/build-ui.mjs 가 b.ts(없으면 빈 것)로 이어 준다.
declare module "virtual:ui-b";
// QR 그리개(형 선언이 없는 묶음 — 쓰는 부분만). 설치 QR(public/install/qr)을 만드는 것과 같은 묶음이다.
declare module "qrcode" {
  export function create(text: string, options: { errorCorrectionLevel: "L" | "M" }): { modules: { size: number; get(row: number, column: number): number } };
}
