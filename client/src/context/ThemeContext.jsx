import React, { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext(null);

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("theme");
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initial = saved === "dark" || (saved === null && systemDark);
    setIsDark(initial);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (isDark) {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light");
    } else {
      document.documentElement.classList.add("light");
      document.documentElement.classList.remove("dark");
    }
    document.documentElement.style.setProperty("--theme-bg", isDark ? "#0E1621" : "#F1F5F9");
    document.documentElement.style.setProperty("--theme-surface", isDark ? "#17212B" : "#FFFFFF");
    document.documentElement.style.setProperty("--theme-border", isDark ? "rgba(255,255,255,0.10)" : "#E2E8F0");
    document.documentElement.style.setProperty("--theme-text", isDark ? "#F8FAFC" : "#0F172A");
    document.documentElement.style.setProperty("--theme-muted", isDark ? "#94A3B8" : "#475569");
    document.documentElement.style.setProperty("--theme-accent", isDark ? "#10B981" : "#10B981");
    document.documentElement.style.setProperty("--theme-accent-hover", isDark ? "#059669" : "#059669");
    localStorage.setItem("theme", isDark ? "dark" : "light");
  }, [isDark, mounted]);

  const toggleTheme = () => setIsDark((prev) => !prev);

  const setTheme = (mode) => setIsDark(mode === "dark");

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
