/**
 * team-builder.js — times recomendados: filtros (meta, orçamento, modo) e cálculo mock de sinergia.
 * Estado na URL: #?q=uchiha&meta=sim&orcamento=F2P&modo=PvE&time=t1&ninja=n1
 */
import {
  ROLES, escapeHtml, highlight, matches, readHash, writeHash, onHashState, matchOption, avatar, emptyState,
} from './data.js';
import { openNinja } from './views.js';

const POSITIONS = ['Frente 1', 'Frente 2', 'Frente 3', 'Trás 1', 'Trás 2', 'Trás 3'];

/** Sinergia "calculada" (mock): cobertura de funções, tags em comum e elementos. 0–100. */
export function calcSynergy(members) {
  const roles = new Set(members.map((n) => n.role));
  const coverage = (roles.size / Object.keys(ROLES).length) * 100;
  const tagCount = {};
  members.forEach((n) => n.tags.forEach((t) => { tagCount[t] = (tagCount[t] ?? 0) + 1; }));
  const best = Math.max(0, ...Object.values(tagCount));
  const tags = Math.min(100, (best / members.length) * 140);
  const elCount = {};
  members.forEach((n) => { elCount[n.element] = (elCount[n.element] ?? 0) + 1; });
  const elements = Math.min(100, (Math.max(...Object.values(elCount)) / members.length) * 150);
  const total = Math.round(coverage * 0.35 + tags * 0.4 + elements * 0.25);
  return { coverage: Math.round(coverage), tags: Math.round(tags), elements: Math.round(elements), total };
}

export function render(data) {
  const form = document.getElementById('team-filters');
  const grid = document.getElementById('teams-grid');
  let state = {};
  let modal = null;

  const apply = () => {
    for (const el of form.elements) if (el.name) el.value = el.tagName === 'SELECT' ? matchOption(el, state[el.name]) : (state[el.name] ?? '');
    const meta = form.elements.meta.value;
    const budget = form.elements.orcamento.value;
    const mode = form.elements.modo.value;
    const list = data.teams.filter((t) => {
      const members = t.members.map((id) => data.ninjaById.get(id));
      return (!meta || (meta === 'sim') === t.meta) && (!budget || t.budget === budget) && (!mode || t.mode === mode)
        && matches(`${t.name} ${t.role} ${t.tags.join(' ')} ${members.map((n) => n.name).join(' ')}`, state.q);
    });
    document.getElementById('team-result-count').innerHTML = `<strong>${list.length}</strong> de ${data.teams.length} times`;
    grid.innerHTML = list.length ? list.map((t) => {
      const members = t.members.map((id) => data.ninjaById.get(id));
      const s = calcSynergy(members);
      return `<article class="card team-card" id="team-${t.id}">
        <header class="card-header">
          <div>
            <h3>${highlight(t.name, state.q)}</h3>
            <div class="row">
              <span class="badge badge-purple">${escapeHtml(t.role)}</span>
              <span class="badge ${t.budget === 'F2P' ? 'badge-success' : 'badge-warning'}">${t.budget}</span>
              ${t.meta ? '<span class="badge badge-solid">Meta</span>' : ''}
            </div>
          </div>
          <div class="synergy-score" data-tooltip="Score de sinergia">${t.synergyScore}<small>SINERGIA</small></div>
        </header>
        <ol class="team-slots" aria-label="Formação">
          ${members.map((n, i) => `<li><button type="button" class="slot-btn" data-open-ninja="${n.id}" aria-label="${POSITIONS[i]}: ${escapeHtml(n.name)}">
            <span class="slot-pos" aria-hidden="true">${POSITIONS[i]}</span>${avatar(n, 'avatar-sm')}<span class="slot-name" aria-hidden="true">${highlight(n.name, state.q)}</span></button></li>`).join('')}
        </ol>
        <dl class="team-info">
          <div><dt>Bônus de formação</dt><dd>${escapeHtml(t.formationBonus)}</dd></div>
          <div><dt>Contra-picks</dt><dd>${t.counter.map(escapeHtml).join(' · ')}</dd></div>
          <div><dt>Modo recomendado</dt><dd>${t.mode}</dd></div>
          <div><dt>Tags</dt><dd><ul class="tag-list">${t.tags.map((x) => `<li class="tag">${escapeHtml(x)}</li>`).join('')}</ul></dd></div>
          <details>
            <summary class="btn btn-text btn-sm" style="padding:0">Ver cálculo de sinergia</summary>
            <div style="display:grid;gap:8px;margin-top:10px">
              ${[['Cobertura de funções', s.coverage], ['Tags em comum', s.tags], ['Elementos', s.elements]].map(([l, v]) => `
                <div><div class="row" style="justify-content:space-between;font-size:.76rem"><span>${l}</span><span class="mono">${v}</span></div>
                <div class="stat-bar" aria-hidden="true"><span style="width:${v}%"></span></div></div>`).join('')}
              <p class="text-dim" style="margin:0;font-size:.74rem">Estimativa automática: ${s.total}/100 (o score oficial considera também os bônus de formação).</p>
            </div>
          </details>
        </dl>
      </article>`;
    }).join('') : emptyState('Nenhum time com esses filtros.', 'fa-people-group');

    if (state.time) {
      const card = document.getElementById(`team-${state.time}`);
      if (card) { card.scrollIntoView({ block: 'center' }); card.style.borderColor = 'var(--purple-light)'; }
    }
    if (state.ninja && !modal) modal = openNinja(data, state.ninja, { onClose: () => { modal = null; update({ ninja: '' }, { replace: true }); } });
    else if (!state.ninja && modal) modal.close();
  };

  const update = (patch, opts = {}) => { state = { ...state, ...patch }; writeHash(state, opts); apply(); };
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (e) => { if (e.target.name) update({ [e.target.name]: e.target.value, time: '' }, { replace: e.target.type === 'search' }); });
  form.addEventListener('reset', () => setTimeout(() => update({ q: '', meta: '', orcamento: '', modo: '' })));
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-open-ninja]');
    if (b) update({ ninja: b.dataset.openNinja });
  });
  onHashState((s) => { state = s; apply(); });
  state = readHash();
  apply();
}
