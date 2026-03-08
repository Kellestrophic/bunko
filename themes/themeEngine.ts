import { AppTheme } from "./themeTypes";

export type ThemeUI = {
  safeArea: string;
  borderColor: string;
  backgroundColor: string;
  textColor: string;
  titleColor: string;
  fontHeader?: string;
  fontBody?: string;
  shadowColor?: string;
  shadowOpacity?: number;
  shadowRadius?: number;
};

export function buildThemeUI(
  theme: AppTheme,
  user: {
    backgroundColor?: string;
    outlineColor?: string;
    titleColor?: string;
  }
): ThemeUI {

  const background =
    user.backgroundColor ??
    (theme.background.type === "color"
      ? theme.background.value
      : "#FFFFFF");

const border = user.outlineColor ?? "#CCCCCC";

const text = theme.headerTextColor;

  const shadow =
    theme.id === "neon"
      ? border
      : theme.id === "luxury"
      ? "#FFFFFF"
      : "#000";

  return {
    safeArea: theme.safeAreaColor,

    backgroundColor: background,
    borderColor: border,

    textColor: text,
    titleColor: text,

    fontHeader: theme.header?.fontFamily,
    fontBody: theme.body?.fontFamily,

    shadowColor: shadow,
    shadowOpacity: theme.id === "neon" ? 1 : 0.25,
    shadowRadius: theme.id === "neon" ? 22 : 12,
  };
}