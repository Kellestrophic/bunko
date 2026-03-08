import { AppTheme } from "./themeTypes";

export const neonTheme: AppTheme = {
  id: "neon",
  displayName: "Neon",

  // NEW
  safeAreaColor: "#020617", // dark outer frame

  background: {
    type: "color",
    value: "#070B17",
  },

  headerTextColor: "#00F5FF",

  buttons: {
    primaryBg: "#0F1425",
    textColor: "#00F5FF",
  },

  spine: {
    fontFamily: "Orbitron_Bold",
    letterSpacing: 2,
  },

  effects: {
    glassContainer: true,
    luxurySpacing: false,
    bookSheen: true,
  },

  header: {
    fontFamily: "Orbitron_Bold",
  },

  body: {
    fontFamily: "Orbitron_Bold",
  },
};