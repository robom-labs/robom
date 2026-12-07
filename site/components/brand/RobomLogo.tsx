// 로봄 대표 문양 = 로봄 러너(세 사람이 겹친 마스코트). 얼굴만 잘라 쓰지 않고 언제나 세 사람 전체를 보여 준다.
// 위쪽 로고 자리에는 이 문양 + 글자 워드마크를 나란히 둔다(MASTER_PLAN §20). 그림 원본은 저장소 brand/mascot.
import { Wordmark, type WordmarkProps } from "./Wordmark";

const RATIO = 113 / 96;

export type RobomMascotProps = { height?: number; className?: string; alt?: string };

/** 마스코트 그림만. 높이 기준으로 그리고, 화면 배율이 높아도 흐리지 않게 2배 그림을 함께 준다. */
export function RobomMascot({ height = 36, className, alt = "" }: RobomMascotProps) {
  const width = Math.round(height * RATIO);
  const big = height > 48;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- 정적 배포라 next/image 최적화를 쓰지 않는다.
    <img
      className={`rb-mascot${className ? ` ${className}` : ""}`}
      src={big ? "/brand/robom-logo-192.png" : "/brand/robom-logo-96.png"}
      srcSet={big ? "/brand/robom-logo-192.webp 1x" : "/brand/robom-logo-96.webp 1x, /brand/robom-logo-192.webp 2x"}
      width={width}
      height={height}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      decoding="async"
      draggable={false}
    />
  );
}

export type RobomLogoProps = WordmarkProps & { mascot?: number };

/** 로고 묶음: 마스코트(왼쪽) + 워드마크(오른쪽). width 는 워드마크 너비, mascot 은 마스코트 높이. */
export function RobomLogo({ width = 104, mascot, className, ...wordmark }: RobomLogoProps) {
  const height = mascot ?? Math.round(width * 0.38);
  return (
    <span className={`rb-logo${className ? ` ${className}` : ""}`}>
      <RobomMascot height={height} />
      <Wordmark width={width} {...wordmark} />
    </span>
  );
}
