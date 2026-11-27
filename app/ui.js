// Small presentation helpers shared by the views. No framework, no state here.
import { CATEGORIES, MONTHS } from './data.js';

const whole = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const precise = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
export const money = (n, cents = false) => (cents ? precise : whole).format(round2(n));
export const signed = (n, cents = true) => `${n < 0 ? '−' : '+'}${money(Math.abs(n), cents)}`;
export const pct = (part, total) => (total > 0 ? Math.round((part / total) * 1000) / 10 : 0);
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

export function monthLabel(id) {
  return MONTHS.find((m) => m.id === id)?.label ?? id;
}

export function cat(id) {
  return CATEGORIES.find((c) => c.id === id) ?? { id, name: id, color: '#888', group: 'expense', budget: 0 };
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dateLabel(iso) {
  const parts = String(iso).split('-');
  const month = MONTH_SHORT[Number(parts[1]) - 1] ?? parts[1];
  return `${month} ${parts[2] ?? ''}`.trim();
}

export function bar(color, ratio, extra = '') {
  const width = clamp(ratio, 0, 1) * 100;
  return `<span class="bar-track ${extra}"><span class="bar-fill" style="width:${width.toFixed(1)}%;background:${esc(color)}"></span></span>`;
}

export function statusOf(spent, limit) {
  if (limit <= 0) return { key: 'under', text: 'No limit' };
  const ratio = spent / limit;
  if (ratio > 1) return { key: 'over', text: `${pct(spent - limit, limit)}% over` };
  if (ratio >= 0.85) return { key: 'near', text: `${Math.round((1 - ratio) * 100)}% left` };
  return { key: 'under', text: `${Math.round((1 - ratio) * 100)}% left` };
}

export function empty(title, text) {
  return `<div class="card flat"><h3>${esc(title)}</h3><p class="muted">${esc(text)}</p></div>`;
}
