import { ExpenseItem, OtherDebt } from '../types';

// Lines in the budget that would make the numbers wrong if counted as typed.

/**
 * An expense line that is really the HOME LOAN repayment ("Mortgage", "Home loan").
 * The repayment already comes from the Current Loan tab, so these lines are never
 * counted as a living expense (that would count the mortgage twice).
 * Mortgage insurance / protection policies are real expenses and are kept.
 */
export const isMortgageLine = (e: Pick<ExpenseItem, 'name'> & { managed?: string }) => {
  const n = (e.name || '').toLowerCase();
  return !e.managed && /\b(mortgage|home\s*loan|house\s*loan)\b/.test(n) && !/insur|protect|broker|offset|fee/.test(n);
};

/** Expense lines that look like repayments of a debt entered under Other Debts (counted twice today, and still charged after consolidation). */
export const debtLikeLines = (expenses: ExpenseItem[] | undefined, debts: OtherDebt[] | undefined): ExpenseItem[] =>
  (debts || []).some(d => d.amount > 0 || d.repayment > 0)
    ? (expenses || []).filter(e => !e.managed && e.amount > 0 && !isMortgageLine(e) &&
        /\b(debt|credit\s*card|personal\s*loan|car\s*loan|car\s*finance|afterpay|zip\s*pay|buy\s*now|loan\s*repay)/i.test(e.name || ''))
    : [];

/** Plain-English problems in the budget, shown on screen and before Upload Record. */
export const budgetIssues = (expenses: ExpenseItem[] | undefined, debts: OtherDebt[] | undefined): string[] => {
  const out: string[] = [];
  const m = (expenses || []).filter(e => e.amount > 0 && isMortgageLine(e)).map(e => `"${e.name}"`);
  if (m.length) out.push(`Expense line ${m.join(', ')} looks like the home loan repayment. It is NOT counted as a living expense (the repayment comes from the Current Loan tab); remove it from the expenses.`);
  const d = debtLikeLines(expenses, debts).map(e => `"${e.name}"`);
  if (d.length) out.push(`Expense line ${d.join(', ')} looks like a debt repayment, and debts are also entered under Other Debts. If it's the same debt it's counted twice; remove the expense line.`);
  return out;
};
