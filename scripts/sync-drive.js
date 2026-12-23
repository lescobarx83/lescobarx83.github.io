#!/usr/bin/env node
/**
 * ============================================================================
 * GOOGLE DRIVE RESEARCH SYNC (scripts/sync-drive.js)
 * ============================================================================
 * Zero-secret dual-mode (gdrive CLI primary + public HTTP fallback) HTML-first
 * sync pipeline for Google Drive folder 1AFnB0awOPpeSgigx5uD_qPeJJF53mXXK.
 *
 * Outputs:
 *   - data/publications.json        (lightweight manifest <= 30 KB, newest-first)
 *   - data/articles.json            (full structured corpus, lazy-only)
 *   - data/research/<slug>.json     (per-investigation lazy payloads)
 *   - Optional --update-html        (progressive fallback markers in index.html & research/index.html)
 *
 * Usage:
 *   node scripts/sync-drive.js [--source=auto|cli|http] [--update-html]
 * ============================================================================
 */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const ROOT_FOLDER_ID = '1AFnB0awOPpeSgigx5uD_qPeJJF53mXXK';
const ROOT_REPO_URL = `https://drive.google.com/drive/folders/${ROOT_FOLDER_ID}?usp=sharing`;
const I18N_MAP_PATH = path.join(ROOT_DIR, 'data', 'research-i18n.json');
const PUBLICATIONS_OUT = path.join(ROOT_DIR, 'data', 'publications.json');
const ARTICLES_OUT = path.join(ROOT_DIR, 'data', 'articles.json');
const PER_PAPER_DIR = path.join(ROOT_DIR, 'data', 'research');
const MIN_WORD_COUNT = 100;

const ARGS = process.argv.slice(2);
const SOURCE_ARG = (ARGS.find((a) => a.startsWith('--source=')) || '--source=auto').split('=')[1];
const UPDATE_HTML = ARGS.includes('--update-html');

// ---------------------------------------------------------------------------
// HTML Entity Decoding & Text Helpers
// ---------------------------------------------------------------------------

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’',
  mdash: '—', ndash: '–', hellip: '…', middot: '·', bull: '•',
  copy: '©', reg: '®', trade: '™', sect: '§', para: '¶', deg: '°',
  plusmn: '±', times: '×', divide: '÷', micro: 'µ', sup1: '¹', sup2: '²', sup3: '³',
  frac12: '½', frac14: '¼', frac34: '¾',
  larr: '←', uarr: '↑', rarr: '→', darr: '↓', harr: '↔',
  lArr: '⇐', rArr: '⇒', hArr: '⇔',
  forall: '∀', part: '∂', exist: '∃', empty: '∅', nabla: '∇',
  isin: '∈', notin: '∉', prod: '∏', sum: '∑', minus: '−', radic: '√',
  prop: '∝', infin: '∞', and: '∧', or: '∨', cap: '∩', cup: '∪', int: '∫',
  sim: '∼', cong: '≅', asymp: '≈', ne: '≠', equiv: '≡', le: '≤', ge: '≥',
  sub: '⊂', sup: '⊃', subE: '⊆', supE: '⊇', oplus: '⊕', otimes: '⊗',
  perp: '⊥', sdot: '⋅', lceil: '⌈', rceil: '⌉', lfloor: '⌊', rfloor: '⌋',
  lang: '⟨', rang: '⟩', primes: '′', Prime: '″',
  Alpha: 'Α', Beta: 'Β', Gamma: 'Γ', Delta: 'Δ', Epsilon: 'Ε', Zeta: 'Ζ',
  Eta: 'Η', Theta: 'Θ', Iota: 'Ι', Kappa: 'Κ', Lambda: 'Λ', Mu: 'Μ',
  Nu: 'Ν', Xi: 'Ξ', Omicron: 'Ο', Pi: 'Π', Rho: 'Ρ', Sigma: 'Σ',
  Tau: 'Τ', Upsilon: 'Υ', Phi: 'Φ', Chi: 'Χ', Psi: 'Ψ', Omega: 'Ω',
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', zeta: 'ζ',
  eta: 'η', theta: 'θ', thetasym: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ',
  nu: 'ν', xi: 'ξ', omicron: 'ο', pi: 'π', rho: 'ρ', sigmaf: 'ς', sigma: 'σ',
  tau: 'τ', upsilon: 'υ', phi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú',
  ntilde: 'ñ', Ntilde: 'Ñ', uuml: 'ü', Uuml: 'Ü', iquest: '¿', iexcl: '¡',
  agrave: 'à', egrave: 'è', igrave: 'ì', ograve: 'ò', ugrave: 'ù',
  acirc: 'â', ecirc: 'ê', icirc: 'î', ocirc: 'ô', ucirc: 'û',
  ccedil: 'ç', Ccedil: 'Ç', szlig: 'ß', oslash: 'ø', aring: 'å',
  ensp: ' ', emsp: ' ', thinsp: ' ', zwj: '', zwnj: ''
};

function decodeEntities(str) {
  if (!str) return '';
  return str.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);/g, (m, ent) => {
    if (ent[0] === '#') {
      const code = ent[1] === 'x' || ent[1] === 'X'
        ? parseInt(ent.slice(2), 16)
        : parseInt(ent.slice(1), 10);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        return String.fromCodePoint(code);
      }
      return m;
    }
    return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, ent) ? NAMED_ENTITIES[ent] : m;
  });
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<[^>]+>/g, ' '))
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function countWords(text) {
  const clean = String(text || '').trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'section';
}

