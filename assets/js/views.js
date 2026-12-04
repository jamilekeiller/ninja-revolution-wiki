/**
 * views.js — renderização das páginas: Home, Ninjas, Itens, Equipamentos,
 * Sistemas, Eventos, Dúvidas e Links. (Calendário, Tier list e Times têm módulos próprios.)
 */
import {
  QUALITIES, ELEMENTS, ROLES, RARITIES, RARITY_BADGE, ITEM_TYPES, EVENT_TYPES, STATUS,
  escapeHtml, highlight, matches, normalizeText, collator, pageUrl, readHash, writeHash, onHashState,
  matchOption, avatar, qualityHtml, elementHtml, roleHtml, rarityClass, emptyState, fillSelect,
  formatDate, formatRange, daysBetween, slugify, initials, ROOT,
} from './data.js';
import {
  openModal, initAccordion, accordionItem, setAccordionItem, initTabs, renderPagination, toast, copyText,
} from './components.js';
import { makeSortable, sortBy } from './table-sort.js';

/** Ícone original do jogo (decorativo). */
const gameImg = (path, size = 32) =>
  `<img class="game-icon" src="${new URL(path, ROOT).pathname}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">`;

const $ = (sel, root = document) => root.querySelector(sel);
const STAT_MAX = { hp: 60000, atk: 6000, def: 3000, spd: 150 };
const STAT_LABEL = { hp: 'Vida', atk: 'Ataque', def: 'Defesa', spd: 'Velocidade' };

/* =========================================================================
   Detalhe do ninja (modal offcanvas) — usado também por tier-list e times
   ========================================================================= */
export function ninjaDetailHtml(data, n) {
  const stats = Object.entries(n.stats).map(([k, v]) => `
    <div><dt>${STAT_LABEL[k]}</dt><dd>${v.toLocaleString('pt-BR')}</dd>
      <div class="stat-bar" style="margin-top:8px" aria-hidden="true"><span style="width:${Math.min(100, (v / STAT_MAX[k]) * 100).toFixed(0)}%"></span></div>
    </div>`).join('');
  const skills = n.skills.map((s) => `
    <div class="skill">
      <div class="skill-head"><span class="badge ${s.type === 'Ultimate' ? 'badge-purple' : 'badge-info'}">${s.type}</span><strong>${escapeHtml(s.name)}</strong></div>
      <p>${escapeHtml(s.desc)}</p>
    </div>`).join('');
  const syn = n.synergy.map((id) => data.ninjaById.get(id)).filter(Boolean)
    .map((s) => `<li><button type="button" data-open-ninja="${s.id}">${avatar(s, 'avatar-sm')}${escapeHtml(s.name)}</button></li>`).join('');
  const tiers = data.tierList.filter((t) => t.ninjaId === n.id)
    .map((t) => `<span class="badge badge-purple">${t.mode}: Tier ${t.tier} · ${t.score}</span>`).join(' ');
  return `
    <div class="detail-head">
      ${n.image ? `<img class="detail-portrait el-${n.element}" src="${new URL(n.image, ROOT).pathname}" alt="Retrato de ${escapeHtml(n.name)}" width="360" height="390">` : avatar(n, 'avatar-lg')}
      <div>
        <h3>${escapeHtml(n.name)}</h3>
        <div class="ninja-meta">${qualityHtml(n.quality)} ${elementHtml(n.element)} ${roleHtml(n.role)}</div>
        <ul class="tag-list" style="margin-top:10px">${n.tags.map((t) => `<li class="tag">${escapeHtml(t)}</li>`).join('')}</ul>
      </div>
    </div>
    <section class="detail-section"><h4>Atributos base (nível 1)</h4><dl class="dl-grid">${stats}</dl></section>
    <section class="detail-section"><h4>Habilidades</h4>${skills}</section>
    <section class="detail-section"><h4>Como conseguir</h4><p class="text-muted" style="margin:0">${escapeHtml(n.obtain)}</p></section>
    ${tiers ? `<section class="detail-section"><h4>Tier list</h4><div class="row">${tiers}</div></section>` : ''}
    <section class="detail-section"><h4>Sinergias</h4>${syn ? `<ul class="synergy-list">${syn}</ul>` : '<p class="text-dim">Sem sinergias registradas.</p>'}</section>
    <div class="row" style="margin-top:24px">
      <a class="btn btn-ghost btn-sm" href="${pageUrl('ninjas', { ninja: n.id })}"><i class="fa-solid fa-link" aria-hidden="true"></i>Link direto</a>
      <a class="btn btn-ghost btn-sm" href="${pageUrl('times', { q: n.name })}"><i class="fa-solid fa-people-group" aria-hidden="true"></i>Times com este ninja</a>
    </div>`;
}

