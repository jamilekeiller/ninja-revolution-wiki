/**
 * tier-list.js — tier list por função com filtros, ordenação e exportação (canvas PNG / texto).
 * Estado na URL: #?funcao=DPS&modo=PvP&qualidade=UR&elemento=Fogo&q=itachi
 */
import {
  ROLES, escapeHtml, highlight, matches, readHash, writeHash, onHashState, matchOption, avatar, qualityHtml, elementHtml, initials,
} from './data.js';
import { initTabs, toast, copyText } from './components.js';
import { makeSortable, sortBy } from './table-sort.js';
import { openNinja } from './views.js';

const TIERS = ['S', 'A', 'B', 'C'];
const TREND = {
  up: '<i class="fa-solid fa-arrow-trend-up trend-up" aria-hidden="true"></i><span class="sr-only">Subindo</span>',
  down: '<i class="fa-solid fa-arrow-trend-down trend-down" aria-hidden="true"></i><span class="sr-only">Caindo</span>',
  same: '<i class="fa-solid fa-minus trend-same" aria-hidden="true"></i><span class="sr-only">Estável</span>',
};
const TIER_COLORS = { S: ['#f0b36b', '#e0773a'], A: ['#c8a6ff', '#7c3aed'], B: ['#8ec5ff', '#3b82f6'], C: ['#a1a1aa', '#52525b'] };
const EL_COLORS = { Fogo: ['#f97316', '#7f1d1d'], 'Água': ['#38bdf8', '#1e3a8a'], Vento: ['#4ade80', '#14532d'], Terra: ['#d6a35c', '#57381b'], Raio: ['#a78bfa', '#3b0764'] };

export function render(data) {
  const form = document.getElementById('tier-filters');
  const tbody = document.getElementById('tier-tbody');
  const roles = Object.keys(ROLES);
  let state = {};
  let current = [];
  let modal = null;

  const role = () => (roles.includes(state.funcao) ? state.funcao : roles[0]);
  const mode = () => (state.modo === 'PvP' ? 'PvP' : 'PvE');

  const tabs = initTabs(document.getElementById('tier-tabs'), { onChange: (v) => update({ funcao: v === roles[0] ? '' : v }) });
  const sorter = makeSortable(document.getElementById('tier-table'), { onSort: (key, dir) => update({ ordem: key, dir }, { replace: true }) });

  const apply = () => {
    for (const el of form.elements) if (el.name && el.name !== 'modo') el.value = el.tagName === 'SELECT' ? matchOption(el, state[el.name]) : (state[el.name] ?? '');
    form.elements.modo.value = mode();
    tabs.select(role(), { silent: true });
    document.querySelectorAll('#tier-tabs [role="tab"]').forEach((t) => {
      t.querySelector('.tab-count').textContent = data.tierList.filter((e) => e.role === t.dataset.value && e.mode === mode()).length;
    });
    document.getElementById('tier-panel').setAttribute('aria-labelledby', document.querySelector('#tier-tabs [aria-selected="true"]').id);

    const quality = matchOption(form.elements.qualidade, state.qualidade);
    const element = matchOption(form.elements.elemento, state.elemento);
    const key = ['tier', 'name', 'score', 'patch'].includes(state.ordem) ? state.ordem : 'score';
    const dir = state.dir === 'asc' || state.dir === 'desc' ? state.dir : 'desc';
    sorter.set(key, dir);
    const rows = data.tierList
      .filter((e) => e.role === role() && e.mode === mode())
      .map((e) => ({ ...e, n: data.ninjaById.get(e.ninjaId) }))
      .filter(({ n }) => n && (!quality || n.quality === quality) && (!element || n.element === element) && matches(n.name, state.q));
    current = sortBy(rows, key, dir, (r, k) => (k === 'name' ? r.n.name : k === 'tier' ? -TIERS.indexOf(r.tier) * 1000 - r.score : r[k]));

    tbody.innerHTML = current.length ? current.map((r) => `
      <tr class="tier-row-${r.tier}">
        <td><span class="tier tier-${r.tier}" aria-label="Tier ${r.tier}">${r.tier}</span></td>
        <td><div class="ninja-cell">${avatar(r.n, 'avatar-sm')}<div><button type="button" data-open-ninja="${r.n.id}">${highlight(r.n.name, state.q)}</button>
          <div class="ninja-meta">${qualityHtml(r.n.quality)} ${elementHtml(r.n.element)}</div></div></div></td>
        <td><div class="score-cell"><span>${r.score}</span><div class="stat-bar" aria-hidden="true"><span style="width:${r.score}%"></span></div></div></td>
        <td>${TREND[r.trend]}</td>
        <td class="mono text-muted">${escapeHtml(r.patch)}</td>
      </tr>`).join('') : '<tr><td colspan="5" class="table-empty">Nenhum ninja com esses filtros.</td></tr>';

    if (state.ninja && !modal) modal = openNinja(data, state.ninja, { onClose: () => { modal = null; update({ ninja: '' }, { replace: true }); } });
    else if (!state.ninja && modal) modal.close();
  };

  const update = (patch, opts = {}) => { state = { ...state, ...patch }; writeHash(state, opts); apply(); };
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (e) => {
    if (!e.target.name) return;
    update({ [e.target.name]: e.target.name === 'modo' && e.target.value === 'PvE' ? '' : e.target.value }, { replace: e.target.type === 'search' });
  });
  tbody.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open-ninja]');
    if (b) update({ ninja: b.dataset.openNinja });
  });

  /* ---------- Exportação ---------- */
  document.getElementById('tier-export-menu').addEventListener('click', async (e) => {
    const kind = e.target.closest('[data-export]')?.dataset.export;
    if (kind === 'text') {
      const text = TIERS.map((t) => `${t}: ${current.filter((r) => r.tier === t).map((r) => r.n.name).join(', ') || '—'}`).join('\n');
      copyText(`Tier list ${role()} (${mode()}) — Ninja Revolution Wiki\n${text}`, 'Tier list copiada como texto');
    } else if (kind === 'png') {
      await exportPng(current, role(), mode(), data.meta.version);
    }
  });

  onHashState((s) => { state = s; apply(); });
  state = readHash();
  apply();
}