function cleanDisplayTitle(title) {
  return decodeEntities(String(title || ''))
    .replace(/\s*\(\d{4}-\d{2}-\d{2}\)\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function unwrapGoogleUrl(rawHref) {
  if (!rawHref) return null;
  const decoded = decodeEntities(rawHref).trim();
  if (!decoded) return null;
  try {
    const parsed = new URL(decoded);
    if (
      (parsed.hostname === 'www.google.com' || parsed.hostname === 'google.com') &&
      parsed.pathname === '/url'
    ) {
      const target = parsed.searchParams.get('q') || parsed.searchParams.get('url');
      if (target) {
        const inner = new URL(target);
        if (inner.protocol === 'http:' || inner.protocol === 'https:') {
          return inner.href;
        }
        return null;
      }
    }
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

// ---------------------------------------------------------------------------
// LaTeX-to-Semantic-HTML Math Formatter (with strict currency disambiguation)
// ---------------------------------------------------------------------------

const LATEX_SYMBOLS = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε',
  zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ',
  lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', varpi: 'ϖ',
  rho: 'ρ', varrho: 'ϱ', sigma: 'σ', varsigma: 'ς', tau: 'τ', upsilon: 'υ',
  phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π',
  Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
  approx: '≈', sim: '∼', simeq: '≃', equiv: '≡', cong: '≅',
  times: '×', cdot: '·', div: '÷', pm: '±', mp: '∓', otimes: '⊗', oplus: '⊕',
  le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', ll: '≪', gg: '≫',
  in: '∈', notin: '∉', subset: '⊂', subseteq: '⊆', supset: '⊃', supseteq: '⊇',
  forall: '∀', exists: '∃', nabla: '∇', partial: '∂', infty: '∞',
  sum: '∑', prod: '∏', int: '∫', iint: '∬', oint: '∮',
  to: '→', rightarrow: '→', leftarrow: '←', Rightarrow: '⇒', Leftarrow: '⇐',
  leftrightarrow: '↔', Leftrightarrow: '⇔', mapsto: '↦',
  propto: '∝', perp: '⊥', parallel: '∥', angle: '∠',
  ell: 'ℓ', hbar: 'ℏ', Re: 'Re', Im: 'Im',
  tan: 'tan', sin: 'sin', cos: 'cos', cot: 'cot', sec: 'sec', csc: 'csc',
  log: 'log', ln: 'ln', exp: 'exp', max: 'max', min: 'min', arg: 'arg',
  sup: 'sup', inf: 'inf', lim: 'lim', det: 'det', dim: 'dim', Tr: 'Tr',
  deg: '°', prime: '′', ldots: '…', cdots: '⋯', dots: '…',
  left: '', right: '', big: '', Big: '', bigg: '', Bigg: '',
  quad: ' ', qquad: '  ', ',': ' ', ';': ' ', '!': '',
  langle: '⟨', rangle: '⟩', lVert: '‖', rVert: '‖', mid: '|',
  circ: '∘', bullet: '•', star: '⋆', dagger: '†',
  mathbb: '', mathcal: '', mathsf: '', mathtt: '', mathit: '', mathrm: '',
  mathbf: '', boldsymbol: '', bm: '', text: '', operatorname: ''
};

const BOLD_LATIN = {
  A: '𝐀', B: '𝐁', C: '𝐂', D: '𝐃', E: '𝐄', F: '𝐅', G: '𝐆', H: '𝐇', I: '𝐈', J: '𝐉',
  K: '𝐊', L: '𝐋', M: '𝐌', N: '𝐍', O: '𝐎', P: '𝐏', Q: '𝐐', R: '𝐑', S: '𝐒', T: '𝐓',
  U: '𝐔', V: '𝐕', W: '𝐖', X: '𝐗', Y: '𝐘', Z: '𝐙',
  a: '𝐚', b: '𝐛', c: '𝐜', d: '𝐝', e: '𝐞', f: '𝐟', g: '𝐠', h: '𝐡', i: '𝐢', j: '𝐣',
  k: '𝐤', l: '𝐥', m: '𝐦', n: '𝐧', o: '𝐨', p: '𝐩', q: '𝐪', r: '𝐫', s: '𝐬', t: '𝐭',
  u: '𝐮', v: '𝐯', w: '𝐰', x: '𝐱', y: '𝐲', z: '𝐳'
};

const CALLIGRAPHIC = {
  A: '𝒜', B: 'ℬ', C: '𝒞', D: '𝒟', E: 'ℰ', F: 'ℱ', G: '𝒢', H: 'ℋ', I: 'ℐ', J: '𝒥',
  K: '𝒦', L: 'ℒ', M: 'ℳ', N: '𝒩', O: '𝒪', P: '𝒫', Q: '𝒬', R: 'ℛ', S: '𝒮', T: '𝒯',
  U: '𝒰', V: '𝒱', W: '𝒲', X: '𝒳', Y: '𝒴', Z: '𝒵'
};

function readBracedGroup(str, start) {
  if (str[start] !== '{') return null;
  let depth = 0;
  for (let i = start; i < str.length; i++) {
    if (str[i] === '{' && str[i - 1] !== '\\') depth++;
    else if (str[i] === '}' && str[i - 1] !== '\\') {
      depth--;
      if (depth === 0) return { content: str.slice(start + 1, i), end: i + 1 };
    }
  }
  return null;
}

function repairMangledLatex(expr) {
  // Repair Google Docs MD import dropping underscores inside LaTeX (e.g. \mathbf{U}{l-1}, \mathbf{d}l, P{\text{noise}})
  return expr
    .replace(/\\(mathbf|boldsymbol|mathrm|mathcal|tilde|hat|bar|vec|underline)\{([^{}]+)\}\{/g, '\\$1{$2}_{')
    .replace(/\\mathbf\{([A-Za-z])\}([a-z])(?=[,)\s\]]|$)/g, '\\mathbf{$1}_{$2}')
    .replace(/\\tilde\{\\sigma\}([ij])(?=[|\s,^])/g, '\\tilde{\\sigma}_{$1}')
    .replace(/\b([A-Za-z])\{\\text\{([^{}]+)\}\}/g, '$1_{\\text{$2}}')
    .replace(/\b([A-Za-z])\{\\mathrm\{([^{}]+)\}\}/g, '$1_{\\mathrm{$2}}')
    .replace(/\\(phi|psi|theta|sigma|lambda|omega|delta|alpha|beta|gamma)\{([^{}]+)\}/g, '\\$1_{$2}');
}

function latexToHtml(raw) {
  let s = repairMangledLatex(raw.trim());

  // Handle \begin{cases} ... \end{cases}
  s = s.replace(/\\begin\{cases\}([\s\S]*?)\\end\{cases\}/g, (_, body) => {
    const branches = body
      .split(/\\\\|\\(?=\s+[A-Za-z\\])/)
      .map((part) => part.replace(/\s*&\s*/g, ', ').trim())
      .filter(Boolean);
    return `{ ${branches.join(' ; ')} }`;
  });

  // Handle \frac{a}{b}
  const replaceFrac = (input) => {
    let out = '';
    let i = 0;
    while (i < input.length) {
      if (input.startsWith('\\frac', i) && !/[a-zA-Z]/.test(input[i + 5] || '')) {
        let j = i + 5;
        while (input[j] === ' ') j++;
        const num = readBracedGroup(input, j);
        if (num) {
          let k = num.end;
          while (input[k] === ' ') k++;
          const den = readBracedGroup(input, k);
          if (den) {
            out += `(${replaceFrac(num.content)})/(${replaceFrac(den.content)})`;
            i = den.end;
            continue;
          }
        }
      }
      out += input[i++];
    }
    return out;
  };
  s = replaceFrac(s);

  // Convert \sqrt{...}
  const replaceSqrt = (input) => {
    let out = '';
    let i = 0;
    while (i < input.length) {
      if (input.startsWith('\\sqrt', i) && !/[a-zA-Z]/.test(input[i + 5] || '')) {
        let j = i + 5;
        while (input[j] === ' ') j++;
        const grp = readBracedGroup(input, j);
        if (grp) {
          out += `√(${replaceSqrt(grp.content)})`;
          i = grp.end;
          continue;
        }
      }
      out += input[i++];
    }
    return out;
  };
  s = replaceSqrt(s);

  // Parse recursive token stream into safe semantic HTML
  function convert(input) {
    let out = '';
    let i = 0;
    while (i < input.length) {
      const ch = input[i];
      if (ch === '\\') {
        const rest = input.slice(i + 1);
        const cmdMatch = rest.match(/^([a-zA-Z]+|[^a-zA-Z])/);
        if (!cmdMatch) { i++; continue; }
        const cmd = cmdMatch[1];
        i += 1 + cmd.length;

        if (cmd === 'text' || cmd === 'mathrm' || cmd === 'operatorname' || cmd === 'mathsf' || cmd === 'mathtt') {
          while (input[i] === ' ') i++;
          const g = readBracedGroup(input, i);
          if (g) {
            out += escapeHtml(g.content.replace(/\\_/g, '_').replace(/\\%/g, '%'));
            i = g.end;
            continue;
          }
        }
        if (cmd === 'underline') {
          while (input[i] === ' ') i++;
          const g = readBracedGroup(input, i);
          if (g) {
            out += `<span class="math-under">${convert(g.content)}</span>`;
            i = g.end;
            continue;
          }
        }
        if (cmd === 'mathbf' || cmd === 'boldsymbol' || cmd === 'bm') {
          while (input[i] === ' ') i++;
          const g = readBracedGroup(input, i);
          if (g) {
            const inner = g.content.trim();
            if (inner.length === 1 && BOLD_LATIN[inner]) {
              out += BOLD_LATIN[inner];
            } else {
              out += `<strong>${convert(inner)}</strong>`;
            }
            i = g.end;
            continue;
          }
        }
        if (cmd === 'mathcal') {
          while (input[i] === ' ') i++;
          const g = readBracedGroup(input, i);
          if (g) {
            const mapped = [...g.content].map((c) => CALLIGRAPHIC[c] || c).join('');
            out += escapeHtml(mapped);
            i = g.end;
            continue;
          }
        }
        if (cmd === 'mathbb') {
          const BB = { R: 'ℝ', C: 'ℂ', N: 'ℕ', Z: 'ℤ', Q: 'ℚ', E: '𝔼', P: 'ℙ' };
          while (input[i] === ' ') i++;
          const g = readBracedGroup(input, i);
          if (g) {
            out += [...g.content].map((c) => BB[c] || c).join('');
            i = g.end;
            continue;
          }
        }
        if (cmd === 'tilde') {
          while (input[i] === ' ') i++;
          const g = readBracedGroup(input, i);
          if (g) { out += `${convert(g.content)}\u0303`; i = g.end; continue; }
        }
        if (cmd === 'hat') {
          while (input[i] === ' ') i++;
          const g = readBracedGroup(input, i);
          if (g) { out += `${convert(g.content)}\u0302`; i = g.end; continue; }
        }
        if (cmd === 'bar' || cmd === 'overline') {
          while (input[i] === ' ') i++;
          const g = readBracedGroup(input, i);
          if (g) { out += `${convert(g.content)}\u0304`; i = g.end; continue; }
        }
        if (cmd === 'vec') {
          while (input[i] === ' ') i++;
          const g = readBracedGroup(input, i);
          if (g) { out += `${convert(g.content)}\u20d7`; i = g.end; continue; }
        }
        if (cmd === '_' || cmd === '%' || cmd === '{' || cmd === '}' || cmd === '$') {
          out += escapeHtml(cmd);
          continue;
        }
        if (cmd === '\\') { out += ' ; '; continue; }
        if (cmd === ' ') { out += ' '; continue; }
        if (Object.prototype.hasOwnProperty.call(LATEX_SYMBOLS, cmd)) {
          out += escapeHtml(LATEX_SYMBOLS[cmd]);
        } else {
          out += escapeHtml(cmd);
        }
        continue;
      }

      if (ch === '^' || ch === '_') {
        const tag = ch === '^' ? 'sup' : 'sub';
        i++;
        if (input[i] === '{') {
          const g = readBracedGroup(input, i);
          if (g) {
            out += `<${tag}>${convert(g.content)}</${tag}>`;
            i = g.end;
            continue;
          }
        } else if (input[i] === '\\') {
          const rest = input.slice(i + 1);
          const cm = rest.match(/^([a-zA-Z]+)/);
          if (cm) {
            out += `<${tag}>${convert('\\' + cm[1])}</${tag}>`;
            i += 1 + cm[1].length;
            continue;
          }
        } else if (input[i]) {
          out += `<${tag}>${escapeHtml(input[i])}</${tag}>`;
          i++;
          continue;
        }
        continue;
      }

      if (ch === '{' || ch === '}') {
        i++;
        continue;
      }

      if (ch === '~') {
        out += ' ';
        i++;
        continue;
      }

      out += escapeHtml(ch);
      i++;
    }
    return out;
  }

  return convert(s).replace(/\s+/g, ' ').trim();
}

function isLikelyLatexMath(inner) {
  const hasBackslash = inner && inner.includes('\\');
  const maxLen = hasBackslash ? 600 : 260;
  if (!inner || inner.length > maxLen) return false;
  if (/^\s|\s$/.test(inner)) return false;
  // Strictly reject currency expressions like "43,665 (1.174 %, de " or "3,719,929" when no LaTeX command is present
  if (!hasBackslash && /^\d{1,3}(?:,\d{3})*(?:\.\d+)?(?:\s|$|\))/.test(inner)) return false;
  if (!hasBackslash && /\b(?:USD|EUR|CRC|de|del|en|por|con|para|que|mil|millones)\b/i.test(inner)) return false;
  // Require LaTeX commands, script markers, braces, or a single math variable like "k"
  if (/\\[a-zA-Z]+|[_^{}]/.test(inner)) return true;
  if (/^[a-zA-Zα-ωΑ-Ω](?:['′])?$/.test(inner)) return true;
  if (/^[a-zA-Z0-9\s+\-*/=<>()≤≥≈×·±.,]+$/.test(inner) && /[=<>≤≥≈×·±]/.test(inner)) return true;
  return false;
}

function convertInlineLatexInHtml(html) {
  // Handle display $$...$$ first
  let out = html.replace(/\$\$([^$]+)\$\$/g, (full, inner) => {
    const plain = inner
      .replace(/<(?:em|i)>([^<]+)<\/(?:em|i)>/g, '_$1')
      .replace(/<[^>]+>/g, '');
    const decoded = decodeEntities(plain);
    if (!isLikelyLatexMath(decoded)) return full;
    return `<div class="equation-block">${latexToHtml(decoded)}</div>`;
  });

  // Handle inline $...$ including Google Docs split inline tags (<em>, <i>, <strong>, <code>, <span>, <sub>, <sup>, <br>)
  // while strictly refusing to cross block-level tags
  out = out.replace(/\$([^$]{1,600})\$/g, (full, rawInner) => {
    if (/<\/?(?:p|div|table|thead|tbody|tr|td|th|ul|ol|li|h[1-6]|section|article|blockquote|var)\b/i.test(rawInner)) {
      return full;
    }
    const plain = rawInner
      .replace(/<(?:em|i)>([^<]+)<\/(?:em|i)>/g, '_$1')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]+>/g, '');
    const decoded = decodeEntities(plain);
    if (!isLikelyLatexMath(decoded)) return full;
    const isDisplay = /\\begin\{cases\}|\\\\/.test(decoded) || decoded.length > 140;
    const rendered = latexToHtml(decoded);
    return isDisplay
      ? `<div class="equation-block">${rendered}</div>`
      : `<var class="math-inline">${rendered}</var>`;
  });

  return out;
}

// ---------------------------------------------------------------------------
// Minimal Deterministic HTML Parser (supports CLI inline style + HTTP .cN sheet)
// ---------------------------------------------------------------------------

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

function parseStyleDeclarations(cssText) {
  const res = {};
  if (!cssText) return res;
  const parts = cssText.split(';');
  for (const part of parts) {
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    const val = decodeEntities(part.slice(colon + 1).trim()).toLowerCase();
    if (!prop || !val) continue;
    if (prop === 'font-weight' && (val === '700' || val === '600' || val === 'bold' || val === 'bolder')) res.bold = true;
    if (prop === 'font-style' && val === 'italic') res.italic = true;
    if (prop === 'font-family' && /mono|courier|consolas|menlo|roboto mono/.test(val)) res.mono = true;
    if (prop === 'vertical-align' && val === 'super') res.sup = true;
    if (prop === 'vertical-align' && val === 'sub') res.sub = true;
    if (prop === 'background-color' && val !== 'transparent' && val !== '#ffffff' && val !== 'white' && val !== 'rgb(255, 255, 255)') {
      if (/#fafafa|#f7f9fc|#f5f5f5|#f0f4f8|#f4f5f4|rgb\(250,\s*250,\s*250\)|rgb\(247,\s*249,\s*252\)/.test(val)) {
        res.shaded = true;
      }
    }
    if (prop === 'font-size') {
      const m = val.match(/^([\d.]+)pt$/);
      if (m) res.fontSizePt = parseFloat(m[1]);
    }
  }
  return res;
}

function buildClassStyleMap(rawHtml) {
  const map = new Map();
  const styleBlocks = rawHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || [];
  for (const block of styleBlocks) {
    const inner = block.replace(/^<style[^>]*>|<\/style>$/gi, '');
    const ruleRe = /([^{}]+)\{([^{}]+)\}/g;
    let m;
    while ((m = ruleRe.exec(inner)) !== null) {
      const selectorText = m[1].trim();
      const decl = parseStyleDeclarations(m[2]);
      if (Object.keys(decl).length === 0) continue;
      for (const sel of selectorText.split(',')) {
        const cm = sel.trim().match(/^\.([a-zA-Z0-9_-]+)$/);
        if (cm) {
          const prev = map.get(cm[1]) || {};
          map.set(cm[1], { ...prev, ...decl });
        }
      }
    }
  }
  return map;
}

function parseAttrs(attrStr) {
  const attrs = {};
  const re = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(attrStr)) !== null) {
    attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return attrs;
}

function parseHtmlTree(bodyHtml) {
  const root = { tag: 'root', attrs: {}, children: [] };
  const stack = [root];
  const tokenRe = /<!--[\s\S]*?-->|<\/([a-zA-Z][a-zA-Z0-9]*)\s*>|<([a-zA-Z][a-zA-Z0-9]*)([\s\S]*?)\/?>|([^<]+)/g;
  let m;
  while ((m = tokenRe.exec(bodyHtml)) !== null) {
    if (m[0].startsWith('<!--')) continue;
    if (m[1]) {
      const closeTag = m[1].toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === closeTag) {
          stack.length = i;
          break;
        }
      }
    } else if (m[2]) {
      const tag = m[2].toLowerCase();
      const selfClose = m[0].endsWith('/>') || VOID_TAGS.has(tag);
      const node = { tag, attrs: parseAttrs(m[3] || ''), children: [] };
      stack[stack.length - 1].children.push(node);
      if (!selfClose) stack.push(node);
    } else if (m[4]) {
      const text = decodeEntities(m[4]);
      if (text) {
        stack[stack.length - 1].children.push({ tag: '#text', text });
      }
    }
  }
  return root;
}

