/**
 * calendar.js — calendário mensal leve (sem dependências).
 * Estado na URL: #?mes=2026-12&dia=2026-12-03
 */
import {
  EVENT_TYPES, STATUS, escapeHtml, pageUrl, readHash, writeHash, onHashState, todayISO, formatRange,
} from './data.js';

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const p2 = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${p2(m + 1)}-${p2(d)}`;

export function render(data) {
  const grid = document.getElementById('cal-grid');
  const title = document.getElementById('cal-title');
  const monthSel = document.getElementById('cal-month');
  const yearSel = document.getElementById('cal-year');
  const panel = document.getElementById('cal-day-panel');
  const today = todayISO();

  monthSel.replaceChildren(...MONTHS.map((m, i) => new Option(m[0].toUpperCase() + m.slice(1), i)));
  const years = new Set(data.events.flatMap((e) => [Number(e.start.slice(0, 4)), Number(e.end.slice(0, 4))]));
  years.add(Number(today.slice(0, 4)));
  yearSel.replaceChildren(...[...years].sort().map((y) => new Option(y, y)));

  document.getElementById('cal-legend').innerHTML = Object.entries(EVENT_TYPES)
    .map(([t]) => `<li class="ev-${t}"><span aria-hidden="true"></span>${t}</li>`).join('');

  let state = {};
  const view = () => {
    const [y, m] = (/^\d{4}-\d{2}$/.test(state.mes ?? '') ? state.mes : today.slice(0, 7)).split('-').map(Number);
    return { y, m: m - 1 };
  };
  const eventsOn = (d) => data.events.filter((e) => e.start <= d && d <= e.end);

  const renderDay = (d) => {
    const list = eventsOn(d);
    const [y, m, dd] = d.split('-').map(Number);
    panel.innerHTML = `<p class="text-muted" style="font-size:.85rem">${dd} de ${MONTHS[m - 1]} de ${y}${d === today ? ' · <span class="text-accent">hoje</span>' : ''}</p>` +
      (list.length ? list.map((e) => `
        <a class="day-event ev-${e.type}" href="${pageUrl('eventos', { evento: e.id })}">
          <strong>${escapeHtml(e.title)}</strong>
          <small>${formatRange(e.start, e.end)}</small>
          <div class="row" style="margin-top:6px"><span class="${STATUS[e.status].badge}">${STATUS[e.status].label}</span><span class="badge">${e.type}</span></div>
        </a>`).join('') : '<div class="empty-state" style="padding:32px 12px"><i class="fa-solid fa-calendar-xmark" aria-hidden="true"></i><p>Nenhum evento neste dia.</p></div>');
  };

  const draw = ({ focus = false } = {}) => {
    const { y, m } = view();
    monthSel.value = m;
    yearSel.value = y;
    title.textContent = `${MONTHS[m]} de ${y}`;
    const selected = /^\d{4}-\d{2}-\d{2}$/.test(state.dia ?? '') ? state.dia : (today.startsWith(iso(y, m, 1).slice(0, 7)) ? today : iso(y, m, 1));
    const first = new Date(y, m, 1);
    const start = new Date(y, m, 1 - first.getDay());
    let html = WEEKDAYS.map((w) => `<div class="cal-weekday" role="columnheader">${w}</div>`).join('');
    for (let i = 0; i < 42; i++) {
      const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      const d = iso(dt.getFullYear(), dt.getMonth(), dt.getDate());
      const evs = eventsOn(d);
      const cls = ['cal-day', dt.getMonth() !== m && 'is-outside', d === today && 'is-today'].filter(Boolean).join(' ');
      if (i % 7 === 0) html += i ? '</div><div role="row" style="display:contents">' : '<div role="row" style="display:contents">';
      html += `<button type="button" role="gridcell" class="${cls}" data-day="${d}" aria-pressed="${d === selected}" tabindex="${d === selected ? 0 : -1}"
        aria-label="${dt.getDate()} de ${MONTHS[dt.getMonth()]}${evs.length ? `, ${evs.length} evento(s)` : ', sem eventos'}">
        <span class="cal-num">${dt.getDate()}</span>
        ${evs.slice(0, 3).map((e) => `<span class="cal-pill ev-${e.type}" aria-hidden="true">${escapeHtml(e.title)}</span>`).join('')}
        ${evs.length > 3 ? `<span class="cal-more" aria-hidden="true">+${evs.length - 3}</span>` : ''}
      </button>`;
    }
    grid.innerHTML = `${html}</div>`;
    renderDay(selected);
    if (focus) grid.querySelector('[tabindex="0"]')?.focus();
  };

  const update = (patch, opts = { replace: true }) => {
    state = { ...state, ...patch };
    writeHash(state, opts);
  };
  const go = (y, m) => {
    const d = new Date(y, m, 1);
    update({ mes: `${d.getFullYear()}-${p2(d.getMonth() + 1)}`, dia: '' }, { replace: false });
    draw();
  };

  document.getElementById('cal-prev').addEventListener('click', () => { const { y, m } = view(); go(y, m - 1); });
  document.getElementById('cal-next').addEventListener('click', () => { const { y, m } = view(); go(y, m + 1); });
  document.getElementById('cal-today').addEventListener('click', () => { update({ mes: '', dia: '' }, { replace: false }); draw({ focus: true }); });
  monthSel.addEventListener('change', () => go(Number(yearSel.value), Number(monthSel.value)));
  yearSel.addEventListener('change', () => go(Number(yearSel.value), Number(monthSel.value)));

  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-day]');
    if (!b) return;
    const d = b.dataset.day;
    update({ mes: d.slice(0, 7), dia: d });
    draw({ focus: true });
  });
  grid.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const cur = grid.querySelector('[tabindex="0"]')?.dataset.day ?? today;
    const [y, m, d] = cur.split('-').map(Number);
    const n = new Date(y, m - 1, d + step);
    const next = iso(n.getFullYear(), n.getMonth(), n.getDate());
    update({ mes: next.slice(0, 7), dia: next });
    draw({ focus: true });
  });

  onHashState((s) => { state = s; draw(); });
  state = readHash();
  draw();
}