export function openNinja(data, id, { onClose } = {}) {
  const n = data.ninjaById.get(id);
  if (!n) return null;
  const modal = openModal({ title: n.name, body: ninjaDetailHtml(data, n), size: 'modal-drawer', onClose });
  modal.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open-ninja]');
    if (!b) return;
    const next = data.ninjaById.get(b.dataset.openNinja);
    modal.setContent(next.name, ninjaDetailHtml(data, next));
    modal.dialog.querySelector('[data-close]').focus();
  });
  return modal;
}

/* Liga campos de formulário ao estado do hash. */
function bindForm(form, fields, onChange) {
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (e) => {
    const name = e.target.name;
    if (!name || !(name in fields)) return;
    onChange({ [name]: e.target.value }, { replace: e.target.type === 'search' || e.target.type === 'text' });
  });
}
function syncForm(form, state) {
  for (const el of form.elements) {
    if (!el.name) continue;
    const v = state[el.name] ?? '';
    el.value = el.tagName === 'SELECT' ? matchOption(el, v) : v;
  }
}
function scrollToTop(el) {
  const top = el.getBoundingClientRect().top + scrollY - 90;
  if (top < scrollY) scrollTo({ top });
}
function filterPanelToggle() {
  const panel = $('.filter-panel');
  const btn = $('.filter-toggle');
  if (!panel || !btn) return;
  if (matchMedia('(max-width: 1024px)').matches) { panel.classList.add('is-collapsed'); btn.setAttribute('aria-expanded', 'false'); }
  btn.addEventListener('click', () => {
    const collapsed = panel.classList.toggle('is-collapsed');
    btn.setAttribute('aria-expanded', String(!collapsed));
  });
}
function countUp(el, to) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = to; return; }
  const t0 = performance.now();
  const step = (t) => {
    const p = Math.min(1, (t - t0) / 700);
    el.textContent = Math.round(to * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* =========================================================================
   HOME
   ========================================================================= */
export function renderHome(data) {
  const stats = {
    ninjas: data.ninjas.length,
    items: data.items.length,
    events: data.events.filter((e) => e.status === 'active').length,
    updates: data.changelog.length,
  };
  document.querySelectorAll('[data-stat]').forEach((el) => countUp(el, stats[el.dataset.stat]));

  // Ninjas "rodando" na home: duas faixas em loop infinito (a cópia é aria-hidden)
  // Retrato de corpo inteiro se existir (n.image), senão silhueta estilizada
  const chip = (n, hidden) => `
    <a class="marquee-card el-${n.element} q-${n.quality}" href="${pageUrl('ninjas', { ninja: n.id })}"${hidden ? ' tabindex="-1" aria-hidden="true"' : ''}>
      ${n.image
        ? `<img src="${new URL(n.image, ROOT).pathname}" alt="" loading="lazy" decoding="async" width="150" height="190">`
        : `<span class="marquee-silhouette" aria-hidden="true"><i class="fa-solid fa-user-ninja"></i><b>${escapeHtml(initials(n.name))}</b></span>`}
      <span class="marquee-name">${escapeHtml(n.name)}</span>
    </a>`;
  const track = $('#marquee-a');
  if (track) {
    const list = data.ninjas;
    track.innerHTML = list.map((n) => chip(n, false)).join('') + list.map((n) => chip(n, true)).join('');
    track.style.setProperty('--marquee-duration', `${list.length * 3}s`);
  }
  const L = data.links;
  const quick = [
    { icon: 'fa-android', brand: true, title: 'APK 32 bits', sub: `v${L.apk32.version} · ${L.apk32.size}`, url: L.apk32.url },
    { icon: 'fa-android', brand: true, title: 'APK 64 bits', sub: `v${L.apk64.version} · ${L.apk64.size}`, url: L.apk64.url },
    { icon: 'fa-discord', brand: true, title: 'Discord', sub: 'Comunidade oficial', url: L.discord.url },
    { icon: 'fa-globe', title: 'Site oficial', sub: 'ninjarevolution.ryzengames.com', url: L.official.url },
    { icon: 'fa-facebook', brand: true, title: 'Facebook', sub: 'Notícias e sorteios', url: L.facebook.url },
    { icon: 'fa-comments', title: 'Chat Ryzen', sub: 'Chat da comunidade', url: L.chat.url },
  ];
  $('#quick-links').innerHTML = quick.map((q) => `
    <a class="card card-interactive quick-link" href="${escapeHtml(q.url)}" target="_blank" rel="noopener noreferrer">
      <span class="stat-icon"><i class="${q.brand ? 'fa-brands' : 'fa-solid'} ${q.icon}" aria-hidden="true"></i></span>
      <span><strong>${q.title}</strong><small>${escapeHtml(q.sub)}</small></span>
      <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i><span class="sr-only">(abre em nova aba)</span>
    </a>`).join('');
}

/* =========================================================================
   NINJAS
   ========================================================================= */
const NINJA_PER_PAGE = 12;
const NINJA_SORTS = {
  qualidade: (a, b) => QUALITIES.indexOf(a.quality) - QUALITIES.indexOf(b.quality) || collator.compare(a.name, b.name),
  nome: (a, b) => collator.compare(a.name, b.name),
  ataque: (a, b) => b.stats.atk - a.stats.atk,
  vida: (a, b) => b.stats.hp - a.stats.hp,
  velocidade: (a, b) => b.stats.spd - a.stats.spd,
};

export function renderNinjas(data) {
  const form = $('#ninja-filters');
  const grid = $('#ninja-grid');
  const pager = $('#ninja-pagination');
  fillSelect(form.elements.tag, data.tags);
  $('#ninja-count').textContent = data.ninjas.length;
  filterPanelToggle();

  let state = {};
  let modal = null;

  const apply = () => {
    syncForm(form, state);
    const sortForm = $('#ninja-sort');
    sortForm.value = NINJA_SORTS[state.ordem] ? state.ordem : 'qualidade';
    const view = state.vista === 'lista' ? 'lista' : 'grid';
    grid.classList.toggle('is-list', view === 'lista');
    document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));

    const f = {
      q: state.q, quality: matchOption(form.elements.qualidade, state.qualidade),
      element: matchOption(form.elements.elemento, state.elemento),
      role: matchOption(form.elements.funcao, state.funcao), tag: matchOption(form.elements.tag, state.tag),
    };
    const list = data.ninjas
      .filter((n) => (!f.quality || n.quality === f.quality) && (!f.element || n.element === f.element)
        && (!f.role || n.role === f.role) && (!f.tag || n.tags.includes(f.tag))
        && matches(`${n.name} ${n.tags.join(' ')} ${n.skills.map((s) => s.name).join(' ')}`, f.q))
      .sort(NINJA_SORTS[sortForm.value]);
    const pages = Math.max(1, Math.ceil(list.length / NINJA_PER_PAGE));
    const page = Math.min(pages, Math.max(1, Number(state.pagina) || 1));
    const slice = list.slice((page - 1) * NINJA_PER_PAGE, page * NINJA_PER_PAGE);

    $('#ninja-result-count').innerHTML = `<strong>${list.length}</strong> de ${data.ninjas.length} ninjas`;
    grid.innerHTML = slice.length ? slice.map((n) => `
      <article class="card card-interactive ninja-card">
        <div class="ninja-card-media el-${n.element}">
          ${qualityHtml(n.quality)}
          ${n.isNew ? '<span class="badge badge-solid">Novo</span>' : n.isPopular ? '<span class="badge badge-warning">Popular</span>' : ''}
          ${n.image ? `<img class="ninja-portrait" src="${new URL(n.image, ROOT).pathname}" alt="" loading="lazy" decoding="async" width="360" height="390">` : avatar(n)}
        </div>
        <div class="ninja-card-body">
          <h3>${highlight(n.name, f.q)}</h3>
          <div class="ninja-meta">${elementHtml(n.element)} ${roleHtml(n.role)}</div>
          <ul class="tag-list" aria-label="Tags">${n.tags.map((t) => `<li class="tag">${escapeHtml(t)}</li>`).join('')}</ul>
          <button type="button" class="btn btn-ghost btn-sm btn-block" data-open-ninja="${n.id}">Ver detalhes<span class="sr-only"> de ${escapeHtml(n.name)}</span></button>
        </div>
      </article>`).join('') : emptyState('Nenhum ninja com esses filtros.', 'fa-user-slash');
    renderPagination(pager, {
      page, total: list.length, perPage: NINJA_PER_PAGE,
      onChange: (p) => { update({ pagina: p }); scrollToTop(grid); },
    });

    if (state.ninja && !modal) {
      modal = openNinja(data, state.ninja, { onClose: () => { modal = null; update({ ninja: '' }, { replace: true }); } });
    } else if (!state.ninja && modal) {
      modal.close();
    }
  };

  const update = (patch, opts = {}) => {
    const resetPage = Object.keys(patch).some((k) => !['pagina', 'ninja', 'vista'].includes(k));
    state = { ...state, ...patch, ...(resetPage ? { pagina: '' } : {}) };
    writeHash(state, opts);
    apply();
  };

  bindForm(form, { q: 1, qualidade: 1, elemento: 1, funcao: 1, tag: 1 }, update);
  $('#ninja-sort').addEventListener('change', (e) => update({ ordem: e.target.value }));
  form.addEventListener('reset', () => setTimeout(() => update({ q: '', qualidade: '', elemento: '', funcao: '', tag: '' })));
  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => update({ vista: b.dataset.view === 'lista' ? 'lista' : '' }, { replace: true })));
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open-ninja]');
    if (b) update({ ninja: b.dataset.openNinja });
  });
  onHashState((s) => { state = s; apply(); });
  state = readHash();
  apply();
}

