"use client";
// PC 왼쪽 메뉴 [더보기](v2 틀 1차 총괄 결정): 마우스 화면은 shell.css 촘촘 간격(38)으로 13줄이 다 들어가고,
// 손가락 화면(pointer: coarse — 터치 노트북·큰 태블릿)은 줄 높이 44 를 지키는 대신 넘치는 아래 줄을 여기로 접는다.
// 누르면 펼침(메뉴 전체 스크롤) · 다시 누르면 접기. 지금 쪽이 접힌 줄이면 처음부터 펼쳐 둔다. 버튼이라 키보드(Enter·Space)로도 연다.
import { useEffect, useRef, useState } from "react";
import { IconChevronDown } from "../icons";
import { foldSide, type FoldResult } from "./side-fold";

export function SideFold() {
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState<boolean | null>(null);
  const [fold, setFold] = useState<FoldResult>({ folded: 0, opened: false });
  useEffect(() => {
    const button = ref.current;
    const side = button?.closest<HTMLElement>(".sh-side");
    if (!button || !side) return;
    const coarse = window.matchMedia("(pointer: coarse)");
    const run = () => setFold(foldSide(side, button, coarse.matches, open));
    const observer = new ResizeObserver(run);
    observer.observe(side);
    coarse.addEventListener("change", run);
    return () => {
      observer.disconnect();
      coarse.removeEventListener("change", run);
    };
  }, [open]);
  const { folded, opened } = fold;
  return (
    <button
      ref={ref}
      type="button"
      className="sh-it sh-fold"
      hidden={folded === 0}
      aria-expanded={opened}
      aria-controls="sh-scroll"
      aria-label={opened ? "메뉴 접기" : `메뉴 ${folded}줄 더보기`}
      onClick={() => setOpen(!opened)}
    >
      <span className="sh-ic"><IconChevronDown size={22} /></span>
      <span className="sh-lb">{opened ? "접기" : "더보기"}</span>
    </button>
  );
}
