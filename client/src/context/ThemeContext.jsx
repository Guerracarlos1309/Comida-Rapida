import React, { createContext, useContext, useState, useEffect } from 'react';
import { useSiteConfig } from './SiteConfigContext';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const siteConfig = useSiteConfig();
  const activePreset = siteConfig?.activePreset;
  const isCustomBg = siteConfig?.isCustomBg;

  const [manualOverride, setManualOverride] = useState(null);

  // Sync automatically whenever admin changes global background preset
  useEffect(() => {
    setManualOverride(null);
  }, [activePreset?.id, isCustomBg]);

  const adminMode = isCustomBg ? 'dark' : activePreset?.mode || 'dark';
  const theme = manualOverride || adminMode;

  useEffect(() => {
    const root = document.documentElement;

    // Apply CSS variables from the admin's chosen preset
    if (activePreset?.cssVars) {
      Object.entries(activePreset.cssVars).forEach(([varName, value]) => {
        root.style.setProperty(varName, value);
      });
    }

    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
      document.body.style.backgroundColor =
        activePreset?.cssVars?.['--tavo-navy'] || '#0e1628';
      document.body.style.color = '#ffffff';
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      document.body.style.backgroundColor =
        activePreset?.cssVars?.['--tavo-light'] || '#eef4fb';
      document.body.style.color =
        activePreset?.cssVars?.['--tavo-light-text'] || '#0a1628';
    }
  }, [theme, activePreset]);

  const toggleTheme = () => {
    setManualOverride((prev) => {
      const current = prev || adminMode;
      return current === 'dark' ? 'light' : 'dark';
    });
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme: setManualOverride,
        toggleTheme,
        isDark: theme === 'dark',
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
