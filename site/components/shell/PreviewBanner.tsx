// 미리 보기 띠: 회원 화면이 예시 자료(피리)라는 걸 화면 맨 위에서 솔직하게 알린다. 로그인한 회원에게는 보이지 않는다(PreviewBand).
import { PreviewBand } from "@/components/auth/ShellAuth";

export function PreviewBanner() {
  return <PreviewBand />;
}
