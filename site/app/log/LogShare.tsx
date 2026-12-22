"use client";
// 공유(시안 2판 LogC): 세로 카드 한 장 → [숫자 | 지도 | 사진] 작은 그림으로 모양 고르기 → [저장] [보내기].
// 그림은 이 기기 canvas 로만 만들어요. [사진]에서 고른 내 사진도 서버로 안 가고 저장도 안 해요. 달린 선은 [지도]를 골랐을 때만.
// 보내기 = 폰 공유 창(Web Share). 공유가 안 되는 곳(PC)은 [저장]만.
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Sheet } from "@/components/ui/ds";
import { IconDownload, IconShare } from "@/components/icons";
import type { DeviceRun } from "@/lib/records/quick";
import { shareWay } from "@/lib/share-card";
import { RUN_CARD, RUN_LOOK_NAME, drawRunCard, looksFor, runCard, type RunCardParts, type RunLook } from "@/lib/share-card/run-card";

const load = (src: string) => new Promise<HTMLImageElement | null>((done) => { const image = new Image(); image.onload = () => done(image); image.onerror = () => done(null); image.src = src; });

function partsOf(logo: HTMLImageElement | null, photo: HTMLImageElement | null): RunCardParts {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string, alt: string) => css.getPropertyValue(name).trim() || alt;
  // 카드는 밝은 화면 · 어두운 화면과 상관없이 늘 같은 색.
  return { navy: "#101c2c", ink: "#1c2533", paper: "#ffffff", field: "#e6f0e4", accent: "#e8412a", font: getComputedStyle(document.body).fontFamily, num: v("--font-num", "sans-serif"), logo, photo: photo && { image: photo, w: photo.naturalWidth, h: photo.naturalHeight } };
}

export function LogShare({ run, open, onClose }: { run: DeviceRun; open: boolean; onClose: () => void }) {
  const model = useMemo(() => runCard({ date: run.date, km: run.km, sec: run.sec, line: run.line }), [run]);
  const looks = model ? looksFor(model) : [];
  const [look, setLook] = useState<RunLook>("number");
  const [arts, setArts] = useState<Partial<Record<RunLook, { url: string; file: File }>>>({});
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [note, setNote] = useState("");
  const [sendable, setSendable] = useState(false);
  const pick = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open || !model) return;
    let gone = false;
    const urls: string[] = [];
    void (async () => {
      const [logo] = await Promise.all([load("/brand/robom-logo-192.png"), document.fonts?.ready]);
      const next: typeof arts = {};
      for (const item of looksFor(model)) {
        const canvas = document.createElement("canvas");
        canvas.width = RUN_CARD.w; canvas.height = RUN_CARD.h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        drawRunCard(ctx, model, item, partsOf(logo, photo));
        const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
        if (!blob || gone) return;
        const url = URL.createObjectURL(blob);
        urls.push(url);
        next[item] = { url, file: new File([blob], model.file, { type: "image/png" }) };
      }
      if (gone) return;
      setArts(next);
      setSendable(Boolean(next.number) && shareWay(navigator, next.number!.file) === "share");
    })();
    return () => { gone = true; for (const url of urls) URL.revokeObjectURL(url); };
  }, [open, model, photo]);

  const art = arts[look];
  const save = () => {
    if (!art) return;
    const link = document.createElement("a");
    link.href = art.url; link.download = art.file.name;
    document.body.append(link); link.click(); link.remove();
    setNote("그림을 저장했어요");
  };
  const send = async () => {
    if (!art || !model) return;
    try { await navigator.share({ files: [art.file], title: model.alt }); setNote("보냈어요"); }
    catch (error) { if ((error as Error)?.name !== "AbortError") setNote("보내지 못했어요"); }
  };
  const choose = async (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const image = await load(url);
    URL.revokeObjectURL(url);
    if (!image?.naturalWidth) { setNote("이 사진은 열 수 없어요"); return; }
    setNote(""); setPhoto(image);
  };

  return (
    <Sheet open={open} onClose={() => { setNote(""); onClose(); }} title="공유" className="lgs-share"
      footer={<div className="sc-foot">
        <Button variant={sendable ? "secondary" : "primary"} size="lg" block={!sendable} icon={<IconDownload size={18} />} disabled={!art} onClick={save}>저장</Button>
        {sendable && <Button variant="primary" size="lg" icon={<IconShare size={18} />} disabled={!art} onClick={() => void send()}>보내기</Button>}
      </div>}>
      <div className="sc">
        <div className="sc-art">
          {/* eslint-disable-next-line @next/next/no-img-element -- 이 기기에서 만든 그림(blob:)이라 next/image 를 못 씀 */}
          {art && model ? <img src={art.url} alt={`${RUN_LOOK_NAME[look]} 카드 ${model.alt}`} width={RUN_CARD.w} height={RUN_CARD.h} /> : <span className="sc-wait" aria-hidden="true" />}
          {look === "photo" && (
            <button type="button" className="sc-cam" aria-label="내 사진 고르기" onClick={() => pick.current?.click()}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8.5h3.2L9 6h6l1.8 2.5H20V19H4z" /><circle cx="12" cy="13.3" r="3.2" /></svg>
            </button>
          )}
          <input ref={pick} type="file" accept="image/*" hidden onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = ""; }} />
        </div>
        <div className="sc-looks" role="group" aria-label="카드 모양">
          {looks.map((item) => (
            <button key={item} type="button" className="sc-look" aria-pressed={look === item} onClick={() => setLook(item)}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 위와 같은 까닭 */}
              {arts[item] ? <img src={arts[item]!.url} alt="" width={76} height={95} /> : <span className="sc-wait" aria-hidden="true" />}
              {RUN_LOOK_NAME[item]}
            </button>
          ))}
        </div>
        <p className="sc-note" role="status">{note}</p>
      </div>
    </Sheet>
  );
}
