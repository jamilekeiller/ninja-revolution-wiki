/**
 * table-sort.js — ordenação de tabelas com eventos delegados.
 * Cabeçalhos ordenáveis: <th data-sort-key="name"><button class="sort-btn">Nome <i></i></button></th>
 */
import { collator } from './data.js';

const ICON = { none: 'fa-sort', ascending: 'fa-sort-up', descending: 'fa-sort-down' };

/** Ordena uma cópia do array. accessor(item, key) permite chaves derivadas (ex.: ordem de raridade). */
export function sortBy(list, key, dir = 'asc', accessor = (item, k) => item[k]) {
  const sign = dir === 'desc' ? -1 : 1;
  return [...list].sort((a, b) => {
    const va = accessor(a, key);
    const vb = accessor(b, key);
    const cmp = typeof va === 'number' && typeof vb === 'number' ? va - vb : collator.compare(String(va ?? ''), String(vb ?? ''));
    return cmp * sign;
  });
}

/**
 * makeSortable(table, { onSort(key, dir), key, dir })
 * Retorna { set(key, dir) } para sincronizar com estado vindo da URL.
 */
export function makeSortable(table, { onSort, key, dir = 'asc' } = {}) {
  const headers = () => [...table.querySelectorAll('th[data-sort-key]')];
  const paint = (k, d) => {
    for (const th of headers()) {
      const state = th.dataset.sortKey === k ? (d === 'desc' ? 'descending' : 'ascending') : 'none';
      th.setAttribute('aria-sort', state);
      const icon = th.querySelector('.sort-btn i');
      if (icon) icon.className = `fa-solid ${ICON[state]}`;
    }
  };
  table.querySelector('thead').addEventListener('click', (e) => {
    const th = e.target.closest('th[data-sort-key]');
    if (!th) return;
    const k = th.dataset.sortKey;
    const current = th.getAttribute('aria-sort');
    const d = current === 'ascending' ? 'desc' : current === 'descending' ? 'asc' : th.dataset.sortDefault || 'asc';
    paint(k, d);
    onSort?.(k, d);
  });
  if (key) paint(key, dir);
  return { set: paint };
}
