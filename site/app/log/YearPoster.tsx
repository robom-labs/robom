"use client";
// 결산 포스터(시안 2판 새 기능): 기록 › 최고 기록 칸 아래. 짙은 남색 한 장 = 나의 해 · 큰 km · 달린 선 겹친 그림 · 숫자 셋 + [공유].
// 그림은 이 기기 canvas 로 만들어요(서버로 안 보냄). 폰은 공유 창, 안 되는 곳은 그림 저장.
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/ds";
import { IconShare } from "@/components/icons";
import type { DeviceRun } from "@/lib/records/quick";
import { POSTER_SIZE, drawPoster, posterPaths, yearPoster } from "@/lib/records/year-poster";
import { shareWay, type Ctx } from "@/lib/share-card";

const BOX = { x: 20, y: 10, w: 280, h: 180 };

export function YearPoster({ runs, today }: { runs: readonly DeviceRun[]; today: string }) {
  const model = useMemo(() => yearPoster(runs, today), [runs, today]);
  const [note, setNote] = useState("");
  if (!model) return null;
  const paths = posterPaths(model, BOX);

  const send = async () => {
    const canvas = document.createElement("canvas");
    canvas.width = POSTER_SIZE.w;
    canvas.height = POSTER_SIZE.h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const css = getComputedStyle(document.documentElement);
    const v = (name: string, alt: string) => css.getPropertyValue(name).trim() || alt;
    drawPoster(ctx as unknown as Ctx, model, { bg: v("--navy", "#1c2533"), ink: "#ffffff", soft: "rgba(255,255,255,.72)", accent: v("--c-accent", "#e8553e"), font: getComputedStyle(document.body).fontFamily, num: v("--font-num", "sans-serif") });
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
    if (!blob) return;
    const file = new File([blob], model.file, { type: "image/png" });
    if (shareWay(navigator, file) === "share") {
      try {
        await navigator.share({ files: [file], title: model.alt });
        setNote("공유했어요");
      } catch (error) {
        if ((error as Error)?.name !== "AbortError") setNote("공유하지 못했어요");
      }
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setNote("그림을 저장했어요");
  };

  return (
    <section className="yp" aria-labelledby="yp-title">
      <div className="yp-card">
        <h2 className="yp-year" id="yp-title">나의 {model.year}</h2>
        <p className="yp-km"><b className="num">{model.kmText}</b><span>km</span></p>
        {paths.length > 0 && (
          <svg className="yp-art" viewBox="0 0 320 200" aria-hidden="true">
            {paths.map((points, index) => <polyline key={index} points={points.map(([x, y]) => `${x},${y}`).join(" ")} />)}
          </svg>
        )}
        <dl className="yp-stats">
          {model.stats.map((stat) => (
            <div key={stat.label}><dt>{stat.label}</dt><dd className="num">{stat.value}</dd></div>
          ))}
        </dl>
      </div>
      <Button variant="primary" size="lg" block icon={<IconShare size={18} />} onClick={() => void send()}>공유</Button>
      <p className="yp-note" role="status">{note}</p>
    </section>
  );
}
