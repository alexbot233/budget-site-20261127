// Transactions: search, filter, sort, add and remove ledger entries.
import { esc, money, dateLabel, cat } from './ui.js';

const ui = { query: '', category: 'all', type: 'all', sort: 'newest' };

function visibleRows(ctx) {
  const query = ui.query.trim().toLowerCase();
  let rows = ctx.transactionsFor(ctx.month).filter((t) => {
    const group = cat(t.category).group;
    if (ui.category !== 'all' && t.category !== ui.category) return false;
    if (ui.type === 'income' && group !== 'income') return false;
    if (ui.type === 'spending' && group !== 'expense') return false;
    if (ui.type === 'savings' && group !== 'saving') return false;
    return !query || `${t.name} ${cat(t.category).name}`.toLowerCase().includes(query);
  });
  rows = [...rows];
  if (ui.sort === 'oldest') rows.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  else if (ui.sort === 'amount') rows.sort((a, b) => b.amount - a.amount);
  else if (ui.sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name));
  else rows.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  return rows;
}

function rowHtml(ctx, t) {
  const group = cat(t.category).group;
  return `<div class="tx-row">
    <span class="date">${esc(dateLabel(t.date))}</span>
    <span class="tx-name" title="${esc(t.name)}">${esc(t.name)}</span>
    <span class="pill"><i class="swatch" style="background:${esc(cat(t.category).color)}"></i>${esc(cat(t.category).name)}</span>
    <span class="amount ${group === 'income' ? 'positive' : ''}">${group === 'income' ? '+' : '−'}${money(t.amount)}</span>
    <button class="btn btn-danger btn-small tx-del" type="button" data-delete="${esc(t.id)}" title="Remove entry" aria-label="Remove ${esc(t.name)}">✕</button>
  </div>`;
}

function paint(ctx, root) {
  const rows = visibleRows(ctx);
  const list = root.querySelector('#tx-list');
  if (list) list.innerHTML = rows.length ? rows.map((t) => rowHtml(ctx, t)).join('') : '<p class="muted" style="padding:18px 4px">Nothing matches these filters. Try clearing the search or choosing another category.</p>';
  const summary = root.querySelector('#tx-summary');
  if (summary) {
    const income = rows.filter((t) => cat(t.category).group === 'income').reduce((s, t) => s + t.amount, 0);
    const spending = rows.filter((t) => cat(t.category).group === 'expense').reduce((s, t) => s + t.amount, 0);
    const saved = rows.filter((t) => cat(t.category).group === 'saving').reduce((s, t) => s + t.amount, 0);
    summary.innerHTML = `<span><strong>${rows.length}</strong> shown</span><span>Income <strong>${money(income)}</strong></span><span>Spending <strong>${money(spending)}</strong></span><span>To savings <strong>${money(saved)}</strong></span>`;
  }
  const emptyButton = root.querySelector('#clear-filters');
  if (emptyButton) emptyButton.hidden = !(ui.query || ui.category !== 'all' || ui.type !== 'all');
}

