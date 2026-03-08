// utils/proStatus.ts

import {
  configurePurchasesIfNeeded,
  isProCustomerInfo,
} from "@/utils/purchases";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Purchases, { CustomerInfo } from "react-native-purchases";

/* ===============================
   DEV OVERRIDE
   =============================== */

const DEV_FORCE_PRO = false;

const CACHE_KEY = "plan:isPro";
const CACHE_AT_KEY = "plan:isPro:at";

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

let memoryIsPro: boolean | null = null;
let memoryAt: number | null = null;

let listenerInstalled = false;
let purchasesReady = false;

/* ===============================
   ENSURE PURCHASES READY
   =============================== */

async function ensurePurchasesReady() {
  if (purchasesReady) return;

  await configurePurchasesIfNeeded();

  purchasesReady = true;
}

/* ===============================
   LISTENER
   =============================== */

async function ensureListener() {
  if (listenerInstalled) return;

  await ensurePurchasesReady();

  Purchases.addCustomerInfoUpdateListener(
    async (info: CustomerInfo) => {
      const pro = isProCustomerInfo(info);

      memoryIsPro = pro;
      memoryAt = Date.now();

      await AsyncStorage.setItem(
        CACHE_KEY,
        pro ? "true" : "false"
      );

      await AsyncStorage.setItem(
        CACHE_AT_KEY,
        String(memoryAt)
      );
    }
  );

  listenerInstalled = true;
}

/* ===============================
   CACHE READ
   =============================== */

async function readCache(): Promise<{
  pro: boolean | null;
  at: number | null;
}> {
  if (memoryIsPro !== null && memoryAt !== null) {
    return { pro: memoryIsPro, at: memoryAt };
  }

  const raw = await AsyncStorage.getItem(CACHE_KEY);
  const atRaw = await AsyncStorage.getItem(CACHE_AT_KEY);

  const pro =
    raw === null ? null : raw === "true";

  const at = atRaw ? Number(atRaw) : null;

  memoryIsPro = pro;
  memoryAt = at;

  return { pro, at };
}

/* ===============================
   FORCE REFRESH
   =============================== */

export async function refreshProStatus(): Promise<boolean> {

  if (DEV_FORCE_PRO) {
    return true;
  }

  await ensureListener();

  try {

    const info = await Purchases.getCustomerInfo();
    const pro = isProCustomerInfo(info);

    memoryIsPro = pro;
    memoryAt = Date.now();

    await AsyncStorage.setItem(
      CACHE_KEY,
      pro ? "true" : "false"
    );

    await AsyncStorage.setItem(
      CACHE_AT_KEY,
      String(memoryAt)
    );

    return pro;

  } catch (e) {

    console.warn("RevenueCat fetch failed", e);

    return false;
  }
}

/* ===============================
   FAST GETTER
   =============================== */

export async function getProStatusFast(): Promise<boolean> {

  if (DEV_FORCE_PRO) {
    return true;
  }

  const { pro, at } = await readCache();

  if (pro === null || at === null) {
    return await refreshProStatus();
  }

  const age = Date.now() - at;

  if (age > CACHE_TTL_MS) {
    return await refreshProStatus();
  }

  return pro;
}

/* ===============================
   INIT
   =============================== */

export async function initProSystem() {

  if (__DEV__ && DEV_FORCE_PRO) return;

  await ensureListener();
  await getProStatusFast();
}