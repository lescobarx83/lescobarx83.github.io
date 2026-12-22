import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type Theme =
  | 'original'
  | 'original-alter'
  | 'navy'
  | 'sage'
  | 'burgundy'
  | 'bamboo'
  | 'earth'
  | 'ocean'
  | 'sunset'
  | 'lavender'
  | 'forest'
  | 'arctic';

export interface ThemeSwatches {
  bg: string;
  primary: string;
  secondary: string;
  tertiary: string;
}

export interface ThemeInfo {
  id: Theme;
  nameKey: string;
  descriptionKey: string;
  emoji: string;
  category: 'warm' | 'cool' | 'nature' | 'neutral';
  swatches: ThemeSwatches;
}

export const THEME_REGISTRY: ThemeInfo[] = [
  {
    id: 'original',
    nameKey: 'settings.themes.original.name',
    descriptionKey: 'settings.themes.original.description',
    emoji: '☕',
    category: 'warm',
    swatches: { bg: '#f9f4e6', primary: '#8d6b56', secondary: '#90beab', tertiary: '#536e83' },
  },
  {
    id: 'original-alter',
    nameKey: 'settings.themes.original-alter.name',
    descriptionKey: 'settings.themes.original-alter.description',
    emoji: '🌙',
    category: 'neutral',
    swatches: { bg: '#111318', primary: '#8b6852', secondary: '#3da382', tertiary: '#4f7391' },
  },
  {
    id: 'navy',
    nameKey: 'settings.themes.navy.name',
    descriptionKey: 'settings.themes.navy.description',
    emoji: '📘',
    category: 'cool',
    swatches: { bg: '#f0f4f8', primary: '#002147', secondary: '#1565c0', tertiary: '#90caf9' },
  },
  {
    id: 'sage',
    nameKey: 'settings.themes.sage.name',
    descriptionKey: 'settings.themes.sage.description',
    emoji: '🌿',
    category: 'nature',
    swatches: { bg: '#f5f8f0', primary: '#6b8e23', secondary: '#9acd32', tertiary: '#556b2f' },
  },
  {
    id: 'burgundy',
    nameKey: 'settings.themes.burgundy.name',
    descriptionKey: 'settings.themes.burgundy.description',
    emoji: '🌹',
    category: 'warm',
    swatches: { bg: '#faf6f1', primary: '#8b4513', secondary: '#a0522d', tertiary: '#d2691e' },
  },
  {
    id: 'bamboo',
    nameKey: 'settings.themes.bamboo.name',
    descriptionKey: 'settings.themes.bamboo.description',
    emoji: '🌱',
    category: 'nature',
    swatches: { bg: '#f0f8f0', primary: '#55a630', secondary: '#80b918', tertiary: '#2d6a4f' },
  },
  {
    id: 'earth',
    nameKey: 'settings.themes.earth.name',
    descriptionKey: 'settings.themes.earth.description',
    emoji: '🏜️',
    category: 'warm',
    swatches: { bg: '#f8f5f0', primary: '#a0826d', secondary: '#c9a690', tertiary: '#8b6f47' },
  },
  {
    id: 'ocean',
    nameKey: 'settings.themes.ocean.name',
    descriptionKey: 'settings.themes.ocean.description',
    emoji: '🌊',
    category: 'cool',
    swatches: { bg: '#eaf1f8', primary: '#1e6495', secondary: '#1f7a8c', tertiary: '#4b5b96' },
  },
  {
    id: 'sunset',
    nameKey: 'settings.themes.sunset.name',
    descriptionKey: 'settings.themes.sunset.description',
    emoji: '🌅',
    category: 'warm',
    swatches: { bg: '#faf2ea', primary: '#9e5814', secondary: '#a64d5e', tertiary: '#7e5454' },
  },
  {
    id: 'lavender',
    nameKey: 'settings.themes.lavender.name',
    descriptionKey: 'settings.themes.lavender.description',
    emoji: '💜',
    category: 'cool',
    swatches: { bg: '#f3eff9', primary: '#674f96', secondary: '#2b7a5b', tertiary: '#356e9c' },
  },
  {
    id: 'forest',
    nameKey: 'settings.themes.forest.name',
    descriptionKey: 'settings.themes.forest.description',
    emoji: '🌲',
    category: 'nature',
    swatches: { bg: '#edf4ee', primary: '#2e6e46', secondary: '#33754c', tertiary: '#7f5c24' },
  },
  {
    id: 'arctic',
    nameKey: 'settings.themes.arctic.name',
    descriptionKey: 'settings.themes.arctic.description',
    emoji: '❄️',
    category: 'cool',
    swatches: { bg: '#eef3f8', primary: '#2e6692', secondary: '#26738a', tertiary: '#66558c' },
  },
];

const VALID_THEMES: Theme[] = THEME_REGISTRY.map((t) => t.id);
const THEME_CLASSES = VALID_THEMES.filter((t) => t !== 'original').map((t) => `theme-${t}`);

export const getThemeInfo = (id: Theme): ThemeInfo | undefined =>
  THEME_REGISTRY.find((t) => t.id === id);

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  setTheme: (theme: Theme) => void;
  setDarkMode: (dark: boolean) => void;
  toggleDarkMode: () => void;
  availableThemes: Theme[];
  themeRegistry: ThemeInfo[];
  getThemeInfo: (id: Theme) => ThemeInfo | undefined;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function isValidTheme(val: string | null): val is Theme {
  return !!val && (VALID_THEMES as string[]).includes(val);
}

function normalizeThemeForDark(savedTheme: string | null, isDark: boolean): Theme {
  if (isValidTheme(savedTheme)) {
    if (savedTheme === 'original' && isDark) return 'original-alter';
    if (savedTheme === 'original-alter' && !isDark) return 'original';
    return savedTheme;
  }
  return isDark ? 'original-alter' : 'original';
}

