"use client";
// 없는 주소 쪽의 탭 제목. 이 틀(vinext)은 not-found 의 metadata 를 머리글에 넣지 않아 브라우저에서 한 번 더 맞춘다.
import { useEffect } from "react";

export function NotFoundTitle({ title }: { title: string }) {
  useEffect(() => { document.title = title; }, [title]);
  return null;
}
