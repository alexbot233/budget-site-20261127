// Hearthline's router and single source of truth. Seed data comes from data.js;
// every edit is stored in one localStorage key and all figures are recomputed.
import { CATEGORIES, MONTHS, TRANSACTIONS, GOALS_SEED, DEBT_SEED, SUBSCRIPTIONS, ESSENTIAL_CATEGORIES } from './data.js';
import { monthLabel, round2, esc } from './ui.js';

const KEY = 'hearthline.ledger.v1';
const ROUTES = {
  overview: { file: 'dashboard.js', title: 'Overview' },
  transactions: { file: 'transactions.js', title: 'Transactions' },
  budgets: { file: 'budgets.js', title: 'Budgets' },
  reports: { file: 'reports.js', title: 'Trends' },
  planning: { file: 'planning.js', title: 'Planning' },
  guide: { file: 'guide.js', title: 'Guide' },
};
const VIEWS = {
  overview: () => import('./dashboard.js'),
  transactions: () => import('./transactions.js'),
  budgets: () => import('./budgets.js'),
  reports: () => import('./reports.js'),
  planning: () => import('./planning.js'),
  guide: () => import('./guide.js'),
};

const seedById = new Map(TRANSACTIONS.map((t) => [t.id, t]));
const numOr = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? round2(n) : fallback;
};

function readSaved() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const saved = readSaved();
const defaultBudgets = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.budget]));
const savedGoals = Array.isArray(saved.plan?.goals) ? saved.plan.goals : [];
const state = {
  month: MONTHS[MONTHS.length - 1].id,
  added: Array.isArray(saved.added) ? saved.added.filter((t) => t && typeof t.name === 'string' && Number(t.amount) > 0) : [],
  removed: Array.isArray(saved.removed) ? saved.removed.filter((id) => seedById.has(id)) : [],
  budgets: Object.fromEntries(CATEGORIES.map((c) => [c.id, numOr(saved.budgets?.[c.id], c.budget)])),
  cancelled: Array.isArray(saved.cancelled) ? saved.cancelled.filter((id) => SUBSCRIPTIONS.some((s) => s.id === id)) : [],
  checks: Array.isArray(saved.checks) ? saved.checks.map(Boolean) : [],
  plan: {
    emergency: {
      current: numOr(saved.plan?.emergency?.current, 4200),
      monthly: numOr(saved.plan?.emergency?.monthly, 350),
      months: Math.max(1, Math.round(numOr(saved.plan?.emergency?.months, 3))),
    },
    goals: GOALS_SEED.map((g) => {
      const edit = savedGoals.find((x) => x?.id === g.id) ?? {};
      return { ...g, current: numOr(edit.current, g.current), target: numOr(edit.target, g.target), monthly: numOr(edit.monthly, g.monthly) };
    }),
    debt: {
      name: DEBT_SEED.name,
      balance: numOr(saved.plan?.debt?.balance, DEBT_SEED.balance),
      apr: numOr(saved.plan?.debt?.apr, DEBT_SEED.apr),
      payment: numOr(saved.plan?.debt?.payment, DEBT_SEED.payment),
    },
  },
  transactions: [],
};

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify({
      added: state.added,
      removed: state.removed,
      budgets: state.budgets,
      cancelled: state.cancelled,
      checks: state.checks,
      plan: state.plan,
    }));
  } catch {
    // Private browsing can refuse storage; the site still works for this session.
  }
}

function rebuild() {
  const hidden = new Set(state.removed);
  state.transactions = [...TRANSACTIONS.filter((t) => !hidden.has(t.id)), ...state.added]
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
}
rebuild();

let toastTimer;
function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path = '', query = ''] = raw.split('?');
  const month = new URLSearchParams(query).get('month');
  return {
    path: ROUTES[path] ? path : 'overview',
    month: MONTHS.some((m) => m.id === month) ? month : null,
  };
}

function routeHash(path, month = state.month) {
  return `#/${path}?month=${month}`;
}

const transactionsFor = (month, rows = state.transactions) => rows.filter((t) => t.date.startsWith(month));

function budgetTotal() {
  return CATEGORIES.filter((c) => c.group === 'expense').reduce((sum, c) => sum + state.budgets[c.id], 0);
}

function totals(month, rows = state.transactions) {
  const monthRows = transactionsFor(month, rows);
  let income = 0;
  let spend = 0;
  let saved = 0;
  for (const t of monthRows) {
    const group = CATEGORIES.find((c) => c.id === t.category)?.group ?? 'expense';
    if (group === 'income') income += t.amount;
    else if (group === 'saving') saved += t.amount;
    else spend += t.amount;
  }
  return {
    income: round2(income), spend: round2(spend), saved: round2(saved),
    net: round2(income - spend - saved),
    remaining: round2(budgetTotal() - spend),
    savingsRate: income > 0 ? (saved / income) * 100 : 0,
    count: monthRows.length,
  };
}

function spendByCategory(month, rows = state.transactions) {
  const sums = new Map();
  for (const t of transactionsFor(month, rows)) {
    if (CATEGORIES.find((c) => c.id === t.category)?.group !== 'expense') continue;
    sums.set(t.category, (sums.get(t.category) ?? 0) + t.amount);
  }
  return [...sums.entries()]
    .map(([id, amount]) => ({ ...CATEGORIES.find((c) => c.id === id), amount: round2(amount) }))
    .sort((a, b) => b.amount - a.amount);
}

