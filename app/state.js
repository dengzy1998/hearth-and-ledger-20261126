// Hearth & Ledger — state: what the household has changed.
// The site ships with the sample figures in data.js. Anything the user
// edits — a planned amount, a new expense, a goal contribution — is kept in
// localStorage under one key, so it survives reloads and never leaves the
// browser. Reset restores the sample figures.
import { CATEGORIES, TRANSACTIONS, GOALS, BILLS, CURRENCY } from "./data.js";

const KEY = "hearth-ledger-v1";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function defaultState() {
  return {
    month: "2026-11",
    planned: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.planned])),
    transactions: clone(TRANSACTIONS),
    goals: clone(GOALS),
    bills: clone(BILLS),
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

// Merge a saved state over the defaults, so a half-written or older save
// (missing keys, a stray string where a number belongs) can never crash a
// page — unknown or malformed pieces fall back to the sample figures.
function normalizeState(parsed) {
  const base = defaultState();
  if (!parsed || typeof parsed !== "object") return base;
  const num = (v, fallback) => {
    const n = Math.round(Number(v) || 0);
    return Number.isFinite(n) ? n : fallback;
  };
  const planned = { ...base.planned };
  if (parsed.planned && typeof parsed.planned === "object") {
    for (const [id, v] of Object.entries(parsed.planned)) {
      if (id in planned) planned[id] = Math.max(0, num(v, planned[id]));
    }
  }
  const transactions = (Array.isArray(parsed.transactions) ? parsed.transactions : base.transactions)
    .filter((t) => t && typeof t.payee === "string" && Number.isFinite(Number(t.amount)))
    .map((t) => ({
      id: String(t.id || "t" + Date.now().toString(36)),
      date: String(t.date || "2026-11-25"),
      payee: String(t.payee),
      category: String(t.category || "misc"),
      amount: Math.round(Number(t.amount) * 100) / 100,
    }));
  const goals = (Array.isArray(parsed.goals) ? parsed.goals : base.goals)
    .filter((g) => g && typeof g.name === "string" && Number.isFinite(Number(g.target)))
    .map((g) => ({
      id: String(g.id || "g" + Date.now().toString(36)),
      name: String(g.name),
      target: Math.max(1, num(g.target, 1000)),
      saved: Math.max(0, num(g.saved, 0)),
      monthly: Math.max(0, num(g.monthly, 0)),
      color: typeof g.color === "string" ? g.color : "#2f6b4f",
      note: typeof g.note === "string" ? g.note : "",
    }));
  const bills = (Array.isArray(parsed.bills) ? parsed.bills : base.bills)
    .filter((b) => b && typeof b.name === "string" && Number.isFinite(Number(b.amount)))
    .map((b) => ({
      id: String(b.id || "b" + Date.now().toString(36)),
      name: String(b.name),
      amount: Math.max(0, num(b.amount, 0)),
      due: String(b.due || "2026-11-30"),
      paid: b.paid === true,
    }));
  return {
    month: typeof parsed.month === "string" ? parsed.month : base.month,
    planned,
    transactions: transactions.length ? transactions : base.transactions,
    goals: goals.length ? goals : base.goals,
    bills: bills.length ? bills : base.bills,
  };
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private mode or full storage: the site still works for this visit.
  }
}

export function resetState() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing stored; nothing to clear.
  }
  return defaultState();
}

// --- Derived figures, the arithmetic every page shares ---

export function spentByCategory(state) {
  const totals = {};
  for (const t of state.transactions) {
    totals[t.category] = (totals[t.category] || 0) + t.amount;
  }
  return totals;
}

export function totalSpent(state) {
  return state.transactions.reduce((sum, t) => sum + t.amount, 0);
}

export function totalPlanned(state) {
  return Object.values(state.planned).reduce((sum, v) => sum + v, 0);
}

export function groupTotals(state, income) {
  const spent = spentByCategory(state);
  const groups = { needs: { planned: 0, spent: 0 }, wants: { planned: 0, spent: 0 }, savings: { planned: 0, spent: 0 } };
  for (const c of CATEGORIES) {
    const g = groups[c.group];
    g.planned += state.planned[c.id] || 0;
    g.spent += spent[c.id] || 0;
  }
  const planned = totalPlanned(state);
  return { groups, toAssign: Math.max(0, income - planned) };
}

export function money(n) {
  return CURRENCY.symbol + n.toLocaleString(CURRENCY.locale, { maximumFractionDigits: 0 });
}

