(function () {
  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }
  try {
    var params = new URLSearchParams(window.location.search);
    var pLang = params.get('lang');
    var savedLang = readStorage('portfolio_lang');
    var lang = (pLang === 'es' || pLang === 'en') ? pLang : ((savedLang === 'es' || savedLang === 'en') ? savedLang : 'en');
    document.documentElement.setAttribute('lang', lang);
    var pFocus = params.get('focus');
    if (pFocus === 'ai' || pFocus === 'data' || pFocus === 'infra') {
      document.documentElement.dataset.focus = pFocus;
    }
    var savedTheme = readStorage('portfolio_theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = (savedTheme === 'dark' || savedTheme === 'light') ? savedTheme : (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
  } catch (e) {}
})();
