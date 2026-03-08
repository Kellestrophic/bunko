export type ThemeBackground =
  | { type: "color"; value: string }
  | { type: "image"; value: any };

export type ThemeEffects = {
  glassContainer?: boolean;
  bookSheen?: boolean;
  luxurySpacing?: boolean;
};

export type ThemeSpine = {
  fontFamily?: string;
  letterSpacing?: number;
  accentOpacity?: number;
};

export type ThemeButtons = {
  primaryBg: string;
  textColor: string;
  borderColor?: string;
};

export type AppTheme = {
  id: string;
  displayName: string;
safeAreaColor: string;
  background: ThemeBackground;
  headerTextColor: string;

  buttons: ThemeButtons;

  spine: ThemeSpine;
  effects: ThemeEffects;

  // 🔥 ADD THESE
  header?: {
    fontFamily?: string;
  };

  body?: {
    fontFamily?: string;
  };
};

export type AppThemeKey = "free" | "luxury" | "neon";