import { AppTheme } from "./themeTypes";

export const freeTheme: AppTheme = {
  id: "free",
  displayName: "Classic",

  // NEW
  safeAreaColor: "#E5E7EB",   // soft neutral outer frame

  background: {
    type: "color",
    value: "#FFFFFF",
  },

  headerTextColor: "#111111",

  buttons: {
    primaryBg: "#1B1F3A",
    textColor: "#FFFFFF",
  },

  spine: {
    fontFamily: "System",
    letterSpacing: 0.5,
    accentOpacity: 1,
  },

  effects: {
    glassContainer: false,
    bookSheen: false,
    luxurySpacing: false,
  },

  header: {
    fontFamily: "System",
  },

  body: {
    fontFamily: "System",
  },
};