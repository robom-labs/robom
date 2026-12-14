// ⑳ 인증 카드 → 그림 파일(20-P2 · §63-3 라). 화면에 그린 그 SVG(RunCardView)를 그대로 PNG 로 — 두 번째 그림 코드 없음.
// SVG 복사본에 계산된 색 · 글꼴을 바로 적고(CSS 변수 · 클래스는 그림 파일 안에서 못 읽음), 로봄 표시 그림과 쓰인 글자의 글꼴 조각을
// data: 주소로 넣어 → <img> → canvas(1080×1350) → PNG. 이 사이트 파일만 읽어요(다른 곳으로 보내는 것 0).
// canvas PNG 에는 사진 정보(EXIF · 위치)가 없고, 여기서도 아무 정보를 더하지 않아요.
import { cardFileName, cardSaveWay } from "@/lib/board/cert-records";

export const CARD_PX = { w: 1080, h: 1350 } as const;

/** 그림 안에서 CSS 대신 적어 둘 값(계산된 값 그대로) */
const PROPS = ["fill", "stroke", "stroke-width", "stroke-linejoin", "stroke-linecap", "opacity", "stop-color", "font-family", "font-weight", "font-style", "letter-spacing"] as const;
const FAMILIES = ["Noto Sans KR", "Barlow Condensed"];

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result));
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** 이 사이트 주소만 data: 로(다른 곳 주소는 읽지 않음). */
async function sameOriginData(url: string): Promise<string | null> {
  try {
    const abs = new URL(url, window.location.href);
    if (abs.origin !== window.location.origin) return null;
    const res = await fetch(abs.href, { credentials: "same-origin" });
    return res.ok ? await blobToDataUrl(await res.blob()) : null;
  } catch {
    return null;
  }
}

/** "U+AC00-D7A3, U+0041" → 글자가 그 안에 있나 */
function inRange(range: string, codes: readonly number[]): boolean {
  if (!range) return true;
  return range.split(",").some((part) => {
    const m = /U\+([0-9a-f?]+)(?:-([0-9a-f]+))?/i.exec(part.trim());
    if (!m) return false;
    const lo = parseInt(m[1].replace(/\?/g, "0"), 16);
    const hi = m[2] ? parseInt(m[2], 16) : m[1].includes("?") ? parseInt(m[1].replace(/\?/g, "f"), 16) : lo;
    return codes.some((code) => code >= lo && code <= hi);
  });
}

/** 카드에 쓰인 글자가 든 글꼴 조각(@font-face)만 골라 data: 로 넣은 CSS. 못 읽는 조각은 건너뛰어요(기본 글꼴로 그려짐). */
async function fontCss(text: string): Promise<string> {
  const codes = [...new Set(Array.from(text).map((ch) => ch.codePointAt(0) ?? 0))];
  const rules: CSSFontFaceRule[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let list: CSSRuleList;
    try { list = sheet.cssRules; } catch { continue; }
    for (const rule of Array.from(list)) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const family = rule.style.getPropertyValue("font-family").replace(/["']/g, "").trim();
      if (FAMILIES.includes(family) && inRange(rule.style.getPropertyValue("unicode-range"), codes)) rules.push(rule);
    }
  }
  const out = await Promise.all(rules.map(async (rule) => {
    const src = rule.style.getPropertyValue("src");
    const url = /url\((["']?)([^"')]+)\1\)/.exec(src)?.[2];
    const data = url ? await sameOriginData(url) : null;
    if (!data) return "";
    const s = rule.style;
    return `@font-face{font-family:${s.getPropertyValue("font-family")};font-style:${s.getPropertyValue("font-style") || "normal"};font-weight:${s.getPropertyValue("font-weight") || "400"};src:url(${data}) format("woff2");}`;
  }));
  return out.join("");
}

/** 화면의 카드 SVG → 그대로 그린 SVG 글(색 · 글꼴 · 표시 그림을 안에 담음). */
async function standaloneSvg(svg: SVGSVGElement): Promise<string> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const from = [svg, ...Array.from(svg.querySelectorAll("*"))];
  const to = [copy, ...Array.from(copy.querySelectorAll("*"))];
  from.forEach((node, i) => {
    const target = to[i] as SVGElement | undefined;
    if (!target) return;
    const css = getComputedStyle(node);
    const style = PROPS.map((name) => `${name}:${css.getPropertyValue(name)}`).join(";");
    target.setAttribute("style", style);
    target.removeAttribute("class");
  });
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", String(CARD_PX.w));
  copy.setAttribute("height", String(CARD_PX.h));
  copy.removeAttribute("role");
  copy.removeAttribute("aria-label");
  await Promise.all(Array.from(copy.querySelectorAll("image")).map(async (image) => {
    const href = image.getAttribute("href") ?? image.getAttributeNS("http://www.w3.org/1999/xlink", "href");
    const data = href ? await sameOriginData(href) : null;
    if (data) image.setAttribute("href", data);
    else image.remove();
  }));
  const css = await fontCss(svg.textContent ?? "");
  if (css) {
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = css;
    copy.insertBefore(style, copy.firstChild);
  }
  return new XMLSerializer().serializeToString(copy);
}

/** 카드 SVG → PNG(1080×1350). 못 그리면 null. */
export async function cardPng(svg: SVGSVGElement): Promise<Blob | null> {
  try {
    const text = await standaloneSvg(svg);
    const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = CARD_PX.w;
      canvas.height = CARD_PX.h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0, CARD_PX.w, CARD_PX.h);
      return await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}

const isPhone = () => {
  try { return window.matchMedia("(pointer: coarse)").matches; } catch { return false; }
};

/**
 * [저장]: PC = 내려받기 · 폰 = 공유 창(그림 파일 공유가 되면) · 아니면 내려받기.
 * 돌려줌: share · download · cancel(공유 창을 닫음) · fail.
 */
export async function saveCardImage(svg: SVGSVGElement, date: string): Promise<"share" | "download" | "cancel" | "fail"> {
  const blob = await cardPng(svg);
  if (!blob) return "fail";
  const name = cardFileName(date);
  const file = new File([blob], name, { type: "image/png" });
  if (cardSaveWay(navigator as unknown as Parameters<typeof cardSaveWay>[0], file, isPhone()) === "share") {
    try {
      await navigator.share({ files: [file] });
      return "share";
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return "cancel";
      // 공유 창이 막히면 내려받기로
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "download";
}
