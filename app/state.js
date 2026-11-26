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
