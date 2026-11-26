// Hearth & Ledger — page views. Each view renders one page of the site
// from the shared state, so every figure on screen is live: edit a planned
// amount, add an expense or a goal contribution and the totals, bars and
// charts on every page move with it.
import { CATEGORIES, HOUSEHOLD, HISTORY, MONTHS } from "./data.js";
import {
  spentByCategory, totalSpent, totalPlanned, groupTotals,
  money, money2, pct, daysLeftInMonth, asOfDate, savingsRate,
  budgetHealth, goalProjection, groupPlanVsSpent, transactionsCsv,
} from "./state.js";
import { drawDonut, drawBars, drawGroupedBars } from "./charts.js";

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || { name: id, color: "#6b7a8d" };
}

function progressBar(used, planned) {
  const p = planned ? Math.min(100, Math.round((used / planned) * 100)) : 0;
  const over = used > planned;
  return `<div class="bar" role="img" aria-label="${p}% of budget used"><span style="width:${p}%" class="${over ? "over" : ""}"></span></div>`;
}

function monthLabel(state) {
  return (MONTHS.find((m) => m.id === state.month) || MONTHS[0]).label;
}

// Time-of-day greeting for the Dashboard headline, so the page reads
// right whether it is opened at breakfast or after dinner.
function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

// The next savings goal still to reach, soonest first — the Dashboard and
// Goals pages show this one as "next milestone" instead of a fixed goal.
function nextGoal(state) {
  const open = state.goals.filter((g) => g.saved < g.target);
  if (!open.length) return null;
  const monthsLeft = (g) => Math.ceil((g.target - g.saved) / Math.max(g.monthly, 1));
  return open.sort((a, b) => monthsLeft(a) - monthsLeft(b))[0];
}

function shortGoalName(name) {
  return name.split(" — ")[0];
}

// ---------------- Dashboard ----------------

