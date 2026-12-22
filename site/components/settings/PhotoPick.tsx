"use client";
// 프로필 사진(시안 2판 SetA 프로필): 큰 동그라미 + [사진 바꾸기]. 고른 사진은 256px 로 줄여 이 기기에만(robom.me.photo) 둔다. 서버로 보내지 않는다.
import { useRef } from "react";
import { MyPhoto, setMyPhoto, useMyPhoto } from "@/components/shell/MyPhoto";
import { toast } from "@/components/ui";

const SIDE = 256;
function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = SIDE;
      canvas.height = SIDE;
      const ctx = canvas.getContext("2d");
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error("canvas")); return; }
      const side = Math.min(img.width, img.height);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, SIDE, SIDE);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
    img.src = url;
  });
}

export function PhotoPick() {
  const input = useRef<HTMLInputElement>(null);
  const photo = useMyPhoto();
  const pick = async (file: File | undefined) => {
    if (!file) return;
    try { setMyPhoto(await shrink(file)); toast("사진을 바꿨어요"); } catch { toast("이 사진은 열 수 없어요"); }
  };
  return (
    <div className="st-photo">
      <MyPhoto size={160} />
      <div className="st-photo-act">
        <button type="button" className="st-photo-btn" onClick={() => input.current?.click()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z" /><circle cx="12" cy="13" r="3.2" /></svg>
          사진 바꾸기
        </button>
        {photo && <button type="button" className="st-photo-btn" onClick={() => { setMyPhoto(null); toast("기본 그림으로 돌렸어요"); }}>기본 그림</button>}
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={(event) => { void pick(event.target.files?.[0]); event.target.value = ""; }} />
    </div>
  );
}
