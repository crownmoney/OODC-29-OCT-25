import { ExpenseItem } from '../types';

// The expense sections (Buffer last, in its own section). General Expenses are the ones covered by the
// client's FLEX after settlement; everything else is not.
export const EXPENSE_CATEGORIES = ['FFF', 'Recurring Bills', 'General Expenses', 'Holidays', 'Buffer'] as const;
export type ExpenseCategory = typeof EXPENSE_CATEGORIES[number];

export const CATEGORY_INFO: Record<ExpenseCategory, { title: string; hint: string; inFlex: boolean; defaultFreq: ExpenseItem['frequency']; add: string }> = {
  'FFF': { title: 'FFF (Food, Fuel, Fun)', hint: 'Food, fuel, fun', inFlex: false, defaultFreq: 'weekly', add: 'Add FFF' },
  'Recurring Bills': { title: 'Recurring Bills', hint: 'Utilities, insurances, council rates, school fees, other debt repayments', inFlex: false, defaultFreq: 'monthly', add: 'Add Recurring Bill' },
  'General Expenses': { title: 'General Expenses', hint: 'Clothing, gifts, medical, activities, car or home maintenance, other', inFlex: true, defaultFreq: 'monthly', add: 'Add General Expense' },
  'Holidays': { title: 'Holidays', hint: 'Holidays and travel', inFlex: false, defaultFreq: 'annually', add: 'Add Holiday' },
  'Buffer': { title: 'Expenses Buffer', hint: 'Money set aside each month for unexpected expenses. Counts as a living expense, so it comes off the surplus (not the buffer added to the Crown loan)', inFlex: false, defaultFreq: 'monthly', add: 'Add Expenses Buffer' },
};

export const isCategory = (c: unknown): c is ExpenseCategory => EXPENSE_CATEGORIES.includes(c as ExpenseCategory);

const norm = (s: string | undefined) => (s || '').toLowerCase().replace(/\*+/g, '').replace(/\s+/g, ' ').trim();

// Name rules, checked in order. Anything not listed keeps its old section's
// equivalent (Hard -> Recurring Bills, Soft/Other -> General Expenses).
const RULES: [RegExp, ExpenseCategory][] = [
  [/\bbuffer\b|contingenc/, 'Buffer'],
  [/holiday|vacation|travel|getaway/, 'Holidays'],
  [/^(food|groceries|fuel|petrol|fun|dining|eating out|takeaway|entertainment)\b/, 'FFF'],
  [/maint|repair|servic|clothes|clothing|shoes|gift|present|christmas|birthday|medical|doctor|dental|dentist|pharma|chemist|physio|optical|activit|sport|netball|excursion|hobb|hair|beauty|pet (food|care|vet)|^vet|^misc|sundr|donation|tithe/, 'General Expenses'],
  [/insur|income protection|electric|power|^elec|^gas|water|phone|mobile|internet|rates|school|education|childcare|rent|debt|loan|repay|rego|registration|subs|streaming|gym|home costs|body corp|strata|utilit|council/, 'Recurring Bills'],
];
const LEGACY: Record<string, ExpenseCategory> = { 'Hard Expenses': 'Recurring Bills', 'Soft Expenses': 'General Expenses', 'Other': 'General Expenses', 'Discretionary': 'General Expenses', 'FFF': 'FFF' };

/** Section for an expense line from its name, falling back to its (old) section. */
export const categoryFor = (name: string | undefined, current?: string): ExpenseCategory => {
  const n = norm(name);
  for (const [re, cat] of RULES) if (n && re.test(n)) return cat;
  if (isCategory(current)) return current;
  return LEGACY[current ?? ''] ?? 'General Expenses';
};

/** Moves lines still using the old section names (Hard/Soft/Other) into the new sections. Lines already in a new section are left alone. */
export const migrateExpenseCategories = <T extends { name: string; category: string }>(list: T[] | undefined): { list: T[]; changed: boolean } => {
  let changed = false;
  const out = (list || []).map(e => {
    if (isCategory(e.category)) return e;
    changed = true;
    return { ...e, category: categoryFor(e.name, e.category) };
  });
  return { list: out, changed };
};
