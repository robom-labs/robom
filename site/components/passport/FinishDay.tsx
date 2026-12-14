// 완주 날 회차(⑱ 완주 날 · 총괄 12/11): 웹에서 보일 땐 남은 거리 큰 숫자 하나 · 페이스 숫자 숨김 · "편하게".
// 오늘 카드 · 진행 화면이 <FinishDay goalKm={5} leftKm={5} /> 한 줄로 쓴다. 그림 아래 풀이 글 없음.
import "./passport.css";

export function FinishDay({ goalKm, leftKm, className }: { goalKm: number; leftKm?: number; className?: string }) {
  const left = Math.max(0, Math.round((leftKm ?? goalKm) * 10) / 10);
  return (
    <div className={`pp-finish${className ? ` ${className}` : ""}`} data-goal={goalKm}>
      <p className="pp-finish-name">{goalKm}K 완주 날</p>
      <p className="pp-finish-left"><b className="num">{left.toFixed(1)}</b><span>km</span></p>
      <span className="pp-easy">편하게</span>
    </div>
  );
}
