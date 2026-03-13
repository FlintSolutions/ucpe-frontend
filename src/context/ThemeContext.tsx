import { createContext, useContext, useState } from "react";
import { type Theme, type ThemeTokens, themes } from "./themeTokens";

// Re-export type only — no value exports, satisfies react-refresh rule
export type { Theme, ThemeTokens };

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  t: ThemeTokens;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {},
  t: themes.dark,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, t: themes[theme] }}>
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  return useContext(ThemeContext);
}