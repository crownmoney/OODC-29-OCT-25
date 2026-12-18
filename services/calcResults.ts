import { AppState, Frequency } from '../types';
import { getMonthlyAmount } from '../hooks/useMortgageCalculations';
import { getBenchmarkResult } from '../data/householdBenchmarks';
import { SAMPLE_LOAN, realProperties } from './sampleData';
import { crownBuffer } from './buffer';

// The calculator's RESULTS (not inputs) in one plain object: the monthly
// budget, bank vs Crown loan outcomes and debt-free ages. Used for the
// "Calculated results" HubSpot deal properties (these used to be written by
// the Zapier "OODC Webhook" Zap) and the results tables in the deal note.

export interface CalcResults {
  /** Loan still has the calculator's sample figures, so results mean nothing. */
  sampleLoan: boolean;
  income: number;                 // after-tax income, a month (all income lines)
  livingExpenses: number;         // every expense line incl. car & insurance, a month (no loans, never the mortgage)
  /** Expense lines that look like the home loan (e.g. "Mortgage"), left out of livingExpenses. */
  mortgageLines: string[];
  /** Living expenses exactly as the calculator counts them (used in the cashflow tables so they add up). */
  livingExpensesCalc: number;
  homeLoanRepayment: number;      // current home loan repayment, a month
  otherDebtRepayments: number;    // other debts' repayments, a month
  otherDebtsTotal: number;        // balance of other debts (all consolidated into the Crown loan)
  ipCashflowBank: number;         // investment properties' net cashflow, a month (bank repayments)
  ipCashflowCrown: number;        // same, at interest only on the Crown rate
  placeholderIpCounted: boolean;  // a blank "New Property" is changing the cashflow
  totalIncomeBank: number;        // income + positive IP cashflow
  totalIncomeCrown: number;
  totalExpensesBank: number;      // living + negative IP cashflow (repayments shown separately)
  totalExpensesCrown: number;
  surplusBank: number;
  surplusCrown: number;           // Surplus for Debt Reduction (Strategy)
  crownMonthlyPayment: number;    // repayment + surplus: what goes into the Crown loan each month
  weeklyFFF: number;
  netLoan: number;                // loan - offset
  newCrownLoan: number;           // loan + other debts + buffer
  lvr: number | null;
  bank: LoanResult;
  crown: LoanResult;
  interestSaved: number | null;
  yearsSaved: number | null;
  ages: { name: string; age: number; debtFreeBank: number | null; debtFreeCrown: number | null }[];
}
export interface LoanResult {
  years: number | null;           // null = never paid off
  totalInterest: number | null;
  totalPaid: number | null;       // principal + interest
  yearOneInterest: number;
  yearOneDebtReduction: number;   // principal paid off in the first 12 months
  pctOfPaymentsOnInterest: number | null; // first year
}

const fin = (n: unknown): number | null => (typeof n === 'number' && isFinite(n) ? n : null);
const sum12 = (sched: any[] | undefined, key: 'interestPaid' | 'principalPaid') =>
  (sched || []).slice(0, 12).reduce((t, p) => t + (Number(p?.[key]) || 0), 0);

/** An expense line that is really the home loan repayment (e.g. "Mortgage"). */
export const isMortgageLine = (e: { name: string; managed?: string }) => !e.managed && /mortgage|home\s*loan|house\s*loan|loan\s*repay/i.test(e.name || '');

