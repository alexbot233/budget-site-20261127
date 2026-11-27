// Overview: the month at a glance, drawn from the ledger and the current limits.
import { esc, money, signed, pct, dateLabel, cat, bar } from './ui.js';

function donut(categories, total) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let travelled = 0;
  const segments = categories.map((item) => {
    const length = total > 0 ? (item.amount / total) * circumference : 0;
    const segment = `<circle cx="80" cy="80" r="${radius}" fill="none" stroke="${esc(item.color)}" stroke-width="19" stroke-dasharray="${length.toFixed(2)} ${(circumference - length).toFixed(2)}" stroke-dashoffset="${(-travelled).toFixed(2)}" transform="rotate(-90 80 80)"><title>${esc(item.name)}: ${money(item.amount)}</title></circle>`;
    travelled += length;
    return segment;
  }).join('');
  return `<svg viewBox="0 0 160 160" role="img" aria-label="Spending by category this month">
    <circle cx="80" cy="80" r="${radius}" fill="none" stroke="#eee9dc" stroke-width="19"/>
    ${segments}
    <text x="80" y="75" text-anchor="middle" style="font-size:10px;letter-spacing:.08em">SPENT</text>
    <text x="80" y="96" text-anchor="middle" style="font:600 20px Georgia,serif;fill:#1c3033">${esc(money(total))}</text>
  </svg>`;
}