export function viewDashboard(state, save) {
  const spent = spentByCategory(state);
  const total = totalSpent(state);
  const planned = totalPlanned(state);
  const income = HOUSEHOLD.takeHomeMonthly;
  const left = income - total;
  const { groups, toAssign } = groupTotals(state, income);
  const days = daysLeftInMonth(state);
  const unpaid = state.bills.filter((b) => !b.paid);
  const paidCount = state.bills.length - unpaid.length;
  const unpaidTotal = unpaid.reduce((s, b) => s + b.amount, 0);
  const recent = [...state.transactions].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  const slices = CATEGORIES.filter((c) => (spent[c.id] || 0) > 0)
    .map((c) => ({ label: c.name, value: spent[c.id], color: c.color }))
    .sort((a, b) => b.value - a.value);
  const over = CATEGORIES.filter((c) => (spent[c.id] || 0) > (state.planned[c.id] || 0));
  const health = budgetHealth(state, income);

  return `
  <section class="page-head">
    <div>
      <p class="eyebrow">${esc(monthLabel(state))} · figures as of ${esc(asOfDate(state))}</p>
      <h1>${greeting()}, Riveras — here is ${esc(monthLabel(state).replace(" 2026", ""))}.</h1>
      <p class="lede">You have spent <strong>${money(total)}</strong> of your ${money(planned)} plan,
      with <strong>${money(left)}</strong> of the month's pay still in hand and ${days} days to go.
      ${over.length ? `Watch out: <strong>${esc(over.map((c) => c.name).join(", "))}</strong> ${over.length === 1 ? "is" : "are"} over budget.` : "Every category is inside its plan — nicely done."}</p>
    </div>
    <div class="head-actions">
      <a class="btn primary" href="#/expenses">+ Add an expense</a>
      <a class="btn" href="#/budget">Review the plan</a>
    </div>
  </section>

  <section class="stat-grid" aria-label="Month at a glance">
    <div class="stat"><span class="stat-label">Take-home pay</span><span class="stat-value">${money(income)}</span><span class="stat-sub">3 income sources</span></div>
    <div class="stat"><span class="stat-label">Spent so far</span><span class="stat-value">${money(total)}</span><span class="stat-sub">${pct(total, planned)}% of the ${money(planned)} plan</span></div>
    <div class="stat"><span class="stat-label">Left to spend</span><span class="stat-value">${money(left)}</span><span class="stat-sub">${money(Math.round(left / Math.max(days, 1)))} a day for ${days} days</span></div>
    <div class="stat highlight"><span class="stat-label">Still to assign</span><span class="stat-value">${money(toAssign)}</span><span class="stat-sub">Give it a job — <a href="#/goals">send it to a goal</a></span></div>
  </section>

  <section class="card health-card" aria-label="Budget health">
    <div class="card-head"><h2>Budget health — ${esc(health.label)}</h2><span class="health-score">${health.score}<span class="muted"> / 100</span></span></div>
    <div class="health-meter" role="img" aria-label="Budget health score ${health.score} out of 100"><span style="width:${health.score}%"></span></div>
    <ul class="health-parts">
      <li><span>Savings rate (${savingsRate(state, income)}% of pay)</span><strong>${health.ratePoints} / 40</strong></li>
      <li><span>Inside every category plan</span><strong>${health.disciplinePoints} / 25</strong></li>
      <li><span>Emergency cushion</span><strong>${health.cushionPoints} / 20</strong></li>
      <li><span>Every dollar assigned</span><strong>${health.assignPoints} / 15</strong></li>
    </ul>
    <p class="health-assign"><strong>${money(health.toAssign)} of this month's pay still has no job.</strong>
    ${health.toAssign > 0 ? `Left alone it gets spent — <a href="#/goals">send it to the emergency fund</a> and the cushion reaches its target months sooner.` : "Nothing is unassigned: every dollar of pay is already working."}</p>
    <h3 class="subhead">What would move the score</h3>
    <ul class="health-tips">
      ${health.tips.map((t) => `<li>${esc(t)}</li>`).join("")}
    </ul>
  </section>

  <div class="two-col">
    <section class="card" aria-label="Where the money went">
      <h2>Where the money went</h2>
      <div class="donut-wrap">
        <canvas id="donut" width="300" height="300" role="img" aria-label="Donut chart of spending by category"></canvas>
        <ul class="legend">
          ${slices.slice(0, 7).map((s) => `<li><span class="swatch" style="background:${s.color}"></span>${esc(s.label)} <strong>${money(s.value)}</strong></li>`).join("")}
        </ul>
      </div>
      <p class="card-note">Housing is ${pct(spent.housing || 0, total)}% of spending; groceries are next at ${pct(spent.groceries || 0, total)}%.
      See the full split on the <a href="#/budget">Budget Planner</a>.</p>
    </section>

    <section class="card" aria-label="Bills still to pay">
      <h2>Bills still to pay</h2>
      <ul class="bill-list">
        ${unpaid.map((b) => `<li><span><strong>${esc(b.name)}</strong><br><span class="muted">Due ${esc(b.due)}</span></span><span class="bill-pay"><strong>${money(b.amount)}</strong><button class="btn small" type="button" data-paybill="${b.id}">Mark paid</button></span></li>`).join("")}
      </ul>
      <p class="card-note"><strong>${money(unpaidTotal)}</strong> due before month-end. ${paidCount} bill${paidCount === 1 ? " is" : "s are"} already paid.</p>
      <h2 class="subhead">The 50 / 30 / 20 check</h2>
      <ul class="rule-list">
        <li><span>Needs</span><strong>${pct(groups.needs.spent, income)}% of pay</strong><span class="muted">aim: 50%</span></li>
        <li><span>Wants</span><strong>${pct(groups.wants.spent, income)}% of pay</strong><span class="muted">aim: 30%</span></li>
        <li><span>Savings &amp; giving</span><strong>${pct(groups.savings.spent, income)}% of pay</strong><span class="muted">aim: 20%</span></li>
      </ul>
      <p class="card-note">Needs run high because rent is ${money(1850)} — the family offsets it by keeping wants to ${pct(groups.wants.spent, income)}%.
      <a href="#/learn">How the 50/30/20 rule works →</a></p>
    </section>
  </div>

  <section class="card" aria-label="Recent spending">
    <div class="card-head"><h2>Recent spending</h2><a href="#/expenses">See all ${state.transactions.length} expenses →</a></div>
    <table class="tx-table">
      <thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th></tr></thead>
      <tbody>
        ${recent.map((t) => `<tr><td>${esc(t.date.slice(5))}</td><td>${esc(t.payee)}</td><td>${esc(categoryById(t.category).name)}</td><td class="num">${money2(t.amount)}</td></tr>`).join("")}
      </tbody>
    </table>
  </section>

  <section class="card data-tools" aria-label="Your data">
    <h2>Your data stays yours</h2>
    <p>Everything on this site is saved only in this browser. Export a copy for your records, or reset the
    sample household and start from a clean slate.</p>
    <div class="row">
      <button class="btn" id="exportBtn" type="button">Download my budget (JSON)</button>
      <button class="btn danger" id="resetBtn" type="button">Reset to sample figures</button>
    </div>
    <p class="muted" id="dataMsg" role="status"></p>
  </section>`;
}

export function mountDashboard(state, save) {
  const canvas = document.getElementById("donut");
  if (canvas) {
    const spent = spentByCategory(state);
    const slices = CATEGORIES.filter((c) => (spent[c.id] || 0) > 0)
      .map((c) => ({ label: c.name, value: spent[c.id], color: c.color }))
      .sort((a, b) => b.value - a.value);
    drawDonut(canvas, slices, "Spent", money(totalSpent(state)));
  }
  const exportBtn = document.getElementById("exportBtn");
  if (exportBtn) exportBtn.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "hearth-and-ledger-budget.json";
    a.click();
    URL.revokeObjectURL(a.href);
    document.getElementById("dataMsg").textContent = "Downloaded — your budget is saved as hearth-and-ledger-budget.json.";
  });
  const resetBtn = document.getElementById("resetBtn");
  if (resetBtn) resetBtn.addEventListener("click", () => {
    if (window.confirm("Reset everything back to the Rivera sample figures?")) {
      save("reset");
      document.getElementById("dataMsg").textContent = "Reset done — the sample figures are back.";
    }
  });
  document.querySelectorAll("[data-paybill]").forEach((btn) => {
    btn.addEventListener("click", () => save("paybill", { id: btn.dataset.paybill }));
  });
}

// ---------------- Budget Planner ----------------

