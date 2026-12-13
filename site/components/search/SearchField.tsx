"use client";
// 찾는 화면 맨 위 넓은 찾기 칸(⑲ 62-2). 폰 머리줄에서 찾기 버튼을 뺀 대신 대회 · 러닝 코스 · 훈련 · 게시판 · 러닝 사전 · "나" 화면 맨 위에 둔다.
// 두 꼴:
//  - 찾기 창 꼴(value 없음): 누르면 통합 찾기 창(⌘K 창)이 kind 를 먼저 보여 주며 열린다.  <SearchField kind="race" placeholder="대회 이름 · 지역" />
//  - 화면 안 꼴(value · onChange): 그 화면 목록을 바로 거른다(두 글자부터).          <SearchField value={q} onChange={setQ} placeholder="낱말 찾기" />
import { useId } from "react";
import type { SearchKind } from "@/data/search-index";
import { UtilIcon } from "@/components/nav-icons";
import { openSearch } from "@/components/shell/overlay-bus";
import "./search.css";

type Common = { placeholder: string; label?: string; className?: string };
type PaletteProps = Common & { kind?: SearchKind; value?: undefined; onChange?: undefined };
type LocalProps = Common & { value: string; onChange: (query: string) => void; onSubmit?: (query: string) => void; kind?: undefined };

export function SearchField(props: PaletteProps | LocalProps) {
  const id = useId();
  const className = `sf${props.className ? ` ${props.className}` : ""}`;
  const label = props.label ?? props.placeholder;
  if (props.value === undefined) {
    const { kind } = props;
    return (
      <button type="button" className={className} data-overlay="search" aria-haspopup="dialog" aria-label={label} onClick={() => openSearch({ kind })}>
        <UtilIcon name="search" size={20} />
        <span className="sf-ph">{props.placeholder}</span>
      </button>
    );
  }
  const { value, onChange, onSubmit } = props;
  return (
    <form className={className} role="search" onSubmit={(event) => { event.preventDefault(); onSubmit?.(value); }}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <UtilIcon name="search" size={20} />
      <input id={id} type="search" value={value} placeholder={props.placeholder} autoComplete="off" enterKeyHint="search" onChange={(event) => onChange(event.target.value)} />
      {value && <button type="button" className="sf-x" aria-label="지우기" onClick={() => onChange("")}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg></button>}
    </form>
  );
}
