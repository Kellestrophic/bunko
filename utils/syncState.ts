// utils/syncState.ts
import { useEffect, useState } from "react";

type SyncStatus = "idle" | "syncing" | "success" | "error";

let currentStatus: SyncStatus = "idle";
let listeners: ((s: SyncStatus) => void)[] = [];

function notify() {
  listeners.forEach((l) => l(currentStatus));
}

export function setSyncStatus(status: SyncStatus) {
  currentStatus = status;
  notify();
}

export function useSyncStatus() {
  const [status, setStatus] = useState<SyncStatus>(currentStatus);

  useEffect(() => {
    function listener(s: SyncStatus) {
      setStatus(s);
    }
    listeners.push(listener);

    return () => {
      listeners = listeners.filter((l) => l !== listener);
    };
  }, []);

  return status;
}