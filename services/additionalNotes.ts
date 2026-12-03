import { AppState, Frequency } from '../types';
import { realProperties } from './sampleData';

// Readable summary for the HubSpot deal property "OODC Additional Notes"
// (oodc_additional_notes): future income/expense changes, future one-off
// amounts and investment properties. HubSpot has no individual properties for
// these, so this is where the team reads them on the deal.

export const ADDITIONAL_NOTES_PROP = 'oodc_additional_notes';

const money = (n: number | undefined | null) =>
  new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 2 }).format(Number(n) || 0);
const per: Record<Frequency, string> = { weekly: 'a week', fortnightly: 'a fortnight', monthly: 'a month', quarterly: 'a quarter', annually: 'a year' };
const TO_YEAR: Record<Frequency, number> = { weekly: 52, fortnightly: 26, monthly: 12, quarterly: 4, annually: 1 };
const auDate = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10).split('-').reverse().join('/') : s || 'no date');

/** Empty string when there is nothing to report. */
export const buildAdditionalNotes = (s: AppState): string => {
  const out: string[] = [];
  const section = (title: string, blocks: string[]) => { if (blocks.length) out.push(title, ...blocks, ''); };

  section('FUTURE INCOME / EXPENSE CHANGES', (s.futureChanges || []).filter(c => c.changeAmount).map((c, i) => {
    const up = c.changeAmount >= 0;
    const what = c.type === 'income' ? (up ? 'Income goes up' : 'Income goes down') : (up ? 'Expenses go up' : 'Expenses go down');
    return `${i + 1}. ${c.description || c.name || 'Change'}: ${what} by ${money(Math.abs(c.changeAmount))} ${per[c.frequency] ?? 'a month'}, from ${auDate(c.startDate)} ${c.isPermanent ? '(ongoing)' : `to ${auDate(c.endDate)}`}`;
  }));

  section('FUTURE ONE-OFF AMOUNTS', (s.futureLumpSums || []).filter(l => l.amount).map((l, i) =>
    `${i + 1}. ${l.description || l.name || 'One-off'}: ${l.type === 'income' ? 'money in' : 'money out'} ${money(Math.abs(l.amount))} on ${auDate(l.date)}`));

  section('INVESTMENT PROPERTIES', realProperties(s.investmentProperties).map((p, i) => {
    const yearlyExp = (p.expenses || []).reduce((t, e) => t + e.amount * (TO_YEAR[e.frequency] ?? 12), 0);
    return [
      `${i + 1}. ${p.address || p.name || 'Property'}${p.isFuture ? ` (future purchase${p.purchaseDate ? ` on ${auDate(p.purchaseDate)}` : ''})` : ''}`,
      `   Value ${money(p.propertyValue ?? p.value ?? 0)} | Loan ${money(p.loanAmount)} at ${p.interestRate}%${p.loanTerm ? `, ${p.loanTerm} yrs` : ''}${p.loanType ? `, ${p.loanType === 'IO' ? 'interest only' : 'P&I'}` : ''}${p.offsetBalance ? ` | Offset ${money(p.offsetBalance)}` : ''}`,
      `   Repayment ${money(p.repayment)} ${per[p.repaymentFrequency] ?? ''} | Rent ${money(p.rentalIncome)} ${per[p.rentalIncomeFrequency] ?? ''} | Expenses ${money(yearlyExp)} a year`,
    ].join('\n');
  }));

  if (!out.length) return '';
  const when = new Date().toLocaleString('en-AU', { timeZone: 'Australia/Sydney', dateStyle: 'medium', timeStyle: 'short' });
  return `From the OODC calculator, ${when}\n\n${out.join('\n').trim()}`.slice(0, 60000);
};
