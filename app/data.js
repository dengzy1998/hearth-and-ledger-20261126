// Hearth & Ledger — the household's own figures.
// Every figure below is sample data for the Rivera family of four so the
// site ships full and readable; the user can edit, add and delete it all.
export const HOUSEHOLD = {
  name: "The Rivera Household",
  members: "Maya & Tom Rivera, plus Leo (9) and June (6)",
  takeHomeMonthly: 6400,
  incomeSources: [
    { source: "Maya — school nurse salary", amount: 3400 },
    { source: "Tom — warehouse supervisor salary", amount: 2600 },
    { source: "Weekend market stall (average)", amount: 400 },
  ],
};

export const CURRENCY = { code: "USD", symbol: "$", locale: "en-US" };

// Planned monthly budget per category, with the rule-of-thumb group each
// belongs to: needs, wants, or savings. Planned totals $5,250 against
// $6,400 take-home pay, leaving $1,150 still to assign — the planner shows
// that leftover on the Dashboard and suggests sending it to savings goals.
export const CATEGORIES = [
  { id: "housing", name: "Housing & Rent", group: "needs", planned: 1850, color: "#2f6b4f", note: "Rent, renter's insurance" },
  { id: "groceries", name: "Groceries", group: "needs", planned: 720, color: "#7a9e3f", note: "Weekly shop + market stall" },
  { id: "transport", name: "Transport", group: "needs", planned: 410, color: "#3e7ca8", note: "Fuel, bus passes, car upkeep" },
  { id: "utilities", name: "Utilities & Bills", group: "needs", planned: 290, color: "#8a6fb8", note: "Electric, water, internet, phones" },
  { id: "health", name: "Health & Pharmacy", group: "needs", planned: 240, color: "#c05b7a", note: "Prescriptions, dentist, glasses" },
  { id: "dining", name: "Dining Out", group: "wants", planned: 320, color: "#d08a2d", note: "Takeaway Fridays + one meal out" },
  { id: "fun", name: "Fun & Streaming", group: "wants", planned: 180, color: "#4fa8a0", note: "Streaming, games, kids' clubs" },
  { id: "clothing", name: "Clothing", group: "wants", planned: 120, color: "#a8763e", note: "Kids grow fast — budget monthly" },
  { id: "savings", name: "Savings & Goals", group: "savings", planned: 800, color: "#2f6b4f", note: "Auto-transfer on payday" },
  { id: "giving", name: "Giving & Gifts", group: "savings", planned: 120, color: "#b85c38", note: "Birthdays, school fundraisers" },
  { id: "misc", name: "Household & Misc", group: "needs", planned: 200, color: "#6b7a8d", note: "Cleaning, repairs, surprises" },
];

