import { AppTheme } from "./themeTypes";

export const luxuryTheme: AppTheme = {
  id: "luxury",
  displayName: "Luxury",

  // NEW
 safeAreaColor: "#3A2B1F", // light wood tone for the outer frame

  background: {
    type: "image",
    value: require("../assets/walnut-dark.jpg"),
  },

  headerTextColor: "#E8D9A8",

  buttons: {
    primaryBg: "#C7A252",
    textColor: "#1B1F3A",
  },

  spine: {
    fontFamily: "Cinzel",
    letterSpacing: 1.5,
    accentOpacity: 0.6,
  },

  effects: {
    glassContainer: true,
    bookSheen: true,
    luxurySpacing: true,
  },

  header: {
    fontFamily: "Cinzel",
  },

  body: {
    fontFamily: "Cinzel",
  },
};