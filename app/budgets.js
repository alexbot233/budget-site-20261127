// Budgets: editable monthly limits and honest progress against them.
import { esc, money, pct, bar, statusOf } from './ui.js';

function categorySpend(ctx, id) {
  return ctx.spendByCategory(ctx.month).find((c) => c.id === id)?.amount ?? 0;
}

function applyAverage(ctx, root) {
  const months = ctx.months;
  const averageExpense = (id) => months.reduce((sum, m) => sum + (ctx.spendByCategory(m.id).find((c) => c.id === id)?.amount ?? 0), 0) / months.length;
  const averageSaved = months.reduce((sum, m) => sum + ctx.totals(m.id).saved, 0) / months.length;
  for (const c of ctx.categories) {
    if (c.group === 'expense') ctx.setBudget(c.id, Math.round(averageExpense(c.id) / 10) * 10);
    if (c.group === 'saving') ctx.setBudget(c.id, Math.round(averageSaved / 10) * 10);
  }
  render(ctx, root);
  ctx.toast('Limits now match the three-month average, rounded to $10.');
}

export function render(ctx, root) {
  const t = ctx.totals(ctx.month);
  const rows = [...ctx.categories.filter((c) => c.group === 'expense'), ...ctx.categories.filter((c) => c.group === 'saving')];
  const overCount = rows.filter((c) => (c.group === 'saving' ? t.saved : categorySpend(ctx, c.id)) > ctx.budget(c.id) && ctx.budget(c.id) > 0).length;

  root.innerHTML = `
    <div class="page-head">
      <div><div class="eyebrow">The spending plan</div><h1>Budgets</h1>
      <p class="lede">A limit for each job your money has. Change any number and the whole site uses it immediately; your limits are remembered in this browser.</p></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="average">Use 3-month average</button><button class="btn" type="button" id="restore">Restore starting limits</button></div>
    </div>

    <div class="grid grid-4">
      <section class="card"><div class="metric"><span class="label">Planned spending</span><span class="value">${money(ctx.budgetTotal)}</span><span class="note">Sum of expense limits</span></div></section>
      <section class="card"><div class="metric"><span class="label">Spent this month</span><span class="value">${money(t.spend)}</span><span class="note">From ${t.count} ledger entries</span></div></section>
      <section class="card"><div class="metric"><span class="label">Still available</span><span class="value ${t.remaining < 0 ? 'negative' : 'positive'}">${money(t.remaining)}</span><span class="note">Plan minus actual spending</span></div></section>
      <section class="card"><div class="metric"><span class="label">Limits over</span><span class="value">${overCount}</span><span class="note">Categories needing attention</span></div></section>
    </div>

    <section class="card" style="margin-top:16px">
      <div class="card-head"><div><h2>Category limits</h2><p>${esc(ctx.months.find((m) => m.id === ctx.month)?.label ?? ctx.month)} · savings is a target, not spending</p></div></div>
      ${rows.map((c) => {
        const spent = c.group === 'saving' ? t.saved : categorySpend(ctx, c.id);
        const limit = ctx.budget(c.id);
        const status = statusOf(spent, limit);
        return `<div class="budget-row">
          <div class="budget-name"><i class="swatch" style="background:${esc(c.color)}"></i>${esc(c.name)}</div>
          <div>${bar(status.key === 'over' ? '#ae4539' : c.color, limit > 0 ? spent / limit : 0)}<div class="tiny muted" style="margin-top:5px">${money(spent)} used of ${money(limit)}</div></div>
          <div class="budget-figures"><strong>${money(spent)}</strong><br><span class="muted">${limit > 0 ? `${pct(spent, limit)}% used` : 'no limit'}</span></div>
          <div class="budget-edit-cell">
            <span class="status ${status.key}">${status.key === 'over' ? `${money(spent - limit)} over` : status.text}</span>
            <form class="budget-edit" data-budget="${c.id}">
              <input type="number" min="0" step="10" value="${limit}" aria-label="${esc(c.name)} monthly limit">
              <button class="btn btn-small" type="submit">Set</button>
            </form>
          </div>
        </div>`;
      }).join('')}
    </section>`;

  root.querySelectorAll('[data-budget]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = Number(form.querySelector('input').value);
      if (!Number.isFinite(value) || value < 0) {
        ctx.toast('Enter a limit of zero or more.');
        return;
      }
      ctx.setBudget(form.dataset.budget, value);
      ctx.toast('Limit saved. The overview and progress bars are updated.');
      render(ctx, root);
    });
  });
  root.querySelector('#average').addEventListener('click', () => applyAverage(ctx, root));
  root.querySelector('#restore').addEventListener('click', () => {
    ctx.resetBudgets();
    render(ctx, root);
  });
}