// Every expense of the current month (November 2026). Amounts are what the
// family really spent; the planner sums them against the plan above.
// Cross-check: the 27 rows sum to $4,595, which is also HISTORY's November
// "spent" figure — the two stay in agreement by construction.
export const TRANSACTIONS = [
  { id: "t01", date: "2026-11-01", payee: "Maple Court Apartments — rent", category: "housing", amount: 1850 },
  { id: "t02", date: "2026-11-01", payee: "City Power & Light", category: "utilities", amount: 96 },
  { id: "t03", date: "2026-11-02", payee: "GreenMart weekly shop", category: "groceries", amount: 168 },
  { id: "t04", date: "2026-11-03", payee: "Shell — fuel", category: "transport", amount: 52 },
  { id: "t05", date: "2026-11-04", payee: "Pharmacy — Leo's inhaler", category: "health", amount: 38 },
  { id: "t06", date: "2026-11-05", payee: "Noodle House — takeaway Friday", category: "dining", amount: 46 },
  { id: "t07", date: "2026-11-06", payee: "StreamFlix + MusicBox", category: "fun", amount: 27 },
  { id: "t08", date: "2026-11-07", payee: "Farmers' market stall", category: "groceries", amount: 41 },
  { id: "t09", date: "2026-11-08", payee: "Kids' football club fees", category: "fun", amount: 60 },
  { id: "t10", date: "2026-11-09", payee: "GreenMart weekly shop", category: "groceries", amount: 174 },
  { id: "t11", date: "2026-11-10", payee: "Bus passes — Maya & Tom", category: "transport", amount: 88 },
  { id: "t12", date: "2026-11-11", payee: "Internet — NorthNet", category: "utilities", amount: 59 },
  { id: "t13", date: "2026-11-12", payee: "Dentist — June check-up", category: "health", amount: 85 },
  { id: "t14", date: "2026-11-13", payee: "Pizza night", category: "dining", amount: 38 },
  { id: "t15", date: "2026-11-14", payee: "GreenMart weekly shop", category: "groceries", amount: 159 },
  { id: "t16", date: "2026-11-15", payee: "Savings auto-transfer", category: "savings", amount: 800 },
  { id: "t17", date: "2026-11-15", payee: "Shell — fuel", category: "transport", amount: 48 },
  { id: "t18", date: "2026-11-16", payee: "School fundraiser — bake sale", category: "giving", amount: 25 },
  { id: "t19", date: "2026-11-17", payee: "Target — winter coats for kids", category: "clothing", amount: 94 },
  { id: "t20", date: "2026-11-18", payee: "GreenMart weekly shop", category: "groceries", amount: 149 },
  { id: "t21", date: "2026-11-19", payee: "Mobile phones — FamilyPlan", category: "utilities", amount: 72 },
  { id: "t22", date: "2026-11-20", payee: "Cinema — family film night", category: "fun", amount: 54 },
  { id: "t23", date: "2026-11-21", payee: "Shell — fuel", category: "transport", amount: 51 },
  { id: "t24", date: "2026-11-22", payee: "GreenMart weekly shop", category: "groceries", amount: 162 },
  { id: "t25", date: "2026-11-23", payee: "Birthday gift — Grandma Rosa", category: "giving", amount: 40 },
  { id: "t26", date: "2026-11-24", payee: "Riverside Bistro — anniversary dinner", category: "dining", amount: 86 },
  { id: "t27", date: "2026-11-25", payee: "Hardware store — tap washer & bulbs", category: "misc", amount: 33 },
];

export const GOALS = [
  { id: "g1", name: "Emergency fund — 3 months of needs", target: 10000, saved: 6250, monthly: 400, color: "#2f6b4f", note: "Covers rent, food and bills if work stops." },
  { id: "g2", name: "Summer holiday — seaside cottage", target: 2500, saved: 1450, monthly: 150, color: "#3e7ca8", note: "Book by March to lock the early price." },
  { id: "g3", name: "Next car — down payment", target: 8000, saved: 3200, monthly: 250, color: "#d08a2d", note: "The old sedan is on 148,000 miles." },
  { id: "g4", name: "Home repairs — roof & gutters", target: 3000, saved: 900, monthly: 100, color: "#8a6fb8", note: "Roofer quoted $2,800 in October." },
];

// Bills still to pay this month, with due dates. Each bill has a stable
// id so the Dashboard's "Mark paid" button can find it after a reload.
export const BILLS = [
  { id: "b1", name: "Water — City Water", amount: 64, due: "2026-11-28", paid: false },
  { id: "b2", name: "Renter's insurance", amount: 38, due: "2026-11-30", paid: false },
  { id: "b3", name: "Gym — family membership", amount: 45, due: "2026-11-30", paid: false },
  { id: "b4", name: "City Power & Light", amount: 96, due: "2026-11-01", paid: true },
  { id: "b5", name: "Internet — NorthNet", amount: 59, due: "2026-11-11", paid: true },
  { id: "b6", name: "Mobile phones — FamilyPlan", amount: 72, due: "2026-11-19", paid: true },
];

// Past six months, for the Reports page: total spent and total saved.
export const HISTORY = [
  { month: "Jun 2026", spent: 5240, saved: 800, income: 6400 },
  { month: "Jul 2026", spent: 5610, saved: 800, income: 6400 },
  { month: "Aug 2026", spent: 5980, saved: 650, income: 6400 },
  { month: "Sep 2026", spent: 5315, saved: 800, income: 6400 },
  { month: "Oct 2026", spent: 5470, saved: 800, income: 6400 },
  { month: "Nov 2026", spent: 4595, saved: 800, income: 6400 }, // still in progress: 5 days left
];

export const MONTHS = [
  { id: "2026-11", label: "November 2026" },
  { id: "2026-10", label: "October 2026" },
  { id: "2026-09", label: "September 2026" },
];
