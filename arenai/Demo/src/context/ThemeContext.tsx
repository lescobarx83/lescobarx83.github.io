import React, { createContext, useContext, useState, useEffect } from 'react';

export type Theme = 'original' | 'original-alter' | 'navy' | 'sage' | 'burgundy' | 'bamboo' | 'earth';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  availableThemes: Theme[];
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>('original');

  const applyThemeClass = (newTheme: Theme) => {
    document.body.className = '';
    if (newTheme !== 'original') {
      document.body.classList.add(`theme-${newTheme}`);
    }
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem('arenai-theme') as Theme | null;
    if (savedTheme) {
      setThemeState(savedTheme);
      applyThemeClass(savedTheme);
    } else {
      const portfolioTheme = localStorage.getItem('portfolio_theme');
      const initial: Theme = portfolioTheme === 'dark' ? 'original-alter' : 'original';
      setThemeState(initial);
      applyThemeClass(initial);
    }
  }, []);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('arenai-theme', newTheme);
    if (newTheme === 'original') {
      localStorage.setItem('portfolio_theme', 'light');
      document.documentElement.setAttribute('data-bar-theme', 'light');
    } else if (newTheme === 'original-alter') {
      localStorage.setItem('portfolio_theme', 'dark');
      document.documentElement.setAttribute('data-bar-theme', 'dark');
    }
    applyThemeClass(newTheme);
  };

  const availableThemes: Theme[] = ['original', 'original-alter', 'navy', 'sage', 'burgundy', 'bamboo', 'earth'];

  return (
    <ThemeContext.Provider value={{ theme, setTheme, availableThemes }}>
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