/* =========================================================================
   ITENS
   ========================================================================= */
const ITEM_PER_PAGE = 15;
export function renderItens(data) {
  const form = $('#item-filters');
  const tbody = $('#items-tbody');
  const cards = $('#item-cards');
  const pager = $('#items-pagination');
  const table = $('#items-table');
  $('#item-count').textContent = data.items.length;
  let state = {};

  const accessor = (item, key) => (key === 'rarity' ? RARITIES.indexOf(item.rarity) : item[key]);
  const sorter = makeSortable(table, { onSort: (key, dir) => update({ ordem: key, dir }, { replace: true }) });

  const icon = (i) => `<span class="item-icon ${rarityClass(i.rarity)}" aria-hidden="true">${i.image ? gameImg(i.image) : `<i class="fa-solid ${ITEM_TYPES[i.type]}"></i>`}</span>`;
  const apply = () => {
    syncForm(form, state);
    const type = matchOption(form.elements.tipo, state.tipo);
    const rarity = matchOption(form.elements.raridade, state.raridade);
    const key = ['name', 'type', 'rarity', 'source'].includes(state.ordem) ? state.ordem : 'name';
    const dir = state.dir === 'desc' ? 'desc' : 'asc';
    sorter.set(key, dir);
    const list = sortBy(
      data.items.filter((i) => (!type || i.type === type) && (!rarity || i.rarity === rarity)
        && matches(`${i.name} ${i.description} ${i.source}`, state.q)),
      key, dir, accessor,
    );
    const pages = Math.max(1, Math.ceil(list.length / ITEM_PER_PAGE));
    const page = Math.min(pages, Math.max(1, Number(state.pagina) || 1));
    const slice = list.slice((page - 1) * ITEM_PER_PAGE, page * ITEM_PER_PAGE);
    $('#item-result-count').innerHTML = `<strong>${list.length}</strong> de ${data.items.length} itens`;
    tbody.innerHTML = slice.length ? slice.map((i) => `
      <tr>
        <td><div class="item-name">${icon(i)}<strong>${highlight(i.name, state.q)}</strong></div></td>
        <td class="nowrap">${escapeHtml(i.type)}</td>
        <td><span class="${RARITY_BADGE[i.rarity]}">${i.rarity}</span></td>
        <td class="desc">${highlight(i.description, state.q)}</td>
        <td class="nowrap text-muted">${escapeHtml(i.source)}</td>
        <td><button type="button" class="btn btn-text btn-sm" data-copy="${i.id}" aria-label="Copiar link de ${escapeHtml(i.name)}"><i class="fa-solid fa-link" aria-hidden="true"></i></button></td>
      </tr>`).join('') : `<tr><td colspan="6" class="table-empty">Nenhum item encontrado.</td></tr>`;
    cards.innerHTML = slice.length ? slice.map((i) => `
      <article class="card item-card">
        <div class="item-name">${icon(i)}<div><strong>${highlight(i.name, state.q)}</strong><div class="text-dim" style="font-size:.74rem">${escapeHtml(i.type)} · ${escapeHtml(i.source)}</div></div></div>
        <p class="truncate-2">${highlight(i.description, state.q)}</p>
        <div class="row"><span class="${RARITY_BADGE[i.rarity]}">${i.rarity}</span>
          <button type="button" class="btn btn-text btn-sm" data-copy="${i.id}" style="margin-left:auto"><i class="fa-solid fa-link" aria-hidden="true"></i> Copiar link</button></div>
      </article>`).join('') : emptyState('Nenhum item encontrado.', 'fa-box-open');
    renderPagination(pager, { page, total: list.length, perPage: ITEM_PER_PAGE, onChange: (p) => { update({ pagina: p }); scrollToTop(table); } });
  };
  const update = (patch, opts = {}) => {
    state = { ...state, ...patch, ...(patch.pagina ? {} : { pagina: '' }) };
    writeHash(state, opts);
    apply();
  };
  bindForm(form, { q: 1, tipo: 1, raridade: 1 }, update);
  form.addEventListener('reset', () => setTimeout(() => update({ q: '', tipo: '', raridade: '' })));
  const onCopy = (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    const item = data.items.find((i) => i.id === b.dataset.copy);
    copyText(new URL(pageUrl('itens', { q: item.name }), location.href).href, `Link de “${item.name}” copiado`);
  };
  tbody.addEventListener('click', onCopy);
  cards.addEventListener('click', onCopy);
  onHashState((s) => { state = s; apply(); });
  state = readHash();
  apply();
}

