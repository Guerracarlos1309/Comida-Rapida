import React, { createContext, useContext, useState, useEffect } from 'react';
import { useSiteConfig } from './SiteConfigContext';

const ThemeContext = createContext();

function hexToRgbTuple(hex, fallback = '0, 168, 232') {
  const clean = String(hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function getReadableContrastColor(hex) {
  const clean = String(hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 155 ? '#0a1628' : '#ffffff';
}

export function ThemeProvider({ children }) {
  const siteConfig = useSiteConfig();
  const settings = siteConfig?.settings;
  const activePreset = siteConfig?.activePreset;
  const isCustomBg = siteConfig?.isCustomBg;

  const [manualOverride, setManualOverride] = useState(null);

  // Sync automatically whenever admin changes global background preset
  useEffect(() => {
    setManualOverride(null);
  }, [activePreset?.id, isCustomBg]);

  const adminMode = isCustomBg ? 'dark' : activePreset?.mode || 'dark';
  const theme = manualOverride || adminMode;

  const primaryColor = settings?.primary_color || '#00a8e8';
  const secondaryColor = settings?.secondary_color || '#f59e0b';

  useEffect(() => {
    const root = document.documentElement;

    // Apply CSS variables from the admin's chosen preset
    if (activePreset?.cssVars) {
      Object.entries(activePreset.cssVars).forEach(([varName, value]) => {
        root.style.setProperty(varName, value);
      });
    }

    // Apply independent Primary & Secondary colors across the whole app
    root.style.setProperty('--color-primary', primaryColor);
    root.style.setProperty('--color-primary-rgb', hexToRgbTuple(primaryColor, '0, 168, 232'));
    root.style.setProperty('--color-primary-contrast', getReadableContrastColor(primaryColor));

    root.style.setProperty('--color-secondary', secondaryColor);
    root.style.setProperty('--color-secondary-rgb', hexToRgbTuple(secondaryColor, '245, 158, 11'));
    root.style.setProperty('--color-secondary-contrast', getReadableContrastColor(secondaryColor));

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
  }, [theme, activePreset, primaryColor, secondaryColor]);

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
        primaryColor,
        secondaryColor,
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
