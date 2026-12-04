/**
 * search.js — busca global (Fuse.js via CDN, com fallback local).
 * Indexa título, tags, descrição e categoria de todas as páginas.
 * Atalhos: "/" foca · ↑↓ navega · Enter abre · Esc limpa/fecha.
 */
import {
  loadData, pageUrl, escapeHtml, highlight, debounce, normalizeText, slugify, PAGES, ROOT,
} from './data.js';

const FUSE_URL = 'https://cdn.jsdelivr.net/npm/fuse.js@7.1.0/dist/fuse.mjs';
const MAX_PER_GROUP = 5;
let enginePromise;

/* ---------- Índice ---------- */
function buildDocs(data) {
  const docs = [];
  const add = (page, title, desc, url, { tags = [], category = PAGES[page].label, icon = PAGES[page].icon } = {}) =>
    docs.push({ page, title, desc, url, tags, category, icon });

  for (const [key, meta] of Object.entries(PAGES)) {
    add(key, meta.label, `Página: ${meta.label}`, pageUrl(key), { category: 'Páginas', tags: ['página'] });
  }
  for (const n of data.ninjas) {
    add('ninjas', n.name, `${n.quality} · ${n.element} · ${n.role}`, pageUrl('ninjas', { ninja: n.id }), { tags: [...n.tags, n.quality, n.element, n.role] });
  }
  for (const i of data.items) {
    add('itens', i.name, `${i.type} · ${i.rarity} — ${i.description}`, pageUrl('itens', { q: i.name }), { tags: [i.type, i.rarity], category: i.type });
  }
  for (const s of data.equipments) {
    add('equipamentos', `Set ${s.set}`, `${s.pieceCount} peças · ${s.role} — ${s.setBonus['2']}`, pageUrl('equipamentos', { set: s.id }), { tags: s.pieces.map((p) => p.piece) });
  }
  for (const cat of data.systems) {
    for (const it of cat.items) {
      add('sistemas', it.title, it.summary, new URL('pages/sistemas.html', ROOT).pathname + `#sys-${it.id}`, { category: cat.category });
    }
  }
  for (const ev of data.events) {
    add('eventos', ev.title, `${ev.type} · ${ev.description}`, pageUrl('eventos', { evento: ev.id }), { tags: [ev.type] });
  }
  for (const t of data.teams) {
    add('times', t.name, `${t.role} · ${t.mode} · ${t.budget}`, pageUrl('times', { time: t.id }), { tags: t.tags });
  }
  for (const f of data.faqs) {
    add('duvidas', f.q, f.a, pageUrl('duvidas', { faq: f.id }), { category: f.category });
  }
  return docs;
}

function fallbackEngine(docs) {
  const prepared = docs.map((d) => ({ d, t: normalizeText(d.title), r: normalizeText(`${d.tags.join(' ')} ${d.category} ${d.desc}`) }));
  return {
    search(q) {
      const terms = normalizeText(q).split(/\s+/).filter(Boolean);
      return prepared
        .map(({ d, t, r }) => {
          let score = 0;
          for (const term of terms) {
            if (t.startsWith(term)) score += 6;
            else if (t.includes(term)) score += 4;
            else if (r.includes(term)) score += 1;
            else return null;
          }
          return { item: d, score: -score };
        })
        .filter(Boolean)
        .sort((a, b) => a.score - b.score);
    },
  };
}

function getEngine() {
  enginePromise ??= loadData().then(async (data) => {
    const docs = buildDocs(data);
    try {
      const { default: Fuse } = await Promise.race([
        import(FUSE_URL),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000)),
      ]);
      return new Fuse(docs, {
        keys: [{ name: 'title', weight: 3 }, { name: 'tags', weight: 1.5 }, { name: 'category', weight: 1 }, { name: 'desc', weight: 0.8 }],
        threshold: 0.34,
        ignoreLocation: true,
        ignoreDiacritics: true,
        includeScore: true,
      });
    } catch {
      return fallbackEngine(docs); // offline / CDN bloqueado
    }
  });
  return enginePromise;
}

