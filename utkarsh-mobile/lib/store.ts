/*
 * Browser-only demo store. State lives in localStorage under one key.
 *
 * Rules (see DESIGN.md):
 *  - Import this only from client components ("use client").
 *  - useAppState() returns the whole state object; derive values with plain code or useMemo.
 *    Never write a selector hook that returns a new array/object (it would loop).
 *  - Anything that redirects or shows an empty state based on stored data must wait for
 *    useHydrated() === true, because the first client render uses the empty server snapshot.
 */
import { useSyncExternalStore } from "react";
import type { AppState, Toast, Tone } from "./types";

export const STORAGE_KEY = "utkarsh-mobile:v1";

export const INITIAL_STATE: AppState = Object.freeze({
  version: 1,
  cart: { lines: [], autopay: true },
  user: null,
  accountEmail: null,
  accounts: {},
  lines: [],
  orders: [],
  payments: [],
  activations: [],
  lifeline: [],
  agent: null,
  agentSales: [],
  agentApplications: [],
  tickets: [],
  chat: [],
}) as AppState;

let state: AppState = INITIAL_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (parsed && parsed.version === 1) {
      state = { ...INITIAL_STATE, ...parsed, cart: { ...INITIAL_STATE.cart, ...(parsed.cart ?? {}) } };
    }
  } catch {
    state = INITIAL_STATE;
  }
}

function persist() {
  try {
    if (state === INITIAL_STATE) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or disabled: the demo keeps working in memory */
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function onStorage(e: StorageEvent) {
  if (e.key !== STORAGE_KEY) return;
  loaded = false;
  state = INITIAL_STATE;
  load();
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function getState(): AppState {
  load();
  return state;
}

export function setState(update: (s: AppState) => AppState): void {
  load();
  const next = update(state);
  if (next === state) return;
  state = next;
  persist();
  emit();
}

export function replaceState(next: AppState): void {
  load();
  state = next;
  persist();
  emit();
}

/** The whole app state. Server render and hydration see INITIAL_STATE. */
export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, () => INITIAL_STATE);
}

const noopSubscribe = () => () => {};
/** false during SSR and hydration, true once the browser state is readable. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/* ---------- toasts: in memory only, never persisted ---------- */
let toasts: Toast[] = [];
const EMPTY_TOASTS: Toast[] = [];
const toastListeners = new Set<() => void>();
const emitToasts = () => toastListeners.forEach((l) => l());

export function toast(text: string, tone: Tone = "neutral", ms = 4200): void {
  const t: Toast = { id: uid("t"), text, tone };
  toasts = [...toasts.slice(-3), t];
  emitToasts();
  if (typeof window !== "undefined") window.setTimeout(() => dismissToast(t.id), ms);
}

export function dismissToast(id: string): void {
  const next = toasts.filter((t) => t.id !== id);
  if (next.length === toasts.length) return;
  toasts = next;
  emitToasts();
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (l) => {
      toastListeners.add(l);
      return () => toastListeners.delete(l);
    },
    () => toasts,
    () => EMPTY_TOASTS,
  );
}

/* ---------- ids ---------- */
let counter = 0;
export function uid(prefix = "id"): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Short human-readable reference, e.g. ref("UM") → "UM-4821-73". */
export function ref(prefix: string): string {
  const n = Math.floor(1000 + Math.random() * 9000);
  const m = Math.floor(10 + Math.random() * 90);
  return `${prefix}-${n}-${m}`;
}