function resolveInitialState(): { theme: Theme; isDark: boolean } {
  try {
    const savedTheme = localStorage.getItem('arenai-theme');
    const portfolioTheme = localStorage.getItem('portfolio_theme');
    const savedDark = localStorage.getItem('arenai-dark-mode');
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;

    // Authoritative precedence: portfolio_theme > arenai-dark-mode > original-alter > OS fallback
    let isDark = false;
    if (portfolioTheme === 'dark' || portfolioTheme === 'light') {
      isDark = portfolioTheme === 'dark';
    } else if (savedDark === 'dark' || savedDark === 'light') {
      isDark = savedDark === 'dark';
    } else if (savedTheme === 'original-alter') {
      isDark = true;
    } else {
      isDark = !!prefersDark;
    }

    const theme = normalizeThemeForDark(savedTheme, isDark);
    // Reconcile arenai-dark-mode so stale values never linger
    localStorage.setItem('arenai-dark-mode', isDark ? 'dark' : 'light');
    return { theme, isDark };
  } catch {
    return { theme: 'original', isDark: false };
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState<{ theme: Theme; isDark: boolean }>(() => resolveInitialState());
  const [theme, setThemeState] = useState<Theme>(initial.theme);
  const [isDark, setIsDarkState] = useState<boolean>(initial.isDark);

  const applyDomTheme = useCallback((activeTheme: Theme, dark: boolean) => {
    document.body.classList.remove(...THEME_CLASSES);
    if (activeTheme !== 'original') {
      document.body.classList.add(`theme-${activeTheme}`);
    }
    document.body.classList.toggle('arenai-dark', dark);
    document.documentElement.classList.toggle('ion-palette-dark', dark);
    document.documentElement.setAttribute('data-bar-theme', dark ? 'dark' : 'light');
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    window.dispatchEvent(
      new CustomEvent('arenai-theme-change', {
        detail: { theme: activeTheme, isDark: dark },
      })
    );
  }, []);

  useEffect(() => {
    applyDomTheme(theme, isDark);
  }, [theme, isDark, applyDomTheme]);

  const setTheme = useCallback(
    (newTheme: Theme) => {
      if (!isValidTheme(newTheme)) return;
      let nextDark = isDark;
      if (newTheme === 'original') {
        nextDark = false;
      } else if (newTheme === 'original-alter') {
        nextDark = true;
      }
      const nextMode = nextDark ? 'dark' : 'light';
      setThemeState(newTheme);
      setIsDarkState(nextDark);
      try {
        localStorage.setItem('arenai-theme', newTheme);
        localStorage.setItem('arenai-dark-mode', nextMode);
        if (localStorage.getItem('portfolio_theme') !== nextMode) {
          localStorage.setItem('portfolio_theme', nextMode);
        }
      } catch {
        // Ignore storage errors
      }
      applyDomTheme(newTheme, nextDark);
    },
    [isDark, applyDomTheme]
  );

  const setDarkMode = useCallback(
    (dark: boolean) => {
      let nextTheme = theme;
      if (dark && theme === 'original') {
        nextTheme = 'original-alter';
      } else if (!dark && theme === 'original-alter') {
        nextTheme = 'original';
      }
      const nextMode = dark ? 'dark' : 'light';
      setThemeState(nextTheme);
      setIsDarkState(dark);
      try {
        localStorage.setItem('arenai-theme', nextTheme);
        localStorage.setItem('arenai-dark-mode', nextMode);
        if (localStorage.getItem('portfolio_theme') !== nextMode) {
          localStorage.setItem('portfolio_theme', nextMode);
        }
      } catch {
        // Ignore storage errors
      }
      applyDomTheme(nextTheme, dark);
    },
    [theme, applyDomTheme]
  );

  const toggleDarkMode = useCallback(() => {
    setDarkMode(!isDark);
  }, [isDark, setDarkMode]);

  // Sync with parent portfolio tabs / external storage updates
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'portfolio_theme' && (e.newValue === 'dark' || e.newValue === 'light')) {
        const nextDark = e.newValue === 'dark';
        try {
          localStorage.setItem('arenai-dark-mode', e.newValue);
        } catch {
          // Ignore storage errors
        }
        const storedPalette = (() => {
          try {
            return localStorage.getItem('arenai-theme');
          } catch {
            return null;
          }
        })();
        const nextTheme = normalizeThemeForDark(storedPalette || theme, nextDark);
        try {
          if (nextTheme !== storedPalette) {
            localStorage.setItem('arenai-theme', nextTheme);
          }
        } catch {
          // Ignore storage errors
        }
        setIsDarkState(nextDark);
        setThemeState(nextTheme);
        applyDomTheme(nextTheme, nextDark);
        return;
      }

      if (e.key === 'arenai-theme' || e.key === 'arenai-dark-mode') {
        const next = resolveInitialState();
        setThemeState(next.theme);
        setIsDarkState(next.isDark);
        applyDomTheme(next.theme, next.isDark);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [theme, applyDomTheme]);

  // Expose live theme API for the demo bar controls
  useEffect(() => {
    (window as any).__arenaiThemeApi = {
      setTheme,
      setDarkMode,
      toggleDarkMode,
      getState: () => ({ theme, isDark }),
      availableThemes: VALID_THEMES,
      themeRegistry: THEME_REGISTRY,
      getThemeInfo,
    };
  }, [theme, isDark, setTheme, setDarkMode, toggleDarkMode]);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark,
        setTheme,
        setDarkMode,
        toggleDarkMode,
        availableThemes: VALID_THEMES,
        themeRegistry: THEME_REGISTRY,
        getThemeInfo,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
