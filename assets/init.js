(function () {
  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }
  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }
  try {
    var params = new URLSearchParams(window.location.search);
    var pLang = params.get('lang');
    var savedLang = readStorage('portfolio_lang');
    var lang = (pLang === 'es' || pLang === 'en') ? pLang : ((savedLang === 'es' || savedLang === 'en') ? savedLang : 'en');
    document.documentElement.setAttribute('lang', lang);
    writeStorage('i18nextLng', lang);
    var pFocus = params.get('focus');
    if (pFocus === 'ai' || pFocus === 'data' || pFocus === 'infra') {
      document.documentElement.dataset.focus = pFocus;
    }
    var savedTheme = readStorage('portfolio_theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = (savedTheme === 'dark' || savedTheme === 'light') ? savedTheme : (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
    writeStorage('arenai-theme', theme === 'dark' ? 'original-alter' : 'original');
  } catch (e) {}
})();
