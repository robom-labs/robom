// 동작 자세히(/dict/moves/<id>/, ⑱-17): 묶음 · 도구 · 기준 · 자세 그림(코드로 그린 것, 있으면) · 그림 칸(art, 있으면) · 쓰는 근육 · 하는 법 3줄 · 흔한 실수 · 더 쉽게/더 어렵게.
// 서버에서만 그려요(훅 없음). 자료의 기록 칸(note · sources)은 화면에 내지 않아요. 그림 칸이 비면 그 자리를 아예 만들지 않아요.
import { noDot } from "@/lib/no-dot";
import { MoveFigureCuts } from "@/components/moves/MoveFigure";
import { A } from "@/components/ui/A";
import { altOf, artOf, doseText, GEAR_NAME, GROUP_SHORT, movePath, muscleName, type MoveEntry } from "@/lib/moves";

function AltRow({ kind, alt }: { kind: "easier" | "harder"; alt: ReturnType<typeof altOf> }) {
  if (!alt) return null;
  const body = (
    <>
      <span className="mv-alt-k" data-kind={kind}>{kind === "easier" ? "더 쉽게" : "더 어렵게"}</span>
      <span className="mv-alt-name">{"move" in alt ? alt.move.name : alt.text}</span>
    </>
  );
  return "move" in alt
    ? <li><A className="mv-alt" href={movePath(alt.move.id)} data-alt={kind}>{body}</A></li>
    : <li><span className="mv-alt mv-alt--text" data-alt={kind}>{body}</span></li>;
}

export function MoveDetail({ move }: { move: MoveEntry }) {
  const art = artOf(move);
  const easier = altOf(move.easier);
  const harder = altOf(move.harder);
  return (
    <article className="mv-detail" data-move={move.id}>
      <p className="mv-detail-tags">
        <span className="mv-tag mv-tag--group" data-group={move.group}>{GROUP_SHORT[move.group]}</span>
        <span className="mv-tag">{GEAR_NAME[move.gear]}</span>
        <span className="mv-detail-dose">{doseText(move)}</span>
      </p>
      <MoveFigureCuts id={move.id} className="mv-fig" />
      {art && (
        <ol className="mv-art" aria-label={`${move.name} 그림 ${art.length}컷`}>
          {art.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- 정적 내보내기라 이미지 런타임이 없다. 그림 칸은 로봄이 그린 그림 파일만(사진 · AI 그림 없음).
            <li key={src}><img src={src} alt={`${move.name} ${i + 1}번째 자세`} width={480} height={480} loading="lazy" decoding="async" /></li>
          ))}
        </ol>
      )}
      <section className="mv-sec" aria-labelledby="mv-h-muscles">
        <h2 className="mv-h" id="mv-h-muscles">쓰는 근육</h2>
        <p className="mv-muscles">
          {move.muscles.map((key, i) => <span key={key} className={i === 0 ? "mv-tag mv-tag--main" : "mv-tag"}>{muscleName(key)}</span>)}
        </p>
      </section>
      <section className="mv-sec" aria-labelledby="mv-h-how">
        <h2 className="mv-h" id="mv-h-how">하는 법</h2>
        <ol className="mv-how">{move.how.map((step) => <li key={step}>{noDot(step)}</li>)}</ol>
      </section>
      <section className="mv-sec" aria-labelledby="mv-h-mistake">
        <h2 className="mv-h" id="mv-h-mistake">흔한 실수</h2>
        <p className="mv-mistake"><span className="mv-x" aria-hidden="true">×</span><span>{noDot(move.mistake)}</span></p>
      </section>
      {(easier || harder) && (
        <section className="mv-sec" aria-labelledby="mv-h-alt">
          <h2 className="mv-h" id="mv-h-alt">더 쉽게, 더 어렵게</h2>
          <ul className="mv-alts">
            <AltRow kind="easier" alt={easier} />
            <AltRow kind="harder" alt={harder} />
          </ul>
        </section>
      )}
    </article>
  );
}
