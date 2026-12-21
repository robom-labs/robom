// 모임 사진 자리(시안 2판 9 모임 SCN 그대로): 사람 얼굴 없는 풍경 여섯 장. 사람은 동그라미, 모임은 둥근 네모.
/* eslint-disable */
const SCN: { g: [string, string]; d: string }[] = [
{
"g": [
"#7fa9d8",
"#e6eef6"
],
"d": "<path d=\"M0 24h40v16H0z\" fill=\"#a9cbea\"></path><path d=\"M0 19h40v2.6H0z\" fill=\"#3c5a86\"></path><path d=\"M6 21.6v6M20 21.6v6M34 21.6v6\" stroke=\"#3c5a86\" stroke-width=\"2\"></path><path d=\"M6 21.6q7 7 14 0M20 21.6q7 7 14 0\" fill=\"none\" stroke=\"#3c5a86\" stroke-width=\"1.4\"></path><path d=\"M0 34c8-2 16 1 24-1s11-1 16 0v7H0z\" fill=\"#2c4466\"></path>"
},
{
"g": [
"#bfe0cf",
"#f3ecc8"
],
"d": "<circle cx=\"12\" cy=\"13\" r=\"4.5\" fill=\"#fff7dc\"></circle><path d=\"M0 27C7 21 13 23 19 25S31 20 40 24V40H0z\" fill=\"#6aa583\"></path><path d=\"M0 33C9 28 17 32 25 30S35 29 40 31V40H0z\" fill=\"#2f6f55\"></path><path d=\"M29 27v-8\" stroke=\"#24543f\" stroke-width=\"1.6\" stroke-linecap=\"round\"></path><circle cx=\"29\" cy=\"17\" r=\"4.2\" fill=\"#24543f\"></circle>"
},
{
"g": [
"#3f3a72",
"#e59aa3"
],
"d": "<circle cx=\"29\" cy=\"13\" r=\"3.6\" fill=\"#ffe6d2\"></circle><path d=\"M0 31L12 15l7 8 6-6 15 15v8H0z\" fill=\"#5b4c8c\"></path><path d=\"M12 15l3.2 3.6-2.2.4-1.4-1.4-2 1.4z\" fill=\"#f1e9f5\"></path><path d=\"M0 34c10-3 22 1 40-2v8H0z\" fill=\"#2b2755\"></path>"
},
{
"g": [
"#f5b98a",
"#fde6c8"
],
"d": "<circle cx=\"10\" cy=\"10\" r=\"4.2\" fill=\"#fff6dc\"></circle><path d=\"M-6 40C-6 25 8 19 22 19h24v21z\" fill=\"#d9603c\"></path><path d=\"M1 40c0-11 9-15.500 21-15.500h24M9 40c0-7 5-10.500 13-10.500h24M17 40c0-3.500 2-5 6-5h23\" fill=\"none\" stroke=\"#fff3e2\" stroke-width=\"1.3\"></path>"
},
{
"g": [
"#14233c",
"#3d5c8a"
],
"d": "<circle cx=\"29\" cy=\"11\" r=\"4\" fill=\"#f4e7b8\"></circle><path d=\"M0 40V27h5v-5h6v8h4V19h7v9h4v-6h6v9h4v-5h4v14z\" fill=\"#0d1728\"></path><path d=\"M7 26h2M17 23h3M17 27h3M28 26h2\" stroke=\"#f4d98a\" stroke-width=\"1.2\"></path>"
},
{
"g": [
"#f3c6cf",
"#fdeee6"
],
"d": "<path d=\"M0 31c12-3 26-3 40-1v10H0z\" fill=\"#b98a8f\"></path><path d=\"M15 40c1-5 4-8 7-10\" fill=\"none\" stroke=\"#fdeee6\" stroke-width=\"2.4\" stroke-linecap=\"round\"></path><path d=\"M8 31V20M32 30V19\" stroke=\"#7a5560\" stroke-width=\"1.6\" stroke-linecap=\"round\"></path><circle cx=\"2\" cy=\"14\" r=\"5.5\" fill=\"#f4a6b8\"></circle><circle cx=\"13\" cy=\"15\" r=\"6\" fill=\"#f4a6b8\"></circle><circle cx=\"7\" cy=\"12\" r=\"6.5\" fill=\"#f08fa6\"></circle><circle cx=\"38\" cy=\"13\" r=\"5.5\" fill=\"#f4a6b8\"></circle><circle cx=\"27\" cy=\"14\" r=\"5.5\" fill=\"#f4a6b8\"></circle><circle cx=\"33\" cy=\"11\" r=\"6.5\" fill=\"#f08fa6\"></circle>"
}
];
let n = 0;
/** 글자 하나(이름 첫 글자)로 풍경 하나를 고른다. */
export const sceneOf = (key: string) => [...key].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % SCN.length;
export function Scene({ i, size, round }: { i: number; size: number; round?: boolean }) {
  const { g, d } = SCN[((i % SCN.length) + SCN.length) % SCN.length];
  const id = `sc${(n++).toString(36)}`;
  return (
    <span className="mscn" style={{ width: size, height: size, borderRadius: round ? "50%" : Math.round(size * 0.3) }} aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: `<svg viewBox="0 0 40 40" width="${size}" height="${size}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset="0.7" stop-color="${g[1]}"/></linearGradient></defs><rect width="40" height="40" fill="url(#${id})"/>${d.replace(/(\d)\.(\d)00\b/g, "$1.$2")}</svg>` }} />
  );
}
