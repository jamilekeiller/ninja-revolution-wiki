/**
 * components.js — Accordion, Tabs, Modal/Drawer, Dropdown, Toast, Pagination, Skeleton.
 * Sem dependências. Todos acessíveis por teclado.
 */
import { escapeHtml } from './data.js';

/* ---------- Toast ---------- */
const TOAST_ICONS = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };

/**
 * toast('Copiado!', { type: 'success', timeout: 4000, action: { label: 'Desfazer', onClick } })
 */
export function toast(message, { type = 'info', timeout = 4000, action } = {}) {
  const region = document.querySelector('.toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = `<i class="fa-solid ${TOAST_ICONS[type]}" aria-hidden="true"></i>
    <div class="toast-body">${escapeHtml(message)}</div>
    <div class="toast-actions">
      ${action ? `<button type="button" class="btn btn-text btn-sm" data-act>${escapeHtml(action.label)}</button>` : ''}
      <button type="button" class="btn btn-text btn-sm" data-close aria-label="Fechar notificação"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
    </div>`;
  let timer;
  const dismiss = () => {
    clearTimeout(timer);
    el.classList.add('is-leaving');
    el.addEventListener('animationend', () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 400);
  };
  el.querySelector('[data-close]').addEventListener('click', dismiss);
  el.querySelector('[data-act]')?.addEventListener('click', () => { action.onClick?.(); dismiss(); });
  el.addEventListener('mouseenter', () => clearTimeout(timer));
  el.addEventListener('mouseleave', () => { if (timeout) timer = setTimeout(dismiss, timeout); });
  region.append(el);
  if (timeout) timer = setTimeout(dismiss, timeout);
  return dismiss;
}

/* ---------- Modal / Drawer (usa <dialog> nativo: foco preso + Esc) ---------- */
let modalSeq = 0;
/**
 * openModal({ title, body: string|Node, size: '' | 'modal-lg' | 'modal-drawer', onClose })
 * Retorna { dialog, body, setContent(title, body), close() }
 */
export function openModal({ title, body, size = '', onClose } = {}) {
  const id = `modal-${++modalSeq}`;
  const opener = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = `modal ${size}`;
  dialog.setAttribute('aria-labelledby', `${id}-title`);
  dialog.innerHTML = `
    <header class="modal-header">
      <h2 id="${id}-title"></h2>
      <button type="button" class="btn btn-ghost btn-icon btn-sm" data-close aria-label="Fechar"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>
    </header>
    <div class="modal-body"></div>`;
  const bodyEl = dialog.querySelector('.modal-body');
  const setContent = (t, b) => {
    dialog.querySelector('h2').textContent = t;
    if (typeof b === 'string') bodyEl.innerHTML = b;
    else bodyEl.replaceChildren(b);
    bodyEl.scrollTop = 0;
  };
  setContent(title, body);
  const close = () => dialog.open && dialog.close();
  dialog.querySelector('[data-close]').addEventListener('click', close);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  dialog.addEventListener('close', () => {
    dialog.remove();
    onClose?.();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector('[data-close]').focus();
  return { dialog, body: bodyEl, setContent, close };
}

/* ---------- Accordion ---------- */
/** HTML de um item. A raiz precisa de class="accordion" e data-accordion="single|multiple". */
export function accordionItem({ id, title, icon, content, open = false, titleHtml }) {
  return `<div class="accordion-item${open ? ' is-open' : ''}" id="${id}">
    <h3 class="mb-0" style="margin:0">
      <button type="button" class="accordion-trigger" aria-expanded="${open}" aria-controls="${id}-panel" id="${id}-trigger">
        ${icon ? `<i class="fa-solid ${icon} acc-icon" aria-hidden="true"></i>` : ''}
        <span>${titleHtml ?? escapeHtml(title)}</span>
        <i class="fa-solid fa-chevron-down acc-chevron" aria-hidden="true"></i>
      </button>
    </h3>
    <div class="accordion-panel" id="${id}-panel" role="region" aria-labelledby="${id}-trigger"${open ? '' : ' inert'}>
      <div><div class="accordion-content">${content}</div></div>
    </div>
  </div>`;
}

export function setAccordionItem(item, open) {
  const trigger = item.querySelector('.accordion-trigger');
  const panel = item.querySelector('.accordion-panel');
  item.classList.toggle('is-open', open);
  trigger.setAttribute('aria-expanded', String(open));
  panel.inert = !open;
}

export function initAccordion(root) {
  if (root.dataset.accordionReady) return;
  root.dataset.accordionReady = '1';
  root.addEventListener('click', (e) => {
    const trigger = e.target.closest('.accordion-trigger');
    if (!trigger || !root.contains(trigger)) return;
    const item = trigger.closest('.accordion-item');
    const open = trigger.getAttribute('aria-expanded') !== 'true';
    if (open && root.dataset.accordion === 'single') {
      root.querySelectorAll('.accordion-item.is-open').forEach((it) => it !== item && setAccordionItem(it, false));
    }
    setAccordionItem(item, open);
  });
}

/* ---------- Tabs (setas, Home, End; ativação automática) ---------- */
export function initTabs(tablist, { onChange } = {}) {
  const tabs = () => [...tablist.querySelectorAll('[role="tab"]')];
  const select = (tab, { focus = false, silent = false } = {}) => {
    if (!tab) return;
    for (const t of tabs()) {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = t.getAttribute('aria-controls') && document.getElementById(t.getAttribute('aria-controls'));
      if (panel && panel.dataset.sharedPanel === undefined) panel.hidden = !on;
    }
    if (focus) tab.focus();
    if (!silent) onChange?.(tab.dataset.value ?? tab.id, tab);
  };
  tablist.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) select(tab);
  });
  tablist.addEventListener('keydown', (e) => {
    const list = tabs();
    const i = list.indexOf(document.activeElement);
    if (i === -1) return;
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: list.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    select(list[(next + list.length) % list.length], { focus: true });
  });
  return {
    select: (value, opts) => select(tabs().find((t) => (t.dataset.value ?? t.id) === value), opts),
    current: () => tabs().find((t) => t.getAttribute('aria-selected') === 'true')?.dataset.value,
  };
}

/* ---------- Dropdown (portal no <body>, trigger click ou hover, fecha sozinho) ---------- */
export function initDropdowns(root = document) {
  root.querySelectorAll('[data-dropdown]').forEach((trigger) => {
    if (trigger.dataset.ready) return;
    trigger.dataset.ready = '1';
    const menu = document.getElementById(trigger.getAttribute('aria-controls'));
    if (!menu) return;
    document.body.append(menu); // portal: escapa de overflow:hidden dos cards
    menu.hidden = true;
    const items = () => [...menu.querySelectorAll('.dropdown-item')];
    const place = () => {
      const r = trigger.getBoundingClientRect();
      const w = Math.max(menu.offsetWidth, r.width);
      menu.style.top = `${r.bottom + 6}px`;
      menu.style.left = `${Math.max(8, Math.min(r.right - w, innerWidth - w - 8))}px`;
    };
    const open = () => {
      menu.hidden = false;
      place();
      requestAnimationFrame(() => menu.classList.add('is-open'));
      trigger.setAttribute('aria-expanded', 'true');
      document.addEventListener('pointerdown', outside, true);
      addEventListener('scroll', close, { passive: true, once: true });
      addEventListener('resize', close, { once: true });
    };
    const close = ({ focus = false } = {}) => {
      if (menu.hidden) return;
      menu.classList.remove('is-open');
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      document.removeEventListener('pointerdown', outside, true);
      if (focus) trigger.focus();
    };
    const outside = (e) => { if (!menu.contains(e.target) && !trigger.contains(e.target)) close(); };
    trigger.setAttribute('aria-haspopup', 'true');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', () => (menu.hidden ? open() : close()));
    if (trigger.dataset.dropdown === 'hover') {
      let t;
      const enter = () => { clearTimeout(t); if (menu.hidden) open(); };
      const leave = () => { t = setTimeout(close, 180); };
      [trigger, menu].forEach((el) => { el.addEventListener('mouseenter', enter); el.addEventListener('mouseleave', leave); });
    }
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); open(); items()[0]?.focus(); }
    });
    menu.addEventListener('keydown', (e) => {
      const list = items();
      const i = list.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); close({ focus: true }); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
      else if (e.key === 'Tab') close();
    });
    menu.addEventListener('click', (e) => { if (e.target.closest('.dropdown-item')) close({ focus: true }); });
  });
}

/* ---------- Pagination ---------- */
/**
 * renderPagination(nav, { page, total, perPage, onChange, variant: 'numbers'|'compact' })
 */
export function renderPagination(nav, { page, total, perPage, onChange, variant = 'numbers' }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages <= 1) { nav.innerHTML = ''; return; }
  const btn = (p, label, { current = false, disabled = false, aria } = {}) =>
    `<li><button type="button" class="page-btn" data-page="${p}"${current ? ' aria-current="page"' : ''}${disabled ? ' disabled' : ''}${aria ? ` aria-label="${aria}"` : ''}>${label}</button></li>`;
  let html = btn(page - 1, '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>', { disabled: page === 1, aria: 'Página anterior' });
  if (variant === 'compact') {
    html += `<li class="page-info">${page} / ${pages}</li>`;
  } else {
    const nums = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
    let prev = 0;
    for (const p of [...nums].sort((a, b) => a - b)) {
      if (p - prev > 1) html += '<li class="page-info" aria-hidden="true">…</li>';
      html += btn(p, p, { current: p === page, aria: `Página ${p}` });
      prev = p;
    }
  }
  html += btn(page + 1, '<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>', { disabled: page === pages, aria: 'Próxima página' });
  nav.innerHTML = `<ul class="pagination">${html}</ul>`;
  nav.onclick = (e) => {
    const b = e.target.closest('[data-page]');
    if (b && !b.disabled) onChange(Number(b.dataset.page));
  };
}

/* ---------- Skeletons ---------- */
export const skeletonCards = (n = 6, h = 260) =>
  Array.from({ length: n }, () => `<div class="skeleton skeleton-card" style="height:${h}px" aria-hidden="true"></div>`).join('');

/* ---------- Botão em loading ---------- */
export function setLoading(btn, loading) {
  btn.classList.toggle('is-loading', loading);
  btn.setAttribute('aria-busy', String(loading));
  btn.disabled = loading;
}

/* ---------- Clipboard ---------- */
export async function copyText(text, okMessage = 'Copiado para a área de transferência') {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMessage, { type: 'success' });
  } catch {
    toast('Não foi possível copiar. Copie manualmente: ' + text, { type: 'warning', timeout: 8000 });
  }
}
