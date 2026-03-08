import { Alert } from "react-native";

const globalAny: any = global;

if (globalAny.ErrorUtils) {
  const defaultHandler = globalAny.ErrorUtils.getGlobalHandler();

  globalAny.ErrorUtils.setGlobalHandler((error: any, isFatal: boolean) => {
    console.log("🚨 GLOBAL ERROR:", error);

    Alert.alert(
      "JS Crash Detected",
      String(error?.message ?? error),
      [{ text: "OK" }]
    );

    if (defaultHandler) {
      defaultHandler(error, isFatal);
    }
  });
}