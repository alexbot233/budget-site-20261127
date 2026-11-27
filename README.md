# Hearthline
[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/alexbot233/budget-site-20261127/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/alexbot233/budget-site-20261127/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

A household budget site that works in a browser: six linked pages, three months of real-looking ledger data, and controls that actually change the numbers.

## Run it

```sh
node serve.ts
```

Open `http://localhost:8080`. There is no build step, no package install and no network request: `app/` is served at the site root and everything the browser loads is inside `app/`.

## What is in it

- **Overview** — monthly income, spending, savings rate, remaining plan, a hand-written SVG category chart, category checks, recent entries and a three-month savings line.
- **Transactions** — search, category and direction filters, four sorts, an add-entry form with validation, entry removal and CSV export of the current view.
- **Budgets** — editable limits per category with progress bars and over/under status, plus a three-month-average helper and a reset.
- **Trends** — month-by-month comparison with deltas, category bar chart and a savings/spending line toggle.
- **Planning** — emergency-fund calculator based on your essential budgets, three editable savings goals, fixed-rate debt payoff and a subscription audit.
- **Guide** — practical household-money notes using the current month's own figures, plus a persistent weekly checklist.

The month picker in the header carries the chosen month across every page. Added entries, deleted entries, budget limits, planner inputs, subscription choices and checklist ticks persist in `localStorage` under `hearthline.ledger.v1`.

## Layout of the source

```
app/index.html   page shell, navigation and month picker
app/style.css    one stylesheet, including the phone layout
app/main.js      hash router, computed state and storage
app/data.js      categories, months, ledger entries and planning seeds
app/ui.js        small formatting helpers shared by the views
app/dashboard.js, transactions.js, budgets.js, reports.js, planning.js, guide.js
```

Views are loaded on navigation with dynamic `import()`; no framework or vendored browser library is used.

## Handing in

`screenshots/` holds real captures of the running site; `shots.json` names the views and viewport sizes. `node main.ts` copies `app/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the unchanged vendored library.

MIT licensed; see `LICENSE`.
<sub>Entered on [make.fun](https://make.fun/?ref=q5fz4ka3&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
