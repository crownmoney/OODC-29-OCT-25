import { AppState, Frequency } from '../types';
import { getMonthlyAmount } from '../hooks/useMortgageCalculations';
import { getBenchmarkResult, HOUSEHOLD_LABELS } from '../data/householdBenchmarks';
import { EXPENSE_CATEGORIES } from './expenseCategories';
import { realProperties } from './sampleData';
import { crownBuffer } from './buffer';
import { QUESTIONS } from '../components/Tab_HealthCheck';
import { DnqAssessment, VERDICT_SHORT } from './dnq';
import { CalcResults, isMortgageLine } from './calcResults';

// One row for the "OODC Uploads" Google Sheet, saved on every Upload Record
// to CRM. Each cell is [column heading, value]. The sheet's Apps Script matches
// cells to columns BY HEADING, so columns can be added or reordered here
// without breaking older rows; a new heading becomes a new column at the end.
// Keep headings stable: renaming one starts a new column.

export type SheetCell = [string, string | number];

const r2 = (n: unknown) => (typeof n === 'number' && isFinite(n) ? Math.round(n * 100) / 100 : '');
const per: Record<Frequency, string> = { weekly: 'wk', fortnightly: 'fn', monthly: 'mth', quarterly: 'qtr', annually: 'yr' };
const money = (n: number) => `$${(Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-AU')}`;
const yesNo = (v: boolean | null | undefined) => (v === true ? 'Yes' : v === false ? 'No' : '');

const MAX_DEBTS = 5;
const MAX_IPS = 3;
const MAX_PEOPLE = 2;
const JSON_LIMIT = 45000; // Google Sheets cells hold 50,000 characters

