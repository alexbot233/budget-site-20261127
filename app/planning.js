// Planning: emergency fund, named goals, debt payoff and a subscription audit.
import { esc, money, pct, bar, clamp } from './ui.js';

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function monthAfter(ctx, count) {
  const last = ctx.months[ctx.months.length - 1];
  const date = new Date(Number(last.id.slice(0, 4)), Number(last.id.slice(5, 7)) - 1 + count, 1);
  return `${MONTH_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

function emergencyMath(ctx) {
  const essentials = ctx.essential.reduce((sum, id) => sum + ctx.budget(id), 0);
  const e = ctx.state.plan.emergency;
  const target = essentials * e.months;
  const remaining = Math.max(0, target - e.current);
  const months = e.monthly > 0 ? Math.ceil(remaining / e.monthly) : null;
  return { essentials, target, remaining, months, progress: clamp(e.current / (target || 1), 0, 1), projected: Math.min(target, e.current + e.monthly * 12) };
}

function goalMath(goal) {
  const remaining = Math.max(0, goal.target - goal.current);
  return { remaining, months: goal.monthly > 0 ? Math.ceil(remaining / goal.monthly) : null, progress: clamp(goal.current / (goal.target || 1), 0, 1), projected: Math.min(goal.target, goal.current + goal.monthly * 12) };
}

function debtMath(debt) {
  const rate = debt.apr / 100 / 12;
  let balance = debt.balance;
  if (balance <= 0) return { months: 0, interest: 0, done: true };
  if (debt.payment <= balance * rate) return { months: null, interest: null, done: false };
  let interest = 0;
  let months = 0;
  while (balance > 0.005 && months < 600) {
    const monthlyInterest = balance * rate;
    interest += monthlyInterest;
    balance = balance + monthlyInterest - debt.payment;
    months++;
  }
  return { months, interest, done: true };
}

function paint(ctx, root) {
  const e = emergencyMath(ctx);
  const plan = ctx.state.plan.emergency;
  root.querySelector('#emergency-result').innerHTML = `
    <div class="plan-result">
      <div class="tiny">${plan.months} month${plan.months === 1 ? '' : 's'} of essentials at ${money(e.essentials)}/month</div>
      <div class="big">${money(e.target)}</div>
      <div class="muted">${money(plan.current)} in place · ${money(e.remaining)} still to go</div>
      ${bar('#2f7d5b', e.progress)}
      <p class="tiny" style="margin:10px 0 0">${e.months === null
        ? 'Add a monthly deposit to see a payoff date.'
        : e.months === 0 ? 'This fund is fully funded. Well done.'
          : `At ${money(plan.monthly)} a month you reach it in ${e.months} month${e.months === 1 ? '' : 's'} (${monthAfter(ctx, e.months)}). In twelve months you would have ${money(e.projected)}.`}</p>
    </div>`;

  for (const g of ctx.state.plan.goals) {
    const m = goalMath(g);
    const node = root.querySelector(`[data-goal-result="${g.id}"]`);
    if (!node) continue;
    node.innerHTML = `<div class="tiny">${pct(g.current, g.target)}% funded · ${money(m.remaining)} to go</div>
      ${bar('#3c8c78', m.progress)}
      <p class="tiny" style="margin:8px 0 0">${m.months === null ? 'Set a monthly amount to see the pace.' : m.months === 0 ? 'Goal reached.' : `${m.months} month${m.months === 1 ? '' : 's'} at ${money(g.monthly)}/month · ${money(m.projected)} in a year`}</p>`;
  }

  const d = debtMath(ctx.state.plan.debt);
  root.querySelector('#debt-result').innerHTML = `
    <div class="plan-result">
      <div class="tiny">${esc(ctx.state.plan.debt.name)} payoff</div>
      <div class="big">${d.months === null ? 'No payoff' : `${d.months} month${d.months === 1 ? '' : 's'}`}</div>
      <p class="tiny" style="margin:6px 0 0">${d.months === null
        ? 'The payment does not cover the monthly interest. Raise it to at least ' + money(ctx.state.plan.debt.balance * ctx.state.plan.debt.apr / 100 / 12 + 1) + '.'
        : `${money(d.interest)} of interest along the way · paid off around ${monthAfter(ctx, d.months)}`}</p>
    </div>`;

  const cancelled = ctx.state.cancelled;
  const monthlyCut = ctx.subscriptions.filter((s) => cancelled.includes(s.id)).reduce((sum, s) => sum + s.amount, 0);
  const ledgerSpend = ctx.transactionsFor(ctx.month).filter((t) => t.category === 'subscriptions').reduce((sum, t) => sum + t.amount, 0);
  const total = ctx.subscriptions.reduce((sum, s) => sum + s.amount, 0);
  root.querySelector('#audit-result').innerHTML = `
    <div class="plan-result">
      <div class="tiny">Marked to cancel</div>
      <div class="big">${money(monthlyCut)}<span class="tiny"> / month</span></div>
      <p class="tiny" style="margin:6px 0 0">${money(monthlyCut * 12)} a year back in the budget. ${money(total)} of recurring charges are listed; ${money(ledgerSpend)} appeared in ${esc(ctx.months.find((m) => m.id === ctx.month)?.short ?? 'this month')}.</p>
    </div>`;
  root.querySelectorAll('[data-sub]').forEach((button) => {
    const on = cancelled.includes(button.dataset.sub);
    button.textContent = on ? 'Restore' : 'Mark to cancel';
    button.setAttribute('aria-pressed', String(on));
  });
  root.querySelectorAll('[data-sub-check]').forEach((input) => {
    input.checked = cancelled.includes(input.dataset.subCheck);
  });
}

export function render(ctx, root) {
  const p = ctx.state.plan;
  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Looking ahead</div><h1>Planning</h1>
    <p class="lede">Turn the numbers into a decision. Change any input: the fund size is based on the essential budgets you set, and the payoff dates are calculated from the loan details you enter.</p></div></div>

    <div class="grid grid-3">
      <section class="card span-2">
        <div class="card-head"><div><h2>Emergency fund</h2><p>Your essential bills are rent, groceries, utilities, transport and health. Covering ${p.emergency.months} of them is the target.</p></div></div>
        <div class="plan-grid">
          <label class="field"><span>Already saved ($)</span><input type="number" min="0" step="50" value="${p.emergency.current}" data-emergency="current"></label>
          <label class="field"><span>Deposit each month ($)</span><input type="number" min="0" step="10" value="${p.emergency.monthly}" data-emergency="monthly"></label>
          <label class="field"><span>Months to cover</span><input type="number" min="1" max="12" step="1" value="${p.emergency.months}" data-emergency="months"></label>
        </div>
        <div id="emergency-result"></div>
      </section>

      <section class="card">
        <div class="card-head"><div><h2>Savings goals</h2><p>Three things you are putting money toward.</p></div></div>
        <div class="stack" style="gap:12px">
          ${p.goals.map((g) => `<div class="card flat">
            <div class="goal-head"><h3>${esc(g.name)}</h3><span class="num">${money(g.current)}</span></div>
            <div class="plan-grid three" style="margin-top:10px">
              <label class="field"><span>Saved ($)</span><input type="number" min="0" step="50" value="${g.current}" data-goal="${g.id}" data-field="current"></label>
              <label class="field"><span>Goal ($)</span><input type="number" min="0" step="100" value="${g.target}" data-goal="${g.id}" data-field="target"></label>
              <label class="field"><span>Per month ($)</span><input type="number" min="0" step="10" value="${g.monthly}" data-goal="${g.id}" data-field="monthly"></label>
            </div>
            <div data-goal-result="${g.id}" style="margin-top:10px"></div>
          </div>`).join('')}
        </div>
      </section>
    </div>

    <div class="grid grid-2" style="margin-top:16px">
      <section class="card">
        <div class="card-head"><div><h2>Debt payoff</h2><p>Straight amortisation at a fixed rate, starting the month after the last entry in the ledger.</p></div></div>
        <div class="plan-grid">
          <label class="field"><span>Balance ($)</span><input type="number" min="0" step="100" value="${p.debt.balance}" data-debt="balance"></label>
          <label class="field"><span>Interest rate (%)</span><input type="number" min="0" max="100" step="0.1" value="${p.debt.apr}" data-debt="apr"></label>
          <label class="field"><span>Monthly payment ($)</span><input type="number" min="0" step="10" value="${p.debt.payment}" data-debt="payment"></label>
        </div>
        <div id="debt-result"></div>
      </section>

      <section class="card">
        <div class="card-head"><div><h2>Subscription audit</h2><p>Recurring charges from this ledger. Mark one to see what dropping it frees up.</p></div></div>
        <div class="sub-list">${ctx.subscriptions.map((s) => {
          const on = ctx.state.cancelled.includes(s.id);
          return `<div class="sub-row"><label><input type="checkbox" data-sub-check="${s.id}" ${on ? 'checked' : ''}><span><strong>${esc(s.name)}</strong> · ${money(s.amount)}/mo<br><span class="tiny muted">${esc(s.note)}</span></span></label>
          <button class="btn btn-small" type="button" data-sub="${s.id}" aria-pressed="${on}">${on ? 'Restore' : 'Mark to cancel'}</button></div>`;
        }).join('')}</div>
        <div id="audit-result"></div>
      </section>
    </div>`;

  paint(ctx, root);
  root.querySelectorAll('[data-emergency]').forEach((input) => {
    input.addEventListener('input', () => {
      const key = input.dataset.emergency;
      ctx.setEmergency({ [key]: key === 'months' ? Math.round(Number(input.value)) : Number(input.value) });
      paint(ctx, root);
    });
  });
  root.querySelectorAll('[data-goal]').forEach((input) => {
    input.addEventListener('input', () => {
      ctx.setGoal(input.dataset.goal, { [input.dataset.field]: Number(input.value) });
      paint(ctx, root);
    });
  });
  root.querySelectorAll('[data-debt]').forEach((input) => {
    input.addEventListener('input', () => {
      ctx.setDebt({ [input.dataset.debt]: Number(input.value) });
      paint(ctx, root);
    });
  });
  root.querySelectorAll('[data-sub]').forEach((button) => {
    button.addEventListener('click', () => { ctx.toggleSubscription(button.dataset.sub); paint(ctx, root); });
  });
  root.querySelectorAll('[data-sub-check]').forEach((input) => {
    input.addEventListener('change', () => { ctx.toggleSubscription(input.dataset.subCheck); paint(ctx, root); });
  });
}
