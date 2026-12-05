"use client";
// 표. 머리글을 누르면 정렬되고(aria-sort), 줄을 누르면 고를 수 있다. 숫자 칸은 align: "right".
import { useMemo, useState, type ReactNode } from "react";
import { IconSortArrow } from "../icons";

export type Column<T> = {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  /** 정렬 기준 값. 주지 않으면 이 열은 정렬하지 않는다. null 은 늘 맨 뒤. */
  sort?: (row: T) => string | number | null;
  align?: "left" | "right";
  width?: string;
};

export type SortState = { key: string; dir: "asc" | "desc" };

export function DataTable<T>({ columns, rows, getKey, caption, initialSort, selectedKey, onSelect, empty }: {
  columns: Column<T>[];
  rows: readonly T[];
  getKey: (row: T) => string;
  caption: string;
  initialSort?: SortState;
  selectedKey?: string | null;
  onSelect?: (row: T) => void;
  empty?: ReactNode;
}) {
  const [sort, setSort] = useState<SortState | null>(initialSort ?? null);
  const sorted = useMemo(() => {
    const column = sort && columns.find((item) => item.key === sort.key);
    if (!sort || !column?.sort) return rows;
    const pick = column.sort;
    const sign = sort.dir === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = pick(a);
      const y = pick(b);
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "ko")) * sign;
    });
  }, [rows, sort, columns]);

  return (
    <div className="ui-table-wrap">
      <table className="ui-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => {
              const active = sort?.key === column.key;
              return (
                <th key={column.key} scope="col" className={column.align === "right" ? "r" : undefined} style={column.width ? { width: column.width } : undefined} aria-sort={column.sort ? (active ? (sort.dir === "asc" ? "ascending" : "descending") : "none") : undefined}>
                  {column.sort ? (
                    <button type="button" onClick={() => setSort({ key: column.key, dir: active && sort.dir === "asc" ? "desc" : "asc" })} title={`${column.label} 순으로 정렬`}>
                      {column.label}<IconSortArrow className="sort-arrow" size={10} strokeWidth={2.6} />
                    </button>
                  ) : column.label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => {
            const key = getKey(row);
            return (
              <tr
                key={key}
                data-click={onSelect ? "" : undefined}
                aria-current={onSelect && key === selectedKey ? "true" : undefined}
                tabIndex={onSelect ? 0 : undefined}
                onClick={onSelect ? () => onSelect(row) : undefined}
                onKeyDown={onSelect ? (event) => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onSelect(row); } } : undefined}
              >
                {columns.map((column) => <td key={column.key} className={column.align === "right" ? "r" : undefined}>{column.render(row)}</td>)}
              </tr>
            );
          })}
          {!sorted.length && <tr><td colSpan={columns.length}>{empty ?? "맞는 항목이 없어요"}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