const ctx = {
  state,
  categories: CATEGORIES,
  months: MONTHS,
  subscriptions: SUBSCRIPTIONS,
  essential: ESSENTIAL_CATEGORIES,
  get month() { return state.month; },
  get budgetTotal() { return budgetTotal(); },
  transactionsFor,
  totals,
  spendByCategory,
  trends: () => MONTHS.map((m) => ({ ...m, ...totals(m.id) })),
  budget: (id) => state.budgets[id] ?? 0,
  setBudget(id, amount) {
    if (!(id in state.budgets) || !(Number(amount) >= 0)) return;
    state.budgets[id] = numOr(amount, 0);
    persist();
  },
  resetBudgets() {
    state.budgets = { ...defaultBudgets };
    persist();
    toast('Budget limits restored to the starting plan.');
  },
  addTransaction(entry) {
    const date = String(entry.date ?? '');
    const category = CATEGORIES.find((c) => c.id === entry.category && c.group !== 'income');
    const amount = Number(entry.amount);
    const name = String(entry.name ?? '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !category || !(amount > 0) || !name) {
      toast('Add a date, description, category and amount above zero.');
      return null;
    }
    const tx = {
      id: `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      date, name: name.slice(0, 70), category: category.id, amount: round2(amount),
    };
    state.added.push(tx);
    rebuild();
    persist();
    toast(`${name} added to ${monthLabel(date.slice(0, 7))}.`);
    return tx;
  },
  removeTransaction(id) {
    const wasAdded = state.added.some((t) => t.id === id);
    state.added = state.added.filter((t) => t.id !== id);
    if (seedById.has(id) && !state.removed.includes(id)) state.removed.push(id);
    rebuild();
    persist();
    toast(wasAdded ? 'Entry removed.' : 'Seed entry hidden from your ledger.');
  },
  setEmergency(patch) {
    Object.assign(state.plan.emergency, patch);
    for (const key of ['current', 'monthly']) state.plan.emergency[key] = numOr(state.plan.emergency[key], 0);
    state.plan.emergency.months = Math.max(1, Math.round(state.plan.emergency.months) || 1);
    persist();
  },
  setGoal(id, patch) {
    const goal = state.plan.goals.find((g) => g.id === id);
    if (!goal) return;
    for (const [key, value] of Object.entries(patch)) {
      if (key === 'current' || key === 'target' || key === 'monthly') goal[key] = numOr(value, 0);
    }
    persist();
  },
  setDebt(patch) {
    Object.assign(state.plan.debt, patch);
    for (const key of ['balance', 'apr', 'payment']) state.plan.debt[key] = numOr(state.plan.debt[key], 0);
    persist();
  },
  toggleSubscription(id) {
    if (!SUBSCRIPTIONS.some((s) => s.id === id)) return;
    state.cancelled = state.cancelled.includes(id) ? state.cancelled.filter((x) => x !== id) : [...state.cancelled, id];
    persist();
    toast(state.cancelled.includes(id) ? 'Marked for cancellation.' : 'Subscription restored.');
  },
  toggleCheck(index) {
    if (index < 0 || index >= 5) return;
    state.checks[index] = !state.checks[index];
    persist();
  },
  resetChecks() {
    state.checks = [];
    persist();
    toast('Checklist cleared.');
  },
  href: routeHash,
  setMonth(month) {
    if (!MONTHS.some((m) => m.id === month)) return;
    location.hash = routeHash(parseHash().path, month);
  },
  toast,
};

let renderToken = 0;
async function render() {
  const route = parseHash();
  if (route.month) state.month = route.month;
  const path = route.path;
  document.title = `${ROUTES[path].title} · Hearthline`;

  for (const link of document.querySelectorAll('[data-route]')) {
    link.setAttribute('href', routeHash(link.dataset.route));
    if (link.dataset.route === path) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  const select = document.getElementById('month-select');
  if (select) select.value = state.month;
  const note = document.getElementById('period-note');
  if (note) note.textContent = `${monthLabel(state.month)} · ${totals(state.month).count} entries`;

  const root = document.getElementById('view');
  const token = ++renderToken;
  try {
    const view = await VIEWS[path]();
    if (token !== renderToken) return;
    root.innerHTML = '';
    view.render(ctx, root);
  } catch (err) {
    if (token !== renderToken) return;
    root.innerHTML = `<div class="card"><h2>That page could not open</h2><p class="muted">${esc(err?.message ?? 'Unknown error')}</p><a class="btn" href="#/overview">Back to overview</a></div>`;
  }
}

const select = document.getElementById('month-select');
if (select) {
  select.innerHTML = MONTHS.map((m) => `<option value="${m.id}">${esc(m.label)}</option>`).join('');
  select.addEventListener('change', (event) => ctx.setMonth(event.target.value));
}
if (!location.hash) {
  try { history.replaceState(null, '', routeHash('overview')); } catch { location.hash = routeHash('overview'); }
}
window.addEventListener('hashchange', render);
render();

export { ctx };
