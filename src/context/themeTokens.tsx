export type Theme = "dark" | "light";

export const themes = {
  dark: {
    bg:      "#010302",
    bg2:     "#131313",
    surface: "#0d0f0e",
    text:    "#ffffff",
    muted:   "#9aaa9f",
    line:    "#808080ff",
  },
  light: {
    bg:      "#f0f0ea",
    bg2:     "#e0e0e0ff",
    surface: "#ffffff",
    text:    "#111410",
    muted:   "#7a8c7d",
    line:    "#868686ff",
  },
} satisfies Record<Theme, Record<string, string>>;

// Derived from the union of both modes — not locked to dark's literals
export type ThemeTokens = typeof themes[Theme];