function trendLine(trend) {
  const max = Math.max(...trend.map((m) => m.saved), 1);
  const points = trend.map((m, i) => ({ x: 34 + i * 132, y: 100 - (m.saved / max) * 68, m }));
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y.toFixed(1)}`).join(' ');
  return `<svg class="chart" viewBox="0 0 320 125" role="img" aria-label="Savings set aside in each of the last three months">
    <line x1="24" y1="100" x2="306" y2="100" stroke="#e2dbc9"/>
    <line x1="24" y1="66" x2="306" y2="66" stroke="#eee9dc" stroke-dasharray="3 4"/>
    <line x1="24" y1="32" x2="306" y2="32" stroke="#eee9dc" stroke-dasharray="3 4"/>
    <path d="${path}" fill="none" stroke="#cf9a3c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    ${points.map((p) => `<circle cx="${p.x}" cy="${p.y.toFixed(1)}" r="4.5" fill="#fffdf8" stroke="#cf9a3c" stroke-width="3"><title>${esc(p.m.label)}: ${money(p.m.saved)}</title></circle><text x="${p.x}" y="118" text-anchor="middle">${esc(p.m.short)}</text>`).join('')}
  </svg>`;
}

export function render(ctx, root) {
  const t = ctx.totals(ctx.month);
  const categories = ctx.spendByCategory(ctx.month);
  const biggest = categories[0];
  const over = categories.filter((c) => c.amount > ctx.budget(c.id));
  const recent = [...ctx.transactionsFor(ctx.month)].reverse().slice(0, 6);
  const deposits = ctx.transactionsFor(ctx.month).filter((x) => cat(x.category).group === 'income').length;
  const overPlan = t.remaining < 0;
  const planDifference = Math.abs(t.remaining);

  root.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow">Month in review</div>
        <h1>${esc(ctx.months.find((m) => m.id === ctx.month)?.label ?? ctx.month)}</h1>
        <p class="lede">What came in, what went out, and what is still yours to choose. Every number below is added up from the entries in your ledger.</p>
      </div>
      <a class="btn btn-primary" href="${ctx.href('transactions')}">Add an entry</a>
    </div>

    <div class="grid grid-4">
      <section class="card hero span-2">
        <div class="eyebrow">${overPlan ? 'OVER THE SPENDING PLAN' : 'STILL IN THE SPENDING PLAN'}</div>
        <div class="hero-number ${overPlan ? 'negative' : ''}">${money(planDifference)}</div>
        <div class="hero-sub">${overPlan
          ? `Over the ${money(ctx.budgetTotal)} plan by ${money(planDifference)}. Time for a look at the budgets.`
          : `Left of the ${money(ctx.budgetTotal)} you planned to spend this month.`}</div>
        <div class="hero-tags"><span>Income ${money(t.income)}</span><span>Spent ${money(t.spend)}</span><span>Put away ${money(t.saved)}</span></div>
      </section>
      <section class="card"><div class="metric"><span class="label">Spent</span><span class="value">${money(t.spend)}</span><span class="note">${pct(t.spend, t.income)}% of income · ${t.count} entries</span></div></section>
      <section class="card"><div class="metric"><span class="label">Saved</span><span class="value">${money(t.saved)}</span><span class="note">Transfers into savings this month</span></div></section>
      <section class="card"><div class="metric"><span class="label">Income logged</span><span class="value">${money(t.income)}</span><span class="note">${deposits} pay deposits this month</span></div></section>
      <section class="card"><div class="metric"><span class="label">Savings rate</span><span class="value">${t.savingsRate.toFixed(1)}%</span><span class="note">Saved as a share of income</span></div></section>
      <section class="card"><div class="metric"><span class="label">Cash left over</span><span class="value ${t.net < 0 ? 'negative' : 'positive'}">${signed(t.net)}</span><span class="note">After spending and savings transfers</span></div></section>
      <section class="card"><div class="metric"><span class="label">Largest category</span><span class="value">${esc(biggest?.name ?? '—')}</span><span class="note">${biggest ? `${money(biggest.amount)} · ${pct(biggest.amount, t.spend)}% of spend` : 'No spending recorded'}</span></div></section>
    </div>

    <div class="grid grid-2" style="margin-top:16px">
      <section class="card">
        <div class="card-head"><div><h2>Where it went</h2><p>Share of this month's spending</p></div></div>
        <div class="donut-wrap">
          ${donut(categories, t.spend)}
          <div class="legend">${categories.slice(0, 6).map((c) => `<div class="legend-row"><i class="swatch" style="background:${esc(c.color)}"></i><span>${esc(c.name)}</span><span>${pct(c.amount, t.spend)}%</span></div>`).join('')}</div>
        </div>
      </section>
      <section class="card">
        <div class="card-head"><div><h2>Category check</h2><p>Spend against the monthly limits</p></div><a class="btn btn-small" href="${ctx.href('budgets')}">Edit budgets</a></div>
        ${over.length ? `<div class="callout" style="margin-bottom:14px">${esc(over.map((c) => c.name).join(', '))} ${over.length === 1 ? 'is' : 'are'} over the plan this month. The smallest change that helps is usually a spending pause, not a new income stream.</div>` : '<div class="callout" style="margin-bottom:14px">Every tracked category is inside its limit this month. Keep the same rhythm next month.</div>'}
        <div class="cat-rows">${categories.slice(0, 6).map((c) => `<div class="cat-row"><span>${esc(c.name)}</span>${bar(c.color, c.amount / (ctx.budget(c.id) || c.amount || 1))}<span class="amount">${money(c.amount)}</span></div>`).join('')}</div>
      </section>
    </div>

    <div class="grid grid-2" style="margin-top:16px">
      <section class="card">
        <div class="card-head"><div><h2>Recent entries</h2><p>The six newest entries in ${esc(ctx.months.find((m) => m.id === ctx.month)?.short ?? ctx.month)}</p></div><a class="btn btn-small" href="${ctx.href('transactions')}">See all</a></div>
        <div class="tx-list">${recent.map((x) => `<div class="tx-row"><span class="date">${esc(dateLabel(x.date))}</span><span class="tx-name">${esc(x.name)}</span><span class="pill"><i class="swatch" style="background:${esc(cat(x.category).color)}"></i>${esc(cat(x.category).name)}</span><span class="amount ${cat(x.category).group === 'income' ? 'positive' : ''}">${cat(x.category).group === 'income' ? '+' : '−'}${money(x.amount)}</span></div>`).join('')}</div>
      </section>
      <section class="card">
        <div class="card-head"><div><h2>Savings direction</h2><p>Money moved to savings each month</p></div><a class="btn btn-small" href="${ctx.href('reports')}">Full trends</a></div>
        ${trendLine(ctx.trends())}
        <div class="chart-key"><span><i class="swatch" style="background:#cf9a3c"></i>Amount set aside</span></div>
      </section>
    </div>`;
}
