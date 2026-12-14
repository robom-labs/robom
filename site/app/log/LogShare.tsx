"use client";
// 공유 카드(⑱-9 기록): 시간만 · 시간 + 거리 · 전부. 지도 선은 기본 꺼짐(켜야 그려요). 몸 자료(심박 등)는 싣지 않아요.
// 그림은 이 기기 canvas 로 만들고, 폰은 공유 창(Web Share), 공유가 안 되는 곳은 그림 파일로 저장해요.
import { useEffect, useMemo, useState } from "react";
import { Button, Sheet, ToggleChip } from "@/components/ui/ds";
import type { DeviceRun } from "@/lib/records/quick";
import { CARD_SHOW_NAME, cardModel, cardShowsFor, drawCard, shareWay, type CardShow, type CardTheme, type Ctx } from "@/lib/share-card";

function themeOf(): CardTheme {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return { bg: v("--c-bg") || v("--bg"), ink: v("--c-text"), soft: v("--c-text-2"), accent: v("--c-accent"), onAccent: v("--c-on-accent"), font: getComputedStyle(document.body).fontFamily };
}

export function LogShare({ run, kind, open, onClose }: { run: DeviceRun; kind: string; open: boolean; onClose: () => void }) {
  const shows = cardShowsFor(run);
  const [show, setShow] = useState<CardShow>(shows.includes("timeKm") ? "timeKm" : "time");
  const [line, setLine] = useState(false);
  const [art, setArt] = useState<{ url: string; file: File; alt: string } | null>(null);
  const [note, setNote] = useState("");
  const hasLine = (run.line?.length ?? 0) >= 2;
  const model = useMemo(() => cardModel({ date: run.date, km: run.km, sec: run.sec, line: run.line }, "square", { show, line: line && show === "all", kind }), [run, show, line, kind]);

  useEffect(() => {
    if (!open || !model) return;
    let url = "";
    let gone = false;
    const canvas = document.createElement("canvas");
    canvas.width = model.w;
    canvas.height = model.h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawCard(ctx as unknown as Ctx, model, themeOf());
    canvas.toBlob((blob) => {
      if (!blob || gone) return;
      url = URL.createObjectURL(blob);
      setArt({ url, file: new File([blob], model.file, { type: "image/png" }), alt: model.alt });
    }, "image/png");
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, model]);

  const way = art ? shareWay(navigator, art.file) : "save";
  const send = async () => {
    if (!art) return;
    if (way === "share") {
      try {
        await navigator.share({ files: [art.file], title: art.alt });
        setNote("공유했어요");
      } catch (error) {
        if ((error as Error)?.name !== "AbortError") setNote("공유하지 못했어요");
      }
      return;
    }
    const link = document.createElement("a");
    link.href = art.url;
    link.download = art.file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setNote("그림을 저장했어요");
  };

  return (
    <Sheet open={open} onClose={() => { setNote(""); onClose(); }} title="공유 카드" className="lgs-share"
      footer={<Button variant="primary" size="lg" block disabled={!art} onClick={() => void send()}>{way === "share" ? "공유하기" : "그림 저장"}</Button>}>
      <div className="lgs-share-in">
        <div className="lgs-chips lgs-chips--wrap" role="group" aria-label="보여 줄 것">
          {shows.map((item) => <ToggleChip key={item} className="lgs-chip" pressed={show === item} onChange={() => setShow(item)}>{CARD_SHOW_NAME[item]}</ToggleChip>)}
          {hasLine && show === "all" && <ToggleChip className="lgs-chip" pressed={line} onChange={setLine}>지도 선</ToggleChip>}
        </div>
        <div className="lgs-share-art">
          {/* eslint-disable-next-line @next/next/no-img-element -- 이 기기에서 만든 그림(blob:)이라 next/image 를 못 씀 */}
          {art ? <img src={art.url} alt={art.alt} width={model?.w} height={model?.h} /> : <span className="lgs-share-wait" aria-hidden="true" />}
        </div>
        <p className="lgs-note lgs-note--ok" role="status">{note}</p>
      </div>
    </Sheet>
  );
}
