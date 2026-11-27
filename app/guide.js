// Guide: original, practical household-money notes with examples from this ledger.
import { esc, money, pct } from './ui.js';

const CHECKS = [
  'I logged every card swipe from the last seven days.',
  'I checked one category against its limit.',
  'I moved this month\'s savings transfer before I could spend it.',
  'I reviewed one recurring charge I did not use.',
  'I set next month\'s grocery limit before I shopped.',
];

export function render(ctx, root) {
  const t = ctx.totals(ctx.month);
  const cats = ctx.spendByCategory(ctx.month);
  const groceries = cats.find((c) => c.id === 'groceries')?.amount ?? 0;
  const groceryTrips = ctx.transactionsFor(ctx.month).filter((x) => x.category === 'groceries').length;
  const dining = cats.find((c) => c.id === 'dining')?.amount ?? 0;
  const subs = ctx.transactionsFor(ctx.month).filter((x) => x.category === 'subscriptions').reduce((s, x) => s + x.amount, 0);
  const essentials = ctx.essential.reduce((sum, id) => sum + ctx.budget(id), 0);
  const over = cats.filter((c) => c.amount > ctx.budget(c.id)).sort((a, b) => (b.amount - ctx.budget(b.id)) - (a.amount - ctx.budget(a.id)))[0];
  const month = ctx.months.find((m) => m.id === ctx.month)?.short ?? ctx.month;

  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">The household guide</div><h1>Make the plan hold</h1>
    <p class="lede">Short, practical notes for the work that actually changes a household budget. The examples use your own numbers from ${esc(month)}.</p></div>
    <button class="btn" type="button" id="print-guide">Print this guide</button></div>

    <div class="guide-grid">
      <section class="card guide-card">
        <div class="eyebrow">01 · Weekly rhythm</div><h2>Twenty minutes on Sunday</h2>
        <p>A budget survives on a small habit, not a big spreadsheet. Put twenty minutes on the calendar and do these four things in order.</p>
        <ol>
          <li>Open Transactions and search the last seven days. Every entry you remember but cannot see gets added now, while you still know what it was.</li>
          <li>Look at the two categories that surprise you. Ask whether they were real needs or simply easy days, and write the answer down.</li>
          <li>Compare your biggest category with its limit. ${over ? `${esc(over.name)} is ${money(over.amount - ctx.budget(over.id))} over this month, so it is the one to talk about first.` : 'Nothing is over its limit this month, so spend the time planning the next one.'}</li>
          <li>Check the savings line. If nothing moved this week, move a small amount before Monday, even if it is only ${money(15)}.</li>
        </ol>
      </section>

      <section class="card guide-card">
        <div class="eyebrow">02 · Before the month starts</div><h2>Give every dollar a job</h2>
        <p>With ${money(t.income)} of income recorded in ${esc(month)}, a workable starting split is 60 percent for needs, 20 percent for wants and 20 percent for your future.</p>
        <div class="callout">Needs ${money(t.income * 0.6)} · Wants ${money(t.income * 0.2)} · Future ${money(t.income * 0.2)}. If your fixed bills alone are more than the needs column, the answer is a smaller wants column, not a larger credit card.</div>
        <p style="margin-top:12px">Write the three amounts somewhere visible. When a purchase is being debated, ask which column it comes from. The question settles most arguments in about ten seconds.</p>
      </section>

      <section class="card guide-card">
        <div class="eyebrow">03 · Groceries</div><h2>One list, one shop, one top-up</h2>
        <p>This month has ${money(groceries)} across ${groceryTrips} grocery trips, about ${money(groceries / Math.max(groceryTrips, 1))} a trip. Each extra trip is another chance to buy something that was not on the list.</p>
        <ol>
          <li>Build the list from the meals you will actually cook, including the two busy nights when nobody wants to chop anything.</li>
          <li>Compare the unit price on the shelf tag, not the big number on the packet. The larger box is only cheaper when your household can finish it.</li>
          <li>Keep one planned top-up for milk, bread and fruit. An unplanned fourth shop is usually a takeout decision in disguise.</li>
        </ol>
      </section>

      <section class="card guide-card">
        <div class="eyebrow">04 · Dining out</div><h2>The forty-eight hour pause</h2>
        <p>Dining out is ${money(dining)} so far, against a ${money(ctx.budget('dining'))} limit. That is ${pct(dining, t.spend)}% of everything spent this month.</p>
        <p>Try this: when you want a paid meal, wait two days and write down what you would have ordered. Half the time the urge passes, and the other half you order deliberately. Two skipped takeout nights roughly pay for a week of lunches made at home.</p>
        <p>Keep one small, protected treat in the plan. A budget with no room for pleasure is a budget that gets abandoned by the third week.</p>
      </section>

      <section class="card guide-card">
        <div class="eyebrow">05 · Subscriptions</div><h2>What the yearly price really is</h2>
        <p>The ledger shows ${money(subs)} of recurring charges in ${esc(month)}. Multiplied out, that is ${money(subs * 12)} a year, before any price rise.</p>
        <p>Once a quarter, open the subscription audit in Planning and mark any charge you have not used in thirty days. Cancel it or drop to a cheaper tier. Put the freed monthly amount straight into a goal so the money keeps a job instead of quietly disappearing into general spending.</p>
      </section>

      <section class="card guide-card">
        <div class="eyebrow">06 · Safety first</div><h2>Fund the boring thing first</h2>
        <p>Your five essential budgets add up to ${money(essentials)} a month. Three months of that is ${money(essentials * 3)}, which is the first target in Planning.</p>
        <p>After the emergency fund exists, direct the next dollar to a named goal, then to extra debt payments. Keeping a loan and a large cash cushion at the same time usually costs more than it earns, but an empty cushion turns every flat tyre into a crisis.</p>
        <p style="margin-bottom:0"><a class="btn btn-small btn-primary" href="${ctx.href('planning')}">Open the planner</a></p>
      </section>
    </div>

    <section class="card" style="margin-top:16px">
      <div class="card-head"><div><h2>This week's checklist</h2><p>Five small moves. Your ticks stay in this browser.</p></div>
      <button class="btn btn-small btn-quiet" type="button" id="clear-checks">Clear checklist</button></div>
      <div class="check-list">${CHECKS.map((text, i) => `<label><input type="checkbox" data-check="${i}" ${ctx.state.checks[i] ? 'checked' : ''}><span>${esc(text)}</span></label>`).join('')}</div>
    </section>`;

  root.querySelectorAll('[data-check]').forEach((input) => {
    input.addEventListener('change', () => ctx.toggleCheck(Number(input.dataset.check)));
  });
  root.querySelector('#clear-checks').addEventListener('click', () => { ctx.resetChecks(); render(ctx, root); });
  root.querySelector('#print-guide').addEventListener('click', () => window.print());
}
