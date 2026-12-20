"use client";
// 공유 카드(lib/share-card): canvas 로 그려 폰은 Web Share, 안 되면 그림 파일로 저장.
import type { RunTheme } from "@/lib/run-theme";
import { cardModel, drawCard, shareWay, type CardRun, type Ctx } from "@/lib/share-card";

/** 공유 카드도 달리던 화면의 테마 색으로. */
const colorsOf = ({ top, base, vars }: RunTheme) => ({ bg: top, ink: vars.ink, soft: vars.inkSub, accent: vars.accent, onAccent: base, font: getComputedStyle(document.documentElement).getPropertyValue("--font").trim() || "sans-serif" });

/** 돌려줌: share(공유 창을 띄움) · save(파일 저장) · cancel · fail. */
export async function shareCard(run: CardRun, theme: RunTheme): Promise<"share" | "save" | "cancel" | "fail"> {
  const model = cardModel(run, "square");
  if (!model) return "fail";
  const canvas = document.createElement("canvas");
  canvas.width = model.w;
  canvas.height = model.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "fail";
  drawCard(ctx as unknown as Ctx, model, colorsOf(theme));
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) return "fail";
  const file = new File([blob], model.file, { type: "image/png" });
  if (shareWay(navigator as unknown as Parameters<typeof shareWay>[0], file) === "share") {
    try {
      await navigator.share({ files: [file], title: model.title ?? "로봄", text: model.alt });
      return "share";
    } catch (error) {
      return (error as Error)?.name === "AbortError" ? "cancel" : "fail";
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = model.file;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return "save";
}