export function viewBudget(state) {
  const spent = spentByCategory(state);
  const planned = totalPlanned(state);
  const income = HOUSEHOLD.takeHomeMonthly;
  const { groups, toAssign } = groupTotals(state, income);
  const rows = CATEGORIES.map((c) => {
    const used = spent[c.id] || 0;
    const plan = state.planned[c.id] || 0;
    const remaining = plan - used;
    return `<tr>
      <td><span class="swatch" style="background:${c.color}"></span> <strong>${esc(c.name)}</strong><br><span class="muted">${esc(c.note)}</span></td>
      <td><label class="visually-hidden" for="plan-${c.id}">Planned amount for ${esc(c.name)}</label>
      <span class="money-input">$<input id="plan-${c.id}" type="number" min="0" step="1" value="${plan}" data-plan="${c.id}"></span></td>
      <td class="num">${money(used)}</td>
      <td class="num ${remaining < 0 ? "negative" : "positive"}">${remaining < 0 ? "−" : ""}${money(Math.abs(remaining))}${remaining < 0 ? " over" : " left"}</td>
      <td>${progressBar(used, plan)}<span class="muted small">${pct(used, plan)}%</span></td>
    </tr>`;
  }).join("");
  return `
  <section class="page-head">
    <div>
      <p class="eyebrow">Budget Planner · ${esc(monthLabel(state))}</p>
      <h1>Plan every dollar before the month begins.</h1>
      <p class="lede">Type a new planned amount in any row — the totals, the leftover and the
      50/30/20 split update at once. Spending comes from your <a href="#/expenses">expense list</a>.</p>
    </div>
  </section>
  <section class="stat-grid" aria-label="Plan totals">
    <div class="stat"><span class="stat-label">Take-home pay</span><span class="stat-value">${money(income)}</span><span class="stat-sub">${HOUSEHOLD.incomeSources.length} income sources</span></div>
    <div class="stat"><span class="stat-label">Planned</span><span class="stat-value">${money(planned)}</span><span class="stat-sub">${pct(planned, income)}% of pay</span></div>
    <div class="stat"><span class="stat-label">Spent so far</span><span class="stat-value">${money(totalSpent(state))}</span><span class="stat-sub">${pct(totalSpent(state), planned)}% of plan</span></div>
    <div class="stat highlight"><span class="stat-label">Still to assign</span><span class="stat-value">${money(toAssign)}</span><span class="stat-sub">Unassigned pay — give it a job</span></div>
  </section>
  <section class="card">
    <div class="card-head"><h2>November plan by category</h2><span class="muted">Amounts in US dollars</span>
      <button class="btn small" id="resetPlanBtn" type="button">Reset plan to sample</button>
    </div>
    <p class="muted" id="planMsg" role="status"></p>
    <div class="table-scroll">
    <table class="plan-table">
      <thead><tr><th>Category</th><th>Planned</th><th>Spent</th><th>Remaining</th><th>Progress</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    </div>
    <p class="card-note">Tip: a category over budget is not a failure — it is information. Move money from a
    category with room to spare instead of pretending the overspend did not happen.</p>
  </section>
  <section class="card">
    <h2>The 50 / 30 / 20 split, on your plan</h2>
    <ul class="rule-list big">
      <li><span>Needs — rent, food, transport, bills, health</span><strong>${money(groups.needs.planned)} planned · ${pct(groups.needs.planned, income)}% of pay</strong><span class="muted">rule of thumb: 50%</span></li>
      <li><span>Wants — dining out, fun, clothing</span><strong>${money(groups.wants.planned)} planned · ${pct(groups.wants.planned, income)}% of pay</strong><span class="muted">rule of thumb: 30%</span></li>
      <li><span>Savings &amp; giving</span><strong>${money(groups.savings.planned)} planned · ${pct(groups.savings.planned, income)}% of pay</strong><span class="muted">rule of thumb: 20%</span></li>
    </ul>
    <p class="card-note">This household's needs run at ${pct(groups.needs.planned, income)}% because rent is high where they live;
    they balance it by holding wants to ${pct(groups.wants.planned, income)}%. The rule is a compass, not a pass mark.
    <a href="#/learn">Read the guide →</a></p>
  </section>`;
}

export function mountBudget(state, save) {
  document.querySelectorAll("[data-plan]").forEach((input) => {
    input.addEventListener("change", () => {
      const value = Math.max(0, Math.round(Number(input.value) || 0));
      input.value = value;
      save("plan", { id: input.dataset.plan, value });
    });
  });
  const resetPlanBtn = document.getElementById("resetPlanBtn");
  if (resetPlanBtn) resetPlanBtn.addEventListener("click", () => {
    if (window.confirm("Reset only the planned amounts back to the Rivera sample plan? Your expenses, goals and bills stay as they are.")) {
      save("resetplan");
      document.getElementById("planMsg").textContent = "Plan reset — the sample amounts are back. Expenses and goals were not touched.";
    }
  });
}

// ---------------- Expenses ----------------