function getEffectiveStyle(node, classMap) {
  let eff = {};
  if (node.attrs?.class) {
    for (const cls of node.attrs.class.split(/\s+/)) {
      if (classMap.has(cls)) eff = { ...eff, ...classMap.get(cls) };
    }
  }
  if (node.attrs?.style) {
    eff = { ...eff, ...parseStyleDeclarations(node.attrs.style) };
  }
  return eff;
}

function cleanStrayMarkdownAndArtifacts(html) {
  // Convert stray literal **bold** inside text fragments without crossing tags
  let out = html.replace(/\*\*([^<*][^<]{0,200}?)\*\*/g, '<strong>$1</strong>');
  // Strip standalone markdown divider lines like |---| or |---|---|---|
  out = out.replace(/<br>\s*\|(?:-+\|)+\s*(?=<br>|$)/g, '');
  out = out.replace(/^\s*\|(?:-+\|)+\s*$/g, '');
  return out;
}

function renderInlineNode(node, classMap) {
  if (node.tag === '#text') {
    const t = node.text.replace(/\u00a0/g, ' ');
    return escapeHtml(t);
  }
  if (node.tag === 'br') return '<br>';
  if (node.tag === 'hr') return '';

  const style = getEffectiveStyle(node, classMap);
  const inner = (node.children || []).map((c) => renderInlineNode(c, classMap)).join('');
  if (!inner) return '';

  if (node.tag === 'a') {
    const cleanHref = unwrapGoogleUrl(node.attrs.href);
    if (cleanHref) {
      return `<a href="${escapeHtml(cleanHref)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
    }
    return inner;
  }

  let wrapped = inner;
  if (node.tag === 'strong' || node.tag === 'b' || style.bold) {
    if (!/^<strong>[\s\S]*<\/strong>$/.test(wrapped)) wrapped = `<strong>${wrapped}</strong>`;
  }
  if (node.tag === 'em' || node.tag === 'i' || style.italic) {
    if (!/^<em>[\s\S]*<\/em>$/.test(wrapped)) wrapped = `<em>${wrapped}</em>`;
  }
  if (node.tag === 'code' || style.mono) {
    if (!/^<code>[\s\S]*<\/code>$/.test(wrapped)) wrapped = `<code>${wrapped}</code>`;
  }
  if (node.tag === 'sup' || style.sup) wrapped = `<sup>${wrapped}</sup>`;
  if (node.tag === 'sub' || style.sub) wrapped = `<sub>${wrapped}</sub>`;
  return wrapped;
}

function getNodeText(node) {
  if (node.tag === '#text') return node.text.replace(/\u00a0/g, ' ');
  if (node.tag === 'br') return ' ';
  return (node.children || []).map(getNodeText).join('');
}

function isShadedBlock(node, classMap) {
  const self = getEffectiveStyle(node, classMap);
  if (self.shaded) return true;
  if (node.tag === 'p' && node.children?.length) {
    const nonEmpty = node.children.filter((c) => c.tag !== '#text' || c.text.trim());
    if (nonEmpty.length > 0 && nonEmpty.every((c) => c.tag === 'span' && getEffectiveStyle(c, classMap).shaded)) {
      return true;
    }
  }
  return false;
}

function renderTable(node, classMap) {
  const rows = [];
  const collectRows = (n) => {
    for (const c of n.children || []) {
      if (c.tag === 'tr') rows.push(c);
      else if (c.tag === 'thead' || c.tag === 'tbody' || c.tag === 'tfoot') collectRows(c);
    }
  };
  collectRows(node);
  if (rows.length === 0) return '';

  const renderCells = (tr, cellTag) => {
    const cells = (tr.children || []).filter((c) => c.tag === 'td' || c.tag === 'th');
    return cells.map((cell) => {
      const parts = [];
      for (const child of cell.children || []) {
        if (child.tag === 'p' || child.tag === 'div') {
          const h = (child.children || []).map((cc) => renderInlineNode(cc, classMap)).join('').trim();
          if (h) parts.push(cleanStrayMarkdownAndArtifacts(h));
        } else {
          const h = renderInlineNode(child, classMap).trim();
          if (h) parts.push(cleanStrayMarkdownAndArtifacts(h));
        }
      }
      const content = convertInlineLatexInHtml(parts.join(' ').replace(/\s+/g, ' ').trim());
      return `<${cellTag}>${content}</${cellTag}>`;
    }).join('');
  };

  const headHtml = `<thead><tr>${renderCells(rows[0], 'th')}</tr></thead>`;
  const bodyRows = rows.slice(1)
    .map((r) => `<tr>${renderCells(r, 'td')}</tr>`)
    .filter((r) => r !== '<tr></tr>');
  const bodyHtml = bodyRows.length ? `<tbody>${bodyRows.join('')}</tbody>` : '';
  return `<div class="table-scroll" tabindex="0"><table>${headHtml}${bodyHtml}</table></div>`;
}

function renderList(node, classMap) {
  const listTag = node.tag === 'ol' ? 'ol' : 'ul';
  const items = [];
  for (const c of node.children || []) {
    if (c.tag !== 'li') continue;
    let inner = (c.children || []).map((cc) => {
      if (cc.tag === 'ul' || cc.tag === 'ol') return renderList(cc, classMap);
      if (cc.tag === 'p') return (cc.children || []).map((p) => renderInlineNode(p, classMap)).join('');
      return renderInlineNode(cc, classMap);
    }).join('').trim();
    inner = convertInlineLatexInHtml(cleanStrayMarkdownAndArtifacts(inner));
    if (stripTags(inner)) items.push(`<li>${inner}</li>`);
  }
  return items.length ? `<${listTag}>${items.join('')}</${listTag}>` : '';
}

function renderBlock(node, classMap, headingShift = 0) {
  if (!node || node.tag === '#text' || node.tag === 'hr') return '';

  if (/^h[1-6]$/.test(node.tag)) {
    const rawLevel = parseInt(node.tag[1], 10);
    const level = Math.min(4, Math.max(3, rawLevel + headingShift));
    let inner = (node.children || []).map((c) => renderInlineNode(c, classMap)).join('').trim();
    inner = convertInlineLatexInHtml(cleanStrayMarkdownAndArtifacts(inner));
    if (!stripTags(inner)) return '';
    return `<h${level}>${inner}</h${level}>`;
  }

  if (node.tag === 'table') return renderTable(node, classMap);
  if (node.tag === 'ul' || node.tag === 'ol') return renderList(node, classMap);

  if (node.tag === 'p' || node.tag === 'div') {
    const plain = getNodeText(node).replace(/\s+/g, ' ').trim();
    if (!plain) return '';
    if (/^\|(?:-+\|)+$/.test(plain) || /^_{5,}$/.test(plain)) return '';

    let inner = (node.children || []).map((c) => renderInlineNode(c, classMap)).join('').trim();
    inner = cleanStrayMarkdownAndArtifacts(inner);
    inner = inner.replace(/(?:<br>\s*){2,}/g, '</p><p>');
    inner = convertInlineLatexInHtml(inner);
    if (!stripTags(inner)) return '';

    if (isShadedBlock(node, classMap)) {
      return `<div class="equation-block">${inner.replace(/<\/?strong>/g, '')}</div>`;
    }
    return `<p>${inner}</p>`;
  }

  return '';
}

function extractBodyBlocks(rawHtml) {
  const classMap = buildClassStyleMap(rawHtml);
  const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const bodyInner = bodyMatch ? bodyMatch[1] : rawHtml;
  const tree = parseHtmlTree(bodyInner);
  const blocks = [];
  for (const child of tree.children) {
    if (child.tag === '#text' || child.tag === 'style' || child.tag === 'script') continue;
    blocks.push(child);
  }
  return { blocks, classMap };
}

function detectTopSectionHeadingTag(blocks) {
  const counts = { h1: 0, h2: 0 };
  for (const b of blocks) {
    if (b.tag === 'h1') counts.h1++;
    if (b.tag === 'h2') counts.h2++;
  }
  // P1 template uses h1 for main numbered sections (>= 4); P2/P3 use h1 for title and h2 for sections
  if (counts.h1 >= 4) return 'h1';
  return 'h2';
}

function parseGoogleDocHtml(rawHtml, { isGuide = false, fallbackTitle = '' } = {}) {
  const { blocks, classMap } = extractBodyBlocks(rawHtml);
  const sectionTag = detectTopSectionHeadingTag(blocks);
  const topLevel = parseInt(sectionTag[1], 10);

  let docTitle = cleanDisplayTitle(fallbackTitle);
  let acmCcs = '';
  let authorNote = '';
  let abstractEs = '';
  let abstractEn = '';
  let keywordsEs = [];
  let keywordsEn = [];
  let tablesCount = 0;

  for (const b of blocks) {
    if (b.tag === 'table') tablesCount++;
  }

  // Locate document title if present in p.title or first h1 (in P2/P3)
  for (let i = 0; i < Math.min(blocks.length, 5); i++) {
    const b = blocks[i];
    const t = getNodeText(b).replace(/\s+/g, ' ').trim();
    if (!t) continue;
    if ((b.tag === 'p' && /\btitle\b/i.test(b.attrs?.class || '')) || (sectionTag === 'h2' && b.tag === 'h1')) {
      docTitle = cleanDisplayTitle(t);
      break;
    }
  }

  // Helper to check if a block starts a metadata/preamble section
  const sectionsRaw = [];
  let current = null;
  let preambleMode = true;
  let preambleBucket = null; // 'resumen' | 'abstract' | 'refs'

  for (const b of blocks) {
    if (b.tag === 'hr') continue;
    const isTopHeading = b.tag === sectionTag;
    const text = getNodeText(b).replace(/\s+/g, ' ').trim();
    if (!text && b.tag !== 'table' && b.tag !== 'ul' && b.tag !== 'ol') continue;

    if (b.tag === 'p' && /^\|(?:-+\|)+$/.test(text)) continue;
    if (b.tag === 'p' && /^_{5,}$/.test(text)) continue;

    // Extract ACM CCS and authorship note anywhere in preamble
    if (preambleMode && /^Clasificaci[oó]n ACM\s*\(?CCS\)?\s*:/i.test(text)) {
      acmCcs = text.replace(/^Clasificaci[oó]n ACM\s*\(?CCS\)?\s*:\s*/i, '').trim();
      continue;
    }
    if (preambleMode && /^Nota de autor[ií]a/i.test(text)) {
      authorNote = text;
      continue;
    }
    if (preambleMode && /^Palabras clave\s*:/i.test(text)) {
      keywordsEs = text
        .replace(/^Palabras clave\s*:\s*/i, '')
        .replace(/\.$/, '')
        .split(/[,;]/)
        .map((k) => k.trim())
        .filter(Boolean);
      preambleBucket = null;
      continue;
    }
    if (preambleMode && /^Keywords\s*:/i.test(text)) {
      keywordsEn = text
        .replace(/^Keywords\s*:\s*/i, '')
        .replace(/\.$/, '')
        .split(/[,;]/)
        .map((k) => k.trim())
        .filter(Boolean);
      preambleBucket = null;
      continue;
    }

    // Detect Resumen / Abstract labels (heading or bold paragraph)
    if (preambleMode && /^(?:Resumen|Resumen Ejecutivo)$/i.test(text)) {
      preambleBucket = 'resumen';
      continue;
    }
    if (preambleMode && /^Abstract$/i.test(text)) {
      preambleBucket = 'abstract';
      continue;
    }

    // Detect start of main numbered section (exits preamble)
    if (isTopHeading) {
      if (/^(?:Resumen|Abstract)$/i.test(text)) {
        preambleBucket = /abstract/i.test(text) ? 'abstract' : 'resumen';
        continue;
      }
      preambleMode = false;
      preambleBucket = null;
      current = { heading: cleanDisplayTitle(text), nodes: [] };
      sectionsRaw.push(current);
      continue;
    }

    if (preambleMode && preambleBucket === 'resumen' && b.tag === 'p') {
      abstractEs = abstractEs ? `${abstractEs} ${text}` : text;
      continue;
    }
    if (preambleMode && preambleBucket === 'abstract' && b.tag === 'p') {
      abstractEn = abstractEn ? `${abstractEn} ${text}` : text;
      continue;
    }

    // Also allow bold section heading fallback for guides/papers starting with "1. " when no H1/H2 appeared yet
    if (preambleMode && /^(?:1\.\s+|Secci[oó]n\s+1\s*:)/i.test(text) && /^h[1-3]$/.test(b.tag)) {
      preambleMode = false;
      preambleBucket = null;
      current = { heading: cleanDisplayTitle(text), nodes: [] };
      sectionsRaw.push(current);
      continue;
    }

    if (current) {
      current.nodes.push(b);
    }
  }

  // Fallback for Guide abstract if not labeled Resumen
  if (isGuide && !abstractEs && sectionsRaw.length > 0) {
    const firstP = sectionsRaw[0].nodes.find((n) => n.tag === 'p' && getNodeText(n).trim().length > 40);
    if (firstP) abstractEs = getNodeText(firstP).replace(/\s+/g, ' ').trim();
  }

  // Separate References section from body sections
  const sections = [];
  const references = [];
  let glossaryCount = 0;
  let hypothesesSectionRaw = null;
  let totalPlainWords = countWords(abstractEs);

  const headingShift = topLevel === 1 ? 1 : 0; // So h2 -> h3, h3 -> h4

  for (let i = 0; i < sectionsRaw.length; i++) {
    const sec = sectionsRaw[i];
    if (/^(?:\d+\.\s*)?(?:Referencias|Bibliograf[ií]a)\b/i.test(sec.heading)) {
      let refIdx = 1;
      for (const n of sec.nodes) {
        if (n.tag === 'ul' || n.tag === 'ol') {
          for (const li of n.children || []) {
            if (li.tag !== 'li') continue;
            const text = getNodeText(li).replace(/\s+/g, ' ').trim();
            if (text.length < 15) continue;
            const html = cleanStrayMarkdownAndArtifacts(
              (li.children || []).map((c) => renderInlineNode(c, classMap)).join('').trim()
            );
            references.push({ index: refIdx, id: `ref-${refIdx}`, text, html });
            refIdx++;
          }
        } else {
          const text = getNodeText(n).replace(/\s+/g, ' ').trim();
          if (text.length < 18 || /^Nota\./i.test(text) || /^Tabla\s+\d/i.test(text)) continue;
          const html = cleanStrayMarkdownAndArtifacts(
            (n.children || []).map((c) => renderInlineNode(c, classMap)).join('').trim()
          );
          references.push({ index: refIdx, id: `ref-${refIdx}`, text, html });
          refIdx++;
        }
      }
      continue;
    }

    if (!isGuide && /Hip[oó]tesis\s+Cient[ií]ficas|Formulaci[oó]n\s+de\s+Hip[oó]tesis|^3\.\s+/i.test(sec.heading)) {
      hypothesesSectionRaw = sec;
    }

    // Count glossary items in Guide Section 5
    if (isGuide && /Glosario/i.test(sec.heading)) {
      for (const n of sec.nodes) {
        if (n.tag === 'ul' || n.tag === 'ol') {
          glossaryCount += (n.children || []).filter((c) => c.tag === 'li').length;
        } else if (n.tag === 'p' && getNodeText(n).trim().length > 12) {
          glossaryCount++;
        }
      }
    }

    const htmlParts = [];
    for (const n of sec.nodes) {
      const rendered = renderBlock(n, classMap, headingShift);
      if (rendered) htmlParts.push(rendered);
      totalPlainWords += countWords(getNodeText(n));
    }

    const content = htmlParts.join('\n').trim();
    if (!content && !sec.heading) continue;

    sections.push({
      id: `sec-${sections.length + 1}`,
      heading: convertInlineLatexPlain(sec.heading),
      level: 2,
      content
    });
  }

  // Extract structured hypotheses H1/H2/H3 from Paper Section 3
  const hypotheses = isGuide ? [] : extractHypotheses(hypothesesSectionRaw, classMap, headingShift);

  return {
    title: docTitle,
    acmCcs,
    authorNote,
    abstract: abstractEs.replace(/\s+/g, ' ').trim(),
    abstract_en: abstractEn.replace(/\s+/g, ' ').trim(),
    keywords: keywordsEs,
    keywords_en: keywordsEn,
    sections,
    hypotheses,
    references,
    tablesCount,
    glossaryCount,
    wordCount: totalPlainWords,
    readTime: `~${Math.max(4, Math.round(totalPlainWords / 220))} min`
  };
}

function convertInlineLatexPlain(text) {
  return decodeEntities(String(text || ''))
    .replace(/\$([^$\n]{1,120})\$/g, (full, inner) => {
      if (!isLikelyLatexMath(inner)) return full;
      return stripTags(latexToHtml(inner));
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function extractHypotheses(secRaw, classMap, headingShift) {
  if (!secRaw || !secRaw.nodes?.length) return [];
  const list = [];
  let current = null;

  for (const n of secRaw.nodes) {
    const plain = getNodeText(n).replace(/\s+/g, ' ').trim();
    const isHHeading = /^h[2-4]$/.test(n.tag) && /(?:^|\s)Hip[oó]tesis\s+(\d+)\s*(?:\(H(\d+)\))?/i.test(plain);
    const isBoldH = n.tag === 'p' && /^(?:\d+\.\d+\.?\s*)?Hip[oó]tesis\s+(\d+)\s*(?:\(H(\d+)\))?[:\s]/i.test(plain) && plain.length < 220;

    if (isHHeading || isBoldH) {
      const m = plain.match(/Hip[oó]tesis\s+(\d+)/i);
      const num = m ? m[1] : String(list.length + 1);
      if (current) list.push(current);
      current = {
        id: `hyp-${num}`,
        code: `H${num}`,
        title: convertInlineLatexPlain(plain.replace(/^\d+\.\d+\.?\s*/, '')),
        formalStatement: '',
        mathModel: '',
        validation: '',
        _sub: '',
        _parts: []
      };
      continue;
    }

    if (!current) continue;

    // Stop capturing hypotheses when hitting the summary Table 2
    if (n.tag === 'table') {
      list.push(current);
      current = null;
      continue;
    }

    // Track (a) / (b) / (c) subpart labels across P1/P2 headings and P3 inline bold paragraphs
    if (/\(a\)\s*Enunciado|^Enunciado formal\s*:/i.test(plain)) {
      current._sub = 'formal';
      if (n.tag === 'p') {
        const cleaned = plain.replace(/^(?:\(a\)\s*)?Enunciado formal\s*:\s*/i, '').trim();
        if (cleaned) current.formalStatement = cleaned;
      }
    } else if (/\(b\)\s*Modelo|^Modelo matem[aá]tico/i.test(plain)) {
      current._sub = 'math';
      if (n.tag === 'p') {
        const cleaned = plain.replace(/^(?:\(b\)\s*)?Modelo matem[aá]tico(?:\s+de\s+soporte)?\s*:\s*/i, '').trim();
        if (cleaned) current.mathModel = cleaned;
      }
    } else if (/\(c\)\s*Dise[nñ]o|Validaci[oó]n|Falsaci[oó]n|^Dise[nñ]o experimental/i.test(plain) && (/^h[3-5]$/.test(n.tag) || plain.length < 180 || /^Dise[nñ]o experimental/i.test(plain))) {
      current._sub = 'validation';
      if (n.tag === 'p') {
        const cleaned = plain.replace(/^(?:\(c\)\s*)?(?:Dise[nñ]o experimental(?:\s+y\s+criterios\s+de\s+falsaci[oó]n)?|Validaci[oó]n(?:\/Falsaci[oó]n)?)\s*:\s*/i, '').trim();
        if (cleaned) current.validation = cleaned;
      }
    } else if (n.tag === 'p' || n.tag === 'ul' || n.tag === 'ol') {
      if (current._sub === 'formal') current.formalStatement = (current.formalStatement + ' ' + plain).trim();
      else if (current._sub === 'math') current.mathModel = (current.mathModel + ' ' + plain).trim();
      else if (current._sub === 'validation') current.validation = (current.validation + ' ' + plain).trim();
    }

    const rendered = renderBlock(n, classMap, headingShift);
    if (rendered) current._parts.push(rendered);
  }

  if (current) list.push(current);

  return list.slice(0, 5).map((h) => ({
    id: h.id,
    code: h.code,
    title: h.title,
    formalStatement: convertInlineLatexPlain(h.formalStatement),
    mathModel: convertInlineLatexPlain(h.mathModel),
    validation: convertInlineLatexPlain(h.validation),
    html: h._parts.join('\n').trim()
  }));
}

function buildBibtex({ slug, title, date, folderUrl }) {
  const year = (date || '2026').slice(0, 4);
  const key = slug.replace(/[^a-z0-9]/gi, '_');
  const cleanTitle = String(title || '').replace(/[{}]/g, '');
  return `@techreport{escobar${year}_${key},\n  author = {Escobar Solis, Leonardo Josue},\n  title = {{${cleanTitle}}},\n  institution = {Synesis Human-AI Open Research Initiative},\n  year = {${year}},\n  url = {${folderUrl}}\n}`;
}

// ---------------------------------------------------------------------------
// Dual-Mode Transport (gdrive CLI primary + public HTTP fallback)
// ---------------------------------------------------------------------------

function isGdriveCliAvailable() {
  if (SOURCE_ARG === 'http') return false;
  try {
    execFileSync('gdrive', ['auth', 'status'], { stdio: 'ignore', timeout: 10000 });
    return true;
  } catch {
    if (SOURCE_ARG === 'cli') {
      throw new Error('gdrive CLI is not available or not logged in (requested --source=cli)');
    }
    return false;
  }
}

async function listFolderCli(folderId) {
  const out = execFileSync('gdrive', ['readonly', 'ls', folderId, '--max', '0', '--json'], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
    timeout: 30000
  });
  const parsed = JSON.parse(out);
  const items = Array.isArray(parsed) ? parsed : (parsed.files || []);
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    mimeType: item.mimeType || '',
    modifiedTime: item.modifiedTime || ''
  }));
}

function exportDocHtmlCli(docId, tempDir) {
  const outPath = path.join(tempDir, `${docId}.html`);
  execFileSync('gdrive', ['readonly', 'export', docId, outPath, '--format', 'html'], {
    stdio: 'ignore',
    timeout: 45000
  });
  return fs.readFileSync(outPath, 'utf8');
}

async function listFolderHttp(folderId) {
  const url = `https://drive.google.com/embeddedfolderview?id=${folderId}#list`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} listing folder ${folderId}`);
  const html = await res.text();
  const re = /id="entry-([a-zA-Z0-9_-]+)"[^>]*>[\s\S]*?flip-entry-title">([^<]+)<\/div>/g;
  const items = [];
  let m;
  while ((m = re.exec(html)) !== null) {
    items.push({
      id: m[1],
      name: decodeEntities(m[2]).trim(),
      mimeType: '',
      modifiedTime: ''
    });
  }
  return items;
}

async function exportDocHtmlHttp(docId) {
  const url = `https://docs.google.com/document/d/${docId}/export?format=html`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} exporting doc ${docId}`);
  return await res.text();
}

// ---------------------------------------------------------------------------
// Progressive-Enhancement HTML Marker Updater (--update-html)
// ---------------------------------------------------------------------------

function buildResearchCardsHtml(publications, { isHub = false } = {}) {
  return publications.map((pub) => {
    const paperHref = isHub ? `./?paper=${pub.id}&mode=paper` : `./research/?paper=${pub.id}&mode=paper`;
    const splitHref = isHub ? `./?paper=${pub.id}&mode=split` : `./research/?paper=${pub.id}&mode=split`;
    const focusAttr = (pub.focusTags || []).join(' ');
    return [
      `          <article class="pub-item" data-pub-id="${escapeHtml(pub.id)}" data-article-id="${escapeHtml(pub.articleId)}" data-category="${escapeHtml(pub.categoryId)}" data-focus-tags="${escapeHtml(focusAttr)}">`,
      `            <div class="pub-header-row">`,
      `              <span class="meta-text pub-cat-badge" data-pub-field="category">${escapeHtml(pub.category.en)}</span>`,
      `              <span class="pub-badge-group">`,
      `                <span class="pub-meta-tag">${escapeHtml(pub.date)}</span>`,
      `                <span class="pub-meta-tag">${escapeHtml(pub.readTime)}</span>`,
      pub.hasGuide ? `                <span class="pub-meta-tag">Paper + Guide</span>` : '',
      `              </span>`,
      `            </div>`,
      `            <h3 data-pub-field="title">${escapeHtml(pub.title.en)}</h3>`,
      `            <p data-pub-field="summary">${escapeHtml(pub.summary.en)}</p>`,
      `            <div class="pub-links">`,
      `              <a class="pub-action-btn" data-open-paper="${escapeHtml(pub.articleId)}" data-paper-slug="${escapeHtml(pub.id)}" href="${escapeHtml(paperHref)}">Read Full Paper</a>`,
      pub.hasGuide ? `              <a class="pub-action-btn pub-action-secondary" data-open-split="${escapeHtml(pub.articleId)}" data-paper-slug="${escapeHtml(pub.id)}" href="${escapeHtml(splitHref)}">Split View</a>` : '',
      `              <a href="${escapeHtml(pub.documentUrl)}" target="_blank" rel="noopener noreferrer" data-pub-field="docLink">Google Doc</a>`,
      `              <a href="${escapeHtml(pub.driveFolderUrl)}" target="_blank" rel="noopener noreferrer" data-pub-field="folderLink">Drive Folder</a>`,
      `            </div>`,
      `          </article>`
    ].filter(Boolean).join('\n');
  }).join('\n');
}

function updateHtmlMarkers(filePath, publications, isHub) {
  if (!fs.existsSync(filePath)) return false;
  const content = fs.readFileSync(filePath, 'utf8');
  const startMarker = '<!-- SYNC:RESEARCH:START -->';
  const endMarker = '<!-- SYNC:RESEARCH:END -->';
  const sIdx = content.indexOf(startMarker);
  const eIdx = content.indexOf(endMarker);
  if (sIdx === -1 || eIdx === -1 || eIdx <= sIdx) return false;
  const cards = buildResearchCardsHtml(publications, { isHub });
  const next = `${content.slice(0, sIdx + startMarker.length)}\n${cards}\n          ${content.slice(eIdx)}`;
  fs.writeFileSync(filePath, next, 'utf8');
  return true;
}

// ---------------------------------------------------------------------------
// Main Sync Pipeline
// ---------------------------------------------------------------------------

async function main() {
  const useCli = isGdriveCliAvailable();
  const mode = useCli ? 'gdrive-cli' : 'public-http';
  console.log(`[DriveSync] Starting sync (mode=${mode}, root=${ROOT_FOLDER_ID})`);

  const i18nMap = fs.existsSync(I18N_MAP_PATH)
    ? JSON.parse(fs.readFileSync(I18N_MAP_PATH, 'utf8'))
    : {};

  const tempDir = useCli ? fs.mkdtempSync(path.join(os.tmpdir(), 'drive-sync-')) : null;
  const skippedFolders = [];
  const articles = [];
  const publications = [];

  try {
    const folders = useCli
      ? await listFolderCli(ROOT_FOLDER_ID)
      : await listFolderHttp(ROOT_FOLDER_ID);

    console.log(`[DriveSync] Found ${folders.length} subfolder(s).`);

    for (const folder of folders) {
      const folderUrl = `https://drive.google.com/drive/folders/${folder.id}`;
      const dateMatch = folder.name.match(/\((\d{4}-\d{2}-\d{2})\)/);
      const date = dateMatch ? dateMatch[1] : (folder.modifiedTime ? folder.modifiedTime.slice(0, 10) : '2026-01-01');
      const year = parseInt(date.slice(0, 4), 10) || 2026;

      let children = [];
      try {
        children = useCli ? await listFolderCli(folder.id) : await listFolderHttp(folder.id);
      } catch (err) {
        console.warn(`[DriveSync] Warning reading folder ${folder.id}: ${err.message}`);
        skippedFolders.push({ folderId: folder.id, name: folder.name, reason: `read-error: ${err.message}` });
        continue;
      }

      if (children.length === 0) {
        console.log(`[DriveSync] Skipping empty/WIP folder: "${folder.name}" (${folder.id}) [0 files]`);
        skippedFolders.push({ folderId: folder.id, name: folder.name, reason: 'empty-folder' });
        continue;
      }

      const guideFile = children.find((f) => /^gu[ií]a conceptual/i.test(f.name));
      const paperFile = children.find((f) => !/^gu[ií]a conceptual/i.test(f.name)) || children[0];

      if (!paperFile) {
        console.log(`[DriveSync] Skipping folder without paper file: "${folder.name}" (${folder.id})`);
        skippedFolders.push({ folderId: folder.id, name: folder.name, reason: 'no-paper-doc' });
        continue;
      }

      const paperHtml = useCli
        ? exportDocHtmlCli(paperFile.id, tempDir)
        : await exportDocHtmlHttp(paperFile.id);

      const paperParsed = parseGoogleDocHtml(paperHtml, {
        isGuide: false,
        fallbackTitle: paperFile.name
      });

      if (paperParsed.wordCount < MIN_WORD_COUNT) {
        console.log(`[DriveSync] Skipping empty/WIP folder: "${folder.name}" (${folder.id}) [paper wordCount=${paperParsed.wordCount}]`);
        skippedFolders.push({ folderId: folder.id, name: folder.name, reason: `wip-placeholder (${paperParsed.wordCount} words)` });
        continue;
      }

      let guideData = null;
      if (guideFile) {
        const guideHtml = useCli
          ? exportDocHtmlCli(guideFile.id, tempDir)
          : await exportDocHtmlHttp(guideFile.id);
        const guideParsed = parseGoogleDocHtml(guideHtml, {
          isGuide: true,
          fallbackTitle: guideFile.name
        });
        if (guideParsed.wordCount >= MIN_WORD_COUNT) {
          const meta = i18nMap[folder.id] || {};
          guideData = {
            title: cleanDisplayTitle(guideFile.name),
            title_en: meta.guideTitle_en || cleanDisplayTitle(guideFile.name),
            guideId: guideFile.id,
            guideUrl: `https://docs.google.com/document/d/${guideFile.id}/edit`,
            readTime: guideParsed.readTime,
            wordCount: guideParsed.wordCount,
            abstract: guideParsed.abstract || `Guía complementaria y glosario conceptual para comprender ${paperParsed.title}.`,
            abstract_en: `Companion plain-language guide and conceptual glossary for understanding ${meta.title_en || paperParsed.title}.`,
            sections: guideParsed.sections,
            tablesCount: guideParsed.tablesCount,
            glossaryCount: guideParsed.glossaryCount
          };
        }
      }

      const meta = i18nMap[folder.id] || {};
      const slug = meta.slug || `${slugify(folder.name.replace(/\(\d{4}-\d{2}-\d{2}\)/g, ''))}-${year}`;
      const articleId = `inv-${folder.id.slice(0, 10)}`;
      const paperTitleEs = cleanDisplayTitle(paperFile.name);
      const paperTitleEn = meta.title_en || paperTitleEs;
      const categoryId = meta.categoryId || 'research';
      const categoryEn = meta.category?.en || 'Scientific Research';
      const categoryEs = meta.category?.es || 'Investigación Científica';
      const summaryEs = meta.summary?.es || paperParsed.abstract.slice(0, 320);
      const summaryEn = meta.summary?.en || (paperParsed.abstract_en || '').slice(0, 320);
      const focusTags = Array.isArray(meta.focusTags) ? meta.focusTags : ['ai'];
      const paperUrl = `https://docs.google.com/document/d/${paperFile.id}/edit`;
      const tags = Array.from(new Set([
        categoryEn,
        ...(paperParsed.keywords_en || []).slice(0, 4)
      ]));

      const articleObj = {
        id: articleId,
        slug,
        folderId: folder.id,
        folderName: folder.name,
        driveLink: folderUrl,
        date,
        modifiedTime: paperFile.modifiedTime || folder.modifiedTime || `${date}T00:00:00.000Z`,
        category: categoryId,
        categoryLabel: categoryEs,
        categoryLabel_en: categoryEn,
        readTime: paperParsed.readTime,
        wordCount: paperParsed.wordCount,
        author: 'Leonardo Josué Escobar Solís',
        authorRole: paperParsed.authorNote || 'Synesis Human-AI Open Research Initiative',
        acmCcs: paperParsed.acmCcs,
        tags,
        keywords: paperParsed.keywords,
        keywords_en: paperParsed.keywords_en,
        title: paperTitleEs,
        title_en: paperTitleEn,
        paperId: paperFile.id,
        paperUrl,
        abstract: paperParsed.abstract,
        abstract_en: paperParsed.abstract_en || summaryEn,
        bodyLanguage: 'es',
        sections: paperParsed.sections,
        hypotheses: paperParsed.hypotheses,
        references: paperParsed.references,
        bibtex: buildBibtex({ slug, title: paperTitleEn, date, folderUrl }),
        guide: guideData
      };

      const pubObj = {
        id: slug,
        articleId,
        folderId: folder.id,
        year,
        date,
        categoryId,
        category: { en: categoryEn, es: categoryEs },
        title: { en: paperTitleEn, es: paperTitleEs },
        summary: { en: summaryEn, es: summaryEs },
        tags,
        focusTags,
        readTime: paperParsed.readTime,
        wordCount: paperParsed.wordCount,
        hasGuide: Boolean(guideData),
        documentUrl: paperUrl,
        guideUrl: guideData ? guideData.guideUrl : '',
        driveFolderUrl: folderUrl,
        articlePath: `data/research/${slug}.json`
      };

      articles.push(articleObj);
      publications.push(pubObj);
      console.log(`[DriveSync] Synced: ${slug} (${date}, ${paperParsed.wordCount}w paper, ${guideData ? guideData.wordCount : 0}w guide, ${paperParsed.hypotheses.length} hypotheses, ${paperParsed.references.length} refs)`);
    }

    // Sort newest-first by date, then slug
    articles.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
    publications.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
    skippedFolders.sort((a, b) => a.name.localeCompare(b.name));

    if (articles.length === 0) {
      throw new Error('Zero complete investigations synced from Google Drive.');
    }

    fs.mkdirSync(PER_PAPER_DIR, { recursive: true });
    for (const art of articles) {
      fs.writeFileSync(path.join(PER_PAPER_DIR, `${art.slug}.json`), JSON.stringify(art, null, 2) + '\n', 'utf8');
    }

    fs.writeFileSync(ARTICLES_OUT, JSON.stringify(articles, null, 2) + '\n', 'utf8');

    const manifest = {
      repositoryUrl: ROOT_REPO_URL,
      syncedAt: new Date().toISOString(),
      totalInvestigations: publications.length,
      skippedFolders,
      publications
    };
    fs.writeFileSync(PUBLICATIONS_OUT, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

    const pubBytes = fs.statSync(PUBLICATIONS_OUT).size;
    console.log(`\n[DriveSync] DONE: ${publications.length} complete, ${skippedFolders.length} skipped. publications.json=${(pubBytes / 1024).toFixed(1)} KB`);

    if (UPDATE_HTML) {
      const homeUpdated = updateHtmlMarkers(path.join(ROOT_DIR, 'index.html'), publications, false);
      const hubUpdated = updateHtmlMarkers(path.join(ROOT_DIR, 'research', 'index.html'), publications, true);
      console.log(`[DriveSync] HTML markers updated: index.html=${homeUpdated}, research/index.html=${hubUpdated}`);
    }
  } finally {
    if (tempDir) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  }
}

main().catch((err) => {
  console.error('[DriveSync] FAILED:', err);
  process.exit(1);
});