/* ---------- UI (combobox ARIA) ---------- */
function setupBox(box) {
  const input = box.querySelector('input');
  const panel = box.querySelector('.search-results');
  let options = [];
  let active = -1;

  const close = () => {
    panel.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  };
  const setActive = (i) => {
    options.forEach((o) => o.setAttribute('aria-selected', 'false'));
    active = i;
    const o = options[i];
    if (!o) { input.removeAttribute('aria-activedescendant'); return; }
    o.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', o.id);
    o.scrollIntoView({ block: 'nearest' });
  };

  const run = async () => {
    const q = input.value.trim();
    if (q.length < 2) { close(); return; }
    const engine = await getEngine();
    const t0 = performance.now();
    const results = engine.search(q).slice(0, 40);
    const ms = Math.max(1, Math.round(performance.now() - t0));
    const groups = new Map();
    for (const { item } of results) {
      const list = groups.get(item.page) ?? [];
      if (list.length < MAX_PER_GROUP) list.push(item);
      groups.set(item.page, list);
    }
    let html = '';
    let idx = 0;
    const order = Object.keys(PAGES).filter((k) => groups.has(k));
    for (const page of order) {
      const list = groups.get(page);
      html += `<div class="search-group" role="group" aria-labelledby="${box.id}-g-${page}">
        <div class="search-group-title" id="${box.id}-g-${page}"><span>${escapeHtml(PAGES[page].label)}</span><span>${list.length}</span></div>`;
      for (const r of list) {
        html += `<div class="search-option" role="option" id="${box.id}-o-${idx++}" aria-selected="false" data-href="${escapeHtml(r.url)}">
          <i class="fa-solid ${r.icon}" aria-hidden="true"></i>
          <span><strong>${highlight(r.title, q)}</strong><small class="truncate-2">${highlight(r.desc, q)}</small></span>
        </div>`;
      }
      html += '</div>';
    }
    panel.innerHTML = (html || `<div class="search-empty">Nada encontrado para “${escapeHtml(q)}”.</div>`) +
      `<div class="search-footer" aria-hidden="true"><span>${results.length} resultado(s) em ${ms} ms</span><span><kbd>↑</kbd><kbd>↓</kbd> navegar</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> limpar</span></div>`;
    options = [...panel.querySelectorAll('.search-option')];
    panel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    setActive(options.length ? 0 : -1);
    box.querySelector('.sr-status').textContent = `${results.length} resultados`;
  };
  const debounced = debounce(run, 150);

  const go = (opt) => {
    if (!opt) return;
    const href = opt.dataset.href;
    close();
    const target = new URL(href, location.href);
    location.href = target.href;
    // Mesmo documento com hash diferente: força reaplicar estado
    if (target.pathname === location.pathname) dispatchEvent(new HashChangeEvent('hashchange'));
  };

  input.addEventListener('focus', () => { getEngine(); if (input.value.trim().length >= 2) run(); }, { once: false });
  input.addEventListener('input', debounced);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (panel.hidden) run(); else setActive(Math.min(active + 1, options.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(active - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(options[active] ?? options[0]); }
    else if (e.key === 'Escape') {
      if (!panel.hidden) close();
      else if (input.value) input.value = '';
      else input.blur();
    }
  });
  panel.addEventListener('mousedown', (e) => e.preventDefault()); // mantém foco no input
  panel.addEventListener('click', (e) => go(e.target.closest('.search-option')));
  panel.addEventListener('mousemove', (e) => {
    const o = e.target.closest('.search-option');
    if (o) setActive(options.indexOf(o));
  });
  input.addEventListener('blur', () => setTimeout(close, 120));
}

export function initSearch() {
  document.querySelectorAll('[data-search]').forEach((box, i) => {
    box.id ||= `search-${i}-${slugify(box.dataset.search || 'box')}`;
    setupBox(box);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    e.preventDefault();
    document.getElementById('global-search')?.focus();
  });
}
