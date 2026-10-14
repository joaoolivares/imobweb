'use client';

import * as React from 'react';
import { themes, ThemeName, ThemeTokens } from './themes';

interface ThemeContextProps {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
  tokens: ThemeTokens;
}

const ThemeContext = React.createContext<ThemeContextProps | undefined>(undefined);

export function ThemeProvider({
  children,
  initialTheme = 'autocarro'
}: {
  children: React.ReactNode;
  initialTheme?: ThemeName;
}) {
  const [theme, setTheme] = React.useState<ThemeName>(initialTheme);
  const tokens = themes[theme];

  // Update CSS variables on the root element when theme changes
  React.useEffect(() => {
    const root = document.documentElement;
    Object.entries(tokens).forEach(([key, value]) => {
      // Convert camelCase to kebab-case for CSS variable names
      const cssKey = key.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
      root.style.setProperty(`--${cssKey}`, value);
    });
  }, [theme, tokens]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, tokens }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = React.useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}