"use client";
// 동네 고르기 2판(v2 ⑯-3 · 판 Locate) — 창 없이 몸통만. 동네 고르기 창(RegionSheet)과 가입 2단계(닉네임·동네)가 같이 쓴다.
//   맨 위 [현재 위치로 찾기](누를 때만 묻는다 · useHere) → 찾으면 내 지역 탭에 내 동네가 골라진 채 + 가까운 동네 3
//   찾기 칸(두 글자부터) · 탭 [내 지역][서울][경기][그 외] · 가까운 순(모르면 가나다) · 설명 글 없음(위치 약관은 ⓘ).
// 쓰는 법:
//   const [key, setKey] = useState<string | null>(null);
//   <RegionChooser value={key} onChange={setKey} />
//   <RegionConfirm value={key} onConfirm={(k) => …} />      // 맨 아래 [○○구로 정하기]
// 고른 값(value)은 부르는 쪽이 들고 있다. 정하기 전에는 사이트 동네를 바꾸지 않는다(현재 위치로 찾기만 예외 — 찾은 동네가 곧 기본 동네).
import { useId, useState } from "react";
import { findRegion, type Region, type SidoName } from "@/data/regions";
import { useHere } from "@/lib/here";
import { resumeLocation, stopLocating, useLocation } from "@/lib/region-store";
import { WEB_LOCATE_ENABLED } from "@/lib/site";
import { IconCheck, IconClose, IconPin, IconSearch } from "../icons";
import { OTHER_SIDO, SEARCH_MIN, TAB_LABEL, confirmLabel, firstTab, nearRegions, regionsIn, searchRegions, sortSido, tabOf, tabsFor, type Point, type RegionTab } from "./region-model";
import "./region-chooser.css";

const SAY: Partial<Record<string, string>> = {
  far: "국내에서만 찾을 수 있어요",
  error: "위치를 못 찾았어요",
};

/** 위치가 막혔을 때 켜는 법(눌렀을 때만). */
function AllowHelp() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="rg-link" aria-expanded={open} onClick={() => setOpen((now) => !now)}>켜는 법</button>
      {open && (
        <ul className="rg-steps">
          <li><b>아이폰 사파리</b> 주소창 <b>가가</b> › 웹 사이트 설정 › 위치 › 허용</li>
          <li><b>크롬·삼성 인터넷</b> 주소창 자물쇠 › 권한 › 위치 › 허용</li>
        </ul>
      )}
    </>
  );
}

/** 맨 위 위치 칸: 처음 = 큰 버튼, 찾는 중, 켜짐 = 내 동네 + 다시 찾기·끄기, 꺼 둠 = 돌아가기, 막힘 = 켜는 법. */
function LocateTop({ onFound }: { onFound: (region: Region) => void }) {
  const here = useHere();
  const loc = useLocation();
  if (!WEB_LOCATE_ENABLED || here.status === "unsupported") return null;
  const find = (fresh?: boolean) => void here.locate({ fresh }).then((result) => { if (result.ok) onFound(result.region); });
  if (here.status === "on" && here.region) {
    return (
      <div className="rg-loc" data-state="on">
        <span className="rg-loc-on"><IconPin size={16} />{here.region.label}</span>
        <button type="button" className="rg-link" onClick={() => find(true)}>다시 찾기</button>
        <button type="button" className="rg-link" onClick={() => stopLocating()}>끄기</button>
      </div>
    );
  }
  if (here.status === "denied") {
    return (
      <div className="rg-loc" data-state="denied">
        <span className="rg-loc-off" role="status"><IconPin size={16} />위치 꺼짐</span>
        <AllowHelp />
        <button type="button" className="rg-link" onClick={() => find(true)}>다시 해 보기</button>
      </div>
    );
  }
  const asking = here.status === "asking";
  const found = loc.status === "off" ? findRegion(loc.found) : undefined;
  return (
    <div className="rg-loc" data-state={here.status}>
      {found
        ? <button type="button" className="rg-find" onClick={() => { resumeLocation(); onFound(found); }}><IconPin size={18} />현재 위치로 · {found.city}</button>
        : <button type="button" className="rg-find" onClick={() => find()} disabled={asking} aria-busy={asking || undefined}><IconPin size={18} />{asking ? "위치 찾는 중" : "현재 위치로 찾기"}</button>}
      {SAY[here.status] && <span className="rg-say" role="status">{SAY[here.status]}</span>}
    </div>
  );
}

function CityGrid({ list, value, onChange, label }: { list: readonly Region[]; value: string | null; onChange: (key: string) => void; label: string }) {
  return (
    <div className="rg-grid" role="group" aria-label={label}>
      {list.map((item) => (
        <button key={item.key} type="button" className="rg-city" aria-pressed={item.key === value} onClick={() => onChange(item.key)}>{item.city}</button>
      ))}
    </div>
  );
}