export function viewExpenses(state) {
  const spent = spentByCategory(state);
  const sorted = [...state.transactions].sort((a, b) => (a.date < b.date ? 1 : -1));
  const options = CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
  const rows = sorted.length ? sorted.map((t) => `<tr data-row="${t.id}">
      <td>${esc(t.date)}</td><td>${esc(t.payee)}</td><td>${esc(categoryById(t.category).name)}</td>
      <td class="num">${money2(t.amount)}</td>
      <td><button class="btn small danger-outline" type="button" data-delete="${t.id}">Delete</button></td>
    </tr>`).join("") : `<tr><td colspan="5" class="muted">No expenses yet — add your first one above.</td></tr>`;
  return `
  <section class="page-head">
    <div>
      <p class="eyebrow">Expenses · ${esc(monthLabel(state))}</p>
      <h1>Every dollar, accounted for.</h1>
      <p class="lede">${state.transactions.length} expenses totalling <strong>${money(totalSpent(state))}</strong>.
      Filter the list, add what you spent today, or delete a mistake — the Dashboard and Reports update with it.</p>
    </div>
  </section>
  <section class="card">
    <h2>Add an expense</h2>
    <form id="addForm" class="add-form">
      <label>Date <input type="date" id="fDate" value="2026-11-25" required></label>
      <label>What was it? <input type="text" id="fPayee" placeholder="e.g. GreenMart weekly shop" required></label>
      <label>Category <select id="fCategory">${options}</select></label>
      <label>Amount ($) <input type="number" id="fAmount" min="0.01" step="0.01" placeholder="0.00" required></label>
      <button class="btn primary" type="submit">Add expense</button>
    </form>
    <p class="muted" id="addMsg" role="status"></p>
  </section>
  <section class="card">
    <div class="card-head"><h2>All expenses</h2>
      <label class="filter">Filter:
        <select id="filterCat"><option value="">All categories</option>${options}</select>
        <input type="search" id="filterText" placeholder="Search payee…" aria-label="Search expenses">
      </label>
      <button class="btn small" id="csvBtn" type="button">Download as CSV</button>
    </div>
    <div class="table-scroll">
    <table class="tx-table">
      <thead><tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody id="txBody">${rows}</tbody>
    </table>
    </div>
    <p class="card-note" id="txCount">${sorted.length} expenses shown · ${money(totalSpent(state))} in total</p>
    <p class="muted" id="csvMsg" role="status"></p>
    <h3 class="subhead">This month by category</h3>
    <ul class="cat-totals">
      ${[...CATEGORIES].map((c) => ({ ...c, used: spent[c.id] || 0 }))
        .filter((c) => c.used > 0)
        .sort((a, b) => b.used - a.used)
        .map((c) => `<li><span class="swatch" style="background:${c.color}"></span><span>${esc(c.name)}</span><strong>${money(c.used)}</strong><span class="muted">${pct(c.used, totalSpent(state))}% of spending · ${money(state.planned[c.id] || 0)} planned</span></li>`).join("")}
    </ul>
  </section>`;
}

export function mountExpenses(state, save) {
  const form = document.getElementById("addForm");
  if (form) form.addEventListener("submit", (e) => {
    e.preventDefault();
    const date = document.getElementById("fDate").value;
    const payee = document.getElementById("fPayee").value.trim();
    const category = document.getElementById("fCategory").value;
    const amount = Math.round(Number(document.getElementById("fAmount").value) * 100) / 100;
    if (!payee || !(amount > 0) || !date) return;
    save("add", { date, payee, category, amount });
    document.getElementById("addMsg").textContent = `Added ${payee} — ${money2(amount)}.`;
    form.reset();
    document.getElementById("fDate").value = "2026-11-25";
  });
  const applyFilter = () => {
    const cat = document.getElementById("filterCat").value;
    const q = document.getElementById("filterText").value.trim().toLowerCase();
    let shown = 0;
    let sum = 0;
    document.querySelectorAll("#txBody tr").forEach((row) => {
      const cells = row.querySelectorAll("td");
      const matchCat = !cat || cells[2].textContent.trim() === categoryById(cat).name;
      const matchText = !q || cells[1].textContent.toLowerCase().includes(q);
      const show = matchCat && matchText;
      row.style.display = show ? "" : "none";
      if (show) {
        shown += 1;
        sum += Number(cells[3].textContent.replace(/[$,]/g, ""));
      }
    });
    document.getElementById("txCount").textContent = `${shown} expenses shown · ${money(sum)} in total`;
  };
  document.getElementById("filterCat").addEventListener("change", applyFilter);
  document.getElementById("filterText").addEventListener("input", applyFilter);
  const csvBtn = document.getElementById("csvBtn");
  if (csvBtn) csvBtn.addEventListener("click", () => {
    const blob = new Blob([transactionsCsv(state)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "hearth-and-ledger-expenses.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    document.getElementById("csvMsg").textContent = `Downloaded ${state.transactions.length} expenses as hearth-and-ledger-expenses.csv — it opens in any spreadsheet.`;
  });
  document.querySelectorAll("[data-delete]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (window.confirm("Delete this expense?")) save("delete", { id: btn.dataset.delete });
    });
  });
}

// ---------------- Savings Goals ----------------