export function money2(n) {
  return CURRENCY.symbol + n.toLocaleString(CURRENCY.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// What share of take-home pay is planned for savings & giving — the
// household's savings rate, as a whole percent (14% on the sample plan).
export function savingsRate(state, income) {
  if (!income) return 0;
  const { groups } = groupTotals(state, income);
  return pct(groups.savings.planned, income);
}

export function pct(part, whole) {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}

export function daysLeftInMonth(state) {
  // Days left after the latest dated transaction in the selected month.
  // The sample figures run to Nov 25, so November shows 5 days left.
  const dates = state.transactions.map((t) => t.date).sort();
  const last = dates.length ? dates[dates.length - 1] : "2026-11-25";
  const [y, m, d] = last.split("-").map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  return Math.max(0, daysInMonth - d);
}

export function asOfDate(state) {
  const dates = state.transactions.map((t) => t.date).sort();
  const last = dates.length ? dates[dates.length - 1] : "2026-11-25";
  const [y, m, d] = last.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// --- Goal projections: when each goal finishes at its current pace ---

// A finish month spelled out, e.g. "March 2027", counted forward from
// this month so the answer moves as the household edits a goal.
function monthYearFromNow(monthsAhead) {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 1);
  return target.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function shortMonthYearFromNow(monthsAhead) {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + monthsAhead, 1);
  return target.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

// For one goal: how many months until it is funded at the monthly amount,
// which month that lands in, and the quarter / half / three-quarter / full
// milestones with when each one is reached. A goal with no monthly amount
// has no pace, so it reports that instead of a made-up date.
export function goalProjection(goal) {
  const remaining = Math.max(0, goal.target - goal.saved);
  if (remaining === 0) {
    return { done: true, monthsLeft: 0, finishLabel: "Already reached", milestones: [] };
  }
  const monthly = Math.max(0, goal.monthly || 0);
  if (monthly <= 0) {
    return { done: false, monthsLeft: null, finishLabel: "Set a monthly amount to see a finish date", milestones: [] };
  }
  const monthsLeft = Math.ceil(remaining / monthly);
  const milestones = [25, 50, 75, 100].map((mark) => {
    const amount = Math.round((goal.target * mark) / 100);
    const stillNeeded = Math.max(0, amount - goal.saved);
    const monthsToMark = stillNeeded === 0 ? 0 : Math.ceil(stillNeeded / monthly);
    return {
      pct: mark,
      amount,
      reached: goal.saved >= amount,
      when: shortMonthYearFromNow(monthsToMark),
    };
  });
  return { done: false, monthsLeft, finishLabel: monthYearFromNow(monthsLeft), milestones };
}

// --- Budget health: one 0–100 score from four live signals ---

// Savings rate is worth 40 points (a 20% rate earns them all); staying
// inside every category plan is worth 25 (each over-budget category costs
// 8); the emergency cushion against three months of needs is worth 20;
// giving every dollar of pay a job is worth the last 15. The sample
// household lands near the middle — steady, with clear next steps.
export function budgetHealth(state, income) {
  const { groups, toAssign } = groupTotals(state, income);
  const rate = savingsRate(state, income);
  const ratePoints = Math.min(40, rate * 2);
  const spent = spentByCategory(state);
  const overCats = CATEGORIES.filter((c) => (spent[c.id] || 0) > (state.planned[c.id] || 0));
  const disciplinePoints = Math.max(0, 25 - overCats.length * 8);
  const needsMonthly = groups.needs.planned || 1;
  const cushionTarget = needsMonthly * 3;
  const fund = state.goals[0];
  const cushionRatio = fund ? Math.min(1, fund.saved / cushionTarget) : 0;
  const cushionPoints = Math.round(cushionRatio * 20);
  // income is the divisor for the unassigned share; a zero or missing
  // income must not turn the whole score into NaN.
  const safeIncome = income > 0 ? income : 1;
  const assignShare = toAssign / safeIncome;
  const assignPoints = toAssign <= 0 ? 15 : assignShare < 0.05 ? 10 : assignShare < 0.15 ? 5 : 0;
  const score = ratePoints + disciplinePoints + cushionPoints + assignPoints;
  const label = score >= 90 ? "Excellent" : score >= 70 ? "Strong" : score >= 40 ? "Steady" : "Needs attention";
  const tips = [];
  if (rate < 20) tips.push(`Raise the savings slice toward 20% of pay — it is ${rate}% now, worth ${money(Math.round(income * 0.2) - groups.savings.planned)} more a month.`);
  if (overCats.length) tips.push(`${overCats.map((c) => c.name).join(", ")} ${overCats.length === 1 ? "is" : "are"} over plan — move money from a category with room instead of letting it drift.`);
  if (cushionRatio < 1) tips.push(`The emergency fund is ${pct(fund ? fund.saved : 0, cushionTarget)}% of a three-month cushion — ${money(cushionTarget - (fund ? fund.saved : 0))} still to go.`);
  if (toAssign > 0) tips.push(`${money(toAssign)} of pay has no job yet — send it to a goal before the month spends it for you.`);
  if (!tips.length) tips.push("Every signal is green: the plan is funded, nothing is over, and every dollar has a job.");
  return { score, label, ratePoints, disciplinePoints, cushionPoints, assignPoints, overCats, toAssign, tips };
}

// Planned vs spent, grouped into needs / wants / savings, for the grouped
// bar chart on the Reports page. The labels are plain words on purpose —
// the chart is read at a glance, not studied.
export function groupPlanVsSpent(state, income) {
  const { groups } = groupTotals(state, income);
  return [
    { key: "needs", label: "Needs", planned: groups.needs.planned, spent: groups.needs.spent },
    { key: "wants", label: "Wants", planned: groups.wants.planned, spent: groups.wants.spent },
    { key: "savings", label: "Savings", planned: groups.savings.planned, spent: groups.savings.spent },
  ];
}

// --- CSV export: the whole expense list as a spreadsheet-ready string ---

function csvCell(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export function transactionsCsv(state) {
  const header = "Date,Payee,Category,Amount (USD)";
  const rows = [...state.transactions]
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .map((t) => {
      const cat = CATEGORIES.find((c) => c.id === t.category);
      return [t.date, csvCell(t.payee), csvCell(cat ? cat.name : t.category), t.amount.toFixed(2)].join(",");
    });
  const total = state.transactions.reduce((s, t) => s + t.amount, 0);
  rows.push(["TOTAL", csvCell(`${state.transactions.length} expenses`), csvCell(""), total.toFixed(2)].join(","));
  return [header, ...rows].join("\n");
}
