"use client";
// 달리기 화면 테마 고르기(⑳-2 판 Theme 설정 칸): 작은 휴대폰 다섯. 누르면 바로 바뀌고 이 기기에만 저장돼요.
// 진행 화면의 테마 시트와 설정 › 표시(휴대폰)가 같이 써요.
import { RUN_THEMES, saveRunLook, themeVars, useRunLook } from "@/lib/run-theme";
import "./theme-picker.css";

export function ThemePicker() {
  const { theme: now, dim } = useRunLook();
  return (
    <div className="rtp">
      <div className="rtp-grid" role="radiogroup" aria-label="달리기 화면 테마">
        {RUN_THEMES.map((theme) => (
          <button key={theme.id} type="button" role="radio" className="rtp-card" data-run-theme={theme.id} aria-checked={theme.id === now.id} aria-label={`${theme.name} ${theme.word}`} onClick={() => saveRunLook({ id: theme.id })}>
            <span className="rtp-phone" style={themeVars(theme)} aria-hidden="true">
              <span className="rtp-glow" />
              <svg className="rtp-track" viewBox="0 0 66 41">
                <rect className="rtp-lane" x="6" y="6" width="54" height="29" rx="14.5" />
                <path className="rtp-seg" d="M33 35H45.5a14.5 14.5 0 0 0 0-29H30" />
                <path className="rtp-seg rtp-seg--now" d="M30 6H20.5a14.5 14.5 0 0 0-10.2 24.7" />
                <circle className="rtp-dot" cx="24" cy="6" r="4" />
              </svg>
              <b className="rtp-num">4:36</b>
              <span className="rtp-ctrl"><i /><i /><i /></span>
              {theme.id === now.id && <svg className="rtp-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" /><path d="M6.8 12.4l3.6 3.5 6.8-7.4" /></svg>}
            </span>
            <span className="rtp-name">{theme.name}<small>{theme.word}</small></span>
          </button>
        ))}
      </div>
      <label className="rtp-dim">
        <span>10초 뒤 숫자만 남기기</span>
        <input type="checkbox" role="switch" checked={dim} onChange={(event) => saveRunLook({ dim: event.target.checked })} />
      </label>
    </div>
  );
}
