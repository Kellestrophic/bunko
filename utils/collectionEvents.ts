// utils/collectionEvents.ts
type Listener = (collectionId: string) => void;

let listeners: Listener[] = [];

export function emitCollectionUpdate(collectionId: string) {
  if (!collectionId) return;
  listeners.forEach(l => l(collectionId));
}

export function subscribeToCollectionUpdates(listener: Listener) {
  listeners.push(listener);

  return () => {
    listeners = listeners.filter(l => l !== listener);
  };
}