export function RegionChooser({ value, onChange, className }: { value: string | null; onChange: (key: string) => void; className?: string }) {
  const here = useHere();
  const hereKey = here.status === "on" ? here.region?.key ?? null : null;
  const from: Point | null = here.point ?? (hereKey ? findRegion(hereKey) ?? null : null);
  // 사람이 누른 탭. 안 눌렀으면 첫 탭 규칙(위치 → 고른 동네가 든 탭 → 서울) — 기억해 둔 위치가 늦게 읽혀도 내 지역이 먼저.
  const [tab, setTab] = useState<RegionTab | null>(null);
  const [sido, setSido] = useState<SidoName>(() => { const picked = findRegion(value); return picked && tabOf(picked) === "etc" ? picked.sido : sortSido(OTHER_SIDO, from)[0]; });
  const [query, setQuery] = useState("");
  const id = useId();
  const tabs = tabsFor(hereKey);
  const want = tab ?? firstTab(hereKey, value);
  const shown: RegionTab = tabs.includes(want) ? want : tabs[0];

  const found = (region: Region) => { setQuery(""); setTab("mine"); onChange(region.key); };
  const hits = searchRegions(query, from);
  const searching = [...query.trim()].length >= SEARCH_MIN;
  const etcSido = sortSido(OTHER_SIDO, from);

  return (
    <div className={`rg${className ? ` ${className}` : ""}`}>
      <LocateTop onFound={found} />
      <label className="rg-search">
        <IconSearch size={18} />
        <span className="sr-only">동네 찾기</span>
        <input type="search" value={query} placeholder="동네 찾기" autoComplete="off" enterKeyHint="search" onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter" && hits[0]) { event.preventDefault(); onChange(hits[0].region.key); } }} />
        {query && <button type="button" className="rg-clear" aria-label="찾기 지우기" onClick={() => setQuery("")}><IconClose size={16} /></button>}
      </label>

      {searching ? (
        <div className="rg-hits" role="group" aria-label="찾은 동네" aria-live="polite">
          {hits.length ? hits.map(({ region, via }) => (
            <button key={region.key} type="button" className="rg-hit" aria-pressed={region.key === value} onClick={() => onChange(region.key)}>
              {region.key === value && <IconCheck size={18} />}
              <b>{region.city}{via ? ` ${via}` : ""}</b>
              <small>{region.sido}</small>
            </button>
          )) : <p className="rg-none">‘{query.trim()}’ 동네가 없어요</p>}
        </div>
      ) : (
        <>
          <div className="rg-tabs" role="tablist" aria-label="지역">
            {tabs.map((item) => (
              <button key={item} type="button" role="tab" id={`${id}-${item}`} aria-selected={item === shown} aria-controls={`${id}-panel`} className="rg-tab" onClick={() => setTab(item)}>
                {item === "mine" && <IconPin size={15} />}{TAB_LABEL[item]}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${shown}`} className="rg-panel">
            {shown === "mine" && hereKey ? (
              <>
                <button type="button" className="rg-hit rg-mine" aria-pressed={value === hereKey} onClick={() => onChange(hereKey)}>
                  {value === hereKey && <IconCheck size={18} />}
                  <b>{findRegion(hereKey)!.city}</b>
                  <small>{findRegion(hereKey)!.sido}</small>
                  <span className="rg-here"><IconPin size={14} />현재 위치</span>
                </button>
                <p className="rg-cap">근처</p>
                <CityGrid list={nearRegions(hereKey, from)} value={value} onChange={onChange} label="근처 동네" />
              </>
            ) : shown === "etc" ? (
              <>
                <div className="rg-sido" role="group" aria-label="시·도">
                  {etcSido.map((name) => <button key={name} type="button" className="rg-city" aria-pressed={name === sido} onClick={() => setSido(name)}>{name}</button>)}
                </div>
                <CityGrid list={regionsIn(sido, from)} value={value} onChange={onChange} label={`${sido} 시·군·구`} />
              </>
            ) : (
              <CityGrid list={regionsIn(shown === "seoul" ? "서울" : "경기", from)} value={value} onChange={onChange} label={`${TAB_LABEL[shown]} 시·군·구`} />
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** 맨 아래 하나뿐인 버튼 [○○구로 정하기]. 고른 게 없으면 잠김. */
export function RegionConfirm({ value, onConfirm, className }: { value: string | null; onConfirm: (key: string) => void; className?: string }) {
  return (
    <button type="button" className={`rg-ok${className ? ` ${className}` : ""}`} disabled={!value} onClick={() => value && onConfirm(value)}>{confirmLabel(value)}</button>
  );
}
