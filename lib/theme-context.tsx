"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type ThemeMode = "light" | "dark";

export type ThemeColor =
  | "pink"
  | "green"
  | "blue"
  | "purple"
  | "orange";

interface ThemeContextType {
  theme: ThemeMode;
  themeColor: ThemeColor;

  toggleTheme: () => void;
  setThemeColor: (color: ThemeColor) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined,
);

const THEME_STORAGE_KEY = "theme";
const THEME_COLOR_STORAGE_KEY = "theme-color";

const DEFAULT_THEME: ThemeMode = "light";
const DEFAULT_THEME_COLOR: ThemeColor = "green";

function isTheme(value: string | null): value is ThemeMode {
  return value === "light" || value === "dark";
}

function isThemeColor(value: string | null): value is ThemeColor {
  return (
    value === "pink" ||
    value === "green" ||
    value === "blue" ||
    value === "purple" ||
    value === "orange"
  );
}

export function ThemeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [theme, setTheme] = useState<ThemeMode>(DEFAULT_THEME);
  const [themeColor, setThemeColorState] =
    useState<ThemeColor>(DEFAULT_THEME_COLOR);

  useEffect(() => {
    const storedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    const storedThemeColor = localStorage.getItem(
      THEME_COLOR_STORAGE_KEY,
    );

    const currentTheme = isTheme(storedTheme)
      ? storedTheme
      : DEFAULT_THEME;

    const currentThemeColor = isThemeColor(storedThemeColor)
      ? storedThemeColor
      : DEFAULT_THEME_COLOR;

    setTheme(currentTheme);
    setThemeColorState(currentThemeColor);

    document.documentElement.classList.toggle(
      "dark",
      currentTheme === "dark",
    );

    document.documentElement.dataset.theme = currentThemeColor;
  }, []);

  const toggleTheme = () => {
    const newTheme: ThemeMode =
      theme === "light" ? "dark" : "light";

    setTheme(newTheme);

    localStorage.setItem(THEME_STORAGE_KEY, newTheme);

    document.documentElement.classList.toggle(
      "dark",
      newTheme === "dark",
    );
  };

  const setThemeColor = (color: ThemeColor) => {
    setThemeColorState(color);

    localStorage.setItem(THEME_COLOR_STORAGE_KEY, color);

    document.documentElement.dataset.theme = color;
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        themeColor,
        toggleTheme,
        setThemeColor,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error(
      "useTheme must be used within a ThemeProvider",
    );
  }

  return context;
}