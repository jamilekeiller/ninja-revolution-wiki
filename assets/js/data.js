/**
 * data.js — carregamento de wiki-data.json, normalização e helpers.
 *
 * Tipos (estilo TypeScript) — ver também README.md:
 *
 * type Quality = "UR" | "SSR" | "SR" | "R";
 * type Element = "Fogo" | "Água" | "Vento" | "Terra" | "Raio";
 * type Role = "DPS" | "Tank" | "Suporte" | "Controle" | "Híbrido";
 * type ISODate = string; // "YYYY-MM-DD"
 *
 * interface Ninja {
 *   id: string; name: string; quality: Quality; element: Element; role: Role;
 *   tags: string[]; stats: { hp: number; atk: number; def: number; spd: number };
 *   skills: { type: "Passiva" | "Ultimate"; name: string; desc: string }[];
 *   obtain: string; synergy: string[]; // ids de outros ninjas
 *   isNew?: boolean; isPopular?: boolean;
 * }
 * interface Item { id; name; type: "Consumível"|"Material"|"Equipamento"|"Moeda"; rarity: "Comum"|"Raro"|"Épico"|"Lendário"; description; source }
 * interface EquipmentSet { id; set; role: Role; icon; pieceCount: 2|4;
 *   pieces: { piece; slot; icon; mainStat: {name; value}; subStats: {name; value}[]; level: number; refine: number }[];
 *   setBonus: { "2": string; "4"?: string } }
 * interface SystemCategory { category; icon; items: { id; title; icon; summary; detail: string[] }[] }
 * interface GameEvent { id; title; type: "Sazonal"|"Gacha"|"PvP"|"Login"|"Guilda"|"Desafio";
 *   status: "active"|"upcoming"|"ended"; start: ISODate; end: ISODate; description; rewards: string[];
 *   rules: { requirements: string[]; missions: string[]; milestones: {goal; reward}[]; tips: string[] } }
 * interface TierEntry { role: Role; tier: "S"|"A"|"B"|"C"; ninjaId; score: number; trend: "up"|"down"|"same"; patch; mode: "PvE"|"PvP" }
 * interface Team { id; name; role; members: string[6]; synergyScore: number; tags: string[]; counter: string[];
 *   mode: "PvE"|"PvP"; budget: "F2P"|"Whale"; meta: boolean; formationBonus: string }
 * interface Faq { id; category; q; a }
 */

export const ROOT = new URL('../../', import.meta.url);
const DATA_URL = new URL('data/wiki-data.json', ROOT);

/* ---------- Metadados de domínio ---------- */
export const PAGES = {
  home: { label: 'Início', icon: 'fa-house', path: 'index.html' },
  ninjas: { label: 'Ninjas', icon: 'fa-user-ninja' },
  itens: { label: 'Itens', icon: 'fa-flask' },
  equipamentos: { label: 'Equipamentos', icon: 'fa-shield-halved' },
  sistemas: { label: 'Sistemas', icon: 'fa-gears' },
  eventos: { label: 'Eventos', icon: 'fa-bolt' },
  calendario: { label: 'Calendário', icon: 'fa-calendar-days' },
  'tier-list': { label: 'Tier list', icon: 'fa-ranking-star' },
  times: { label: 'Times recomendados', icon: 'fa-people-group' },
  duvidas: { label: 'Dúvidas', icon: 'fa-circle-question' },
  links: { label: 'Links', icon: 'fa-link' },
};

export const QUALITIES = ['UR', 'SSR', 'SR', 'R'];
export const ELEMENTS = {
  Fogo: 'fa-fire', 'Água': 'fa-droplet', Vento: 'fa-wind', Terra: 'fa-mountain', Raio: 'fa-bolt',
};
export const ROLES = {
  DPS: 'fa-khanda', Tank: 'fa-shield-halved', Suporte: 'fa-hand-holding-medical',
  Controle: 'fa-hurricane', 'Híbrido': 'fa-yin-yang',
};
export const RARITIES = ['Comum', 'Raro', 'Épico', 'Lendário'];
export const RARITY_BADGE = { Comum: 'badge', Raro: 'badge badge-info', 'Épico': 'badge badge-purple', 'Lendário': 'badge badge-warning' };
export const ITEM_TYPES = { 'Consumível': 'fa-flask', Material: 'fa-gem', Equipamento: 'fa-shield', Moeda: 'fa-coins' };
export const EVENT_TYPES = {
  Sazonal: 'fa-snowflake', Gacha: 'fa-scroll', PvP: 'fa-khanda',
  Login: 'fa-calendar-check', Guilda: 'fa-flag', Desafio: 'fa-dungeon',
};
export const STATUS = {
  active: { label: 'Ativo', badge: 'badge badge-success badge-dot' },
  upcoming: { label: 'Em breve', badge: 'badge badge-info badge-dot' },
  ended: { label: 'Encerrado', badge: 'badge badge-dot' },
};

