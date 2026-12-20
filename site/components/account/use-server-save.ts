"use client";
// 계정 저장이 켜졌나 · 지금 맞춰졌나(lib/live/server-save): 바뀔 때 화면이 다시 그려지게 하는 훅.
import { useSyncExternalStore } from "react";
import { accountSynced, serverSaveOn, subscribeServerSave } from "@/lib/live/server-save";

export const useServerSave = () => useSyncExternalStore(subscribeServerSave, serverSaveOn, () => false);
export const useAccountSynced = () => useSyncExternalStore(subscribeServerSave, accountSynced, () => false);
