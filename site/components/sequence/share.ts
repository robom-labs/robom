"use client";
// 공유 카드(lib/share-card): canvas 로 그려 폰은 Web Share, 안 되면 그림 파일로 저장.
import { cardModel, drawCard, shareWay, type CardRun, type Ctx } from "@/lib/share-card";

function theme() {
  const css = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
  return { bg: read("--dark-2", "black"), ink: read("--c-on-accent", "white"), soft: read("--dark-sub", "gray"), accent: read("--c-accent", "tomato"), onAccent: read("--c-on-accent", "white"), font: read("--font", "sans-serif") };
}

/** 돌려줌: share(공유 창을 띄움) · save(파일 저장) · cancel · fail. */
export async function shareCard(run: CardRun): Promise<"share" | "save" | "cancel" | "fail"> {
  const model = cardModel(run, "square");
  if (!model) return "fail";
  const canvas = document.createElement("canvas");
  canvas.width = model.w;
  canvas.height = model.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "fail";
  drawCard(ctx as unknown as Ctx, model, theme());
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