/* ---------- Carregamento ---------- */
let cache;
export function loadData() {
  cache ??= fetch(DATA_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status} ao carregar wiki-data.json`);
      return res.json();
    })
    .then(normalize);
  return cache;
}

function normalize(raw) {
  const today = todayISO();
  const ninjaById = new Map(raw.ninjas.map((n) => [n.id, n]));
  const events = raw.events
    .map((ev) => ({ ...ev, status: eventStatus(ev, today) }))
    .sort((a, b) => a.start.localeCompare(b.start));
  const tags = [...new Set(raw.ninjas.flatMap((n) => n.tags))].sort(collator.compare);
  return { ...raw, events, ninjaById, tags, today };
}

/* ---------- Datas ---------- */
export function todayISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function eventStatus(ev, today = todayISO()) {
  if (today < ev.start) return 'upcoming';
  if (today > ev.end) return 'ended';
  return 'active';
}
export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function daysBetween(a, b) {
  return Math.round((parseISO(b) - parseISO(a)) / 86400000);
}
const dateFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
export const formatDate = (iso) => dateFmt.format(parseISO(iso)).replace(/\./g, '');
export const formatRange = (a, b) => `${formatDate(a)} – ${formatDate(b)}`;

/* ---------- Texto ---------- */
export const collator = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });
export function normalizeText(s = '') {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
export function matches(haystack, query) {
  const q = normalizeText(query);
  return !q || normalizeText(haystack).includes(q);
}
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s = '') => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

/** Destaca termos da busca (ignora acentos) — retorna HTML seguro. */
export function highlight(text, query) {
  const safe = String(text ?? '');
  const terms = normalizeText(query).split(/\s+/).filter((t) => t.length >= 2);
  if (!terms.length) return escapeHtml(safe);
  const norm = safe.normalize('NFC');
  const base = normalizeText(norm);
  if (base.length !== norm.length) return escapeHtml(safe);
  const marks = new Array(norm.length).fill(false);
  for (const t of terms) {
    let i = base.indexOf(t);
    while (i !== -1) {
      marks.fill(true, i, i + t.length);
      i = base.indexOf(t, i + t.length);
    }
  }
  let out = '';
  let open = false;
  for (let i = 0; i < norm.length; i++) {
    if (marks[i] && !open) { out += '<mark>'; open = true; }
    if (!marks[i] && open) { out += '</mark>'; open = false; }
    out += escapeHtml(norm[i]);
  }
  return open ? `${out}</mark>` : out;
}

export function slugify(s) {
  return normalizeText(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function debounce(fn, ms = 150) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

/* ---------- URLs e estado no hash ---------- */
export function pageUrl(page, params) {
  const meta = PAGES[page];
  const path = meta?.path ?? `pages/${page}.html`;
  const url = new URL(path, ROOT);
  const qs = params ? toQuery(params) : '';
  return url.pathname + (qs ? `#?${qs}` : '');
}

function toQuery(obj) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null && v !== '' && v !== false) sp.set(k, v);
  }
  return sp.toString();
}

/** Lê "#?a=1&b=2" (ou "#pagina?a=1") e devolve um objeto. */
export function readHash() {
  const h = location.hash;
  const i = h.indexOf('?');
  if (i === -1) return {};
  return Object.fromEntries(new URLSearchParams(h.slice(i + 1)));
}

/** Grava o estado no hash. replace=true não cria entrada no histórico. */
export function writeHash(state, { replace = false } = {}) {
  const qs = toQuery(state);
  const next = qs ? `#?${qs}` : '';
  if (next === (location.hash.startsWith('#?') ? location.hash : '')) return;
  const url = next || location.pathname + location.search;
  history[replace ? 'replaceState' : 'pushState'](null, '', url);
}

/** Chama cb quando o usuário navega no histórico (voltar/avançar) ou edita o hash. */
export function onHashState(cb) {
  let queued = false;
  const run = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      cb(readHash());
    });
  };
  addEventListener('popstate', run);
  addEventListener('hashchange', run);
}

/** Encontra a opção de um <select> ignorando caixa/acentos (aceita "lendario" → "Lendário"). */
export function matchOption(select, value) {
  if (!value) return '';
  const n = normalizeText(value);
  const opt = [...select.options].find((o) => normalizeText(o.value) === n);
  return opt ? opt.value : '';
}

/* ---------- Fragmentos de HTML reutilizáveis ---------- */
export function initials(name) {
  const words = name.split(/[\s·\-()]+/).filter((w) => w && /^[\p{L}]/u.test(w) && w.length > 2);
  return ((words[0]?.[0] ?? name[0]) + (words[1]?.[0] ?? '')).toUpperCase();
}
export function avatar(n, size = '') {
  const inner = n.head
    ? `<img src="${new URL(n.head, ROOT).pathname}" alt="" width="96" height="96" loading="lazy" decoding="async">`
    : escapeHtml(initials(n.name));
  return `<span class="avatar ${size} el-${n.element} q-${n.quality}${n.head ? ' has-img' : ''}" aria-hidden="true">${inner}</span>`;
}
export const qualityHtml = (q) =>
  `<span class="quality q-${q}"><i class="fa-solid fa-star" aria-hidden="true"></i>${q}</span>`;
export const elementHtml = (e) =>
  `<span class="element el-${e}"><i class="fa-solid ${ELEMENTS[e]}" aria-hidden="true"></i>${escapeHtml(e)}</span>`;
export const roleHtml = (r) =>
  `<span><i class="fa-solid ${ROLES[r]}" aria-hidden="true"></i>${escapeHtml(r)}</span>`;
export const rarityClass = (r) => `r-${normalizeText(r)}`;

export function emptyState(message, icon = 'fa-ghost') {
  return `<div class="empty-state"><i class="fa-solid ${icon}" aria-hidden="true"></i><p>${escapeHtml(message)}</p></div>`;
}

/** Preenche um <select> mantendo a primeira opção ("Todos"). */
export function fillSelect(select, values, labelFn = (v) => v) {
  const first = select.options[0];
  select.replaceChildren(first, ...values.map((v) => new Option(labelFn(v), v)));
}