async function exportPng(rows, role, mode, version) {
  await document.fonts?.ready;
  const W = 1200;
  const PAD = 40;
  const CHIP_W = 200;
  const CHIP_H = 56;
  const GAP = 12;
  const LABEL_W = 90;
  const perRow = Math.floor((W - PAD * 2 - LABEL_W - GAP) / (CHIP_W + GAP));
  const groups = TIERS.map((t) => rows.filter((r) => r.tier === t));
  const heights = groups.map((g) => Math.max(1, Math.ceil(g.length / perRow)) * (CHIP_H + GAP) + GAP);
  const H = 150 + heights.reduce((a, b) => a + b + 14, 0) + 50;
  const dpr = 2;
  const c = document.createElement('canvas');
  c.width = W * dpr;
  c.height = H * dpr;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#120a24');
  bg.addColorStop(0.4, '#0a0a0b');
  bg.addColorStop(1, '#080809');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#b69cff';
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('NINJA REVOLUTION WIKI · TIER LIST', PAD, 56);
  ctx.fillStyle = '#f7f7f8';
  ctx.font = '700 40px "Space Grotesk", Inter, sans-serif';
  ctx.fillText(`${role} · ${mode}`, PAD, 104);
  ctx.fillStyle = '#8b8b94';
  ctx.font = '500 14px Inter, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`v${version} · ${new Date().toLocaleDateString('pt-BR')}`, W - PAD, 104);
  ctx.textAlign = 'left';

  const round = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  let y = 140;
  TIERS.forEach((t, i) => {
    const h = heights[i];
    round(PAD, y, W - PAD * 2, h, 14);
    ctx.fillStyle = '#101012';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.10)';
    ctx.stroke();
    const tg = ctx.createLinearGradient(PAD, y, PAD + LABEL_W, y + h);
    tg.addColorStop(0, TIER_COLORS[t][0]);
    tg.addColorStop(1, TIER_COLORS[t][1]);
    round(PAD, y, LABEL_W, h, 14);
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.fillStyle = t === 'S' || t === 'B' ? '#0a0a0b' : '#fff';
    ctx.font = '800 42px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t, PAD + LABEL_W / 2, y + h / 2 + 15);
    ctx.textAlign = 'left';
    groups[i].forEach((r, k) => {
      const cx = PAD + LABEL_W + GAP + (k % perRow) * (CHIP_W + GAP);
      const cy = y + GAP + Math.floor(k / perRow) * (CHIP_H + GAP);
      round(cx, cy, CHIP_W, CHIP_H, 28);
      ctx.fillStyle = '#151517';
      ctx.fill();
      const [a, b] = EL_COLORS[r.n.element];
      const ag = ctx.createLinearGradient(cx, cy, cx + 44, cy + 44);
      ag.addColorStop(0, a);
      ag.addColorStop(1, b);
      ctx.beginPath();
      ctx.arc(cx + 28, cy + 28, 20, 0, Math.PI * 2);
      ctx.fillStyle = ag;
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '700 13px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(initials(r.n.name), cx + 28, cy + 33);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f7f7f8';
      ctx.font = '600 13px Inter, sans-serif';
      let name = r.n.name;
      while (ctx.measureText(name).width > CHIP_W - 66 && name.length > 4) name = `${name.slice(0, -2)}…`;
      ctx.fillText(name, cx + 56, cy + 25);
      ctx.fillStyle = '#8b8b94';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillText(`${r.n.quality} · ${r.score}`, cx + 56, cy + 42);
    });
    if (!groups[i].length) {
      ctx.fillStyle = '#6e6e76';
      ctx.font = '500 14px Inter, sans-serif';
      ctx.fillText('—', PAD + LABEL_W + 24, y + h / 2 + 5);
    }
    y += h + 14;
  });
  ctx.fillStyle = '#6e6e76';
  ctx.font = '500 12px Inter, sans-serif';
  ctx.fillText('Simulação com todos os ninjas no máximo. Resultado no seu jogo varia conforme investimento.', PAD, H - 24);

  c.toBlob((blob) => {
    if (!blob) { toast('Não foi possível gerar a imagem.', { type: 'error' }); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `tier-list-${role.toLowerCase()}-${mode.toLowerCase()}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Imagem da tier list gerada!', { type: 'success' });
  }, 'image/png');
}