/* =========================================================================
   EQUIPAMENTOS
   ========================================================================= */
function pieceHtml(set, p) {
  return `
    <div class="detail-head">
      <span class="stat-icon" style="width:64px;height:64px;font-size:1.5rem">${p.image ? gameImg(p.image, 56) : `<i class="fa-solid ${p.icon}" aria-hidden="true"></i>`}</span>
      <div><h3>${escapeHtml(p.piece)} · ${escapeHtml(set.set)}</h3>
        <div class="row"><span class="badge badge-purple">Slot: ${escapeHtml(p.slot)}</span><span class="badge">Nível ${p.level}</span><span class="badge badge-warning">Refino +${p.refine}</span></div></div>
    </div>
    <section class="detail-section"><h4>Atributo principal</h4>
      <dl class="dl-grid"><div><dt>${escapeHtml(p.mainStat.name)}</dt><dd>${escapeHtml(p.mainStat.value)}</dd></div></dl></section>
    <section class="detail-section"><h4>Sub-atributos</h4>
      <ul class="substats">${p.subStats.map((s) => `<li><span>${escapeHtml(s.name)}</span><span>${escapeHtml(s.value)}</span></li>`).join('')}</ul></section>
    <section class="detail-section"><h4>Bônus do set</h4>
      <div class="set-bonus" style="margin:0">${Object.entries(set.setBonus).map(([k, v]) => `<div><b>${k}p</b><span>${escapeHtml(v)}</span></div>`).join('')}</div></section>`;
}

