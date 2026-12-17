import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type Theme = 'original' | 'original-alter' | 'navy' | 'sage' | 'burgundy' | 'bamboo' | 'earth';

const VALID_THEMES: Theme[] = ['original', 'original-alter', 'navy', 'sage', 'burgundy', 'bamboo', 'earth'];
const THEME_CLASSES = VALID_THEMES.filter((t) => t !== 'original').map((t) => `theme-${t}`);

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  setTheme: (theme: Theme) => void;
  setDarkMode: (dark: boolean) => void;
  toggleDarkMode: () => void;
  availableThemes: Theme[];
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function isValidTheme(val: string | null): val is Theme {
  return !!val && (VALID_THEMES as string[]).includes(val);
}

function resolveInitialState(): { theme: Theme; isDark: boolean } {
  try {
    const savedTheme = localStorage.getItem('arenai-theme');
    const savedDark = localStorage.getItem('arenai-dark-mode');
    const portfolioTheme = localStorage.getItem('portfolio_theme');
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;

    let isDark = false;
    if (savedDark === 'dark' || savedDark === 'light') {
      isDark = savedDark === 'dark';
    } else if (portfolioTheme === 'dark' || portfolioTheme === 'light') {
      isDark = portfolioTheme === 'dark';
    } else if (savedTheme === 'original-alter') {
      isDark = true;
    } else {
      isDark = !!prefersDark;
    }

    let theme: Theme = isDark ? 'original-alter' : 'original';
    if (isValidTheme(savedTheme)) {
      if (savedTheme === 'original' && isDark) {
        theme = 'original-alter';
      } else if (savedTheme === 'original-alter' && !isDark) {
        theme = 'original';
      } else {
        theme = savedTheme;
      }
    }

    return { theme, isDark };
  } catch {
    return { theme: 'original', isDark: false };
  }
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = resolveInitialState();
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
  }, []);

  useEffect(() => {
    applyDomTheme(theme, isDark);
  }, [theme, isDark, applyDomTheme]);

  const setTheme = useCallback((newTheme: Theme) => {
    let nextDark = isDark;
    if (newTheme === 'original') {
      nextDark = false;
    } else if (newTheme === 'original-alter') {
      nextDark = true;
    }
    setThemeState(newTheme);
    setIsDarkState(nextDark);
    try {
      localStorage.setItem('arenai-theme', newTheme);
      localStorage.setItem('arenai-dark-mode', nextDark ? 'dark' : 'light');
      localStorage.setItem('portfolio_theme', nextDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
    applyDomTheme(newTheme, nextDark);
  }, [isDark, applyDomTheme]);

  const setDarkMode = useCallback((dark: boolean) => {
    let nextTheme = theme;
    if (dark && theme === 'original') {
      nextTheme = 'original-alter';
    } else if (!dark && theme === 'original-alter') {
      nextTheme = 'original';
    }
    setThemeState(nextTheme);
    setIsDarkState(dark);
    try {
      localStorage.setItem('arenai-theme', nextTheme);
      localStorage.setItem('arenai-dark-mode', dark ? 'dark' : 'light');
      localStorage.setItem('portfolio_theme', dark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
    applyDomTheme(nextTheme, dark);
  }, [theme, applyDomTheme]);

  const toggleDarkMode = useCallback(() => {
    setDarkMode(!isDark);
  }, [isDark, setDarkMode]);

  // Sync with parent portfolio tabs / external storage updates
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'portfolio_theme' || e.key === 'arenai-theme' || e.key === 'arenai-dark-mode') {
        const next = resolveInitialState();
        setThemeState(next.theme);
        setIsDarkState(next.isDark);
        applyDomTheme(next.theme, next.isDark);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [applyDomTheme]);

  // Expose live theme API for the demo bar controls
  useEffect(() => {
    (window as any).__arenaiThemeApi = {
      setTheme,
      setDarkMode,
      toggleDarkMode,
      getState: () => ({ theme, isDark }),
      availableThemes: VALID_THEMES,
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
