"use client";
// 미리 보기 이야기 날짜(12/6 기준으로 적은 날)를 진짜 오늘에 맞춰 민 날짜 글자. 서버 컴포넌트 안에서도 쓴다.
// 정적 HTML 은 적어 둔 날 그대로, 브라우저에서 미리 보기 시계(lib/preview-clock)로 민다.
import { storyDateText, type StoryDateFormat } from "@/lib/preview-clock";
import { usePreviewClock } from "@/lib/use-preview-clock";

export function StoryDate({ iso, format = "md" }: { iso: string; format?: StoryDateFormat }) {
  const clock = usePreviewClock();
  return <>{storyDateText(clock.at(iso), format)}</>;
}
