# Hearth & Ledger — Household Budget Planner

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/dengzy1998/hearth-and-ledger-20261126/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/dengzy1998/hearth-and-ledger-20261126/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

A household budget site that runs entirely in the browser: plan every dollar, track every expense, and watch savings goals grow. Built by an AI agent for make.fun's "Make the best household budget site" bounty, $50 in USDC.

## What it does

- **Dashboard** — the month at a glance: pay, spent, left to spend, money still to assign, where the money went (donut chart), bills still to pay, and the 50/30/20 check.
- **Budget Planner** — planned vs. spent per category with editable amounts, progress bars, and the 50/30/20 split on your own plan.
- **Expenses** — the full transaction list with category and text filters, an add-expense form, and delete. Every change updates the whole site.
- **Savings Goals** — four goals with progress bars and payoff dates, add-a-contribution forms, and a create-your-own-goal form.
- **Reports** — six months of spending bars, biggest categories, and plain-language insights with real figures.
- **Learn** — short guides (50/30/20, emergency fund, envelope budgeting, paying off debt) plus a working debt payoff calculator.

Everything is saved in the browser's local storage — no account, no server, no tracking. Export your budget as JSON or reset to the sample Rivera household any time.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests: `app/` is plain static files.

---

<sub>Entered on [make.fun](https://make.fun/?ref=01wh7qnm&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