function downloadCsv(ctx) {
  const rows = visibleRows(ctx);
  const cell = (value) => `"${String(value).replace(/"/g, '""')}"`;
  const lines = [['Date', 'Description', 'Category', 'Direction', 'Amount'].map(cell).join(',')];
  for (const t of rows) {
    const group = cat(t.category).group;
    lines.push([t.date, t.name, cat(t.category).name, group === 'income' ? 'income' : group === 'saving' ? 'savings' : 'spending', t.amount.toFixed(2)].map(cell).join(','));
  }
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `hearthline-${ctx.month}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  ctx.toast(`${rows.length} entries exported as CSV.`);
}

export function render(ctx, root) {
  const lastDay = new Date(Number(ctx.month.slice(0, 4)), Number(ctx.month.slice(5, 7)), 0).getDate();
  const defaultDate = `${ctx.month}-15`;
  const options = ctx.categories.filter((c) => c.group !== 'income').map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  const filterOptions = ctx.categories.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('');

  root.innerHTML = `
    <div class="page-head">
      <div><div class="eyebrow">The ledger</div><h1>Transactions</h1>
      <p class="lede">Every entry for the selected month. Search it, narrow it down, add what you spent, or export the view as a CSV file.</p></div>
      <button class="btn" type="button" id="export-csv">Export CSV</button>
    </div>

    <section class="card">
      <div class="card-head"><div><h2>Add an entry</h2><p>Income is not available here: wages are in the seed ledger. Choose a spending or savings category.</p></div></div>
      <form class="toolbar" id="add-form">
        <label class="field"><span>Date</span><input type="date" name="date" value="${defaultDate}" min="${ctx.months[0].id}-01" max="${ctx.months[ctx.months.length - 1].id}-${String(lastDay).padStart(2, '0')}" required></label>
        <label class="field wide"><span>Description</span><input name="name" maxlength="70" placeholder="e.g. Greenfield Market" required></label>
        <label class="field"><span>Category</span><select name="category">${options}</select></label>
        <label class="field"><span>Amount ($)</span><input name="amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></label>
        <div class="field actions"><button class="btn btn-primary" type="submit">Add entry</button></div>
      </form>
    </section>

    <section class="card" style="margin-top:16px">
      <div class="card-head"><div><h2>Entries</h2><p>${esc(ctx.months.find((m) => m.id === ctx.month)?.label ?? ctx.month)}</p></div>
      <button class="btn btn-small btn-quiet" type="button" id="clear-filters" hidden>Clear filters</button></div>
      <div class="toolbar">
        <label class="field wide"><span>Search</span><input type="search" id="f-query" placeholder="Description or category" value="${esc(ui.query)}"></label>
        <label class="field"><span>Category</span><select id="f-category"><option value="all">All categories</option>${filterOptions}</select></label>
        <label class="field"><span>Direction</span><select id="f-type"><option value="all">All entries</option><option value="spending">Spending</option><option value="income">Income</option><option value="savings">Savings</option></select></label>
        <label class="field"><span>Sort</span><select id="f-sort"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="amount">Largest amount</option><option value="name">Description A–Z</option></select></label>
      </div>
      <div class="summary-strip" id="tx-summary"></div>
      <div class="tx-list" id="tx-list" style="margin-top:8px"></div>
    </section>`;

  root.querySelector('#f-category').value = ui.category;
  root.querySelector('#f-type').value = ui.type;
  root.querySelector('#f-sort').value = ui.sort;
  paint(ctx, root);

  root.querySelector('#f-query').addEventListener('input', (e) => { ui.query = e.target.value; paint(ctx, root); });
  root.querySelector('#f-category').addEventListener('change', (e) => { ui.category = e.target.value; paint(ctx, root); });
  root.querySelector('#f-type').addEventListener('change', (e) => { ui.type = e.target.value; paint(ctx, root); });
  root.querySelector('#f-sort').addEventListener('change', (e) => { ui.sort = e.target.value; paint(ctx, root); });
  root.querySelector('#clear-filters').addEventListener('click', () => {
    ui.query = ''; ui.category = 'all'; ui.type = 'all';
    root.querySelector('#f-query').value = '';
    root.querySelector('#f-category').value = 'all';
    root.querySelector('#f-type').value = 'all';
    paint(ctx, root);
  });
  root.querySelector('#add-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const tx = ctx.addTransaction({ date: form.get('date'), name: form.get('name'), category: form.get('category'), amount: form.get('amount') });
    if (tx) render(ctx, root);
  });
  root.querySelector('#tx-list').addEventListener('click', (event) => {
    const button = event.target.closest('[data-delete]');
    if (!button) return;
    ctx.removeTransaction(button.dataset.delete);
    render(ctx, root);
  });
  root.querySelector('#export-csv').addEventListener('click', () => downloadCsv(ctx));
}
