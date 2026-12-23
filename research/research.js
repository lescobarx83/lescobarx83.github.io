(function initResearchHub() {
  const root = document.documentElement;
  const announcer = document.getElementById('research-announcer');
  const toastEl = document.getElementById('research-toast');
  let toastTimer = null;

  const I18N = {
    en: {
      page_title: 'Research Repository & Reader | Leonardo Escobar',
      skip_link: 'Skip to research content',
      nav_aria: 'Primary navigation',
      nav_portfolio: 'Portfolio',
      nav_arenai: 'ArenAI',
      nav_research: 'Research',
      nav_notes: 'Technical Notes',
      lang_toggle_sr: 'Switch language: ',
      theme_toggle_sr: 'Toggle color theme: ',
      theme_light: 'Light',
      theme_dark: 'Dark',
      breadcrumb_aria: 'Breadcrumb',
      crumb_home: 'Home',
      crumb_research: 'Research Repository',
      hub_h1: 'Scientific Research Repository',
      hub_lead:
        'Ten complete investigations synchronized from Google Drive. Each entry pairs a formal technical paper (Spanish body with native English abstract and keywords) with a plain-language conceptual guide and glossary.',
      hub_stats_tpl: '{count} Complete Investigations · Paper + Conceptual Guide',
      hub_drive_btn: 'Open Google Drive Folder',
      search_label: 'Search investigations',
      search_ph: 'Search title, topic, summary, or keywords (6G, PINN, BCI, DNA, PQC...)',
      clear_btn: 'Clear',
      count_tpl: '{shown} of {total} investigations',
      view_group_aria: 'Catalog layout',
      view_list: 'List view',
      view_grid: 'Grid view',
      filter_group_aria: 'Filter by research domain',
      filter_all: 'All Domains',
      catalog_section_aria: 'Investigation catalog',
      empty_msg: 'No investigations match the current filter or search query.',
      open_paper: 'Read Full Paper',
      open_split: 'Split View',
      open_guide: 'Guide',
      doc_link: 'Google Doc',
      folder_link: 'Drive Folder',
      badge_pair: 'Paper + Guide',
      btn_back_catalog: 'Back to Catalog',
      mode_aria: 'Reading mode',
      mode_paper: 'Full Paper',
      mode_split: 'Split: Paper + Guide',
      mode_guide: 'Conceptual Guide',
      sync_on: 'Sync Scroll: ON',
      sync_off: 'Sync Scroll: OFF',
      font_aria: 'Text size controls',
      font_dec_aria: 'Decrease text size',
      font_reset_aria: 'Reset text size',
      font_inc_aria: 'Increase text size',
      btn_bibtex: 'Copy BibTeX',
      btn_share: 'Share Link',
      btn_gdoc: 'Google Doc',
      btn_print: 'Print',
      doc_search_label: 'Find in document',
      doc_search_ph: 'Find in document...',
      match_prev: 'Previous match',
      match_next: 'Next match',
      not_found_title: 'Investigation Not Found',
      not_found_desc: 'The requested research identifier does not match any synchronized investigation.',
      loading_msg: 'Loading investigation...',
      load_error: 'Unable to load this investigation offline. Please open it directly in Google Docs.',
      toc_heading: 'Contents',
      toc_aria: 'Document sections',
      split_paper_aria: 'Technical paper column',
      split_guide_aria: 'Conceptual guide column',
      split_paper_head: 'Formal Technical Paper',
      split_guide_head: 'Conceptual Guide & Glossary',
      abstract_en_label: 'Abstract (English)',
      abstract_es_label: 'Resumen (Spanish)',
      keywords_label: 'Keywords',
      view_alt_es: 'Show Spanish Resumen',
      view_alt_en: 'Show English Abstract',
      body_lang_note: 'Note: Interface chrome, catalog metadata, and abstracts are localized in English. The full manuscript body and companion conceptual guide are authored in Spanish as published in Google Drive.',
      meta_author: 'Author',
      meta_date: 'Date',
      meta_read: 'Read time',
      meta_words: 'words',
      meta_ccs: 'ACM CCS',
      hyp_heading: 'Structured Hypotheses',
      hyp_formal: 'Formal Statement',
      hyp_math: 'Mathematical Model',
      hyp_validation: 'Experimental Validation & Falsification',
      refs_heading: 'References',
      ref_back_top: 'Back to top',
      copied_bib: 'BibTeX citation copied to clipboard',
      copied_link: 'Direct reader link copied to clipboard',
      back_to_top: 'Back to top',
      footer_top: 'Top',
      footer_copy: 'Leonardo Josué Escobar Solís · Scientific Research Repository (GitHub Pages Static Edition)',
      footer_back: 'Back to Portfolio'
    },
    es: {
      page_title: 'Repositorio de Investigación y Lector | Leonardo Escobar',
      skip_link: 'Saltar al contenido de investigación',
      nav_aria: 'Navegación principal',
      nav_portfolio: 'Portafolio',
      nav_arenai: 'ArenAI',
      nav_research: 'Investigación',
      nav_notes: 'Notas Técnicas',
      lang_toggle_sr: 'Cambiar idioma: ',
      theme_toggle_sr: 'Cambiar tema de color: ',
      theme_light: 'Claro',
      theme_dark: 'Oscuro',
      breadcrumb_aria: 'Ruta de navegación',
      crumb_home: 'Inicio',
      crumb_research: 'Repositorio de Investigación',
      hub_h1: 'Repositorio Científico de Investigación',
      hub_lead:
        'Diez investigaciones completas sincronizadas desde Google Drive. Cada entrada combina un paper técnico formal (cuerpo en español con abstract y palabras clave nativas en inglés) con su guía conceptual divulgativa y glosario.',
      hub_stats_tpl: '{count} Investigaciones Completas · Paper + Guía Conceptual',
      hub_drive_btn: 'Abrir Carpeta en Google Drive',
      search_label: 'Buscar investigaciones',
      search_ph: 'Buscar por título, tema, resumen o palabras clave (6G, PINN, BCI, ADN, PQC...)',
      clear_btn: 'Limpiar',
      count_tpl: '{shown} de {total} investigaciones',
      view_group_aria: 'Diseño del catálogo',
      view_list: 'Vista de lista',
      view_grid: 'Vista de cuadrícula',
      filter_group_aria: 'Filtrar por dominio de investigación',
      filter_all: 'Todos los Dominios',
      catalog_section_aria: 'Catálogo de investigaciones',
      empty_msg: 'Ninguna investigación coincide con el filtro o la búsqueda actual.',
      open_paper: 'Leer Paper Completo',
      open_split: 'Vista Dividida',
      open_guide: 'Guía',
      doc_link: 'Documento Google',
      folder_link: 'Carpeta Drive',
      badge_pair: 'Paper + Guía',
      btn_back_catalog: 'Volver al Catálogo',
      mode_aria: 'Modo de lectura',
      mode_paper: 'Paper Completo',
      mode_split: 'Dividido: Paper + Guía',
      mode_guide: 'Guía Conceptual',
      sync_on: 'Scroll Sincronizado: ON',
      sync_off: 'Scroll Sincronizado: OFF',
      font_aria: 'Controles de tamaño de texto',
      font_dec_aria: 'Reducir tamaño de texto',
      font_reset_aria: 'Restablecer tamaño de texto',
      font_inc_aria: 'Aumentar tamaño de texto',
      btn_bibtex: 'Copiar BibTeX',
      btn_share: 'Compartir Enlace',
      btn_gdoc: 'Documento Google',
      btn_print: 'Imprimir',
      doc_search_label: 'Buscar en el documento',
      doc_search_ph: 'Buscar en el documento...',
      match_prev: 'Coincidencia anterior',
      match_next: 'Siguiente coincidencia',
      not_found_title: 'Investigación no encontrada',
      not_found_desc: 'El identificador solicitado no coincide con ninguna investigación sincronizada.',
      loading_msg: 'Cargando investigación...',
      load_error: 'No se pudo cargar esta investigación offline. Ábrela directamente en Google Docs.',
      toc_heading: 'Contenido',
      toc_aria: 'Secciones del documento',
      split_paper_aria: 'Columna del paper técnico',
      split_guide_aria: 'Columna de la guía conceptual',
      split_paper_head: 'Paper Técnico Formal',
      split_guide_head: 'Guía Conceptual y Glosario',
      abstract_en_label: 'Abstract (Inglés)',
      abstract_es_label: 'Resumen',
      keywords_label: 'Palabras clave',
      view_alt_es: 'Ver Resumen en Español',
      view_alt_en: 'Ver Abstract en Inglés',
      body_lang_note: '',
      meta_author: 'Autor',
      meta_date: 'Fecha',
      meta_read: 'Lectura',
      meta_words: 'palabras',
      meta_ccs: 'ACM CCS',
      hyp_heading: 'Hipótesis Estructuradas',
      hyp_formal: 'Enunciado formal',
      hyp_math: 'Modelo matemático',
      hyp_validation: 'Validación experimental y falsación',
      refs_heading: 'Referencias',
      ref_back_top: 'Volver arriba',
      copied_bib: 'Cita BibTeX copiada al portapapeles',
      copied_link: 'Enlace directo al lector copiado al portapapeles',
      back_to_top: 'Volver arriba',
      footer_top: 'Inicio',
      footer_copy: 'Leonardo Josué Escobar Solís · Repositorio Científico de Investigación (Edición Estática GitHub Pages)',
      footer_back: 'Volver al Portafolio'
    }
  };

  function safeGet(k) {
    try { return localStorage.getItem(k); } catch { return null; }
  }
  function safeSet(k, v) {
    try { localStorage.setItem(k, v); } catch {}
  }

  function showToast(msg) {
    if (toastEl && msg) {
      toastEl.textContent = msg;
      toastEl.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3200);
    }
    if (announcer && msg) {
      announcer.textContent = '';
      setTimeout(() => { announcer.textContent = msg; }, 40);
    }
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    } catch {}
    return Promise.resolve();
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }

  // Safe DOM Sanitizer for semantic HTML emitted by scripts/sync-drive.js
  const ALLOWED_TAGS = new Set([
    'P', 'H3', 'H4', 'UL', 'OL', 'LI',
    'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD',
    'A', 'STRONG', 'EM', 'B', 'I', 'CODE',
    'SUP', 'SUB', 'VAR', 'BLOCKQUOTE', 'DIV', 'SPAN', 'BR'
  ]);
  const ALLOWED_DIV_CLASSES = new Set(['equation-block', 'table-scroll']);
  const ALLOWED_SPAN_CLASSES = new Set(['math-under']);

  function sanitizeAndAppend(parent, rawHtml) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${String(rawHtml || '')}</div>`, 'text/html');
    const sourceRoot = doc.body.firstElementChild;
    if (!sourceRoot) return;

    function cloneNodeSafe(node) {
      if (node.nodeType === Node.TEXT_NODE) {
        return document.createTextNode(node.textContent || '');
      }
      if (node.nodeType !== Node.ELEMENT_NODE) {
        return document.createDocumentFragment();
      }
      const tag = node.tagName.toUpperCase();
      if (!ALLOWED_TAGS.has(tag)) {
        const frag = document.createDocumentFragment();
        node.childNodes.forEach((c) => frag.appendChild(cloneNodeSafe(c)));
        return frag;
      }
      const el = document.createElement(tag.toLowerCase());
      if (tag === 'A') {
        const href = node.getAttribute('href') || '';
        try {
          const u = new URL(href);
          if (u.protocol === 'http:' || u.protocol === 'https:') {
            el.setAttribute('href', u.href);
            el.setAttribute('target', '_blank');
            el.setAttribute('rel', 'noopener noreferrer');
          }
        } catch {
          // Invalid URL: render text without href
        }
      } else if (tag === 'DIV') {
        const cls = node.getAttribute('class') || '';
        if (ALLOWED_DIV_CLASSES.has(cls)) {
          el.className = cls;
          if (cls === 'table-scroll' || cls === 'equation-block') el.setAttribute('tabindex', '0');
        }
      } else if (tag === 'SPAN') {
        const cls = node.getAttribute('class') || '';
        if (ALLOWED_SPAN_CLASSES.has(cls)) el.className = cls;
      } else if (tag === 'VAR') {
        if ((node.getAttribute('class') || '') === 'math-inline') el.className = 'math-inline';
      } else if (tag === 'TH') {
        el.setAttribute('scope', 'col');
      }
      node.childNodes.forEach((c) => el.appendChild(cloneNodeSafe(c)));
      return el;
    }

    sourceRoot.childNodes.forEach((child) => parent.appendChild(cloneNodeSafe(child)));
  }

  // State
  let lang = root.getAttribute('lang') === 'es' ? 'es' : (safeGet('portfolio_lang') === 'es' ? 'es' : 'en');
  let manifest = null;
  let allArticlesCache = null;
  const articleCache = new Map();
  let activeCategory = 'all';
  let activeView = 'list';
  let activePaper = null; // Article JSON
  let activeMode = 'paper'; // 'paper' | 'split' | 'guide'
  let syncScroll = true;
  let ignoringSync = false;
  let fontScale = Math.min(1.35, Math.max(0.85, parseFloat(safeGet('research_font_scale') || '1') || 1));
  let tocObserver = null;
  let docMatches = [];
  let currentMatchIdx = -1;

  // DOM refs
  const langBtn = document.getElementById('research-lang-toggle');
  const langCode = document.getElementById('research-lang-code');
  const themeBtn = document.getElementById('research-theme-toggle');
  const themeText = document.getElementById('research-theme-text');

  const catalogView = document.getElementById('catalog-view');
  const hubStatsSummary = document.getElementById('hub-stats-summary');
  const hubSearch = document.getElementById('hub-search');
  const hubSearchClear = document.getElementById('hub-search-clear');
  const hubCountBadge = document.getElementById('hub-count-badge');
  const hubCatFilters = document.getElementById('hub-category-filters');
  const hubPubList = document.getElementById('hub-pub-list');
  const hubEmptyState = document.getElementById('hub-empty-state');
  const hubViewBtns = Array.from(document.querySelectorAll('[data-hub-view]'));

  const readerView = document.getElementById('reader-view');
  const readerProgress = document.getElementById('reader-progress-fill');
  const readerBackBtn = document.getElementById('reader-back-btn');
  const modeBtns = Array.from(document.querySelectorAll('[data-reader-mode]'));
  const syncToggleBtn = document.getElementById('sync-scroll-toggle');
  const fontDecBtn = document.getElementById('font-dec');
  const fontResetBtn = document.getElementById('font-reset');
  const fontIncBtn = document.getElementById('font-inc');
  const bibtexBtn = document.getElementById('btn-copy-bibtex');
  const shareBtn = document.getElementById('btn-copy-share');
  const gdocLink = document.getElementById('btn-open-gdoc');
  const printBtn = document.getElementById('btn-print-paper');

  const docSearchInput = document.getElementById('doc-search-input');
  const docSearchCount = document.getElementById('doc-search-count');
  const docSearchPrev = document.getElementById('doc-search-prev');
  const docSearchNext = document.getElementById('doc-search-next');
  const docSearchClear = document.getElementById('doc-search-clear');

  const notFoundPanel = document.getElementById('reader-not-found');
  const notFoundBackBtn = document.getElementById('not-found-back-btn');
  const loadingPanel = document.getElementById('reader-loading');
  const readerWorkspace = document.getElementById('reader-workspace');
  const tocNav = document.getElementById('reader-toc-nav');
  const singlePane = document.getElementById('reader-single-pane');
  const splitPane = document.getElementById('reader-split-pane');
  const splitPaperCol = document.getElementById('split-paper-col');
  const splitGuideCol = document.getElementById('split-guide-col');
  const backToTopBtn = document.getElementById('back-to-top');

  function applyTheme(theme) {
    const prev = root.getAttribute('data-theme');
    if (prev && prev !== theme) {
      root.setAttribute('data-theme-switching', 'true');
    }
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    safeSet('portfolio_theme', theme);
    safeSet('arenai-theme', theme === 'dark' ? 'original-alter' : 'original');
    const dict = I18N[lang];
    if (themeText) themeText.textContent = theme === 'dark' ? dict.theme_light : dict.theme_dark;
    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
    if (prev && prev !== theme) {
      void root.offsetHeight;
      requestAnimationFrame(() => root.removeAttribute('data-theme-switching'));
    }
  }

  function applyFontScale(scale) {
    fontScale = Math.min(1.35, Math.max(0.85, Math.round(scale * 100) / 100));
    root.style.setProperty('--reader-font-scale', String(fontScale));
    if (fontResetBtn) fontResetBtn.textContent = `${Math.round(fontScale * 100)}%`;
    safeSet('research_font_scale', String(fontScale));
  }

  function updateUrl(paramsObj, method = 'push') {
    try {
      const u = new URL(window.location.href);
      u.search = '';
      Object.entries(paramsObj).forEach(([k, v]) => {
        if (v) u.searchParams.set(k, v);
      });
      if (lang === 'es') u.searchParams.set('lang', 'es');
      const next = u.pathname + u.search;
      const cur = window.location.pathname + window.location.search;
      if (next === cur) return;
      if (method === 'push') history.pushState?.(paramsObj, '', next);
      else history.replaceState?.(paramsObj, '', next);
    } catch {}
  }

  // -------------------------------------------------------------------------
  // Catalog Rendering & Filters
  // -------------------------------------------------------------------------

  function buildCategoryFilters() {
    if (!hubCatFilters || !manifest?.publications) return;
    const dict = I18N[lang];
    hubCatFilters.textContent = '';

    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = `filter-btn${activeCategory === 'all' ? ' is-active' : ''}`;
    allBtn.setAttribute('data-cat-filter', 'all');
    allBtn.setAttribute('aria-pressed', String(activeCategory === 'all'));
    allBtn.textContent = dict.filter_all;
    hubCatFilters.appendChild(allBtn);

    const seen = new Map();
    manifest.publications.forEach((p) => {
      if (!seen.has(p.categoryId)) {
        seen.set(p.categoryId, p.category?.[lang] || p.category?.en || p.categoryId);
      }
    });
    seen.forEach((label, catId) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `filter-btn${activeCategory === catId ? ' is-active' : ''}`;
      b.setAttribute('data-cat-filter', catId);
      b.setAttribute('aria-pressed', String(activeCategory === catId));
      b.textContent = label;
      hubCatFilters.appendChild(b);
    });
  }

  function renderCatalogCards() {
    if (!hubPubList || !manifest?.publications) return;
    const dict = I18N[lang];
    const query = (hubSearch?.value || '').trim().toLowerCase();
    if (hubSearchClear) hubSearchClear.hidden = !query;

    hubPubList.textContent = '';
    let shown = 0;
    const total = manifest.publications.length;

    manifest.publications.forEach((pub) => {
      const catMatch = activeCategory === 'all' || pub.categoryId === activeCategory;
      const hay = [
        pub.title?.en, pub.title?.es,
        pub.summary?.en, pub.summary?.es,
        pub.category?.en, pub.category?.es,
        (pub.tags || []).join(' '),
        pub.date
      ].join(' ').toLowerCase();
      const qMatch = !query || hay.includes(query);
      if (!catMatch || !qMatch) return;

      shown++;
      const art = document.createElement('article');
      art.className = 'pub-item';
      art.setAttribute('data-pub-id', pub.id);
      art.setAttribute('data-article-id', pub.articleId);
      art.setAttribute('data-category', pub.categoryId);

      const header = document.createElement('div');
      header.className = 'pub-header-row';
      const catSpan = document.createElement('span');
      catSpan.className = 'pub-cat-badge';
      catSpan.textContent = pub.category?.[lang] || pub.category?.en || '';
      header.appendChild(catSpan);

      const badges = document.createElement('span');
      badges.className = 'pub-badge-group';
      [pub.date, pub.readTime, pub.hasGuide ? dict.badge_pair : ''].filter(Boolean).forEach((t) => {
        const tg = document.createElement('span');
        tg.className = 'pub-meta-tag';
        tg.textContent = t;
        badges.appendChild(tg);
      });
      header.appendChild(badges);
      art.appendChild(header);

      const h3 = document.createElement('h3');
      h3.textContent = pub.title?.[lang] || pub.title?.en || pub.id;
      art.appendChild(h3);

      const p = document.createElement('p');
      p.textContent = pub.summary?.[lang] || pub.summary?.en || '';
      art.appendChild(p);

      const links = document.createElement('div');
      links.className = 'pub-links';

      const langSuffix = lang === 'es' ? '&lang=es' : '';
      const aPaper = document.createElement('a');
      aPaper.className = 'pub-action-btn';
      aPaper.href = `./?paper=${encodeURIComponent(pub.id)}&mode=paper${langSuffix}`;
      aPaper.setAttribute('data-launch-paper', pub.id);
      aPaper.setAttribute('data-launch-mode', 'paper');
      aPaper.textContent = dict.open_paper;
      links.appendChild(aPaper);

      if (pub.hasGuide) {
        const aSplit = document.createElement('a');
        aSplit.className = 'pub-action-btn pub-action-secondary';
        aSplit.href = `./?paper=${encodeURIComponent(pub.id)}&mode=split${langSuffix}`;
        aSplit.setAttribute('data-launch-paper', pub.id);
        aSplit.setAttribute('data-launch-mode', 'split');
        aSplit.textContent = dict.open_split;
        links.appendChild(aSplit);

        const aGuide = document.createElement('a');
        aGuide.className = 'pub-action-btn pub-action-secondary';
        aGuide.href = `./?paper=${encodeURIComponent(pub.id)}&mode=guide${langSuffix}`;
        aGuide.setAttribute('data-launch-paper', pub.id);
        aGuide.setAttribute('data-launch-mode', 'guide');
        aGuide.textContent = dict.open_guide;
        links.appendChild(aGuide);
      }

      const aDoc = document.createElement('a');
      aDoc.href = pub.documentUrl;
      aDoc.target = '_blank';
      aDoc.rel = 'noopener noreferrer';
      aDoc.textContent = dict.doc_link;
      links.appendChild(aDoc);

      const aFolder = document.createElement('a');
      aFolder.href = pub.driveFolderUrl;
      aFolder.target = '_blank';
      aFolder.rel = 'noopener noreferrer';
      aFolder.textContent = dict.folder_link;
      links.appendChild(aFolder);

      art.appendChild(links);
      hubPubList.appendChild(art);
    });

    if (hubEmptyState) hubEmptyState.hidden = shown > 0;
    if (hubCountBadge) {
      hubCountBadge.textContent = dict.count_tpl.replace('{shown}', String(shown)).replace('{total}', String(total));
    }
    if (hubStatsSummary) {
      hubStatsSummary.textContent = dict.hub_stats_tpl.replace('{count}', String(total));
    }
  }

  function showCatalogView(syncHistory = false) {
    activePaper = null;
    clearDocSearch();
    if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
    // Clear reader panes so zero stale duplicate IDs persist
    if (singlePane) singlePane.textContent = '';
    if (splitPaperCol) splitPaperCol.textContent = '';
    if (splitGuideCol) splitGuideCol.textContent = '';
    if (readerView) readerView.hidden = true;
    if (catalogView) catalogView.hidden = false;
    document.title = I18N[lang].page_title;
    if (syncHistory) {
      updateUrl({
        category: activeCategory !== 'all' ? activeCategory : null,
        q: (hubSearch?.value || '').trim() || null
      }, 'push');
    }
  }

  // -------------------------------------------------------------------------
  // Lazy Article Loader (data/research/<slug>.json -> fallback articles.json)
  // -------------------------------------------------------------------------

  async function resolveArticleSlug(idOrSlug) {
    if (!manifest?.publications) return null;
    const hit = manifest.publications.find((p) => p.id === idOrSlug || p.articleId === idOrSlug);
    return hit || null;
  }

  async function loadArticleData(pubMeta) {
    if (articleCache.has(pubMeta.id)) return articleCache.get(pubMeta.id);
    try {
      const path = pubMeta.articlePath ? `../${pubMeta.articlePath}` : `../data/research/${pubMeta.id}.json`;
      const res = await fetch(path);
      if (res.ok) {
        const json = await res.json();
        articleCache.set(pubMeta.id, json);
        return json;
      }
    } catch {}
    // Fallback to full bundle if individual chunk unavailable
    try {
      if (!allArticlesCache) {
        const res = await fetch('../data/articles.json');
        if (res.ok) allArticlesCache = await res.json();
      }
      if (Array.isArray(allArticlesCache)) {
        const found = allArticlesCache.find((a) => a.slug === pubMeta.id || a.id === pubMeta.articleId);
        if (found) {
          articleCache.set(pubMeta.id, found);
          return found;
        }
      }
    } catch {}
    return null;
  }

  // -------------------------------------------------------------------------
  // Reader Rendering (Unique IDs, Safe Sanitizer, Hypotheses, Jumpable Refs)
  // -------------------------------------------------------------------------

  function buildMetaCard(article, isGuide) {
    const dict = I18N[lang];
    const card = document.createElement('div');
    card.className = 'paper-meta-card';
    card.setAttribute('data-ui', '');

    const top = document.createElement('div');
    top.className = 'paper-meta-top';
    const cat = document.createElement('span');
    cat.className = 'paper-cat-pill';
    cat.textContent = lang === 'en'
      ? (article.categoryLabel_en || article.categoryLabel)
      : (article.categoryLabel || article.categoryLabel_en);
    top.appendChild(cat);

    const refBadge = document.createElement('span');
    refBadge.className = 'meta-text';
    refBadge.textContent = isGuide ? dict.mode_guide : `${article.date}`;
    top.appendChild(refBadge);
    card.appendChild(top);

    const target = isGuide && article.guide ? article.guide : article;
    const h2 = document.createElement('h2');
    h2.textContent = lang === 'en' ? (target.title_en || target.title) : target.title;
    card.appendChild(h2);

    if (lang === 'en' && target.title_en && target.title_en !== target.title) {
      const sub = document.createElement('p');
      sub.className = 'paper-orig-subtitle';
      sub.textContent = target.title;
      card.appendChild(sub);
    }

    const metaGrid = document.createElement('div');
    metaGrid.className = 'paper-meta-grid';
    [
      `${dict.meta_author}: ${article.author || 'Leonardo Josué Escobar Solís'}`,
      `${dict.meta_date}: ${article.date}`,
      `${dict.meta_read}: ${target.readTime || article.readTime}`,
      target.wordCount ? `${target.wordCount.toLocaleString(lang)} ${dict.meta_words}` : ''
    ].filter(Boolean).forEach((item) => {
      const sp = document.createElement('span');
      sp.textContent = item;
      metaGrid.appendChild(sp);
    });
    card.appendChild(metaGrid);

    if (!isGuide && article.acmCcs) {
      const ccs = document.createElement('p');
      ccs.className = 'meta-text';
      ccs.textContent = `${dict.meta_ccs}: ${article.acmCcs}`;
      card.appendChild(ccs);
    }

    if (lang === 'en' && dict.body_lang_note) {
      const note = document.createElement('p');
      note.className = 'body-lang-note';
      note.textContent = dict.body_lang_note;
      card.appendChild(note);
    }

    const primaryAbs = lang === 'en' ? (target.abstract_en || target.abstract) : (target.abstract || target.abstract_en);
    const primaryLabel = lang === 'en' ? dict.abstract_en_label : dict.abstract_es_label;
    const altAbs = lang === 'en' ? target.abstract : target.abstract_en;
    const altLabel = lang === 'en' ? dict.view_alt_es : dict.view_alt_en;

    if (primaryAbs) {
      const absBox = document.createElement('div');
      absBox.className = 'abstract-box';
      const lbl = document.createElement('strong');
      lbl.textContent = primaryLabel;
      absBox.appendChild(lbl);
      const p = document.createElement('p');
      p.textContent = primaryAbs;
      absBox.appendChild(p);
      const kws = lang === 'en' ? article.keywords_en : article.keywords;
      if (!isGuide && Array.isArray(kws) && kws.length) {
        const kwP = document.createElement('p');
        kwP.className = 'meta-text';
        kwP.textContent = `${dict.keywords_label}: ${kws.join(', ')}`;
        absBox.appendChild(kwP);
      }
      card.appendChild(absBox);
    }

    if (altAbs && altAbs !== primaryAbs) {
      const det = document.createElement('details');
      det.className = 'alt-abstract-details';
      const sum = document.createElement('summary');
      sum.textContent = altLabel;
      det.appendChild(sum);
      const p = document.createElement('p');
      p.textContent = altAbs;
      det.appendChild(p);
      card.appendChild(det);
    }

    return card;
  }

  function buildDocumentColumn(container, article, isGuide, idPrefix, tocItems) {
    container.textContent = '';
    const dict = I18N[lang];
    const docData = isGuide && article.guide ? article.guide : article;

    container.appendChild(buildMetaCard(article, isGuide));

    const sections = Array.isArray(docData.sections) ? docData.sections : [];
    sections.forEach((sec, idx) => {
      const secEl = document.createElement('section');
      secEl.className = 'doc-section';
      const secId = `${idPrefix}-sec-${idx + 1}`;
      const h2 = document.createElement('h2');
      h2.id = secId;
      h2.textContent = sec.heading || `Section ${idx + 1}`;
      secEl.appendChild(h2);

      if (sec.content) {
        sanitizeAndAppend(secEl, sec.content);
      }
      container.appendChild(secEl);

      if (tocItems) {
        tocItems.push({ id: secId, label: h2.textContent, sub: false, targetContainer: container });
      }
    });

    // Structured Hypotheses Cards (Paper only)
    if (!isGuide && Array.isArray(article.hypotheses) && article.hypotheses.length) {
      const hypSec = document.createElement('section');
      hypSec.className = 'doc-section';
      const hypSecId = `${idPrefix}-hypotheses`;
      const h2 = document.createElement('h2');
      h2.id = hypSecId;
      h2.textContent = dict.hyp_heading;
      hypSec.appendChild(h2);
      if (tocItems) {
        tocItems.push({ id: hypSecId, label: dict.hyp_heading, sub: false, targetContainer: container });
      }

      const grid = document.createElement('div');
      grid.className = 'hypothesis-grid';
      article.hypotheses.forEach((h, idx) => {
        const card = document.createElement('div');
        card.className = 'hypothesis-card';
        card.id = `${idPrefix}-hyp-${idx + 1}`;
        card.setAttribute('data-ui', '');

        const head = document.createElement('div');
        head.className = 'hyp-head';
        const code = document.createElement('span');
        code.className = 'hyp-code';
        code.textContent = h.code || `H${idx + 1}`;
        head.appendChild(code);
        const title = document.createElement('strong');
        title.textContent = h.title || `Hypothesis ${idx + 1}`;
        head.appendChild(title);
        card.appendChild(head);

        if (h.formalStatement || h.mathModel || h.validation) {
          const dl = document.createElement('dl');
          const addRow = (label, val) => {
            if (!val) return;
            const wrap = document.createElement('div');
            const dt = document.createElement('dt');
            dt.textContent = label;
            const dd = document.createElement('dd');
            dd.textContent = val;
            wrap.appendChild(dt);
            wrap.appendChild(dd);
            dl.appendChild(wrap);
          };
          addRow(dict.hyp_formal, h.formalStatement);
          addRow(dict.hyp_math, h.mathModel);
          addRow(dict.hyp_validation, h.validation);
          card.appendChild(dl);
        } else if (h.html) {
          sanitizeAndAppend(card, h.html);
        }

        grid.appendChild(card);
        if (tocItems) {
          tocItems.push({ id: card.id, label: `${h.code}: ${h.title.slice(0, 42)}`, sub: true, targetContainer: container });
        }
      });
      hypSec.appendChild(grid);
      container.appendChild(hypSec);
    }

    // Numbered Jumpable References (Paper only)
    if (!isGuide && Array.isArray(article.references) && article.references.length) {
      const refSec = document.createElement('section');
      refSec.className = 'doc-section';
      const refSecId = `${idPrefix}-refs`;
      const h2 = document.createElement('h2');
      h2.id = refSecId;
      h2.textContent = dict.refs_heading;
      refSec.appendChild(h2);
      if (tocItems) {
        tocItems.push({ id: refSecId, label: `${dict.refs_heading} (${article.references.length})`, sub: false, targetContainer: container });
      }

      const ol = document.createElement('ol');
      ol.className = 'ref-list';
      article.references.forEach((r, idx) => {
        const li = document.createElement('li');
        li.id = `${idPrefix}-ref-${idx + 1}`;
        if (r.html) sanitizeAndAppend(li, r.html);
        else li.textContent = r.text || String(r);

        const back = document.createElement('a');
        back.href = '#research-main';
        back.className = 'ref-back-link';
        back.textContent = `↑`;
        back.setAttribute('aria-label', dict.ref_back_top);
        li.appendChild(back);
        ol.appendChild(li);
      });
      refSec.appendChild(ol);
      container.appendChild(refSec);
    }
  }

  function buildTocAndScrollSpy(tocItems) {
    if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
    if (!tocNav) return;
    tocNav.textContent = '';

    const linkMap = new Map();
    tocItems.forEach((item) => {
      const a = document.createElement('a');
      a.href = `#${item.id}`;
      a.textContent = item.label;
      if (item.sub) a.className = 'toc-sub';
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const heading = document.getElementById(item.id);
        if (heading) {
          const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          heading.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
          setActiveTocLink(item.id);
        }
      });
      tocNav.appendChild(a);
      linkMap.set(item.id, a);
    });

    function setActiveTocLink(activeId) {
      linkMap.forEach((a, id) => {
        if (id === activeId) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }

    if (tocItems.length) setActiveTocLink(tocItems[0].id);

    if ('IntersectionObserver' in window && tocItems.length) {
      const obsRoot = activeMode === 'split' ? splitPaperCol : null;
      tocObserver = new IntersectionObserver((entries) => {
        const visible = entries.filter((en) => en.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) setActiveTocLink(visible[0].target.id);
      }, { root: obsRoot, rootMargin: '-12% 0px -70% 0px', threshold: [0, 0.2] });

      tocItems.forEach((item) => {
        const el = document.getElementById(item.id);
        if (el) tocObserver.observe(el);
      });
    }
  }

  function renderActiveReader() {
    if (!activePaper) return;
    clearDocSearch();

    if (!activePaper.guide && (activeMode === 'split' || activeMode === 'guide')) {
      activeMode = 'paper';
    }

    modeBtns.forEach((b) => {
      const m = b.getAttribute('data-reader-mode');
      const selected = m === activeMode;
      b.classList.toggle('is-active', selected);
      b.setAttribute('aria-selected', String(selected));
      b.setAttribute('tabindex', selected ? '0' : '-1');
      if (m !== 'paper') b.hidden = !activePaper.guide;
    });

    if (syncToggleBtn) {
      syncToggleBtn.hidden = activeMode !== 'split';
      syncToggleBtn.setAttribute('aria-pressed', String(syncScroll));
      syncToggleBtn.textContent = syncScroll ? I18N[lang].sync_on : I18N[lang].sync_off;
    }

    if (gdocLink) {
      gdocLink.href = activeMode === 'guide' && activePaper.guide?.guideUrl
        ? activePaper.guide.guideUrl
        : activePaper.paperUrl;
    }

    const titleText = lang === 'en' ? (activePaper.title_en || activePaper.title) : activePaper.title;
    document.title = `${titleText} | Leonardo Escobar`;

    // Strictly clear inactive panes before mounting active mode (guarantees zero duplicate IDs)
    if (singlePane) singlePane.textContent = '';
    if (splitPaperCol) splitPaperCol.textContent = '';
    if (splitGuideCol) splitGuideCol.textContent = '';

    const tocItems = [];
    if (activeMode === 'split' && activePaper.guide) {
      if (singlePane) singlePane.hidden = true;
      if (splitPane) splitPane.hidden = false;
      buildDocumentColumn(splitPaperCol, activePaper, false, 'paper', tocItems);
      buildDocumentColumn(splitGuideCol, activePaper, true, 'guide', null);
      if (splitPaperCol) splitPaperCol.scrollTop = 0;
      if (splitGuideCol) splitGuideCol.scrollTop = 0;
    } else if (activeMode === 'guide' && activePaper.guide) {
      if (splitPane) splitPane.hidden = true;
      if (singlePane) singlePane.hidden = false;
      buildDocumentColumn(singlePane, activePaper, true, 'guide', tocItems);
    } else {
      if (splitPane) splitPane.hidden = true;
      if (singlePane) singlePane.hidden = false;
      buildDocumentColumn(singlePane, activePaper, false, 'paper', tocItems);
    }

    buildTocAndScrollSpy(tocItems);
    if (readerProgress) readerProgress.style.transform = 'scaleX(0)';
    if (notFoundPanel) notFoundPanel.hidden = true;
    if (loadingPanel) loadingPanel.hidden = true;
    if (readerWorkspace) readerWorkspace.hidden = false;
  }

  async function openInvestigation(idOrSlug, mode = 'paper', historyMethod = 'push') {
    const validMode = mode === 'split' || mode === 'guide' ? mode : 'paper';
    activeMode = validMode;
    if (catalogView) catalogView.hidden = true;
    if (readerView) readerView.hidden = false;
    if (notFoundPanel) notFoundPanel.hidden = true;
    if (readerWorkspace) readerWorkspace.hidden = true;
    if (loadingPanel) loadingPanel.hidden = false;

    const pubMeta = await resolveArticleSlug(idOrSlug);
    if (!pubMeta) {
      activePaper = null;
      if (loadingPanel) loadingPanel.hidden = true;
      if (notFoundPanel) notFoundPanel.hidden = false;
      document.title = `${I18N[lang].not_found_title} | Leonardo Escobar`;
      return;
    }

    if (historyMethod === 'push' || historyMethod === 'replace') {
      updateUrl({ paper: pubMeta.id, mode: validMode }, historyMethod);
    }

    const article = await loadArticleData(pubMeta);
    if (!article) {
      if (loadingPanel) loadingPanel.hidden = true;
      if (notFoundPanel) {
        const desc = notFoundPanel.querySelector('p');
        if (desc) desc.textContent = I18N[lang].load_error;
        notFoundPanel.hidden = false;
      }
      return;
    }

    activePaper = article;
    renderActiveReader();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // -------------------------------------------------------------------------
  // In-Document Search & Safe <mark> Highlighting
  // -------------------------------------------------------------------------

  function getActiveSearchRoots() {
    if (activeMode === 'split') return [splitPaperCol, splitGuideCol].filter(Boolean);
    return [singlePane].filter(Boolean);
  }

  function clearDocSearch() {
    docMatches.forEach((mark) => {
      const parent = mark.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(mark.textContent || ''), mark);
      parent.normalize();
    });
    docMatches = [];
    currentMatchIdx = -1;
    if (docSearchCount) docSearchCount.textContent = '0 / 0';
    if (docSearchPrev) docSearchPrev.disabled = true;
    if (docSearchNext) docSearchNext.disabled = true;
    if (docSearchClear && docSearchInput) docSearchClear.hidden = !docSearchInput.value.trim();
  }

  function focusMatch(idx) {
    if (!docMatches.length) return;
    docMatches.forEach((m) => m.classList.remove('is-current'));
    currentMatchIdx = ((idx % docMatches.length) + docMatches.length) % docMatches.length;
    const target = docMatches[currentMatchIdx];
    target.classList.add('is-current');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    if (docSearchCount) docSearchCount.textContent = `${currentMatchIdx + 1} / ${docMatches.length}`;
  }

  function runDocSearch() {
    const raw = (docSearchInput?.value || '').trim();
    clearDocSearch();
    if (raw.length < 2) return;
    const needle = raw.toLowerCase();
    const roots = getActiveSearchRoots();
    const MAX_MARKS = 250;

    for (const rootEl of roots) {
      if (docMatches.length >= MAX_MARKS) break;
      const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const p = node.parentElement;
          if (!p || p.tagName === 'MARK' || p.tagName === 'SCRIPT' || p.tagName === 'STYLE') return NodeFilter.FILTER_REJECT;
          return node.nodeValue.toLowerCase().includes(needle) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      });
      const textNodes = [];
      let cur;
      while ((cur = walker.nextNode())) textNodes.push(cur);

      for (const tn of textNodes) {
        if (docMatches.length >= MAX_MARKS) break;
        const val = tn.nodeValue;
        const lower = val.toLowerCase();
        const frag = document.createDocumentFragment();
        let pos = 0;
        let found = lower.indexOf(needle, pos);
        while (found !== -1 && docMatches.length < MAX_MARKS) {
          if (found > pos) frag.appendChild(document.createTextNode(val.slice(pos, found)));
          const mark = document.createElement('mark');
          mark.className = 'doc-match';
          mark.textContent = val.slice(found, found + raw.length);
          frag.appendChild(mark);
          docMatches.push(mark);
          pos = found + raw.length;
          found = lower.indexOf(needle, pos);
        }
        if (pos < val.length) frag.appendChild(document.createTextNode(val.slice(pos)));
        tn.parentNode.replaceChild(frag, tn);
      }
    }

    if (docMatches.length) {
      if (docSearchPrev) docSearchPrev.disabled = false;
      if (docSearchNext) docSearchNext.disabled = false;
      focusMatch(0);
    } else if (docSearchCount) {
      docSearchCount.textContent = '0 / 0';
    }
    if (docSearchClear) docSearchClear.hidden = !raw;
  }

  // -------------------------------------------------------------------------
  // Language & Scroll Binding
  // -------------------------------------------------------------------------

  function applyLang(nextLang, syncUrl = false) {
    lang = nextLang === 'es' ? 'es' : 'en';
    const dict = I18N[lang];
    root.setAttribute('lang', lang);
    safeSet('portfolio_lang', lang);
    safeSet('i18nextLng', lang);

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      if (dict[k]) el.textContent = dict[k];
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const k = el.getAttribute('data-i18n-placeholder');
      if (dict[k]) el.setAttribute('placeholder', dict[k]);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
      const k = el.getAttribute('data-i18n-aria');
      if (dict[k]) el.setAttribute('aria-label', dict[k]);
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const k = el.getAttribute('data-i18n-title');
      if (dict[k]) el.setAttribute('title', dict[k]);
    });
    if (langCode) langCode.textContent = lang === 'en' ? 'ES' : 'EN';
    applyTheme(root.getAttribute('data-theme') || 'light');

    buildCategoryFilters();
    renderCatalogCards();

    if (activePaper) {
      renderActiveReader();
    } else {
      document.title = dict.page_title;
    }

    if (syncUrl) {
      if (activePaper) updateUrl({ paper: activePaper.slug, mode: activeMode }, 'replace');
      else updateUrl({ category: activeCategory !== 'all' ? activeCategory : null, q: (hubSearch?.value || '').trim() || null }, 'replace');
    }
  }

  function bindSplitScrollSync(pane, peer) {
    if (!pane) return;
    pane.addEventListener('scroll', () => {
      const max = pane.scrollHeight - pane.clientHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, pane.scrollTop / max)) : 0;
      if (readerProgress && activeMode === 'split' && pane === splitPaperCol) {
        readerProgress.style.transform = `scaleX(${ratio.toFixed(3)})`;
      }
      if (peer && syncScroll && activeMode === 'split' && !ignoringSync) {
        ignoringSync = true;
        const pMax = peer.scrollHeight - peer.clientHeight;
        if (pMax > 0) peer.scrollTop = ratio * pMax;
        requestAnimationFrame(() => { ignoringSync = false; });
      }
    }, { passive: true });
  }

  bindSplitScrollSync(splitPaperCol, splitGuideCol);
  bindSplitScrollSync(splitGuideCol, splitPaperCol);

  window.addEventListener('scroll', () => {
    if (backToTopBtn) backToTopBtn.hidden = window.scrollY <= window.innerHeight * 0.6;
    if (readerProgress && activePaper && activeMode !== 'split') {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      readerProgress.style.transform = `scaleX(${ratio.toFixed(3)})`;
    }
  }, { passive: true });

  // Events
  if (langBtn) langBtn.addEventListener('click', () => applyLang(lang === 'en' ? 'es' : 'en', true));
  if (themeBtn) themeBtn.addEventListener('click', () => applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

  if (hubCatFilters) {
    hubCatFilters.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat-filter]');
      if (!btn) return;
      activeCategory = btn.getAttribute('data-cat-filter') || 'all';
      buildCategoryFilters();
      renderCatalogCards();
      updateUrl({ category: activeCategory !== 'all' ? activeCategory : null, q: (hubSearch?.value || '').trim() || null }, 'replace');
    });
  }

  if (hubSearch) hubSearch.addEventListener('input', renderCatalogCards);
  if (hubSearchClear && hubSearch) {
    hubSearchClear.addEventListener('click', () => {
      hubSearch.value = '';
      renderCatalogCards();
      hubSearch.focus();
    });
  }

  hubViewBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeView = btn.getAttribute('data-hub-view') || 'list';
      if (hubPubList) hubPubList.classList.toggle('is-grid', activeView === 'grid');
      hubViewBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  if (hubPubList) {
    hubPubList.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-launch-paper]');
      if (!trigger) return;
      e.preventDefault();
      const id = trigger.getAttribute('data-launch-paper');
      const m = trigger.getAttribute('data-launch-mode') || 'paper';
      if (id) openInvestigation(id, m, 'push');
    });
  }

  if (readerBackBtn) readerBackBtn.addEventListener('click', () => showCatalogView(true));
  if (notFoundBackBtn) notFoundBackBtn.addEventListener('click', () => showCatalogView(true));

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-reader-mode') || 'paper';
      if (next === activeMode) return;
      activeMode = next;
      if (activePaper) {
        updateUrl({ paper: activePaper.slug, mode: activeMode }, 'push');
        renderActiveReader();
      }
    });
  });

  if (syncToggleBtn) {
    syncToggleBtn.addEventListener('click', () => {
      syncScroll = !syncScroll;
      syncToggleBtn.setAttribute('aria-pressed', String(syncScroll));
      syncToggleBtn.textContent = syncScroll ? I18N[lang].sync_on : I18N[lang].sync_off;
    });
  }

  if (fontDecBtn) fontDecBtn.addEventListener('click', () => applyFontScale(fontScale - 0.1));
  if (fontResetBtn) fontResetBtn.addEventListener('click', () => applyFontScale(1));
  if (fontIncBtn) fontIncBtn.addEventListener('click', () => applyFontScale(fontScale + 0.1));

  if (docSearchInput) {
    let searchTimer = null;
    docSearchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(runDocSearch, 120);
    });
    docSearchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && docMatches.length) {
        e.preventDefault();
        focusMatch(e.shiftKey ? currentMatchIdx - 1 : currentMatchIdx + 1);
      }
    });
  }
  if (docSearchPrev) docSearchPrev.addEventListener('click', () => focusMatch(currentMatchIdx - 1));
  if (docSearchNext) docSearchNext.addEventListener('click', () => focusMatch(currentMatchIdx + 1));
  if (docSearchClear && docSearchInput) {
    docSearchClear.addEventListener('click', () => {
      docSearchInput.value = '';
      clearDocSearch();
      docSearchInput.focus();
    });
  }

  if (bibtexBtn) {
    bibtexBtn.addEventListener('click', () => {
      if (!activePaper) return;
      copyText(activePaper.bibtex || '');
      showToast(I18N[lang].copied_bib);
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', () => {
      if (!activePaper) return;
      const u = new URL(window.location.href);
      u.search = '';
      u.searchParams.set('paper', activePaper.slug);
      u.searchParams.set('mode', activeMode);
      u.searchParams.set('lang', lang);
      const str = u.toString();
      history.replaceState?.({ paper: activePaper.slug, mode: activeMode }, '', u.pathname + u.search);
      copyText(str);
      showToast(I18N[lang].copied_link);
    });
  }

  if (printBtn) printBtn.addEventListener('click', () => window.print());

  if (backToTopBtn) {
    backToTopBtn.addEventListener('click', () => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  window.addEventListener('popstate', () => {
    const p = new URLSearchParams(window.location.search);
    const paperParam = p.get('paper');
    const modeParam = p.get('mode') || 'paper';
    if (paperParam) {
      openInvestigation(paperParam, modeParam, 'none');
    } else {
      activeCategory = p.get('category') || 'all';
      if (hubSearch) hubSearch.value = p.get('q') || '';
      buildCategoryFilters();
      renderCatalogCards();
      showCatalogView(false);
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === 'portfolio_lang' && (e.newValue === 'en' || e.newValue === 'es')) applyLang(e.newValue, false);
    if (e.key === 'portfolio_theme' && (e.newValue === 'light' || e.newValue === 'dark')) applyTheme(e.newValue);
  });

  // Boot
  const initTheme = root.getAttribute('data-theme') || safeGet('portfolio_theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(initTheme);
  applyFontScale(fontScale);

  const bootParams = new URLSearchParams(window.location.search);
  activeCategory = bootParams.get('category') || 'all';
  if (hubSearch && bootParams.get('q')) hubSearch.value = bootParams.get('q');

  fetch('../data/publications.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && Array.isArray(data.publications)) {
        manifest = data;
      }
    })
    .catch(() => {})
    .finally(() => {
      applyLang(lang, false);
      const paperParam = bootParams.get('paper');
      if (paperParam) {
        openInvestigation(paperParam, bootParams.get('mode') || 'paper', 'none');
      }
    });
})();
