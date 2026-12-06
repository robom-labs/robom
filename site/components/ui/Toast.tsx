"use client";
// 토스트: 짧은 결과 알림. 어디서든 toast("보냈어요") 로 띄우고, <Toaster /> 는 앱 틀이 한 번만 그린다.
import { useEffect, useState } from "react";

type ToastItem = { id: number; text: string };
type Listener = (items: ToastItem[]) => void;

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((listener) => listener(items));

export function toast(text: string, ms = 3200) {
  const id = nextId++;
  items = [...items.slice(-2), { id, text }];
  emit();
  window.setTimeout(() => { items = items.filter((item) => item.id !== id); emit(); }, ms);
}

export function Toaster() {
  const [list, setList] = useState<ToastItem[]>([]);
  useEffect(() => {
    listeners.add(setList);
    return () => { listeners.delete(setList); };
  }, []);
  return (
    <div className="ui-toasts" role="status" aria-live="polite">
      {list.map((item) => <div className="ui-toast" key={item.id}>{item.text}</div>)}
    </div>
  );
}
