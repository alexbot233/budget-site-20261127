// Trends: month-over-month tables, category bars and a savings/spending line.
import { esc, money, pct } from './ui.js';

function categoryBars(ctx) {
  const totalsByCategory = new Map();
  for (const m of ctx.months) {
    for (const c of ctx.spendByCategory(m.id)) totalsByCategory.set(c.id, (totalsByCategory.get(c.id) ?? 0) + c.amount);
  }
  const top = [...totalsByCategory.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => ctx.categories.find((c) => c.id === id));
  const data = top.map((c) => ({ name: c.name, values: ctx.months.map((m) => ctx.spendByCategory(m.id).find((x) => x.id === c.id)?.amount ?? 0) }));
  const max = Math.max(1, ...data.flatMap((d) => d.values));
  const bottom = 200;
  const plot = 150;
  const width = 700;
  const groupWidth = width / Math.max(data.length, 1);
  const barWidth = 22;
  const monthColors = ['#4e90a4', '#cf9a3c', '#bd5c3c'];
  return `<svg class="chart" viewBox="0 0 700 240" role="img" aria-label="Spending by category across the three months">
    ${[0, 0.5, 1].map((f) => `<line x1="36" y1="${bottom - f * plot}" x2="690" y2="${bottom - f * plot}" stroke="#e2dbc9" stroke-dasharray="${f === 0 ? '0' : '3 4'}"/><text x="0" y="${bottom - f * plot + 4}">${money(max * f)}</text>`).join('')}
    ${data.map((group, i) => {
      const centre = 36 + i * groupWidth + groupWidth / 2;
      return `<text x="${centre}" y="224" text-anchor="middle">${esc(group.name)}</text>` + group.values.map((v, j) => {
        const height = (v / max) * plot;
        const x = centre - barWidth * 1.5 + j * barWidth;
        return `<rect x="${x.toFixed(1)}" y="${(bottom - height).toFixed(1)}" width="${barWidth - 3}" height="${height.toFixed(1)}" rx="3" fill="${monthColors[j]}"><title>${esc(group.name)}, ${esc(ctx.months[j].label)}: ${money(v)}</title></rect>`;
      }).join('');
    }).join('')}
  </svg>
  <div class="chart-key">${ctx.months.map((m, i) => `<span><i class="swatch" style="background:${monthColors[i]}"></i>${esc(m.short)} ${esc(m.id.slice(0, 4))}</span>`).join('')}</div>`;
}

