// Hearth & Ledger — the app shell: routing and state wiring.
// Pages are hash routes (#/, #/budget, #/expenses, #/goals, #/reports,
// #/learn), so every page is reached by a link and the back button works.
// Each view renders from the shared state; `save` applies one change,
// persists it, and re-renders the current page.
import { CATEGORIES, MONTHS } from "./data.js";
import { loadState, saveState, resetState } from "./state.js";
import {
  viewDashboard, mountDashboard,
  viewBudget, mountBudget,
  viewExpenses, mountExpenses,
  viewGoals, mountGoals,
  viewReports, mountReports,
  viewLearn, mountLearn,
} from "./views.js";

let state = loadState();

const ROUTES = {
  dashboard: { render: viewDashboard, mount: mountDashboard },
  budget: { render: viewBudget, mount: mountBudget },
  expenses: { render: viewExpenses, mount: mountExpenses },
  goals: { render: viewGoals, mount: mountGoals },
  reports: { render: viewReports, mount: mountReports },
  learn: { render: viewLearn, mount: mountLearn },
};

const TITLES = {
  dashboard: "Dashboard",
  budget: "Budget Planner",
  expenses: "Expenses",
  goals: "Savings Goals",
  reports: "Reports",
  learn: "Learn",
};

function currentRoute() {
  const hash = window.location.hash.replace(/^#\/?/, "").split("/")[0];
  return ROUTES[hash] ? hash : "dashboard";
}

function render() {
  const route = currentRoute();
  const view = document.getElementById("view");
  view.innerHTML = ROUTES[route].render(state, save);
  document.querySelectorAll("[data-nav]").forEach((a) => {
    a.classList.toggle("active", a.dataset.nav === route);
    if (a.dataset.nav === route) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  ROUTES[route].mount(state, save);
  document.title = `Hearth & Ledger — ${TITLES[route]}`;
  window.scrollTo(0, 0);
}

// One change at a time, each with a clear verb so the history of edits is
// easy to follow: plan (edit a planned amount), add / delete (an expense),
// contribute / newgoal (savings goals), paybill (mark a bill paid),
// resetplan (planned amounts back to the sample, nothing else touched),
// reset (back to the sample figures). Unknown verbs are ignored, never saved.
const KNOWN_ACTIONS = ["reset", "plan", "resetplan", "add", "delete", "contribute", "newgoal", "paybill"];
function save(action, payload) {
  if (!KNOWN_ACTIONS.includes(action)) return;
  if (action === "reset") {
    state = resetState();
  } else if (action === "plan") {
    // Guard the planned amount here too, so a stray call can never store
    // NaN or a negative plan and break every total on the page.
    if (!(payload.id in state.planned)) return;
    const value = Math.max(0, Math.round(Number(payload.value) || 0));
    state.planned[payload.id] = value;
  } else if (action === "resetplan") {
    // Only the plan goes back to the sample: expenses, goals and bills
    // keep whatever the household has done with them.
    state.planned = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.planned]));
  } else if (action === "add") {
    state.transactions.push({
      id: "t" + Date.now().toString(36),
      date: payload.date,
      payee: payload.payee,
      category: payload.category,
      amount: payload.amount,
    });
  } else if (action === "delete") {
    state.transactions = state.transactions.filter((t) => t.id !== payload.id);
  } else if (action === "contribute") {
    const goal = state.goals.find((g) => g.id === payload.id);
    if (goal) goal.saved = Math.min(goal.target, goal.saved + payload.amount);
  } else if (action === "paybill") {
    const bill = state.bills.find((b) => b.id === payload.id);
    if (bill) bill.paid = true;
  } else if (action === "newgoal") {
    state.goals.push({
      id: "g" + Date.now().toString(36),
      name: payload.name,
      target: payload.target,
      saved: payload.saved,
      monthly: payload.monthly,
      color: "#2f6b4f",
      note: "Added by the household.",
    });
  }
  saveState(state);
  render();
}

function initMonthSelect() {
  const select = document.getElementById("monthSelect");
  if (!select) return;
  select.innerHTML = MONTHS.map((m) => `<option value="${m.id}">${m.label}</option>`).join("");
  select.value = state.month;
  select.addEventListener("change", () => {
    state.month = select.value;
    saveState(state);
    render();
  });
}

window.addEventListener("hashchange", render);
initMonthSelect();
render();