export const buildSheetRow = (
  s: AppState,
  calc: any,
  r: CalcResults,
  a: DnqAssessment,
  upload: { dealId?: string; dealName?: string; written?: number; skipped?: { name: string; reason: string }[]; notesAdded?: number },
): SheetCell[] => {
  const row: SheetCell[] = [];
  const add = (h: string, v: unknown) => row.push([h, typeof v === 'number' ? r2(v) : v === undefined || v === null ? '' : String(v)]);
  const l = s.loan;
  const now = new Date();

  // --- Upload
  // A real date (Sheets date number), shown as DD/MM/YYYY, so the column sorts and filters by date.
  const [y, m, d] = now.toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' }).split('-').map(Number);
  add('Upload date', (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000);
  add('Uploaded (Sydney time)', now.toLocaleString('en-AU', { timeZone: 'Australia/Sydney', dateStyle: 'short', timeStyle: 'medium' }));
  add('Uploaded (ISO)', now.toISOString());
  add('Client email', (s.clientEmail || '').trim().toLowerCase());
  add('Client phone', s.clientPhone);
  add('HubSpot deal ID', upload.dealId);
  add('HubSpot deal name', upload.dealName);
  add('HubSpot deal link', upload.dealId ? `https://app.hubspot.com/contacts/_/record/0-3/${upload.dealId}` : '');
  add('HubSpot fields written', upload.written ?? '');
  add('HubSpot fields rejected', (upload.skipped || []).map(x => `${x.name} (${x.reason})`).join('; '));
  add('HubSpot note added', upload.notesAdded ? 'Yes' : 'No');

  // --- Verdict
  const o = s.dnqOverride;
  add('Final verdict', VERDICT_SHORT[o?.verdict ?? a.verdict]);
  add('Calculated verdict', VERDICT_SHORT[a.verdict]);
  add('Verdict changed by consultant', o ? 'Yes' : 'No');
  add('Verdict change reason', o?.reason);
  add('Verdict changed by', o?.by);
  add('Verdict reasons', (a.reasons || []).join(' | '));

  // --- People & household
  const people = (s.people || []).filter(p => p && (p.name || p.age));
  for (let i = 0; i < MAX_PEOPLE; i++) {
    add(`Person ${i + 1} name`, people[i]?.name);
    add(`Person ${i + 1} age`, people[i]?.age || '');
  }
  if (people.length > MAX_PEOPLE) add('Other people', people.slice(MAX_PEOPLE).map(p => `${p.name} (${p.age})`).join('; '));
  const b = getBenchmarkResult(s, getMonthlyAmount);
  add('Household type', HOUSEHOLD_LABELS[b.household]);
  add('Number of kids', s.numberOfKids ?? '');
  add('All parties in attendance', s.allPartiesInAttendance);
  add('Ideal retirement age', s.idealRetirementAge ?? '');

  // --- Home loan (inputs)
  add('Current lender', s.currentLender);
  add('Property', l.propertyName);
  add('Property value', l.propertyValue);
  add('Home loan amount', l.amount);
  add('Offset balance', l.offsetBalance);
  add('Net loan (loan - offset)', r.netLoan);
  add('LVR %', r.lvr ?? '');
  add('Bank interest rate %', l.interestRate);
  add('Loan type', l.loanType || 'P&I');
  add('Loan term (yrs)', l.loanTerm ?? '');
  add('Interest-only term (yrs)', l.interestOnlyTerm ?? '');
  add('Repayment', l.repayment);
  add('Repayment frequency', l.frequency);
  add('Home loan repayment / mth', r.homeLoanRepayment);
  add('Crown interest rate %', s.crownMoneyInterestRate);
  add('Crown buffer', crownBuffer(s));
  add('Payoff strategy', s.payoffStrategy);

  // --- Income
  add('Income lines', (s.incomes || []).filter(i => i.amount).map(i => `${i.name || 'Income'}: ${money(i.amount)}/${per[i.frequency] ?? i.frequency}`).join('; '));
  add('Income after tax / mth', r.income);
  add('Income after tax / yr', r.income * 12);
  add('Est. income before tax / yr', b.annualIncome);

  // --- Expenses (living only; never the home loan)
  const exp = (s.expenses || []).filter(e => !isMortgageLine(e));
  for (const cat of EXPENSE_CATEGORIES) {
    add(`${cat} / mth`, exp.filter(e => e.category === cat).reduce((t, e) => t + getMonthlyAmount(e.amount, e.frequency), 0));
  }
  add('Car costs / mth', exp.filter(e => e.managed === 'car').reduce((t, e) => t + getMonthlyAmount(e.amount, e.frequency), 0));
  add('Insurances / mth', exp.filter(e => e.managed === 'insurance').reduce((t, e) => t + getMonthlyAmount(e.amount, e.frequency), 0));
  add('Living expenses / mth (without mortgage)', r.livingExpenses);
  add('Expense lines that look like the mortgage (left out)', r.mortgageLines.join('; '));
  add('Weekly FFF spend', r.weeklyFFF);
  add('Expense lines', (s.expenses || []).filter(e => e.amount).map(e => `${e.name || 'Expense'} [${e.category}]: ${money(e.amount)}/${per[e.frequency] ?? e.frequency}`).join('; '));
  add('Insurance lines', (s.insurances || []).filter(i => i.amount !== null).map(i => `${i.name}: ${money(i.amount || 0)}/${per[i.frequency] ?? i.frequency}`).join('; '));
  const car = s.carSetup;
  add('Car setup', car ? [
    car.maintenance.amount !== null ? `maintenance ${money(car.maintenance.amount)}/${per[car.maintenance.frequency]}` : '',
    car.insurance.amount !== null ? `insurance ${money(car.insurance.amount)}/${per[car.insurance.frequency]}` : '',
    car.rego.amount !== null ? `rego ${money(car.rego.amount)}/${per[car.rego.frequency]}` : '',
    car.isFuture ? `starts ${car.futureStartDate}` : '',
    car.hasLease ? `lease, balloon ${money(car.balloonAmount || 0)} on ${car.balloonDate}` : car.hasLease === false ? 'no lease' : '',
  ].filter(Boolean).join('; ') : '');
  add('Benchmark band', b.band.label);
  add('Benchmark: household expenses / mth', b.row?.monthlyExpenses ?? '');
  add('Benchmark: weekly FFF', b.row?.averageFFF ?? '');

  // --- Other debts
  const debts = (s.otherDebts || []).filter(d => d.amount || d.name);
  add('Other debts count', debts.length);
  add('Other debts total', r.otherDebtsTotal);
  add('Other debt repayments / mth', r.otherDebtRepayments);
  for (let i = 0; i < MAX_DEBTS; i++) {
    const d = debts[i];
    add(`Debt ${i + 1} name`, d?.name);
    add(`Debt ${i + 1} balance`, d ? d.amount : '');
    add(`Debt ${i + 1} rate %`, d ? d.interestRate : '');
    add(`Debt ${i + 1} repayment / mth`, d ? getMonthlyAmount(d.repayment, d.frequency) : '');
  }
  if (debts.length > MAX_DEBTS) add('More debts', debts.slice(MAX_DEBTS).map(d => `${d.name}: ${money(d.amount)} at ${d.interestRate}%`).join('; '));

  // --- Investment properties
  const ips = realProperties(s.investmentProperties);
  add('Investment properties count', ips.length);
  add('IP net cashflow / mth (bank)', r.ipCashflowBank);
  add('IP net cashflow / mth (Crown, IO)', r.ipCashflowCrown);
  add('IP issues to check', r.propertyIssues.join(' | '));
  add('Budget issues to check', r.budgetIssues.join(' | '));
  add('IP total interest (bank)', calc?.investmentLoanCalculations?.totalBankInterest ?? '');
  add('IP total interest (Crown)', calc?.investmentLoanCalculations?.totalCrownInterest ?? '');
  add('IP years to pay off (bank)', calc?.investmentLoanCalculations?.totalBankTerm ?? '');
  add('IP years to pay off (Crown)', calc?.investmentLoanCalculations?.totalCrownTerm ?? '');
  for (let i = 0; i < MAX_IPS; i++) {
    const p = ips[i];
    add(`IP ${i + 1} name`, p ? (p.name || p.address || 'Property') + (p.isFuture ? ' (future)' : '') : '');
    add(`IP ${i + 1} value`, p ? p.propertyValue ?? p.value ?? '' : '');
    add(`IP ${i + 1} loan`, p ? p.loanAmount : '');
    add(`IP ${i + 1} rate %`, p ? p.interestRate : '');
    add(`IP ${i + 1} rent / mth`, p ? getMonthlyAmount(p.rentalIncome, p.rentalIncomeFrequency) : '');
    add(`IP ${i + 1} repayment / mth`, p ? getMonthlyAmount(p.repayment, p.repaymentFrequency) : '');
    add(`IP ${i + 1} expenses / mth`, p ? (p.expenses || []).reduce((t, e) => t + getMonthlyAmount(e.amount, e.frequency), 0) : '');
  }
  if (ips.length > MAX_IPS) add('More investment properties', ips.slice(MAX_IPS).map(p => `${p.name || p.address}: loan ${money(p.loanAmount)}`).join('; '));

  // --- Monthly cashflow
  add('Total income / mth (bank)', r.totalIncomeBank);
  add('Total expenses / mth (bank, excl. loan repayments)', r.totalExpensesBank);
  add('Surplus / mth (bank)', r.surplusBank);
  add('Total income / mth (Crown)', r.totalIncomeCrown);
  add('Total expenses / mth (Crown, excl. loan repayments)', r.totalExpensesCrown);
  add('Surplus for debt reduction / mth (Crown)', r.surplusCrown);
  add('Total repayments / mth today (home + other debts)', r.homeLoanRepayment + r.otherDebtRepayments);
  add('Crown loan payment / mth (repayment + surplus)', r.crownMonthlyPayment);
  add('New Crown loan (loan + debts + buffer)', r.newCrownLoan);

  // --- Bank vs Crown
  add('Bank: years to debt-free', r.bank.years ?? 'never');
  add('Bank: total interest', r.bank.totalInterest ?? '');
  add('Bank: total paid', r.bank.totalPaid ?? '');
  add('Bank: year 1 interest', r.bank.yearOneInterest);
  add('Bank: year 1 debt reduction', r.bank.yearOneDebtReduction);
  add('Bank: % of year 1 payments on interest', r.bank.pctOfPaymentsOnInterest ?? '');
  add('Crown: years to debt-free', r.crown.years ?? 'never');
  add('Crown: total interest', r.crown.totalInterest ?? '');
  add('Crown: total paid', r.crown.totalPaid ?? '');
  add('Crown: year 1 interest', r.crown.yearOneInterest);
  add('Crown: year 1 debt reduction', r.crown.yearOneDebtReduction);
  add('Interest saved', r.interestSaved ?? '');
  add('Years saved', r.yearsSaved ?? '');
  for (let i = 0; i < MAX_PEOPLE; i++) {
    add(`Person ${i + 1} debt-free age (bank)`, r.ages[i]?.debtFreeBank ?? '');
    add(`Person ${i + 1} debt-free age (Crown)`, r.ages[i]?.debtFreeCrown ?? '');
  }
  add('Other debts interest if kept (bank)', a.numbers.otherDebtsInterest);
  add('With planned changes: Crown years', isFinite(a.withChanges?.term) ? a.withChanges.term : 'never');
  add('With planned changes: Crown interest', isFinite(a.withChanges?.interest) ? a.withChanges.interest : '');
  add('With planned changes: years saved', isFinite(a.withChanges?.yearsSaved) ? a.withChanges.yearsSaved : '');
  add('With planned changes: interest saved', isFinite(a.withChanges?.interestSaved) ? a.withChanges.interestSaved : '');
  add('Sample loan figures still in use', r.sampleLoan ? 'Yes' : 'No');

  // --- Future changes
  add('Future changes', (s.futureChanges || []).filter(c => c.changeAmount).map(c =>
    `${c.description || c.name || 'Change'}: ${c.type} ${c.changeAmount >= 0 ? '+' : '-'}${money(Math.abs(c.changeAmount))}/${per[c.frequency] ?? 'mth'} from ${c.startDate}${c.isPermanent ? ' (ongoing)' : ` to ${c.endDate}`}`).join('; '));
  add('Future one-off amounts', (s.futureLumpSums || []).filter(x => x.amount).map(x =>
    `${x.description || x.name || 'One-off'}: ${x.type === 'income' ? 'in' : 'out'} ${money(Math.abs(x.amount))} on ${x.date}`).join('; '));

  // --- Health check
  const hc = s.healthCheck;
  for (const q of QUESTIONS) add(`Health check ${q.id}: ${q.statement}`, yesNo(hc?.answers?.[q.id]));
  add('Health check: debt-free age on current path', hc?.debtFreeAgeCurrentPath ?? '');
  add('Health check: retirement target age', hc?.retirementTargetAge ?? '');
  add('Health check: financial worry', hc?.financialWorryNote);

  // --- Wealth settings
  add('Investment % of surplus', s.investmentAmountPercentage);
  add('Investment growth rate %', s.investmentGrowthRate);
  add('Property growth rate %', s.propertyGrowthRate);
  add('Debt recycling on', s.debtRecyclingEnabled ? 'Yes' : 'No');

  // --- Notes & full scenario
  add('Consultant notes (income & expenses)', s.incomeExpensesNotes);
  add('Notepad', s.notepadContent);
  add('Full scenario (JSON)', scenarioJson(s));
  return row;
};

/** The whole calculator state, so any scenario can be rebuilt later. Big HTML blocks are dropped if needed to fit one cell. */
const scenarioJson = (s: AppState): string => {
  const { hubspotFetched, ...rest } = s;
  let json = JSON.stringify(rest);
  if (json.length > JSON_LIMIT) json = JSON.stringify({ ...rest, customSections: [], notepadContent: '(see Notepad column)' });
  if (json.length > JSON_LIMIT) json = json.slice(0, JSON_LIMIT) + '…(cut: too long for one cell)';
  return json;
};
