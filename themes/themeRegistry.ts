import { freeTheme } from "./freeTheme";
import { luxuryTheme } from "./luxuryTheme";
import { neonTheme } from "./neonTheme";
import { AppTheme, AppThemeKey } from "./themeTypes";

export const themeRegistry: Record<AppThemeKey, AppTheme> = {
  free: freeTheme,
  luxury: luxuryTheme,
  neon: neonTheme,
};

export function getTheme(key: AppThemeKey): AppTheme {
  return themeRegistry[key] ?? freeTheme;
}