function flowLine(ctx, metric) {
  const rows = ctx.trends();
  const values = rows.map((m) => m[metric]);
  const max = Math.max(1, ...values);
  const points = values.map((v, i) => ({ x: 60 + i * 265, y: 190 - (v / max) * 145, v, m: rows[i] }));
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y.toFixed(1)}`).join(' ');
  const area = `${path} L${points[points.length - 1].x} 190 L${points[0].x} 190 Z`;
  return `<svg class="chart" viewBox="0 0 690 225" role="img" aria-label="${metric === 'saved' ? 'Savings' : 'Spending'} in each month">
    ${[0, 0.5, 1].map((f) => `<line x1="48" y1="${190 - f * 145}" x2="670" y2="${190 - f * 145}" stroke="#e2dbc9" stroke-dasharray="${f === 0 ? '0' : '3 4'}"/><text x="0" y="${194 - f * 145}">${money(max * f)}</text>`).join('')}
    <path d="${area}" fill="${metric === 'saved' ? '#cf9a3c1c' : '#bd5c3c1c'}"/>
    <path d="${path}" fill="none" stroke="${metric === 'saved' ? '#b8872c' : '#bd5c3c'}" stroke-width="3" stroke-linecap="round"/>
    ${points.map((p) => `<circle cx="${p.x}" cy="${p.y.toFixed(1)}" r="5" fill="#fffdf8" stroke="${metric === 'saved' ? '#b8872c' : '#bd5c3c'}" stroke-width="3"><title>${esc(p.m.label)}: ${money(p.v)}</title></circle><text x="${p.x}" y="214" text-anchor="middle">${esc(p.m.short)} ${esc(p.m.id.slice(0, 4))}</text><text x="${p.x}" y="${(p.y - 12).toFixed(1)}" text-anchor="middle" style="font-weight:700;fill:#1c3033">${money(p.v)}</text>`).join('')}
  </svg>`;
}

function delta(value, goodWhenDown = false) {
  if (Math.abs(value) < 0.005) return '<span class="muted">no change</span>';
  const good = goodWhenDown ? value < 0 : value > 0;
  return `<span class="${good ? 'positive' : 'negative'}">${value > 0 ? '+' : '−'}${money(Math.abs(value))}</span>`;
}

export function render(ctx, root) {
  const rows = ctx.trends();
  let metric = 'saved';

  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Looking back</div><h1>Trends</h1>
    <p class="lede">Compare whole months instead of guessing. Income, spending, savings and the categories that moved are all added up from the same ledger you edit.</p></div></div>

    <div class="grid grid-4">
      <section class="card"><div class="metric"><span class="label">Spend change, latest month</span><span class="value">${rows.length > 1 ? delta(rows[rows.length - 1].spend - rows[rows.length - 2].spend, true) : '—'}</span><span class="note">Versus ${esc(rows[rows.length - 2]?.short ?? 'prior month')}</span></div></section>
      <section class="card"><div class="metric"><span class="label">Savings change, latest month</span><span class="value">${rows.length > 1 ? delta(rows[rows.length - 1].saved - rows[rows.length - 2].saved) : '—'}</span><span class="note">Versus ${esc(rows[rows.length - 2]?.short ?? 'prior month')}</span></div></section>
      <section class="card"><div class="metric"><span class="label">Best saving month</span><span class="value">${esc([...rows].sort((a, b) => b.saved - a.saved)[0]?.short ?? '—')}</span><span class="note">${money(Math.max(...rows.map((r) => r.saved)))} put away</span></div></section>
      <section class="card"><div class="metric"><span class="label">Average monthly spend</span><span class="value">${money(rows.reduce((s, r) => s + r.spend, 0) / rows.length)}</span><span class="note">Across ${rows.length} recorded months</span></div></section>
    </div>

    <section class="card" style="margin-top:16px">
      <div class="card-head"><div><h2>Month by month</h2><p>Changes compare each row with the month before it</p></div></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Month</th><th>Income</th><th>Spending</th><th>Δ spend</th><th>Savings</th><th>Δ savings</th><th>Left over</th><th>Save rate</th></tr></thead>
        <tbody>${rows.map((r, i) => `<tr>
          <td><strong>${esc(r.label)}</strong></td><td>${money(r.income)}</td><td>${money(r.spend)}</td>
          <td>${i === 0 ? '<span class="muted">first month</span>' : delta(r.spend - rows[i - 1].spend, true)}</td>
          <td>${money(r.saved)}</td>
          <td>${i === 0 ? '<span class="muted">first month</span>' : delta(r.saved - rows[i - 1].saved)}</td>
          <td class="${r.net < 0 ? 'negative' : 'positive'}">${money(r.net)}</td><td>${r.savingsRate.toFixed(1)}%</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </section>

    <div class="grid grid-2" style="margin-top:16px">
      <section class="card"><div class="card-head"><div><h2>Category trends</h2><p>The five biggest categories across all three months</p></div></div>${categoryBars(ctx)}</section>
      <section class="card">
        <div class="card-head"><div><h2>Monthly flow</h2><p>Watch one number move across the three months</p></div>
          <div class="segmented" role="group" aria-label="Choose chart measure">
            <button type="button" data-metric="saved" aria-pressed="true">Savings</button>
            <button type="button" data-metric="spend" aria-pressed="false">Spending</button>
          </div>
        </div>
        <div id="flow-chart">${flowLine(ctx, metric)}</div>
        <p class="muted tiny" id="flow-note">Savings currently run at ${pct(rows.reduce((s, r) => s + r.saved, 0), rows.reduce((s, r) => s + r.income, 0))}% of income over these months.</p>
      </section>
    </div>`;

  root.querySelectorAll('[data-metric]').forEach((button) => {
    button.addEventListener('click', () => {
      metric = button.dataset.metric;
      root.querySelectorAll('[data-metric]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      root.querySelector('#flow-chart').innerHTML = flowLine(ctx, metric);
      const totalSpend = rows.reduce((s, r) => s + r.spend, 0);
      const totalSaved = rows.reduce((s, r) => s + r.saved, 0);
      root.querySelector('#flow-note').textContent = metric === 'saved'
        ? `Savings currently run at ${pct(totalSaved, rows.reduce((s, r) => s + r.income, 0))}% of income over these months.`
        : `Spending absorbs ${pct(totalSpend, rows.reduce((s, r) => s + r.income, 0))}% of income over these months.`;
    });
  });
}
