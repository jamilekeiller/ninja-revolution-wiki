/**
 * main.js — inicialização: roteador por hash, sidebar/drawer, busca global,
 * botão "voltar ao topo" e carregamento da view de cada página.
 */
import { loadData, pageUrl, PAGES, escapeHtml } from './data.js';
import { initDropdowns, toast } from './components.js';
import { initSearch } from './search.js';

const page = document.body.dataset.page;

/* ---------- Roteador hash na home: index.html#ninjas?qualidade=UR → pages/ninjas.html#?qualidade=UR ---------- */
if (page === 'home') {
  const m = location.hash.match(/^#([a-z-]+)(\?.*)?$/);
  if (m && PAGES[m[1]] && m[1] !== 'home') {
    location.replace(pageUrl(m[1]) + (m[2] ? `#${m[2]}` : ''));
  }
}

/* ---------- Tema / preferências ---------- */
const COLLAPSED_KEY = 'nr-sidebar-collapsed';
function initTheme() {
  try {
    if (localStorage.getItem(COLLAPSED_KEY) === '1') document.body.classList.add('sidebar-collapsed');
  } catch { /* storage bloqueado */ }
}

/* ---------- Sidebar: colapsável (desktop) e drawer (mobile) ---------- */
function initSidebar() {
  const sidebar = document.getElementById('sidebar');
  const toggle = document.querySelector('.menu-toggle');
  const overlay = document.querySelector('.sidebar-overlay');
  const collapse = document.querySelector('.sidebar-collapse');
  if (!sidebar) return;
  const mq = matchMedia('(max-width: 1100px)');

  const setDrawer = (open) => {
    document.body.classList.toggle('drawer-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    if (open) sidebar.querySelector('a')?.focus();
    else if (mq.matches) toggle?.focus();
  };
  toggle?.addEventListener('click', () => setDrawer(!document.body.classList.contains('drawer-open')));
  overlay?.addEventListener('click', () => setDrawer(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('drawer-open')) setDrawer(false);
  });
  mq.addEventListener('change', () => document.body.classList.contains('drawer-open') && setDrawer(false));

  collapse?.addEventListener('click', () => {
    const on = document.body.classList.toggle('sidebar-collapsed');
    collapse.setAttribute('aria-pressed', String(on));
    collapse.querySelector('.label-text').textContent = on ? 'Expandir menu' : 'Recolher menu';
    try { localStorage.setItem(COLLAPSED_KEY, on ? '1' : '0'); } catch { /* ignora */ }
  });
  if (collapse && document.body.classList.contains('sidebar-collapsed')) {
    collapse.setAttribute('aria-pressed', 'true');
    collapse.querySelector('.label-text').textContent = 'Expandir menu';
  }
  // Tooltips no modo recolhido
  sidebar.querySelectorAll('.sidebar-nav a').forEach((a) => {
    a.title = a.querySelector('.label-text')?.textContent ?? '';
  });
}

/* ---------- Voltar ao topo ---------- */
function initBackToTop() {
  const btn = document.querySelector('.back-to-top');
  if (!btn) return;
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      btn.classList.toggle('is-visible', scrollY > 300);
      ticking = false;
    });
  }, { passive: true });
  btn.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    document.getElementById('main')?.focus({ preventScroll: true });
  });
}

/* ---------- Views por página (carregadas sob demanda) ---------- */
const views = {
  home: () => import('./views.js').then((m) => m.renderHome),
  ninjas: () => import('./views.js').then((m) => m.renderNinjas),
  itens: () => import('./views.js').then((m) => m.renderItens),
  equipamentos: () => import('./views.js').then((m) => m.renderEquipamentos),
  sistemas: () => import('./views.js').then((m) => m.renderSistemas),
  eventos: () => import('./views.js').then((m) => m.renderEventos),
  duvidas: () => import('./views.js').then((m) => m.renderDuvidas),
  links: () => import('./views.js').then((m) => m.renderLinks),
  calendario: () => import('./calendar.js').then((m) => m.render),
  'tier-list': () => import('./tier-list.js').then((m) => m.render),
  times: () => import('./team-builder.js').then((m) => m.render),
};

async function boot() {
  initTheme();
  initSidebar();
  initBackToTop();
  initSearch();
  initDropdowns();
  try {
    const [data, render] = await Promise.all([loadData(), views[page]?.()]);
    document.querySelectorAll('[data-version]').forEach((el) => { el.textContent = `v${data.meta.version}`; });
    render?.(data);
    document.body.classList.add('is-ready');
  } catch (err) {
    const main = document.getElementById('page-content');
    if (main) {
      main.innerHTML = `<div class="empty-state"><i class="fa-solid fa-plug-circle-xmark" aria-hidden="true"></i>
        <p>Não foi possível carregar os dados da wiki.</p><p class="text-dim">${escapeHtml(err.message)}</p>
        <button type="button" class="btn btn-primary" onclick="location.reload()">Tentar de novo</button></div>`;
    }
    toast('Falha ao carregar os dados. Verifique sua conexão.', { type: 'error', timeout: 0, action: { label: 'Recarregar', onClick: () => location.reload() } });
  }
}

boot();
