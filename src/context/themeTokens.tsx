export type Theme = "dark" | "light";

export const themes = {
  dark: {
    bg: "#0a0a0a",
    bg2: "#141414",
    surface: "#111111",
    text: "#f0ede8",
    muted: "#6b7280",
    line: "#252525",
    catalogbg: "#5d5d5dff",
  },
  light: {
    bg: "#f5f4f0",
    bg2: "#eceae4",
    surface: "#fafaf8",
    text: "#0f0f0d",
    muted: "#8a8a82",
    line: "#e2e0d8",
    catalogbg: "#f5f4f0",
  },
} satisfies Record<Theme, Record<string, string>>;

export type ThemeTokens = typeof themes[Theme];