export function renderEquipamentos(data) {
  const form = $('#equip-filters');
  const grid = $('#sets-grid');
  fillSelect(form.elements.funcao, Object.keys(ROLES));
  let state = {};
  let modal = null;

  const apply = () => {
    syncForm(form, state);
    const role = matchOption(form.elements.funcao, state.funcao);
    const pecas = state.pecas === '2' || state.pecas === '4' ? Number(state.pecas) : 0;
    form.elements.pecas.value = pecas || '';
    const list = data.equipments.filter((s) => (!role || s.role === role) && (!pecas || s.pieceCount === pecas)
      && matches(`${s.set} ${s.pieces.map((p) => p.piece).join(' ')} ${Object.values(s.setBonus).join(' ')}`, state.q));
    $('#equip-result-count').innerHTML = `<strong>${list.length}</strong> de ${data.equipments.length} sets`;
    grid.innerHTML = list.length ? list.map((s) => `
      <article class="card set-card" id="set-${s.id}">
        <header class="card-header">
          <div class="set-title"><span class="stat-icon">${s.pieces[0]?.image ? gameImg(s.pieces[0].image) : `<i class="fa-solid ${s.icon}" aria-hidden="true"></i>`}</span>
            <div><h3>${highlight(`Set ${s.set}`, state.q)}</h3><small>Classe: ${escapeHtml(s.role)}</small></div></div>
          <span class="badge badge-purple">${s.pieceCount} peças</span>
        </header>
        <div class="set-bonus">${Object.entries(s.setBonus).map(([k, v]) => `<div><b>${k}p</b><span>${highlight(v, state.q)}</span></div>`).join('')}</div>
        <ul class="piece-list" aria-label="Peças do set ${escapeHtml(s.set)}">
          ${s.pieces.map((p, i) => `<li><button type="button" class="piece-btn" data-set="${s.id}" data-piece="${i}">${p.image ? gameImg(p.image, 24) : `<i class="fa-solid ${p.icon}" aria-hidden="true"></i>`}${escapeHtml(p.piece)}<span class="text-dim" style="margin-left:auto;font-size:.72rem">${escapeHtml(p.slot)}</span></button></li>`).join('')}
        </ul>
      </article>`).join('') : emptyState('Nenhum set encontrado.', 'fa-shield');

    if (state.set) {
      const card = document.getElementById(`set-${state.set}`);
      if (card && state.peca === undefined) {
        card.scrollIntoView({ block: 'center' });
        card.style.borderColor = 'var(--purple-light)';
      }
    }
    if (state.set && state.peca !== undefined && !modal) {
      const set = data.equipments.find((s) => s.id === state.set);
      const p = set?.pieces[Number(state.peca)];
      if (p) modal = openModal({ title: `${p.piece} — Set ${set.set}`, body: pieceHtml(set, p), onClose: () => { modal = null; const { peca, ...rest } = state; state = rest; writeHash(state, { replace: true }); } });
    } else if (state.peca === undefined && modal) modal.close();
  };
  const update = (patch, opts) => { state = { ...state, ...patch }; writeHash(state, opts); apply(); };
  bindForm(form, { q: 1, funcao: 1, pecas: 1 }, update);
  form.addEventListener('reset', () => setTimeout(() => update({ q: '', funcao: '', pecas: '' })));
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-piece]');
    if (b) update({ set: b.dataset.set, peca: b.dataset.piece });
  });
  onHashState((s) => { state = s; apply(); });
  state = readHash();
  apply();
}

