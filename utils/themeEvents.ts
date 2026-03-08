// utils/themeEvents.ts

export type ThemeOverride = "light" | "dark" | "system";

type Listener = (mode: ThemeOverride) => void;

let listeners: Listener[] = [];

export function emitThemeOverride(mode: ThemeOverride) {
  listeners.forEach(l => l(mode));
}

export function subscribeThemeOverride(listener: Listener) {
  listeners.push(listener);

  // ✅ MUST return a void cleanup, NOT boolean
  return () => {
    listeners = listeners.filter(l => l !== listener);
  };
}
