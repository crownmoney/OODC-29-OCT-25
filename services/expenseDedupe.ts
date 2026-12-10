import { AppState, ExpenseItem, Frequency, InsuranceItem } from '../types';
import { DEFAULT_CAR_SETUP, DEFAULT_INSURANCES, syncManagedItems } from './managedExpenses';
import { migrateExpenseCategories } from './expenseCategories';

// Stops the same bill being counted twice. It happens when the same budget
// arrives from two places (Fetch from HubSpot, the health check, pasted text,
// an older scenario file) under slightly different names or old section names:
// "Elec" and "Electricity", "Subs" and "Subscriptions", or "Car Ins" typed as
// an expense line as well as in the Car section.

const MONTHLY: Record<Frequency, number> = { weekly: 52 / 12, fortnightly: 26 / 12, monthly: 1, quarterly: 1 / 3, annually: 1 / 12 };
const perMonth = (amount: number | null | undefined, f: Frequency) => (Number(amount) || 0) * (MONTHLY[f] ?? 1);
const same = (a: number, b: number) => Math.abs(a - b) < 0.5;

const ALIASES: [RegExp, string][] = [
  [/^(elec|electricity|electric|power)( bill)?$/, 'electricity'],
  [/^(phone|phones|phone etc|mobile|mobiles|mobile phones?)$/, 'phone'],
  [/^(subs|subscriptions?|streaming)$/, 'subscriptions'],
  [/^(private )?(school|schooling|education|school ?\/ ?education|school fees)( ?\/ ?education)?$/, 'school'],
  [/^pool (maint|maintenance)$/, 'pool maintenance'],
  [/^(debt repay|debt repayments?|debt)$/, 'debt repay'],
  [/^(misc|miscellaneous|sundries)$/, 'misc'],
  [/^(clothes|clothing)$/, 'clothes'],
  [/^(holiday|holidays)$/, 'holidays'],
  [/^(gift|gifts)$/, 'gifts'],
  [/^(rates|council rates)$/, 'rates'],
  [/^(water|water rates)$/, 'water'],
  [/^(internet|nbn)$/, 'internet'],
  [/^(kids activities|kids activity)\b.*$/, 'kids activities'],
];

/** Name used to spot the same bill under different spellings. */
export const expenseKey = (name: string | undefined): string => {
  const n = (name || '').toLowerCase().replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
  for (const [re, key] of ALIASES) if (re.test(n)) return key;
  return n.replace(/[^a-z0-9]+/g, ' ').trim();
};

// Expense lines that belong in the Car or Insurance sections.
const CAR: [RegExp, 'maintenance' | 'insurance' | 'rego'][] = [
  [/car.*(maint|servic|repair)/i, 'maintenance'],
  [/(car|vehicle).*\bins(ur\w*)?\b|insur.*(car|vehicle)/i, 'insurance'],
  [/^(car )?(rego|registration)$|car.*(rego|registration)/i, 'rego'],
];
const INS: [RegExp, InsuranceItem['key']][] = [
  [/health/i, 'health'],
  [/(house|home|contents|building)/i, 'house'],
  [/pet/i, 'pet'],
  [/income\s*protection/i, 'income'],
  [/life/i, 'life'],
];
export type ManagedTarget = { kind: 'car'; key: 'maintenance' | 'insurance' | 'rego' } | { kind: 'ins'; key: InsuranceItem['key'] };
/** The Car / Insurance field an expense line's name belongs to, if any. */
export const managedTarget = (name: string | undefined): ManagedTarget | null => {
  const n = (name || '').trim();
  const car = CAR.find(([re]) => re.test(n));
  if (car) return { kind: 'car', key: car[1] };
  if (/insur|protection/i.test(n)) {
    const ins = INS.find(([re]) => re.test(n));
    if (ins) return { kind: 'ins', key: ins[1] };
  }
  return null;
};

export interface DedupeResult { state: AppState; removed: string[]; kept: string[] }

/**
 * Removes duplicate expense lines:
 * - a line for car or insurance goes into its section (if that's empty) and is removed from the list;
 *   if the section already has a different figure, the section's figure is kept and the line is reported;
 * - two lines for the same bill with the same monthly amount (or one of them $0) become one.
 * Lines with the same name but different amounts are left alone (they may be two real bills).
 */
export const dedupeExpenses = (input: AppState): DedupeResult => {
  let s: AppState = { ...input, expenses: migrateExpenseCategories(input.expenses).list };
  const removed: string[] = [], kept: string[] = [];
  const out: ExpenseItem[] = [];

  for (const e of s.expenses || []) {
    if (e.managed) { out.push(e); continue; }
    const t = managedTarget(e.name);
    if (t) {
      const lineM = perMonth(e.amount, e.frequency);
      const cur = t.kind === 'car'
        ? (s.carSetup ?? DEFAULT_CAR_SETUP)[t.key]
        : (s.insurances ?? DEFAULT_INSURANCES).find(i => i.key === t.key);
      const curM = cur ? perMonth(cur.amount, cur.frequency) : 0;
      if (lineM > 0 && curM === 0) {
        const v = { amount: e.amount, frequency: e.frequency };
        s = t.kind === 'car'
          ? { ...s, carSetup: { ...(s.carSetup ?? DEFAULT_CAR_SETUP), [t.key]: v } }
          : { ...s, insurances: (s.insurances ?? DEFAULT_INSURANCES).map(i => (i.key === t.key ? { ...i, ...v } : i)) };
      } else if (lineM > 0 && !same(lineM, curM)) {
        kept.push(`${e.name}: kept the ${t.kind === 'car' ? 'Car' : 'Insurance'} section's $${Math.round(curM)}/month, removed a duplicate line of $${Math.round(lineM)}/month`);
      }
      removed.push(e.name);
      continue;
    }
    const key = expenseKey(e.name);
    const i = out.findIndex(o => !o.managed && expenseKey(o.name) === key);
    if (i >= 0) {
      const a = perMonth(out[i].amount, out[i].frequency), b = perMonth(e.amount, e.frequency);
      if (same(a, b) || b === 0) { removed.push(e.name); continue; }
      if (a === 0) { out[i] = { ...out[i], amount: e.amount, frequency: e.frequency }; removed.push(e.name); continue; }
    }
    out.push(e);
  }
  if (!removed.length) return { state: input, removed, kept };
  return { state: syncManagedItems({ ...s, expenses: out }), removed, kept };
};