/* =========================================================================
   SISTEMAS
   ========================================================================= */
export function renderSistemas(data) {
  const root = $('#systems-root');
  root.innerHTML = data.systems.map((cat) => `
    <section class="system-category" id="cat-${slugify(cat.category)}" aria-labelledby="cat-${slugify(cat.category)}-h">
      <h2 id="cat-${slugify(cat.category)}-h"><i class="fa-solid ${cat.icon}" aria-hidden="true"></i>${escapeHtml(cat.category)} <span class="badge">${cat.items.length}</span></h2>
      <div class="accordion" data-accordion="multiple">
        ${cat.items.map((it) => accordionItem({
          id: `sys-${it.id}`, title: it.title, icon: it.icon,
          content: `<p>${escapeHtml(it.summary)}</p>
            <div class="system-detail" id="sys-${it.id}-more" hidden>${it.detail.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}</div>
            <div class="row"><button type="button" class="btn btn-outline btn-sm" data-more="${it.id}" aria-expanded="false" aria-controls="sys-${it.id}-more">Ler mais</button>
            <button type="button" class="btn btn-text btn-sm" data-copy-anchor="${it.id}"><i class="fa-solid fa-link" aria-hidden="true"></i> Copiar link</button></div>`,
        })).join('')}
      </div>
    </section>`).join('');
  root.querySelectorAll('.accordion').forEach(initAccordion);
  $('#systems-toc').innerHTML = data.systems.map((c) => `
    <li><a href="#cat-${slugify(c.category)}"><i class="fa-solid ${c.icon}" aria-hidden="true" style="width:22px;color:var(--purple-text)"></i>${escapeHtml(c.category)}<span class="text-dim" style="margin-left:auto;font-family:var(--font-mono);font-size:.72rem">${c.items.length}</span></a></li>`).join('');

  root.addEventListener('click', (e) => {
    const more = e.target.closest('[data-more]');
    if (more) {
      const d = document.getElementById(`sys-${more.dataset.more}-more`);
      d.hidden = !d.hidden;
      more.setAttribute('aria-expanded', String(!d.hidden));
      more.textContent = d.hidden ? 'Ler mais' : 'Mostrar menos';
    }
    const cp = e.target.closest('[data-copy-anchor]');
    if (cp) copyText(new URL(`#sys-${cp.dataset.copyAnchor}`, location.href).href, 'Link da seção copiado');
  });

  const openFromHash = () => {
    const m = location.hash.match(/^#sys-([\w-]+)$/);
    if (!m) return;
    const item = document.getElementById(`sys-${m[1]}`);
    if (!item) return;
    setAccordionItem(item, true);
    const more = item.querySelector('[data-more]');
    if (more && more.getAttribute('aria-expanded') === 'false') more.click();
    item.scrollIntoView({ block: 'start' });
    item.querySelector('.accordion-trigger').focus({ preventScroll: true });
  };
  addEventListener('hashchange', openFromHash);
  openFromHash();
}

/* =========================================================================
   EVENTOS
   ========================================================================= */
export function eventRulesHtml(ev) {
  const list = (arr) => `<ul class="bullet-list">${arr.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>`;
  return `
    <div class="event-banner ev-${ev.type}" style="border-radius:12px;margin-bottom:20px"><span class="${STATUS[ev.status].badge}">${STATUS[ev.status].label}</span><i class="fa-solid ${EVENT_TYPES[ev.type]}" aria-hidden="true"></i></div>
    <p class="event-period"><i class="fa-regular fa-calendar" aria-hidden="true"></i>${formatRange(ev.start, ev.end)} · ${escapeHtml(ev.type)}</p>
    <p class="text-secondary">${escapeHtml(ev.description)}</p>
    <section class="detail-section"><h4>Requisitos</h4>${list(ev.rules.requirements)}</section>
    <section class="detail-section"><h4>Missões</h4>${list(ev.rules.missions)}</section>
    <section class="detail-section"><h4>Recompensas por marco</h4>
      <ol class="milestones">${ev.rules.milestones.map((m) => `<li><span>${escapeHtml(m.goal)}</span><span>${escapeHtml(m.reward)}</span></li>`).join('')}</ol></section>
    <section class="detail-section"><h4>Dicas</h4>${list(ev.rules.tips)}</section>`;
}

function eventWhen(ev, today) {
  if (ev.status === 'active') { const d = daysBetween(today, ev.end); return d === 0 ? 'Termina hoje' : `Termina em ${d} dia${d > 1 ? 's' : ''}`; }
  if (ev.status === 'upcoming') { const d = daysBetween(today, ev.start); return `Começa em ${d} dia${d > 1 ? 's' : ''}`; }
  return `Encerrado em ${formatDate(ev.end)}`;
}

export function renderEventos(data) {
  const groups = { ativos: 'active', proximos: 'upcoming', encerrados: 'ended' };
  for (const [tab, status] of Object.entries(groups)) {
    const list = data.events.filter((e) => e.status === status);
    if (status === 'ended') list.reverse();
    $(`#tab-${tab} .tab-count`).textContent = list.length;
    $(`#panel-${tab}`).innerHTML = list.length ? `<div class="event-grid">${list.map((ev) => `
      <article class="card event-card" id="ev-${ev.id}">
        <div class="event-banner ev-${ev.type}"><span class="${STATUS[ev.status].badge}">${STATUS[ev.status].label}</span><i class="fa-solid ${EVENT_TYPES[ev.type]}" aria-hidden="true"></i></div>
        <div class="card-body">
          <div class="row"><span class="badge badge-purple">${escapeHtml(ev.type)}</span><span class="text-dim" style="font-size:.76rem">${eventWhen(ev, data.today)}</span></div>
          <h3>${escapeHtml(ev.title)}</h3>
          <p class="event-period"><i class="fa-regular fa-calendar" aria-hidden="true"></i>${formatRange(ev.start, ev.end)}</p>
          <ul class="reward-list" aria-label="Recompensas">${ev.rewards.slice(0, 4).map((r) => `<li><i class="fa-solid fa-gift" aria-hidden="true"></i>${escapeHtml(r)}</li>`).join('')}</ul>
          <button type="button" class="btn btn-ghost btn-sm" data-event="${ev.id}">Ver regras<span class="sr-only"> de ${escapeHtml(ev.title)}</span></button>
        </div>
      </article>`).join('')}</div>` : emptyState('Nenhum evento nesta categoria.', 'fa-calendar-xmark');
  }

  let state = {};
  let modal = null;
  const tabs = initTabs($('#event-tabs'), { onChange: (v) => update({ aba: v === 'ativos' ? '' : v }, { replace: true }) });
  const apply = () => {
    let aba = groups[state.aba] ? state.aba : 'ativos';
    const ev = data.events.find((e) => e.id === state.evento);
    if (ev && !state.aba) aba = Object.keys(groups).find((k) => groups[k] === ev.status);
    tabs.select(aba, { silent: true });
    if (ev && !modal) {
      modal = openModal({ title: ev.title, body: eventRulesHtml(ev), size: 'modal-lg', onClose: () => { modal = null; update({ evento: '' }, { replace: true }); } });
    } else if (!ev && modal) modal.close();
  };
  const update = (patch, opts) => { state = { ...state, ...patch }; writeHash(state, opts); apply(); };
  $('#events-root').addEventListener('click', (e) => {
    const b = e.target.closest('[data-event]');
    if (b) update({ evento: b.dataset.event });
  });
  onHashState((s) => { state = s; apply(); });
  state = readHash();
  apply();
}

/* =========================================================================
   DÚVIDAS
   ========================================================================= */
const FAQ_ICONS = { Iniciante: 'fa-seedling', Ninjas: 'fa-user-ninja', Itens: 'fa-flask', Eventos: 'fa-bolt', 'Técnico': 'fa-screwdriver-wrench', Conta: 'fa-user-shield' };
export function renderDuvidas(data) {
  const input = $('#faq-search');
  const root = $('#faq-root');
  const status = $('#faq-status');
  const cats = [...new Set(data.faqs.map((f) => f.category))];
  let state = {};

  const apply = () => {
    const q = state.q ?? '';
    if (input.value !== q) input.value = q;
    let total = 0;
    root.innerHTML = cats.map((cat) => {
      const list = data.faqs.filter((f) => f.category === cat && (matches(f.q, q) || matches(f.a, q)));
      total += list.length;
      if (!list.length) return '';
      return `<section class="faq-category" aria-labelledby="faq-${slugify(cat)}">
        <h2 id="faq-${slugify(cat)}"><i class="fa-solid ${FAQ_ICONS[cat] ?? 'fa-circle-question'}" aria-hidden="true"></i>${escapeHtml(cat)} <span class="badge">${list.length}</span></h2>
        <div class="accordion" data-accordion="single">
          ${list.map((f) => accordionItem({ id: `faq-${f.id}`, title: f.q, titleHtml: highlight(f.q, q), content: `<p class="mb-0" style="margin:0">${highlight(f.a, q)}</p>`, open: Boolean(q && q.length >= 3) || state.faq === f.id })).join('')}
        </div></section>`;
    }).join('') || emptyState(`Nenhuma dúvida encontrada para “${q}”.`, 'fa-magnifying-glass');
    root.querySelectorAll('.accordion').forEach(initAccordion);
    status.textContent = q ? `${total} pergunta(s) encontrada(s)` : `${data.faqs.length} perguntas`;
    if (state.faq) document.getElementById(`faq-${state.faq}`)?.scrollIntoView({ block: 'center' });
  };
  input.addEventListener('input', () => { state = { q: input.value }; writeHash(state, { replace: true }); apply(); });
  input.closest('form')?.addEventListener('submit', (e) => e.preventDefault());
  onHashState((s) => { state = s; apply(); });
  state = readHash();
  apply();
}

/* =========================================================================
   LINKS
   ========================================================================= */
const QR_LIB = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
function loadQrLib() {
  if (window.qrcode) return Promise.resolve(window.qrcode);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = QR_LIB;
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.onload = () => resolve(window.qrcode);
    s.onerror = reject;
    document.head.append(s);
  });
}

