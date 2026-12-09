"use client";
// 토스트: 짧은 결과 알림. 어디서든 showToast("저장했어요"), 틀이 <ToastHost /> 를 한 번만 그린다.
// 실제로 된 뒤에만 띄운다(가짜 동작 금지). 실패는 tone: "bad" + 무엇을 하면 되는지.
import { useEffect, useState } from "react";
import { IconCheck, IconInfo } from "../../icons";

export type ToastTone = "plain" | "ok" | "bad";
type Item = { id: number; text: string; tone: ToastTone };
type Listener = (items: Item[]) => void;

let items: Item[] = [];
let nextId = 1;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((listener) => listener(items));

export function showToast(text: string, { tone = "plain", ms = 3200 }: { tone?: ToastTone; ms?: number } = {}) {
  const id = nextId++;
  items = [...items.slice(-2), { id, text, tone }];
  emit();
  window.setTimeout(() => { items = items.filter((item) => item.id !== id); emit(); }, ms);
}

export function ToastHost() {
  const [list, setList] = useState<Item[]>([]);
  useEffect(() => {
    listeners.add(setList);
    return () => { listeners.delete(setList); };
  }, []);
  return (
    <div className="ds-toasts" role="status" aria-live="polite">
      {list.map((item) => (
        <div className="ds-toast" data-tone={item.tone} key={item.id}>
          {item.tone === "ok" && <IconCheck size={18} />}
          {item.tone === "bad" && <IconInfo size={18} />}
          {item.text}
        </div>
      ))}
    </div>
  );
}
