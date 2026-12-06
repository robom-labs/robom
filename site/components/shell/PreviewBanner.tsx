// 미리 보기 띠: 회원 화면이 예시 자료(피리)라는 걸 화면 맨 위에서 솔직하게 알린다.
import { AppLink } from "./OverlayButton";

export function PreviewBanner() {
  return (
    <div className="sh-preview" role="note" aria-label="미리 보기 안내">
      <span className="ui-chip">미리 보기</span>
      <span>새 앱이 나오면 내 기록으로 바뀌어요</span>
      <AppLink>앱 받기</AppLink>
    </div>
  );
}
