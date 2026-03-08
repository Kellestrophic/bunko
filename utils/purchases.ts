// utils/purchases.ts
import { supabase } from "@/utils/supabase";
import { Platform } from "react-native";
import Purchases, { CustomerInfo } from "react-native-purchases";

const PRO_ENTITLEMENT = "pro";

let configured = false;

export async function configurePurchasesIfNeeded() {
  if (configured) return;

  // 🚫 Skip RevenueCat completely on Web
  if (Platform.OS === "web") {
    console.log("RevenueCat disabled on Web");
    configured = true;
    return;
  }

  const iosKey = process.env.EXPO_PUBLIC_REVENUECAT_IOS;
  const androidKey = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID;

  if (!iosKey || !androidKey) {
    throw new Error("Missing RevenueCat API keys.");
  }

  const apiKey = Platform.OS === "ios" ? iosKey : androidKey;

  console.log("Configuring RevenueCat for", Platform.OS);

  Purchases.configure({ apiKey });

  if (__DEV__) {
    Purchases.setLogLevel(Purchases.LOG_LEVEL.DEBUG);
  }

  // Attach RevenueCat user to Supabase user
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user?.id;

  if (uid) {
    try {
      await Purchases.logIn(uid);
    } catch {
      console.log("RevenueCat login skipped");
    }
  }

  configured = true;
}

export function isProCustomerInfo(info: CustomerInfo | null | undefined) {
  if (!info) return false;
  return !!info.entitlements.active[PRO_ENTITLEMENT];
}

export async function getIsPro(): Promise<boolean> {
  await configurePurchasesIfNeeded();

  // Web always returns false for now
  if (Platform.OS === "web") return false;

  const info = await Purchases.getCustomerInfo();
  return isProCustomerInfo(info);
}

export async function refreshProStatus(): Promise<boolean> {
  await configurePurchasesIfNeeded();

  if (Platform.OS === "web") return false;

  const info = await Purchases.getCustomerInfo();
  return isProCustomerInfo(info);
}

export async function purchasePro(): Promise<CustomerInfo> {
  await configurePurchasesIfNeeded();

  if (Platform.OS === "web") {
    throw new Error("Purchases are not supported on Web.");
  }

  const offerings = await Purchases.getOfferings();
  const current = offerings.current;

  if (!current) {
    throw new Error("No offerings available.");
  }

  const pkg = current.availablePackages.find(
    (p) => p.identifier === "$rc_lifetime"
  );

  if (!pkg) {
    throw new Error("Lifetime package not found in current offering.");
  }

  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return customerInfo;
  } catch (e: any) {
    if (!e.userCancelled) {
      console.error("Purchase error:", e);
    }
    throw e;
  }
}

export async function restorePurchases(): Promise<CustomerInfo> {
  await configurePurchasesIfNeeded();

  if (Platform.OS === "web") {
    throw new Error("Restore purchases not supported on Web.");
  }

  return Purchases.restorePurchases();
}