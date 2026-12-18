import { Frequency } from '../types';

// The calculator starts with made-up sample figures (App.tsx initialAppState).
// They must never be mistaken for a client's real figures: Fetch from HubSpot
// clears them, and Upload Record never writes them to HubSpot.

export const SAMPLE_LOAN = { amount: 350000, propertyValue: 450000, interestRate: 6.5, repayment: 2500, offsetBalance: 50000 };
export const SAMPLE_AGES: [number, number] = [35, 34];
export const SAMPLE_INCOMES: Record<string, [number, Frequency]> = {
  'person 1 income': [4500, 'monthly'],
  'person 2 income': [4000, 'monthly'],
};
export const SAMPLE_INCOME_NAMES = Object.keys(SAMPLE_INCOMES);
export const SAMPLE_EXPENSES: Record<string, [number, Frequency]> = {
  food: [200, 'weekly'], fun: [125, 'weekly'], fuel: [75, 'weekly'], holidays: [3000, 'annually'], misc: [200, 'monthly'],
  gifts: [500, 'annually'], clothes: [100, 'monthly'], 'gas etc': [300, 'quarterly'], 'phone etc': [150, 'monthly'],
  rates: [500, 'quarterly'], subs: [50, 'monthly'],
};

const same = (sample: [number, Frequency] | undefined, amount: number, f: Frequency) => !!sample && sample[0] === amount && sample[1] === f;
export const isSampleExpense = (name: string, amount: number, f: Frequency) => same(SAMPLE_EXPENSES[(name || '').trim().toLowerCase()], amount, f);
export const isSampleIncome = (name: string, amount: number, f: Frequency) => same(SAMPLE_INCOMES[(name || '').trim().toLowerCase()], amount, f);

/**
 * An investment property that's still the "Add Property" starting placeholder
 * (name not changed, and either the starting $500k/$400k figures or an empty
 * loan with no rent). These are never sent to HubSpot.
 */
export const isPlaceholderProperty = (p: { address?: string; name?: string; propertyValue?: number; value?: number; loanAmount?: number; rentalIncome?: number }) => {
  const name = (p.address ?? p.name ?? '').trim().toLowerCase();
  if (name && name !== 'new property') return false;
  const value = p.propertyValue ?? p.value ?? 0;
  const untouchedDefaults = value === 500000 && p.loanAmount === 400000;
  const empty = !p.loanAmount && !p.rentalIncome;
  return untouchedDefaults || empty;
};
/** A property someone named but whose figures are still the old "Add Property" example ($500k value, $400k loan, $500/wk rent). It IS counted, so it must be checked. */
export const hasExampleFigures = (p: { propertyValue?: number; value?: number; loanAmount?: number; rentalIncome?: number; rentalIncomeFrequency?: string }) =>
  (p.propertyValue ?? p.value) === 500000 && p.loanAmount === 400000 && p.rentalIncome === 500 && (p.rentalIncomeFrequency ?? 'weekly') === 'weekly';

/** Investment properties that need the consultant's attention before uploading. */
export const propertyIssues = (list: Parameters<typeof isPlaceholderProperty>[0][] | undefined): string[] =>
  (list || []).flatMap((p, i) => {
    const name = `Investment property ${i + 1}${(p.address ?? p.name ?? '').trim() && (p.address ?? p.name ?? '').trim().toLowerCase() !== 'new property' ? ` (${(p.address ?? p.name)!.trim()})` : ''}`;
    if (isPlaceholderProperty(p)) return [`${name} hasn't been filled in, so it isn't counted. Complete it or remove it.`];
    if (hasExampleFigures(p as any)) return [`${name} still has the example figures ($500,000 value, $400,000 loan, $500/wk rent) and IS counted. Enter the real figures or remove it.`];
    return [];
  });

export const realProperties = <T extends Parameters<typeof isPlaceholderProperty>[0]>(list: T[] | undefined) => (list || []).filter(p => !isPlaceholderProperty(p));