export function renderLinks(data) {
  const L = data.links;
  $('#apk-cards').innerHTML = ['apk32', 'apk64'].map((k) => {
    const a = L[k];
    return `<article class="card card-elevated apk-card">
      <div>
        <h3><i class="fa-brands fa-android" style="color:var(--success)" aria-hidden="true"></i>${escapeHtml(a.label)}</h3>
        <div class="apk-meta"><span class="badge badge-purple">v${escapeHtml(a.version)}</span><span class="badge">${escapeHtml(a.size)}</span><span class="badge">${escapeHtml(a.arch)}</span></div>
        <p class="text-muted" style="font-size:.86rem">${escapeHtml(a.note)}</p>
        <a class="btn btn-primary" href="${escapeHtml(a.url)}" rel="noopener"><i class="fa-solid fa-download" aria-hidden="true"></i>Baixar APK ${k === 'apk32' ? '32' : '64'} bits</a>
      </div>
      <figure class="qr" data-qr="${escapeHtml(a.url)}" style="margin:0" aria-label="QR code para ${escapeHtml(a.label)}"><span class="qr-fallback">Carregando QR…</span></figure>
    </article>`;
  }).join('');

  const cards = [
    { key: 'official', icon: 'fa-solid fa-globe' },
    { key: 'discord', icon: 'fa-brands fa-discord' },
    { key: 'chat', icon: 'fa-solid fa-comments', img: 'assets/images/chat-ryzen.png' },
    { key: 'facebook', icon: 'fa-brands fa-facebook' },
    { key: 'messenger', icon: 'fa-brands fa-facebook-messenger' },
  ];
  $('#link-cards').innerHTML = cards.map(({ key, icon, img }) => {
    const l = L[key];
    const glyph = img
      ? `<img src="${new URL(img, ROOT).pathname}" alt="" width="28" height="28" style="border-radius:6px">`
      : `<i class="${icon}" aria-hidden="true"></i>`;
    return `<article class="card card-interactive link-card">
      <span class="stat-icon">${glyph}</span>
      <h3><a class="card-link" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)}<span class="sr-only"> (abre em nova aba)</span></a></h3>
      <p>${escapeHtml(l.description)}</p>
      <span class="url">${escapeHtml(l.url.replace(/^https?:\/\//, ''))}</span>
    </article>`;
  }).join('');

  $('#changelog').innerHTML = data.changelog.slice(0, 3).map((c, i) => `
    <li class="card"><div class="card-body">
      <h3>v${escapeHtml(c.version)} ${i === 0 ? '<span class="badge badge-solid">Atual</span>' : ''}<span class="text-dim" style="font:.74rem var(--font-mono);margin-left:auto">${formatDate(c.date)}</span></h3>
      <ul class="bullet-list">${c.changes.map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
    </div></li>`).join('');

  loadQrLib().then((qrcode) => {
    document.querySelectorAll('[data-qr]').forEach((fig) => {
      const qr = qrcode(0, 'M');
      qr.addData(fig.dataset.qr);
      qr.make();
      fig.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true, alt: 'QR code', title: fig.getAttribute('aria-label') });
    });
  }).catch(() => {
    document.querySelectorAll('[data-qr] .qr-fallback').forEach((s) => { s.textContent = 'QR indisponível offline'; });
    toast('Não foi possível gerar os QR codes (sem conexão com o CDN).', { type: 'warning' });
  });
}

/* Reexporta helpers usados por outros módulos */
export { normalizeText, ELEMENTS };