export const buildCalcResults = (s: AppState, calc: any): CalcResults => {
  const l = s.loan;
  const income = (s.incomes || []).reduce((t, i) => t + getMonthlyAmount(i.amount, i.frequency), 0);
  // The home loan repayment is never a living expense. If someone typed it in as
  // an expense line ("Mortgage", "Home loan"), it's left out of this figure.
  const mortgageItems = (s.expenses || []).filter(e => e.amount && isMortgageLine(e));
  const allLiving = fin(calc?.totalMonthlyLivingExpenses) ?? (s.expenses || []).reduce((t, e) => t + getMonthlyAmount(e.amount, e.frequency), 0);
  const livingExpenses = allLiving - mortgageItems.reduce((t, e) => t + getMonthlyAmount(e.amount, e.frequency), 0);
  const homeLoanRepayment = getMonthlyAmount(l.repayment, (l.frequency || 'monthly') as Frequency);
  const debts = s.otherDebts || [];
  const otherDebtRepayments = debts.reduce((t, d) => t + getMonthlyAmount(d.repayment, d.frequency), 0);
  const otherDebtsTotal = debts.reduce((t, d) => t + (d.amount || 0), 0);
  const ipCashflowBank = fin(calc?.bankInvestmentNetCashflow) ?? 0;
  const ipCashflowCrown = fin(calc?.crownInvestmentNetCashflow) ?? 0;
  const allIps = (s.investmentProperties || []).filter(p => !p.isFuture);
  const placeholderIpCounted = allIps.length > realProperties(allIps).length && (ipCashflowBank !== 0 || ipCashflowCrown !== 0);
  const surplusBank = fin(calc?.bankSurplus) ?? 0;
  const surplusCrown = fin(calc?.crownSurplus) ?? 0;

  const loanResult = (lc: any, annualPaid: number): LoanResult => {
    const sched = lc?.amortizationSchedule;
    const yearOneInterest = sum12(sched, 'interestPaid');
    const yearOneDebtReduction = sum12(sched, 'principalPaid');
    return {
      years: fin(lc?.termInYears),
      totalInterest: fin(lc?.totalInterest),
      totalPaid: fin(lc?.totalPaid),
      yearOneInterest,
      yearOneDebtReduction,
      pctOfPaymentsOnInterest: annualPaid > 0 && sched?.length ? (yearOneInterest / annualPaid) * 100 : null,
    };
  };
  const crownMonthlyPayment = homeLoanRepayment + surplusCrown;
  const bank = loanResult(calc?.bankLoanCalculation, homeLoanRepayment * 12);
  // Bank: same figure as "Annual debt reduction" on the Interest Breakdown tab.
  if (calc?.bankLoanCalculation?.amortizationSchedule?.length) bank.yearOneDebtReduction = Math.max(0, homeLoanRepayment * 12 - bank.yearOneInterest);
  const crown = loanResult(calc?.crownMoneyLoanCalculation, crownMonthlyPayment * 12);

  const b = getBenchmarkResult(s, getMonthlyAmount);
  const ages = (s.people || []).filter(p => p && (p.age || p.name)).map(p => ({
    name: p.name || 'Borrower',
    age: Number(p.age) || 0,
    debtFreeBank: p.age && bank.years !== null ? Math.round(Number(p.age) + bank.years) : null,
    debtFreeCrown: p.age && crown.years !== null ? Math.round(Number(p.age) + crown.years) : null,
  }));
  return {
    sampleLoan: l.amount === SAMPLE_LOAN.amount && l.propertyValue === SAMPLE_LOAN.propertyValue,
    income, livingExpenses, mortgageLines: mortgageItems.map(e => e.name), livingExpensesCalc: allLiving, homeLoanRepayment, otherDebtRepayments, otherDebtsTotal,
    ipCashflowBank, ipCashflowCrown, placeholderIpCounted,
    totalIncomeBank: income + Math.max(0, ipCashflowBank),
    totalIncomeCrown: income + Math.max(0, ipCashflowCrown),
    totalExpensesBank: allLiving + Math.abs(Math.min(0, ipCashflowBank)),
    totalExpensesCrown: allLiving + Math.abs(Math.min(0, ipCashflowCrown)),
    surplusBank, surplusCrown, crownMonthlyPayment,
    weeklyFFF: b.clientMonthlyFFF * 12 / 52,
    netLoan: Math.max(0, (l.amount || 0) - (l.offsetBalance || 0)),
    newCrownLoan: (l.amount || 0) + otherDebtsTotal + crownBuffer(s),
    lvr: l.propertyValue ? ((l.amount || 0) / l.propertyValue) * 100 : null,
    bank, crown,
    interestSaved: bank.totalInterest !== null && crown.totalInterest !== null ? bank.totalInterest - crown.totalInterest : null,
    yearsSaved: bank.years !== null && crown.years !== null ? bank.years - crown.years : null,
    ages,
  };
};
