type CardListener = (cardId: string) => void;

const listeners = new Set<CardListener>();

export function subscribeToCardUpdates(fn: CardListener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}


export function notifyCardUpdated(cardId: string) {
  listeners.forEach(fn => fn(cardId));
}
