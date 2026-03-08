type Listener = () => void;

let listeners: Listener[] = [];

export function emitThemeDataUpdate() {
  listeners.forEach(l => l());
}

export function subscribeThemeDataUpdate(listener: Listener) {
  listeners.push(listener);

  return () => {
    listeners = listeners.filter(l => l !== listener);
  };
}