export function viewGoals(state) {
  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  const next = nextGoal(state);
  const cards = state.goals.map((g) => {
    const p = pct(g.saved, g.target);
    const proj = goalProjection(g);
    const milestoneItems = proj.milestones.map((m) => `<li class="${m.reached ? "reached" : ""}"><span>${m.pct}% · ${money(m.amount)}</span><span class="muted">${m.reached ? "reached ✓" : "about " + esc(m.when)}</span></li>`).join("");
    return `<article class="goal-card">
      <h3>${esc(g.name)}</h3>
      <p class="muted">${esc(g.note)}</p>
      <p class="goal-figures"><strong>${money(g.saved)}</strong> of ${money(g.target)} <span class="muted">· ${p}%</span></p>
      <div class="bar big" role="img" aria-label="${p}% saved"><span style="width:${p}%; background:${g.color}"></span></div>
      <p class="goal-projection">${proj.done ? "Goal reached — well done!" : proj.monthsLeft === null ? esc(proj.finishLabel) + "." : `At ${money(g.monthly)} a month, you'll reach this by <strong>${esc(proj.finishLabel)}</strong> — about ${proj.monthsLeft} month${proj.monthsLeft === 1 ? "" : "s"} from now.`}</p>
      ${proj.milestones.length ? `<ul class="milestone-list" aria-label="Milestones for ${esc(g.name)}">${milestoneItems}</ul>` : ""}
      <form class="contribute" data-goal="${g.id}">
        <label class="visually-hidden" for="c-${g.id}">Add to ${esc(g.name)}</label>
        <span class="money-input">$<input id="c-${g.id}" type="number" min="1" step="1" placeholder="50" required></span>
        <button class="btn small primary" type="submit">Add to goal</button>
      </form>
    </article>`;
  }).join("");
  return `
  <section class="page-head">
    <div>
      <p class="eyebrow">Savings Goals</p>
      <h1>Save with a destination in mind.</h1>
      <p class="lede">Four goals, <strong>${money(totalSaved)}</strong> saved toward ${money(totalTarget)} in total.
      Add money to any goal and watch its bar move — small, steady transfers beat grand intentions.</p>
    </div>
    <div class="head-actions"><a class="btn" href="#/budget">See the savings plan</a></div>
  </section>
  <section class="stat-grid">
    <div class="stat"><span class="stat-label">Saved across goals</span><span class="stat-value">${money(totalSaved)}</span><span class="stat-sub">${pct(totalSaved, totalTarget)}% of all targets</span></div>
    <div class="stat"><span class="stat-label">Monthly to goals</span><span class="stat-value">${money(state.goals.reduce((s, g) => s + g.monthly, 0))}</span><span class="stat-sub">auto-transfer on payday</span></div>
    <div class="stat"><span class="stat-label">Emergency fund</span><span class="stat-value">${pct(state.goals[0].saved, state.goals[0].target)}%</span><span class="stat-sub">${money(state.goals[0].saved)} of ${money(state.goals[0].target)}</span></div>
    <div class="stat highlight"><span class="stat-label">Next milestone</span><span class="stat-value">${next ? esc(shortGoalName(next.name)) : "All done"}</span><span class="stat-sub">${next ? `${money(next.target - next.saved)} to go — ${money(next.monthly)} a month` : "Every goal is fully funded."}</span></div>
  </section>
  <div class="goal-grid">${cards}</div>
  <section class="card">
    <h2>Start a new goal</h2>
    <form id="goalForm" class="add-form">
      <label>Goal name <input type="text" id="gName" placeholder="e.g. New bikes for the kids" required></label>
      <label>Target ($) <input type="number" id="gTarget" min="1" step="1" placeholder="1000" required></label>
      <label>Already saved ($) <input type="number" id="gSaved" min="0" step="1" value="0"></label>
      <label>Monthly ($) <input type="number" id="gMonthly" min="0" step="1" placeholder="50" required></label>
      <button class="btn primary" type="submit">Create goal</button>
    </form>
    <p class="muted" id="goalMsg" role="status"></p>
  </section>
  <section class="card">
    <h2>How the Riveras save ${money(800)} a month without feeling it</h2>
    <ol class="numbered">
      <li><strong>Payday first.</strong> The transfer leaves the checking account the morning pay lands — saving what is left at month-end never worked.</li>
      <li><strong>One pot per goal.</strong> Money with a name gets spent less: the holiday fund is not the emergency fund.</li>
      <li><strong>Round the edges.</strong> Every grocery shop rounds up to the next dollar into the holiday pot — about $18 a month, unnoticed.</li>
      <li><strong>Windfalls have a rule.</strong> Half of any refund, rebate or gift goes straight to the emergency fund.</li>
    </ol>
  </section>`;
}

export function mountGoals(state, save) {
  document.querySelectorAll(".contribute").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = form.querySelector("input");
      const amount = Math.max(0, Math.round(Number(input.value) || 0));
      if (amount <= 0) return;
      save("contribute", { id: form.dataset.goal, amount });
    });
  });
  const goalForm = document.getElementById("goalForm");
  if (goalForm) goalForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("gName").value.trim();
    const target = Math.max(1, Math.round(Number(document.getElementById("gTarget").value) || 0));
    const saved = Math.max(0, Math.round(Number(document.getElementById("gSaved").value) || 0));
    const monthly = Math.max(0, Math.round(Number(document.getElementById("gMonthly").value) || 0));
    if (!name || !target) return;
    save("newgoal", { name, target, saved, monthly });
    document.getElementById("goalMsg").textContent = `Goal “${name}” created.`;
    goalForm.reset();
    document.getElementById("gSaved").value = "0";
  });
}

// ---------------- Reports ----------------

export function viewReports(state) {
  const spent = spentByCategory(state);
  const total = totalSpent(state);
  const top = [...CATEGORIES].map((c) => ({ ...c, used: spent[c.id] || 0 }))
    .sort((a, b) => b.used - a.used).slice(0, 5);
  const avgSpent = Math.round(HISTORY.reduce((s, h) => s + h.spent, 0) / HISTORY.length);
  const avgSaved = Math.round(HISTORY.reduce((s, h) => s + h.saved, 0) / HISTORY.length);
  const bestMonth = [...HISTORY].sort((a, b) => a.spent - b.spent)[0];
  // Sign-safe differences, so an edited plan can never print "$-40 over plan".
  const income = HOUSEHOLD.takeHomeMonthly;
  const { toAssign } = groupTotals(state, income);
  const grocDiff = (spent.groceries || 0) - (state.planned.groceries || 0);
  const dineUnder = (state.planned.dining || 0) - (spent.dining || 0);
  const transUnder = (state.planned.transport || 0) - (spent.transport || 0);
  return `
  <section class="page-head">
    <div>
      <p class="eyebrow">Reports · June – November 2026</p>
      <h1>Six months, one story: steady.</h1>
      <p class="lede">The Riveras spend about <strong>${money(avgSpent)}</strong> a month and save
      <strong>${money(avgSaved)}</strong>. ${esc(bestMonth.month)} was the cheapest month at ${money(bestMonth.spent)} —
      the month they skipped the summer trip.</p>
    </div>
  </section>
  <section class="card">
    <h2>Spending by month</h2>
    <canvas id="bars" height="220" role="img" aria-label="Bar chart of monthly spending, June to November 2026"></canvas>
    <p class="card-note">August spiked to ${money(5980)}: back-to-school costs and the car service landed together.
    November is still in progress at ${money(total)} with ${daysLeftInMonth(state)} days left. Figures include the ${money(800)} monthly savings transfer.</p>
  </section>
  <section class="card">
    <h2>Plan vs reality, by slice of the budget</h2>
    <canvas id="groupBars" height="240" role="img" aria-label="Grouped bar chart of planned versus spent amounts for needs, wants and savings"></canvas>
    <p class="card-note">Pale bars are the plan, green bars are what actually left the account.
    ${(() => { const g = groupPlanVsSpent(state, income); const worst = [...g].sort((a, b) => (b.spent - b.planned) - (a.spent - a.planned))[0]; return worst.spent > worst.planned ? `${worst.label} ran ${money(worst.spent - worst.planned)} over plan — the only slice that did.` : "No slice ran over plan this month: every green bar sits inside its pale one."; })()}</p>
  </section>
  <section class="card">
    <h2>Month over month — is spending drifting?</h2>
    <table class="tx-table">
      <thead><tr><th>Month</th><th class="num">Spent</th><th class="num">Change vs last month</th><th class="num">Saved</th><th class="num">Change vs last month</th></tr></thead>
      <tbody>
        ${HISTORY.map((h, i) => {
          const prev = HISTORY[i - 1];
          const spentDelta = prev ? h.spent - prev.spent : null;
          const savedDelta = prev ? h.saved - prev.saved : null;
          const fmtDelta = (d) => d === null ? '<span class="muted">— first month</span>' : `<span class="${d > 0 ? "negative" : "positive"}">${d > 0 ? "+" : "−"}${money(Math.abs(d))} (${d > 0 ? "+" : ""}${prev ? Math.round((d / prev.spent) * 100) : 0}%)</span>`;
          const fmtSaved = (d) => d === null ? '<span class="muted">—</span>' : `<span class="${d < 0 ? "negative" : "positive"}">${d > 0 ? "+" : d < 0 ? "−" : ""}${money(Math.abs(d))}</span>`;
          return `<tr><td>${esc(h.month)}</td><td class="num">${money(h.spent)}</td><td class="num">${fmtDelta(spentDelta)}</td><td class="num">${money(h.saved)}</td><td class="num">${fmtSaved(savedDelta)}</td></tr>`;
        }).join("")}
      </tbody>
    </table>
    <p class="card-note">A rise in spending is only a problem if saving fell with it. August's ${money(5980 - 5610)} jump
    came with saving cut to ${money(650)} — that is the month to learn from, not the one to repeat.
    November's spending is down ${money(5470 - 4595)} on October while saving held at ${money(800)}.</p>
  </section>
  <div class="two-col">
    <section class="card">
      <h2>Biggest categories this month</h2>
      <ol class="ranked">
        ${top.map((c, i) => `<li><span class="rank">${i + 1}</span><span><strong>${esc(c.name)}</strong><br><span class="muted">${money(c.used)} spent · ${money(state.planned[c.id] || 0)} planned</span></span><strong>${pct(c.used, total)}%</strong></li>`).join("")}
      </ol>
    </section>
    <section class="card">
      <h2>What the numbers say</h2>
      <ul class="insights">
        <li>${grocDiff > 0
          ? `<strong>Groceries are over plan by ${money(grocDiff)}.</strong> Prices rose; the plan was set in January. Raise it to ${money(880)} and take the difference from dining out, which is ${money(dineUnder)} under.`
          : `<strong>Groceries are ${money(-grocDiff)} under plan.</strong> The January plan still holds — keep the difference as a buffer for a dearer week.`}</li>
        <li>${transUnder >= 0
          ? `<strong>Transport is ${money(transUnder)} under plan.</strong> Maya worked from home two extra days a week — the saving is real, not luck.`
          : `<strong>Transport is over plan by ${money(-transUnder)}.</strong> Fuel prices moved — check whether the plan needs a lift next month.`}</li>
        <li><strong>Savings are on track.</strong> ${money(800)} moved to goals every month for six months: ${money(4800)} in total, and the emergency fund is ${pct(state.goals[0].saved, state.goals[0].target)}% funded.</li>
        <li><strong>The ${money(toAssign)} still to assign is the opportunity.</strong> Sending even half of it to the emergency fund would finish it four months early.</li>
      </ul>
      <p><a class="btn" href="#/goals">Act on it — open Savings Goals</a></p>
    </section>
  </div>
  <section class="card">
    <h2>Month by month</h2>
    <table class="tx-table">
      <thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spent</th><th class="num">Saved</th><th class="num">Left over</th></tr></thead>
      <tbody>
        ${HISTORY.map((h) => `<tr><td>${esc(h.month)}</td><td class="num">${money(h.income)}</td><td class="num">${money(h.spent)}</td><td class="num">${money(h.saved)}</td><td class="num">${money(h.income - h.spent)}</td></tr>`).join("")}
      </tbody>
    </table>
    <p class="card-note">“Left over” is pay minus spending, including the savings transfer — it is the money that
    was never assigned a job. November's figure will settle when the month ends.</p>
  </section>`;
}

export function mountReports(state) {
  const canvas = document.getElementById("bars");
  if (canvas) {
    drawBars(canvas, HISTORY.map((h, i) => ({
      label: h.month.split(" ")[0],
      value: h.spent,
      color: i === HISTORY.length - 1 ? "#d08a2d" : "#2f6b4f",
    })));
  }
  const grouped = document.getElementById("groupBars");
  if (grouped) {
    drawGroupedBars(grouped, groupPlanVsSpent(state, HOUSEHOLD.takeHomeMonthly), { height: 240 });
  }
}

// ---------------- Learn ----------------

export function viewLearn(state) {
  // Every figure in the guides is derived from the live plan and goals,
  // so editing a planned amount or contributing to a goal updates the
  // advice too — the guides never contradict the numbers on the site.
  const income = HOUSEHOLD.takeHomeMonthly;
  const { groups } = groupTotals(state, income);
  const needs = groups.needs.planned;
  const wants = groups.wants.planned;
  const save = groups.savings.planned;
  const fund = state.goals[0];
  return `
  <section class="page-head">
    <div>
      <p class="eyebrow">Learn · Guides for real households</p>
      <h1>Budgeting, explained in plain words.</h1>
      <p class="lede">Short guides with real numbers from the Rivera household — no jargon, no products to buy.
      Start with the 50/30/20 rule, then try the debt payoff calculator.</p>
    </div>
  </section>
  <div class="two-col">
    <article class="card">
      <h2>The 50/30/20 rule</h2>
      <p>Split take-home pay three ways: about <strong>50% for needs</strong> (rent, food, transport, bills),
      <strong>30% for wants</strong> (eating out, streaming, hobbies) and <strong>20% for savings and extra debt payments</strong>.</p>
      <p>On the Riveras' ${money(income)} that is ${money(Math.round(income * 0.5))} / ${money(Math.round(income * 0.3))} / ${money(Math.round(income * 0.2))}.
      Their reality is ${money(needs)} / ${money(wants)} / ${money(save)} — needs run high, wants run low, and it still works,
      because the rule is a compass: if one slice is over, another must be under, and the total must stay at 100%.
      They put ${savingsRate(state, income)}% of their pay toward savings and giving — under the 20% the rule
      suggests, because rent pushes their needs high. The compass still points the same way: raise savings
      when the rent share falls, not before.</p>
      <p><a href="#/budget">Check your own split on the Budget Planner →</a></p>
    </article>
    <article class="card">
      <h2>The emergency fund comes first</h2>
      <p>Before extra investing, before the holiday: one month of essential spending, then three.
      For this household, essentials are about ${money(needs)} a month, so the first milestone is ${money(needs)} and the full
      cushion is ${money(needs * 3)}. They are at ${money(fund.saved)} — past the first milestone, ${money(needs * 3 - fund.saved)} from the full one.</p>
      <p>Keep it in a separate savings account you can reach in a day, not invested and not in the checking account
      where it looks spendable.</p>
    </article>
    <article class="card">
      <h2>Envelope budgeting, without envelopes</h2>
      <p>Give every dollar a job before the month starts: groceries ${money(state.planned.groceries)}, dining ${money(state.planned.dining)}, fun ${money(state.planned.fun)}.
      When an envelope is empty, spending from it stops — you move money from another envelope, on purpose, instead of
      drifting over. That one deliberate move is the whole method.</p>
      <p>This site is built for it: the <a href="#/budget">Budget Planner</a> is your envelopes, and the
      <a href="#/expenses">expense list</a> shows what is left in each.</p>
    </article>
    <article class="card">
      <h2>Pay off debt: avalanche, not snowball?</h2>
      <p>Two honest methods. The <strong>avalanche</strong> pays the highest-interest debt first and costs the least.
      The <strong>snowball</strong> pays the smallest balance first and feels better sooner — and a method you stick to
      beats a cheaper one you abandon. Either way, pay more than the minimum: the calculator below shows why.</p>
      <p>The Riveras cleared a ${money(2400)} card in 2025 by paying ${money(300)} a month instead of the ${money(60)} minimum:
      9 months instead of 77, and about ${money(1940)} less interest.</p>
    </article>
    <article class="card">
      <h2>The one-number budget</h2>
      <p>Tracking eleven categories is a lot. If the detail ever feels heavy, watch one number instead:
      the money left after the fixed bills. This household takes home ${money(income)}; their needs plan is
      ${money(needs)}, so the flexible number is ${money(income - needs)} a month. As long as wants plus savings
      stay inside that, the month works — the categories are just the detail underneath.</p>
      <p>Right now ${money(groupTotals(state, income).toAssign)} of pay is still unassigned. A one-number budgeter
      would move that whole amount to savings on payday and then simply not think about it again — the plan is
      already decided, so the willpower is not needed later in the month.</p>
      <p><a href="#/budget">See what is still unassigned on the Budget Planner →</a></p>
    </article>
    <article class="card">
      <h2>What to do with money left over</h2>
      <p>An unassigned dollar at month-end is not a bonus — it is a decision postponed. This month the household
      has ${money(groupTotals(state, income).toAssign)} still to assign, and their savings rate is ${savingsRate(state, income)}%.
      The order that serves most families: first finish the emergency fund, then extra debt payments, then the
      next goal in line.</p>
      <p>${(() => { const n = nextGoal(state); if (!n) return "Every goal is fully funded, so leftover money can go to the next thing the household dreams up."; const left = groupTotals(state, income).toAssign; const stillOwed = n.target - n.saved; const monthsNow = Math.ceil(stillOwed / Math.max(n.monthly, 1)); const monthsAfterLump = Math.ceil(Math.max(0, stillOwed - left) / Math.max(n.monthly, 1)); const sooner = Math.max(0, monthsNow - monthsAfterLump); return `The next milestone is <strong>${esc(shortGoalName(n.name))}</strong>: ${money(stillOwed)} to go at ${money(n.monthly)} a month. Sending the whole ${money(left)} there today would finish it ${sooner} month${sooner === 1 ? "" : "s"} sooner — the same dollars, just moved earlier.`; })()}</p>
      <p><a href="#/goals">Open Savings Goals and move it →</a></p>
    </article>
  </div>
  <section class="card">
    <h2>Debt payoff calculator — try your own numbers</h2>
    <p>See what paying more than the minimum does to a credit-card balance. Nothing is sent anywhere; it all happens in your browser.</p>
    <form id="calcForm" class="add-form">
      <label>Balance owed ($) <input type="number" id="cBalance" min="1" step="1" value="2400" required></label>
      <label>Annual interest (%) <input type="number" id="cRate" min="0" step="0.1" value="22.9" required></label>
      <label>Monthly payment ($) <input type="number" id="cPay" min="1" step="1" value="300" required></label>
      <button class="btn primary" type="submit">Calculate payoff</button>
    </form>
    <div id="calcOut" class="calc-out" role="status">
      <p>On a ${money(2400)} balance at 22.9% APR, paying ${money(300)} a month clears it in <strong>9 months</strong>,
      costing about <strong>${money(230)}</strong> in interest. Paying only the ${money(60)} minimum would take over 6 years and cost about ${money(2170)} in interest.</p>
    </div>
  </section>`;
}

export function mountLearn() {
  const form = document.getElementById("calcForm");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const balance = Number(document.getElementById("cBalance").value) || 0;
    const apr = Number(document.getElementById("cRate").value) || 0;
    const pay = Number(document.getElementById("cPay").value) || 0;
    const out = document.getElementById("calcOut");
    if (balance <= 0 || pay <= 0) {
      out.innerHTML = "<p>Enter a balance and a monthly payment above zero.</p>";
      return;
    }
    const monthlyRate = apr / 100 / 12;
    let months = 0;
    let owed = balance;
    let interest = 0;
    while (owed > 0 && months < 1200) {
      const thisInterest = owed * monthlyRate;
      interest += thisInterest;
      owed += thisInterest;
      owed -= Math.min(pay, owed);
      months += 1;
      if (thisInterest >= pay && months > 1) {
        out.innerHTML = `<p><strong>That payment never clears the debt.</strong> The monthly interest alone is
          ${money2(thisInterest)} — raise the payment above that to make progress.</p>`;
        return;
      }
    }
    const years = Math.floor(months / 12);
    const rest = months % 12;
    const time = years ? `${years} year${years > 1 ? "s" : ""} ${rest} month${rest === 1 ? "" : "s"}` : `${months} months`;
    out.innerHTML = `<p>On a ${money(balance)} balance at ${apr}% APR, paying ${money(pay)} a month clears it in
      <strong>${time}</strong>, costing about <strong>${money(Math.round(interest))}</strong> in interest.
      Total paid: ${money(Math.round(balance + interest))}.</p>`;
  });
}
