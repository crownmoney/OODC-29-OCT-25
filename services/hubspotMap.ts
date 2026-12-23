import { isMortgageLine } from './budgetChecks';
import { AppState, Frequency } from '../types';
import { DEFAULT_CAR_SETUP, DEFAULT_INSURANCES } from './managedExpenses';
import { SAMPLE_AGES, SAMPLE_LOAN, isSampleExpense, isSampleIncome, realProperties } from './sampleData';
import { crownBuffer } from './buffer';
import { ADDITIONAL_NOTES_PROP, buildAdditionalNotes } from './additionalNotes';
import { CalcResults } from './calcResults';
import { DEAL_PROPS, FETCH_REFERENCE_PROPS, FETCH_ONLY_LABELS, WRITABLE_DEAL_PROPS } from './hubspotFetchProps';

// ONE place that says which HubSpot DEAL property each calculator field is
// fetched from AND written back to on Upload Record. Used by the (i) info
// icons, the "Check mapping" screen, the upload itself and the deal note.
// To fix a mapping, change it here.

/** amount property, its frequency dropdown, and (if there's no dropdown) the period HubSpot expects. */
export const MAP_GROUPS = ['Client & current loan', 'Income', 'Expenses', 'Car & insurance', 'Other debts to consolidate', 'Future changes', 'Investment properties', 'Calculated results', 'Every upload'] as const;
export type MapGroup = typeof MAP_GROUPS[number];

export interface PropPair { amount: string; freq?: string; unit?: Frequency; /** text property that gets the line's name */ desc?: string }
export interface MapRow {
  key: string;
  section: string;
  label: string;
  value: string;
  /** null = this field has no HubSpot property of its own. */
  props: PropPair | null;
  /** Values written to HubSpot on upload (empty if not written). */
  write: Record<string, string>;
  /** Why nothing is written, when that isn't simply "no value". */
  skip?: string;
  /** Section on the Check mapping screen (set at the end of buildMapRows). */
  group?: MapGroup;
  /** Sub-heading inside a section, e.g. "Debt 1 · Credit card". */
  item?: string;
  /** HubSpot property this will use once it exists (from the new-properties list). */
  suggested?: string;
  note?: string;
  /** two-way: Fetch reads it AND Upload writes it; upload: Upload writes it only (calculated results, notes). */
  dir?: MapDirection;
  /** Calculated by the calculator (not typed in). */
  calculated?: boolean;
  /** Fetch shows HubSpot's value for reference only (not put into the calculator). */
  refOnFetch?: boolean;
}
export type MapDirection = 'two-way' | 'upload';

export const HS_FREQ: Record<Frequency, string> = { weekly: 'Weekly', fortnightly: 'Fortnightly', monthly: 'Monthly', quarterly: 'Quarterly', annually: 'Yearly' };
const PER: Record<Frequency, string> = { weekly: 'a week', fortnightly: 'a fortnight', monthly: 'a month', quarterly: 'a quarter', annually: 'a year' };
const TO_MONTHLY: Record<Frequency, number> = { weekly: 52 / 12, fortnightly: 26 / 12, monthly: 1, quarterly: 1 / 3, annually: 1 / 12 };
const money = (n: number) => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 2 }).format(n);
const num = (n: number) => String(Math.round(n * 100) / 100);

/** Expense line name (lower case) -> HubSpot deal properties. */
export const EXPENSE_PROPS: Record<string, PropPair> = {};
const addExp = (names: string[], amount: string, freq?: string, unit?: Frequency) => names.forEach(n => (EXPENSE_PROPS[n] = { amount, freq, unit }));
addExp(['food', 'groceries'], 'food', 'food_frequency');
addExp(['fun'], 'fun', 'fun_frequency');
addExp(['fuel'], 'fuel', 'fuel_frequency');
addExp(['gas', 'gas etc'], 'gas', 'gas_frequency');
addExp(['electricity', 'power'], 'electricity', 'electricity_frequency');
addExp(['childcare'], 'childcare', 'childcare_frequency2');
addExp(['kids activities', 'kids activities (netball...)'], 'kids_activities_netball', 'kids_activities_netball_frequency');
addExp(['phone', 'phone etc', 'phone & internet', 'mobile phone'], 'phone', 'phone_frequency');
addExp(['internet', 'internet/media'], 'internet', 'internet_frequency');
addExp(['rates', 'council rates'], 'rates', 'rates_frequency');
addExp(['water'], 'water', 'water_frequency');
addExp(['boat/jetski/other rego'], 'boatjetskiother_rego', 'boatjetskiother_rego_frequency');
addExp(['other maintenance'], 'other_maintenance', 'other_maintenance_frequency');
addExp(['kids excursions'], 'kids_excursions', 'kids_excursions_frequency');
addExp(['rent'], 'rent', 'rent_frequency');
addExp(['debt repay'], 'debt_repay', 'debt_repay_frequency');
addExp(['holidays', 'holiday', 'holidays/travel', 'travel', 'holidays & travel'], 'holidays', 'holidays_frequency');
addExp(['misc', 'misc.', 'miscellaneous', 'sundries'], 'misc', 'misc_frequency');
addExp(['gifts', 'gift', 'presents', 'birthdays & christmas', 'birthdays/christmas'], 'gifts', 'gifts_frequency');
addExp(['clothes', 'clothing', 'clothes/shoes', 'clothes & shoes'], 'clothes', 'clothes_frequency');
addExp(['gym'], 'gym', 'gym_frequency');
addExp(['subs', 'subscriptions'], 'subscriptions', 'subscriptions_frequency');
addExp(['pool maintenance', 'pool maint', 'pool'], 'pool_maint', 'pool_maintenance_frequency');
addExp(['school/education', 'school', 'education', 'private school/education'], 'private_schooleducation', 'private_schooleducation_frequency');
addExp(['medical'], 'medical2', 'medical2_frequency');
addExp(['home costs'], 'home_costs', 'home_costs_frequency');
// Names consultants commonly type (or paste) for the same things.
addExp(['elec', 'electric', 'electricity bill'], 'electricity', 'electricity_frequency');
addExp(['mobile', 'mobiles', 'mobile phones'], 'phone', 'phone_frequency');
addExp(['water rates'], 'water', 'water_frequency');
addExp(['house maintenance', 'home maintenance', 'home and garden maintenance', 'house & garden maintenance'], 'other_maintenance', 'other_maintenance_frequency');
addExp(['kids excursion', 'school excursions', 'excursions'], 'kids_excursions', 'kids_excursions_frequency');
addExp(['kids sports/activities', 'kids sports', 'kids activities/sports', 'kids sport', 'sports'], 'kids_activities_netball', 'kids_activities_netball_frequency');
addExp(['school fees', 'private school', 'school'], 'private_schooleducation', 'private_schooleducation_frequency');
addExp(['gym membership'], 'gym', 'gym_frequency');
addExp(['subscription', 'streaming'], 'subscriptions', 'subscriptions_frequency');
addExp(['medical/dental', 'doctor', 'doctors'], 'medical2', 'medical2_frequency');
// Car and insurance typed as ordinary expense lines (instead of their own sections).
addExp(['car ins', 'car insurance', 'car insur'], 'car_insurance', 'car_insurance_frequency');
addExp(['car rego', 'rego', 'car registration'], 'car_rego', 'car_rego_frequency');
addExp(['car maintenance', 'car service', 'car servicing'], 'car_maintenance', 'car_maintenance_frequency');
addExp(['home ins', 'home insurance', 'house ins', 'house insur', 'house insurance'], 'house_insurance', 'house_insurance_frequency');
addExp(['health insurance', 'health ins', 'private health'], 'health_insurance', 'health_insurance_frequency2');
addExp(['life insurance', 'life ins'], 'life_insurance', 'life_insurance_frequency');
addExp(['pet insurance', 'pet ins'], 'pet_insurance', 'pet_insurance_frequency');
addExp(['income protection'], 'income_protection', 'income_protection_frequency');
// Other Insurance Frequency is a read-only sync field in HubSpot, so Other Insurance is sent as a monthly amount.
addExp(['other insurance', 'other ins'], 'other_insurance', undefined, 'monthly');

/** Additional Expense 1-5: lines with no property of their own fill these in order; the line's name goes into the Description. */
export const ADDITIONAL_EXPENSES: PropPair[] = [1, 2, 3, 4, 5].map(i => ({ amount: `additional_expense${i}`, freq: `additional_expense${i}_frequency`, desc: `additional_expense${i}_description` }));

/** Lower case, no stray "*" or double spaces, so "Kids sports/activities****" still matches. */
const norm = (name: string | undefined) => (name || '').toLowerCase().replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
/** HubSpot properties for an expense line name (null = no property). */
export const expenseProps = (name: string | undefined): PropPair | null => EXPENSE_PROPS[norm(name)] ?? null;

/**
 * HubSpot properties for each expense line (by id). Named lines use their own
 * property; any other line with an amount takes the next free Additional
 * Expense 1-5 (a line fetched from one goes back to the same one).
 */
export const expenseSlots = (s: AppState): Map<number, PropPair> => {
  const out = new Map<number, PropPair>();
  const used = new Set<string>();
  // A "Mortgage" line is the home loan repayment (sent as Monthly Loan Repayments), never an expense.
  const lines = (s.expenses || []).filter(e => !e.managed && !isMortgageLine(e));
  const custom: typeof lines = [];
  for (const e of lines) {
    // Buffer section lines all go to OODC Buffer (monthly), added together as a monthly figure.
    if (e.category === 'Buffer') { if (e.amount || e.fromHubSpot) out.set(e.id, BUFFER_PROP); continue; }
    const p = expenseProps(e.name);
    if (p) { out.set(e.id, p); continue; }
    if (!e.fromHubSpot && (!e.amount || isSampleExpense(e.name, e.amount, e.frequency))) continue;
    custom.push(e);
  }
  const take = (e: typeof lines[number], p: PropPair | undefined) => { if (p && !used.has(p.amount) && !out.has(e.id)) { out.set(e.id, p); used.add(p.amount); } };
  for (const e of custom) take(e, ADDITIONAL_EXPENSES.find(p => p.amount === e.hubspotSlot));
  for (const e of custom) { const m = norm(e.name).match(/^additional expense ?([1-5])$/); if (m) take(e, ADDITIONAL_EXPENSES[Number(m[1]) - 1]); }
  for (const e of custom) take(e, ADDITIONAL_EXPENSES.find(p => !used.has(p.amount)));
  return out;
};
/** Generic names that aren't worth writing into a Description field. */
const genericName = (name: string) => /^(additional (expense|income) ?\d|expense|income|other)?$/.test(norm(name));
/** Income line name (lower case) -> HubSpot deal properties. */
export const INCOME_PROPS: Record<string, PropPair> = {
  'primary borrower income': { amount: 'net_income__1', freq: 'net_income_1_frequency' },
  'person 1 income': { amount: 'net_income__1', freq: 'net_income_1_frequency' },
  'partner income': { amount: 'net_income__2', freq: 'net_income_2_frequency' },
  'person 2 income': { amount: 'net_income__2', freq: 'net_income_2_frequency' },
  'primary borrower other income': { amount: 'net_income_1_other', freq: 'net_income_1_other_frequency' },
  'partner other income': { amount: 'net_income_2_other', freq: 'net_income_2_other_frequency' },
};
/** Additional Income 1-2: extra income lines once each person's Net Income is used. Name goes into the Description. */
export const ADDITIONAL_INCOMES: PropPair[] = [1, 2].map(i => ({ amount: `additional_income_${i}`, freq: `additional_income_${i}_frequency`, desc: `additional_income_${i}_description` }));
INCOME_PROPS['additional income 1'] = ADDITIONAL_INCOMES[0];
INCOME_PROPS['additional income 2'] = ADDITIONAL_INCOMES[1];

const NET = [INCOME_PROPS['primary borrower income'], INCOME_PROPS['partner income']];
const OTHER = [INCOME_PROPS['primary borrower other income'], INCOME_PROPS['partner other income']];

/**
 * Which HubSpot income property each income line goes to. A line fetched from
 * a HubSpot field goes back to it; then standard names ("Primary Borrower
 * Income" etc.); then other lines by person name (e.g. "Sandra", "Rajeev -
 * Net Income") or by order: first line -> Net Income #1, second -> Net Income
 * #2 (only if there is a second person). Lines with "other" or "bonus" in the
 * name go to that person's "Other" income. Anything left uses Additional
 * Income 1-2, then a free "Other" field.
 */
export const incomeSlots = (s: AppState): Map<number, { props: PropPair; how: string }> => {
  const out = new Map<number, { props: PropPair; how: string }>();
  const used = new Set<string>();
  const incomes = (s.incomes || []).filter(i => !(!i.fromHubSpot && isSampleIncome(i.name, i.amount, i.frequency)));
  const all = [...NET, ...OTHER, ...ADDITIONAL_INCOMES];
  for (const i of incomes) {
    const p = all.find(x => x.amount === i.hubspotSlot);
    if (p && !used.has(p.amount)) { out.set(i.id, { props: p, how: 'fetched from this field' }); used.add(p.amount); }
  }
  for (const i of incomes) {
    const p = INCOME_PROPS[norm(i.name)];
    if (!out.has(i.id) && p && !used.has(p.amount)) { out.set(i.id, { props: p, how: 'standard name' }); used.add(p.amount); }
  }
  const firstName = (n?: string) => norm(n).split(/[\s,&-]+/)[0] ?? '';
  const names = (s.people || []).map(p => firstName(p.name)).map(n => (n.length >= 2 && !/^person$/.test(n) ? n : ''));
  const nPeople = Math.max(1, Math.min(2, (s.people || []).length));
  for (const i of incomes) {
    if (out.has(i.id)) continue;
    const nm = norm(i.name);
    const isOther = /\bother\b|bonus/.test(nm);
    const who = names.findIndex(n => n && nm.includes(n));
    const free = (pool: PropPair[], limit = pool.length) => {
      if (who >= 0 && who < limit && pool[who] && !used.has(pool[who].amount)) return pool[who];
      return who >= 0 && pool !== ADDITIONAL_INCOMES ? undefined : pool.slice(0, limit).find(p => !used.has(p.amount));
    };
    // Order of fields to try for this line.
    const tries = isOther ? [free(OTHER, nPeople), free(ADDITIONAL_INCOMES)] : [free(NET, nPeople), free(ADDITIONAL_INCOMES), free(OTHER, nPeople)];
    const pick = tries.find(Boolean);
    if (!pick) continue; // more income lines than HubSpot fields
    const how = who >= 0 && (pick === NET[who] || pick === OTHER[who]) ? `matched to ${s.people?.[who]?.name || `person ${who + 1}`}` : ADDITIONAL_INCOMES.includes(pick) ? 'extra income line' : 'matched by order';
    out.set(i.id, { props: pick, how });
    used.add(pick.amount);
  }
  return out;
};

export const INSURANCE_PROPS: Record<string, PropPair> = {
  health: { amount: 'health_insurance', freq: 'health_insurance_frequency2' },
  house: { amount: 'house_insurance', freq: 'house_insurance_frequency' },
  life: { amount: 'life_insurance', freq: 'life_insurance_frequency' },
  income: { amount: 'income_protection', freq: 'income_protection_frequency' },
  pet: { amount: 'pet_insurance', freq: 'pet_insurance_frequency' },
  other: { amount: 'other_insurance', unit: 'monthly' },
};
export const CAR_PROPS: Record<'maintenance' | 'insurance' | 'rego', PropPair> = {
  maintenance: { amount: 'car_maintenance', freq: 'car_maintenance_frequency' },
  insurance: { amount: 'car_insurance', freq: 'car_insurance_frequency' },
  rego: { amount: 'car_rego', freq: 'car_rego_frequency' },
};
/** Single-value fields: key -> property. */
export const SCALAR_PROPS: Record<string, PropPair> = {
  p1age: { amount: 'loan_holder__1_age' },
  p2age: { amount: 'loan_holder__2_age' },
  kids: { amount: 'kids' },
  parties: { amount: 'all_parties_in_attendance' },
  lender: { amount: 'current_lender__sales_' },
  loanAmount: { amount: 'current_loan_balance' },
  rate: { amount: 'current_interest_rate' },
  repayment: { amount: 'monthly_loan_repayments2', freq: 'repayment_frequency' },
  offset: { amount: 'offset_account_balance' },
  propertyValue: { amount: 'security_1_value' },
  term: { amount: 'years_left_on_current_loan' },
  crownRate: { amount: 'interest_rate_quoted' },
  buffer: { amount: 'loan_buffer_requested' },
};
export const SCENARIO_INFO_PROP = 'oodc_latest_scenario_info';

const NOT_MAPPED = 'No HubSpot property of its own. On upload it goes into "OODC Latest Scenario Info" and the upload note on the deal.';

/** Every calculator field with its HubSpot mapping and the values Upload Record writes. */
/** HubSpot number field for the monthly surplus (Surplus for Debt Reduction, Strategy). */
export const SURPLUS_PROP = 'oodc_surplus_new';
/** HubSpot number field (label "OODC Expenses Buffer (monthly)") for the Expenses Buffer section of Income & Expenses (monthly total, not in Flex). */
export const BUFFER_PROP: PropPair = { amount: 'oodc_buffer_monthly', unit: 'monthly' };
export interface MapExtras { surplus?: number; /** Calculator results (see services/calcResults.ts); without them no result fields are written. */ results?: CalcResults }

export const buildMapRows = (s: AppState, extras: MapExtras = {}): MapRow[] => {
  const rows: MapRow[] = [];
  const pairWrite = (p: PropPair, amount: number, f: Frequency, name = ''): Record<string, string> => ({
    ...(p.freq ? { [p.amount]: num(amount), [p.freq]: HS_FREQ[f] } : { [p.amount]: num(amount * TO_MONTHLY[f] / TO_MONTHLY[p.unit ?? 'monthly']) }),
    ...(p.desc && !genericName(name) ? { [p.desc]: name.trim().slice(0, 250) } : {}),
  });

  // Client & loan. Untouched sample figures are never uploaded, unless that
  // same figure was fetched from HubSpot.
  const fetchedVal = (key: string) => s.hubspotFetched?.values?.[key];
  const isFetched = (key: string, v: unknown) => fetchedVal(key) !== undefined && String(fetchedVal(key)) === String(v);
  const SAMPLE_NOTE = "Still the calculator's sample figure, so it isn't uploaded. Enter the client's real figure.";
  const people = s.people || [];
  const scalar = (key: string, section: string, label: string, value: unknown, write: string | null, sample = false) => {
    const p = SCALAR_PROPS[key];
    const skip = sample && !isFetched(key, write);
    rows.push({ key, section, label, value: value === undefined || value === null || value === '' ? '—' : String(value), props: p,
      write: write === null || skip ? {} : { [p.amount]: write }, note: skip ? SAMPLE_NOTE : undefined,
      skip: skip ? 'not sent (sample figure)' : write === null ? 'not sent (no value)' : undefined });
  };
  const agesSample = people[0]?.age === SAMPLE_AGES[0] && (people.length < 2 || people[1]?.age === SAMPLE_AGES[1]);
  if (people[0]) scalar('p1age', 'Borrowers', `${people[0].name || 'Person 1'} age`, people[0].age, people[0].age ? String(people[0].age) : null, agesSample);
  if (people[1]) scalar('p2age', 'Borrowers', `${people[1].name || 'Person 2'} age`, people[1].age, people[1].age ? String(people[1].age) : null, agesSample);
  // Kids under 18 (compulsory before upload): written to both "# Kids" and "# Kids under 18" (dropdowns 0-10).
  // An unanswered 0 is only sent when HubSpot had a number, so the default 0 doesn't wipe a real one.
  const kidsN = Math.min(10, Math.max(0, Math.round(s.numberOfKids ?? 0)));
  scalar('kids', 'Household', 'Number of kids under 18', kidsN, kidsN > 0 || s.kidsConfirmed || fetchedVal('kids') !== undefined ? String(kidsN) : null);
  { const k = rows[rows.length - 1]; if (Object.keys(k.write).length) { k.write.kids_under_18 = k.write.kids; k.props = { ...k.props!, desc: 'kids_under_18' }; } }
  // HubSpot's value for "Yes- Single" is just "Yes" (its label is "Yes- Single").
  if (s.allPartiesInAttendance) scalar('parties', 'Household', 'All parties in attendance', s.allPartiesInAttendance, s.allPartiesInAttendance === 'Yes- Single' ? 'Yes' : s.allPartiesInAttendance);
  scalar('lender', 'Current loan', 'Current lender', s.currentLender, s.currentLender || null);
  const l = s.loan;
  const loanSample = l.amount === SAMPLE_LOAN.amount && l.propertyValue === SAMPLE_LOAN.propertyValue;
  scalar('propertyValue', 'Current loan', 'Property value', l.propertyValue ? money(l.propertyValue) : '', l.propertyValue ? num(l.propertyValue) : null, l.propertyValue === SAMPLE_LOAN.propertyValue);
  scalar('loanAmount', 'Current loan', 'Loan amount', l.amount ? money(l.amount) : '', l.amount ? num(l.amount) : null, l.amount === SAMPLE_LOAN.amount);
  // Offset: $0 is only sent when HubSpot had an offset (so a real one isn't wiped by an empty field).
  const off = l.offsetBalance || 0;
  scalar('offset', 'Current loan', 'Offset balance', money(off), off > 0 || fetchedVal('offset') !== undefined ? num(off) : null, off === SAMPLE_LOAN.offsetBalance);
  if (!off && fetchedVal('offset') === undefined) { rows[rows.length - 1].note = "Offset is $0, so HubSpot's offset is left as it is."; rows[rows.length - 1].skip = 'not sent ($0: HubSpot value kept)'; }
  if (!(s.numberOfKids ?? 0) && !s.kidsConfirmed && fetchedVal('kids') === undefined) { const k = rows.find(r => r.key === 'kids')!; k.skip = "not sent (0: HubSpot value kept)"; k.note = "0 kids is only sent if HubSpot had a number, so a real one isn't wiped."; }
  scalar('rate', 'Current loan', 'Interest rate', `${l.interestRate}%`, String(l.interestRate), loanSample && l.interestRate === SAMPLE_LOAN.interestRate);
  // Crown Money rate (OODC tab) = the rate quoted in the strategy session. 6.5% is the calculator's starting figure.
  scalar('crownRate', 'Current loan', 'Crown Money interest rate', `${s.crownMoneyInterestRate}%`, s.crownMoneyInterestRate ? String(s.crownMoneyInterestRate) : null, s.crownMoneyInterestRate === SAMPLE_LOAN.interestRate);
  if (l.repayment) {
    const p = SCALAR_PROPS.repayment;
    const f = (l.frequency || 'monthly') as Frequency;
    const skip = l.repayment === SAMPLE_LOAN.repayment && f === 'monthly' && !isFetched('repayment', l.repayment);
    rows.push({ key: 'repayment', section: 'Current loan', label: 'Repayments', value: `${money(l.repayment)} ${PER[f]}`, props: p,
      write: skip ? {} : { [p.amount]: num(l.repayment * TO_MONTHLY[f]), [p.freq!]: HS_FREQ[f] }, skip: skip ? 'not sent (sample figure)' : undefined,
      note: skip ? SAMPLE_NOTE : 'HubSpot "Monthly Loan Repayments" gets the monthly equivalent; "Repayment Frequency" gets how often they actually pay.' });
  }
  // Buffer added to the Crown loan. $0 is only sent if HubSpot had a buffer, so the default can't wipe one.
  const buf = crownBuffer(s);
  scalar('buffer', 'Current loan', 'Buffer (added to Crown loan)', money(buf), buf > 0 || fetchedVal('buffer') !== undefined ? num(buf) : null);
  if (!buf && fetchedVal('buffer') === undefined) { const r = rows[rows.length - 1]; r.skip = 'not sent ($0: HubSpot value kept)'; }
  if (l.loanTerm) scalar('term', 'Current loan', 'Years left on loan', l.loanTerm, String(l.loanTerm));

  // Income
  const slots = incomeSlots(s);
  for (const i of s.incomes || []) {
    const slot = slots.get(i.id);
    const sample = !i.fromHubSpot && isSampleIncome(i.name, i.amount, i.frequency);
    const p = slot?.props ?? (sample ? INCOME_PROPS[norm(i.name)] ?? null : null);
    rows.push({ key: `income:${i.id}`, section: 'Income', label: i.name || 'Income', value: `${money(i.amount)} ${PER[i.frequency]}`, props: p,
      write: slot && !sample && (i.amount || i.fromHubSpot) ? pairWrite(slot.props, i.amount, i.frequency, i.name) : {},
      skip: sample ? 'not sent (sample figure)' : slot && !i.amount && !i.fromHubSpot ? 'not sent (blank: HubSpot value kept)' : undefined,
      note: sample ? SAMPLE_NOTE : slot ? (slot.how === 'standard name' || slot.how.startsWith('fetched') ? (slot.props.desc ? 'The line name goes into the Description field.' : undefined) : `Name not standard, so ${slot.how}.${slot.props.desc ? ' The line name goes into the Description field.' : ''}`) : 'No HubSpot income field left (Net Income + Other Income for each person, and Additional Income 1–2 are all used). Goes into OODC Latest Scenario Info.' });
  }

  // Expenses (generic lines; car & insurance come from their own sections)
  const byProp = new Map<string, { amount: number; f: Frequency; count: number; name: string }>();
  const eSlots = expenseSlots(s);
  for (const e of (s.expenses || []).filter(e => !e.managed)) {
    const p = eSlots.get(e.id) ?? null;
    const sample = !e.fromHubSpot && isSampleExpense(e.name, e.amount, e.frequency);
    // An empty line (amount left blank) isn't sent, so it can't wipe a real HubSpot figure.
    const blank = !e.amount && !e.fromHubSpot;
    if (isMortgageLine(e)) {
      // If it came from an Additional Expense field that nothing else now uses, clear that field so HubSpot doesn't count the mortgage as an expense.
      const slot = ADDITIONAL_EXPENSES.find(x => x.amount === e.hubspotSlot);
      const clear = slot && ![...eSlots.values()].some(x => x.amount === slot.amount) ? { [slot.amount]: '', ...(slot.desc ? { [slot.desc]: '' } : {}) } : {};
      rows.push({ key: `expense:${e.id}`, section: `Expenses · ${e.category}`, label: e.name || 'Expense', value: `${money(e.amount)} ${PER[e.frequency]}`, props: slot && Object.keys(clear).length ? slot : null, write: clear,
        skip: Object.keys(clear).length ? undefined : 'not sent (home loan repayment)', note: Object.keys(clear).length ? `Looks like the home loan repayment (already sent as Monthly Loan Repayments), so it is not counted as a living expense and ${slot!.amount.replace('additional_expense', 'Additional Expense ')} is cleared in HubSpot.` : 'Looks like the home loan repayment, which is already sent as Monthly Loan Repayments. Not counted as a living expense and not written to any expense field.' });
      continue;
    }
    rows.push({ key: `expense:${e.id}`, section: `Expenses · ${e.category}`, label: e.name || 'Expense', value: blank ? 'blank' : `${money(e.amount)} ${PER[e.frequency]}`, props: p, write: {},
      skip: sample ? 'not sent (sample figure)' : blank && p ? 'not sent (blank: HubSpot value kept)' : undefined,
      note: sample ? SAMPLE_NOTE : p ? (p.desc && !expenseProps(e.name) ? `No property of its own, so it uses ${p.amount.replace('additional_expense', 'Additional Expense ')}; the line name goes into its Description.` : undefined) : 'All 5 Additional Expense fields are used, so this goes into "OODC Latest Scenario Info" and the note on the deal.' });
    if (p && !sample && !blank) {
      const prev = byProp.get(p.amount);
      // Two lines on one property (e.g. "Gas" and "Gas etc") are added together as a monthly figure.
      if (!prev) byProp.set(p.amount, { amount: e.amount, f: e.frequency, count: 1, name: e.name });
      else byProp.set(p.amount, { amount: prev.amount * TO_MONTHLY[prev.f] + e.amount * TO_MONTHLY[e.frequency], f: 'monthly', count: prev.count + 1, name: prev.name });
    }
  }
  for (const r of rows.filter(r => r.key.startsWith('expense:') && r.props)) {
    const agg = byProp.get(r.props!.amount);
    if (!agg || r.note === SAMPLE_NOTE || r.skip) continue; // sample and blank lines aren't uploaded
    if (agg.count > 1) r.note = `${agg.count} lines share this HubSpot property, so their monthly total is uploaded.`;
    r.write = pairWrite(r.props!, agg.amount, agg.f, agg.name);
  }

  // Car & insurance
  const car = s.carSetup ?? DEFAULT_CAR_SETUP;
  (['maintenance', 'insurance', 'rego'] as const).forEach(k => {
    const c = car[k], p = CAR_PROPS[k];
    rows.push({ key: `car:${k}`, section: k === 'insurance' ? 'Insurance' : 'Car', label: `Car ${k}`, value: c.amount === null ? 'not entered' : `${money(c.amount)} ${PER[c.frequency]}`, props: p,
      write: c.amount === null ? {} : pairWrite(p, c.amount, c.frequency), skip: c.amount === null ? 'not sent (not entered)' : undefined });
  });
  for (const i of s.insurances ?? DEFAULT_INSURANCES) {
    const p = INSURANCE_PROPS[i.key] ?? null;
    if (!p && i.amount === null) continue;
    rows.push({ key: `ins:${i.key}`, section: 'Insurance', label: i.name, value: i.amount === null ? 'not entered' : `${money(i.amount)} ${PER[i.frequency]}`, props: p,
      write: p && i.amount !== null ? pairWrite(p, i.amount, i.frequency) : {}, skip: p && i.amount === null ? 'not sent (not entered)' : undefined, note: p ? undefined : NOT_MAPPED });
  }

  // --- Debts, future changes and investment properties ---------------------
  // Debts: no HubSpot properties yet, listed with the property each will use
  // once created. Future changes, one-off amounts and investment properties
  // have no individual properties by design: they are written as a readable
  // summary into "OODC Additional Notes" (plus Scenario Info and the note).
  const SCEN = 'goes into OODC Latest Scenario Info + note';
  const PENDING = 'No HubSpot property yet. Until it exists this goes into OODC Latest Scenario Info and the deal note.';
  const date = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10).split('-').reverse().join('/') : d || '—');
  const detail = (group: MapGroup, item: string, key: string, label: string, value: string, suggested: string | null) => {
    if (group !== 'Other debts to consolidate') {
      rows.push({ key, section: group, group, item, label, value, props: { amount: ADDITIONAL_NOTES_PROP }, write: {}, skip: 'written into OODC Additional Notes (summary)' });
      return;
    }
    rows.push({ key, section: group, group, item, label, value, props: null, write: {}, skip: suggested ? SCEN : 'goes into OODC Latest Scenario Info + note (no slot left)',
      suggested: suggested ?? undefined, note: suggested ? PENDING : 'More items than suggested HubSpot slots; this one stays in OODC Latest Scenario Info.' });
  };
  const none = (group: MapGroup, text: string) => rows.push({ key: `none:${group}`, section: group, group, label: 'None entered', value: '—', props: null, write: {}, skip: '—', note: text });

  const debts = (s.otherDebts || []).filter(d => d.amount || d.name);
  debts.forEach((d, i) => {
    const n = i + 1, slot = n <= 3, g: MapGroup = 'Other debts to consolidate', item = `Debt ${n} · ${d.name || 'Unnamed'}`, k = `debt:${d.id}:`;
    detail(g, item, k + 'name', 'Name', d.name || '—', slot ? `Other Debt ${n} Name` : null);
    detail(g, item, k + 'amount', 'Amount owing', money(d.amount), slot ? `Other Debt ${n} Amount Owing` : null);
    detail(g, item, k + 'rate', 'Interest rate', `${d.interestRate}%`, slot ? `Other Debt ${n} Interest Rate` : null);
    detail(g, item, k + 'rep', 'Repayment', `${money(d.repayment)} ${PER[d.frequency] ?? ''}`, slot ? `Other Debt ${n} Repayment + Repayment Frequency` : null);
    detail(g, item, k + 'term', 'Years left', d.remainingTerm ? String(d.remainingTerm) : '—', slot ? `Other Debt ${n} Years Left` : null);
  });
  if (!debts.length) none('Other debts to consolidate', 'Each debt will map to Other Debt 1–3: Name, Amount Owing, Interest Rate, Repayment + Frequency, Years Left.');

  const changes = (s.futureChanges || []).filter(c => c.changeAmount);
  changes.forEach((c, i) => {
    const n = i + 1, slot = n <= 3, g: MapGroup = 'Future changes', item = `Change ${n} · ${c.description || c.name || 'Unnamed'}`, k = `chg:${c.id}:`;
    detail(g, item, k + 'desc', 'Description', c.description || c.name || '—', slot ? `Future Change ${n} Description` : null);
    detail(g, item, k + 'type', 'Type', c.type === 'income' ? 'Income' : 'Expense', slot ? `Future Change ${n} Type` : null);
    detail(g, item, k + 'amt', 'Amount', `${c.changeAmount >= 0 ? '+' : '−'}${money(Math.abs(c.changeAmount))} ${PER[c.frequency] ?? 'a month'}`, slot ? `Future Change ${n} Amount + Frequency` : null);
    detail(g, item, k + 'start', 'Start date', date(c.startDate), slot ? `Future Change ${n} Start Date` : null);
    detail(g, item, k + 'end', 'End date', c.isPermanent ? 'Ongoing' : date(c.endDate), slot ? `Future Change ${n} End Date` : null);
  });
  const lumps = (s.futureLumpSums || []).filter(x => x.amount);
  lumps.forEach((x, i) => {
    const n = i + 1, slot = n <= 2, g: MapGroup = 'Future changes', item = `One-off ${n} · ${x.description || x.name || 'Unnamed'}`, k = `lump:${x.id}:`;
    detail(g, item, k + 'desc', 'Description', x.description || x.name || '—', slot ? `Future Lump Sum ${n} Description` : null);
    detail(g, item, k + 'type', 'In / out', x.type === 'income' ? 'In' : 'Out', slot ? `Future Lump Sum ${n} Type` : null);
    detail(g, item, k + 'amt', 'Amount', money(Math.abs(x.amount)), slot ? `Future Lump Sum ${n} Amount` : null);
    detail(g, item, k + 'date', 'Date', date(x.date), slot ? `Future Lump Sum ${n} Date` : null);
  });
  if (!changes.length && !lumps.length) none('Future changes', 'Income/expense changes and one-off amounts are written as a summary into OODC Additional Notes (oodc_additional_notes).');

  const allProps = s.investmentProperties || [];
  const realIps = realProperties(allProps);
  realIps.forEach((p, i) => {
    const n = i + 1, slot = n <= 2, g: MapGroup = 'Investment properties', item = `Property ${n} · ${p.address || p.name || 'Unnamed'}`, k = `ip:${p.id}:`;
    const sug = (f: string) => (slot ? `Investment Property ${n} ${f}` : null);
    const yearly = (p.expenses || []).reduce((t, e) => t + e.amount * TO_MONTHLY[e.frequency] * 12, 0);
    detail(g, item, k + 'addr', 'Address', p.address || p.name || '—', sug('Address'));
    detail(g, item, k + 'future', 'Future purchase', p.isFuture ? `Yes, ${date(p.purchaseDate)}` : 'No', sug('Future Purchase + Purchase Date'));
    detail(g, item, k + 'value', 'Property value', money(p.propertyValue ?? p.value ?? 0), sug('Value'));
    detail(g, item, k + 'loan', 'Loan amount', money(p.loanAmount), sug('Loan Amount'));
    detail(g, item, k + 'offset', 'Offset balance', money(p.offsetBalance ?? 0), sug('Offset Balance'));
    detail(g, item, k + 'rate', 'Interest rate (bank)', `${p.interestRate}%`, sug('Interest Rate'));
    detail(g, item, k + 'term', 'Loan term', p.loanTerm ? `${p.loanTerm} years` : '—', sug('Loan Term (Years)'));
    detail(g, item, k + 'startd', 'Loan start date', date(p.loanStartDate), sug('Loan Start Date'));
    detail(g, item, k + 'rep', 'Repayment', `${money(p.repayment)} ${PER[p.repaymentFrequency] ?? ''}`, sug('Repayment + Repayment Frequency'));
    detail(g, item, k + 'type', 'Repayment type', p.loanType === 'IO' ? 'Interest only' : p.loanType === 'P&I' ? 'P&I' : '—', sug('Repayment Type'));
    detail(g, item, k + 'rent', 'Rent', `${money(p.rentalIncome)} ${PER[p.rentalIncomeFrequency] ?? ''}`, sug('Rent + Rent Frequency'));
    detail(g, item, k + 'exp', 'Property expenses', `${money(yearly)} a year`, sug('Expenses (yearly total)'));
  });
  const placeholders = allProps.length - realIps.length;
  if (placeholders) rows.push({ key: 'ip:placeholder', section: 'Investment properties', group: 'Investment properties', label: 'Blank "New Property"', value: `${placeholders} placeholder${placeholders > 1 ? 's' : ''}`, props: null, write: {}, skip: 'not sent (placeholder)', note: 'Nothing has been entered for it yet, so it is not counted in any figure and not uploaded.' });
  if (!realIps.length) none('Investment properties', 'Each property (address, value, loan, rate, repayment, rent, expenses) is written as a summary into OODC Additional Notes (oodc_additional_notes).');

  // Calculated results (bank vs Crown). These used to be written by the Zapier "OODC Webhook" Zap.
  const R = extras.results;
  if (R) {
    const g: MapGroup = 'Calculated results';
    const whole = (n: number) => String(Math.round(n));
    const cents = (n: number) => num(n);
    const dollars = (n: number) => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(Math.round(n));
    const txt = (n: number) => (n < 0 ? '-' : '') + dollars(Math.abs(n));
    const yrs = (n: number) => String(Math.round(n * 100) / 100);
    const res = (key: string, section: string, label: string, prop: string, v: number | null | undefined, fmt: (n: number) => string, shown: (n: number) => string, note?: string, textProp?: string) => {
      const ok = typeof v === 'number' && isFinite(v) && !R.sampleLoan;
      const write: Record<string, string> = ok ? { [prop]: fmt(v!), ...(textProp ? { [textProp]: txt(v!) } : {}) } : {};
      rows.push({ key: `calc:${key}`, section, group: g, label, value: typeof v === 'number' && isFinite(v) ? shown(v) : 'not calculated', props: { amount: prop, ...(textProp ? { desc: textProp } : {}) }, write,
        skip: ok ? undefined : R.sampleLoan ? 'not sent (sample loan figures)' : 'not sent (not calculated)', note });
    };
    const m = (n: number) => `${txt(n)} a month`;
    const d = txt;
    const y = (n: number) => `${Math.floor(n)} yrs ${Math.round((n - Math.floor(n)) * 12)} mths (${yrs(n)})`;
    const B = 'Results · Monthly budget', L = 'Results · Bank vs Crown', A = 'Results · Debt-free ages';
    // Michael's OODC input fields: HubSpot works out Monthly Surplus (after repayment), Surplus Needed,
    // Surplus Coverage % and Surplus Grade from these four. Plain numbers; a missing (0) value is left blank, never sent as 0.
    const input = (key: string, label: string, prop: string, v: number | null | undefined, note: string) => {
      if (typeof v === 'number' && isFinite(v) && v > 0) return res(key, B, label, prop, v, cents, m, note);
      rows.push({ key: `calc:${key}`, section: B, group: g, label, value: 'not entered', props: { amount: prop }, write: {}, skip: 'not sent (missing: left blank, not 0)', note });
    };
    input('income', 'Monthly net income (after tax)', 'monthly_net_income', R.income, 'Every income line, as a monthly amount.');
    input('incomeOodc', 'Monthly Net Income (OODC)', 'monthly_net_income_oodc', R.income, 'Same total monthly net income, for HubSpot\'s surplus grade.');
    input('livingBackdated', 'Backdated Monthly Expenses (no mortgage)', 'backdated_monthly_expenses_no_mortgage', R.livingExpenses, 'Same as Monthly Expenses (SALES-without mortgage): living expenses, never the mortgage.');
    input('mortRep', 'OODC Mortgage Repayment (monthly)', 'oodc_mortgage_repayment_monthly', R.homeLoanRepayment, 'Current home loan repayment converted to monthly (other debts not included).');
    input('loanAmt', 'OODC Loan Amount', 'oodc_loan_amount', s.loan.amount, 'Current home loan balance.');
    res('incomeNow', B, 'Total monthly income (current)', 'total_monthly_after_tax_income__current_', R.totalIncomeBank, cents, m, 'Income plus any positive investment property cashflow (bank repayments).');
    res('incomeCrown', B, 'Total monthly income (after settlement)', 'total_monthly_after_tax_income__after_settlement_', R.totalIncomeCrown, cents, m, 'Same, with investment loans interest only at the Crown rate.');
    input('living', 'Monthly living expenses (no mortgage)', 'monthly_expenses__without_mortgage_', R.livingExpenses, `Total Monthly Living Expenses: every expense line incl. car & insurance. Never includes the mortgage or any loan repayment.${R.mortgageLines.length ? ` Left out: ${R.mortgageLines.join(', ')} (looks like the home loan).` : ''}`);
    res('expNow', B, 'Total monthly expenses (current)', 'total_monthly_expenses__current_', R.totalExpensesBank, cents, m, 'Living expenses plus any investment property shortfall. Loan repayments are separate.');
    res('expCrown', B, 'Total monthly expenses (after settlement)', 'total_monthly_expenses__after_settlement_', R.totalExpensesCrown, cents, m, 'Same, with investment loans interest only at the Crown rate.');
    res('repNow', B, 'Total monthly repayments (current)', 'total_monthly_repayments__current_', R.homeLoanRepayment + R.otherDebtRepayments, cents, m, 'Home loan repayment plus other debt repayments, a month.', 'monthly_repayments__text_');
    res('repCrown', B, 'Total monthly repayments (after settlement)', 'total_monthly_repayments__after_settlement_', R.crownMonthlyPayment, cents, m, 'Paid into the Crown loan each month: current repayment plus the surplus.');
    // HubSpot works these two out itself (calculation properties, read-only), from the fields above.
    const hsCalc = (key: string, label: string, prop: string, v: number, how: string) => rows.push({ key: `calc:${key}`, section: B, group: g, label, value: m(v), props: { amount: prop }, write: {},
      skip: 'not sent (HubSpot calculates it)', note: `Read-only calculation property in HubSpot: ${how}` });
    hsCalc('surNow', 'Net surplus (current)', 'net_surplus__current_', R.income - R.livingExpenses - R.homeLoanRepayment - R.otherDebtRepayments, 'monthly net income − monthly expenses (without mortgage) − current repayments, so HubSpot should show the figure here. It leaves out investment property cashflow; Surplus (bank) in the note includes it.');
    hsCalc('surCrown', 'Net surplus (after settlement)', 'net_surplus__after_settlement_', 0, 'income − expenses − repayments after settlement. $0 is right: the whole surplus is paid into the Crown loan.');
    res('weekly', B, 'Weekly spend (food, fuel, fun)', 'weekly_spend_amount', R.weeklyFFF, cents, n => `${money(n)} a week`);
    res('amount', L, 'Deal amount (current loan balance)', 'amount', s.loan.amount || null, whole, d);
    res('netLoan', L, 'Net loan amount (loan less offset)', 'house_loan_amount__no_buffer__consolidation_etc_', R.netLoan, whole, d);
    res('lvr', L, 'LVR', 'lvr', R.lvr, n => String(Math.round(n * 100) / 100), n => `${n.toFixed(1)}%`);
    if (R.otherDebtsTotal > 0) {
      res('debts', L, 'Total of other debts', 'total_of_other_debts', R.otherDebtsTotal, cents, d);
      res('consol', L, 'Debt consolidation total', 'debt_consolidation_total', R.otherDebtsTotal, cents, d, 'Every other debt is consolidated into the Crown loan.');
    }
    res('bankInt', L, 'Interest left to pay (bank)', 'interest_left_to_pay__sales_', R.bank.totalInterest, cents, d, undefined, 'total_interest_current_loan__text_');
    res('bankTotal', L, 'Total left to pay, principal + interest (bank)', 'current_loan_total_left__principal___interest_', R.bank.totalPaid, cents, d, undefined, 'total_left_to_pay_current_loan__text_');
    res('crownInt', L, 'Total interest on the Crown loan', 'total_interest_payable_on_hop_loan', R.crown.totalInterest, cents, d, undefined, 'total_interest_hop_loan__text_');
    res('intSaved', L, 'Interest saved with Crown', 'interest_saved_on_mortgage', R.interestSaved, cents, d, 'Negative = Crown costs more interest.', 'interest_saved__text_');
    res('crownYrs', L, 'Years left on the Crown loan', 'years_left_on_hop_loan', R.crown.years, yrs, y);
    res('yrsSaved', L, 'Years saved with Crown', 'years_saved_on_mortgage', R.yearsSaved, yrs, y, 'Negative = Crown takes longer.');
    res('bankRed', L, 'Annual debt reduction (bank, year 1)', 'current_annual_debt_reduction', R.bank.yearOneDebtReduction, cents, d, 'Repayments for a year less the interest charged that year.', 'current_annual_debt_reduction__text_');
    res('crownRed', L, 'Annual debt reduction (Crown, year 1)', 'expected_annual_debt_reduction_on_hop', R.crown.yearOneDebtReduction, cents, d, 'Principal paid off in the first 12 months on the Crown loan.', 'hop_annual_debt_reduction__text_');
    res('yr1Int', L, 'Interest paid in year 1 (bank)', 'interest_paid_yr_1__current_', R.bank.yearOneInterest, d, d);
    res('pctInt', L, '% of payments spent on interest (bank, year 1)', 'of_payments_spent_on_interest', R.bank.pctOfPaymentsOnInterest, n => String(Math.round(n * 100) / 100), n => `${n.toFixed(1)}%`);
    R.ages.slice(0, 2).forEach((p, i) => {
      res(`age${i}b`, A, `${p.name}: debt-free age (bank)`, `debt_free_person__${i + 1}_age_current`, p.debtFreeBank, whole, n => `${n}`);
      res(`age${i}c`, A, `${p.name}: debt-free age (Crown)`, `debt_free_person__${i + 1}_age_hop`, p.debtFreeCrown, whole, n => `${n}`);
    });
  }

  // Always written on Upload Record
  rows.push({ key: 'meta:scenario', section: 'Every upload', label: 'OODC Latest Scenario Info', value: 'Summary of everything above with no property of its own',
    props: { amount: SCENARIO_INFO_PROP }, write: {}, skip: 'written on every upload' });
  const addNotes = buildAdditionalNotes(s);
  rows.push({ key: 'meta:addnotes', section: 'Every upload', label: 'OODC Additional Notes', value: 'Future changes, one-off amounts and investment properties',
    props: { amount: ADDITIONAL_NOTES_PROP }, write: addNotes ? { [ADDITIONAL_NOTES_PROP]: addNotes } : {},
    skip: addNotes ? undefined : 'not sent (none entered: HubSpot value kept)', note: 'A readable summary, written when the calculator has any of these.' });
  const sur = extras.surplus;
  const surOk = typeof sur === 'number' && isFinite(sur);
  rows.push({ key: 'meta:surplus', section: 'Every upload', label: 'OODC Surplus (Strategy, a month)', value: surOk ? money(Math.round(sur!)) : 'not calculated',
    props: { amount: SURPLUS_PROP }, write: surOk ? { [SURPLUS_PROP]: String(Math.round(sur!)) } : {},
    skip: surOk ? undefined : 'not sent (no calculation yet)', note: 'Surplus for Debt Reduction (Strategy) from Income & Expenses. Negative when the budget is short.' });
  rows.push({ key: 'meta:note', section: 'Every upload', label: 'Crown Money deal note', value: 'All details, in sections', props: null, write: {}, skip: 'added on every upload',
    note: 'A note on the deal with every field, its value, its HubSpot property and whether it was saved.' });
  const fetched = new Set<string>(DEAL_PROPS);
  for (const r of rows) {
    r.calculated = r.key.startsWith('calc:') || r.key === 'meta:surplus';
    if (r.props) {
      const reference = FETCH_REFERENCE_PROPS.has(r.props.amount);
      r.refOnFetch = reference;
      r.dir = r.calculated || r.key.startsWith('meta:') || reference || !fetched.has(r.props.amount) ? 'upload' : 'two-way';
    }
    if (r.group) continue;
    r.group = r.section === 'Every upload' ? 'Every upload'
      : r.section === 'Income' ? 'Income'
      : r.section.startsWith('Expenses') ? 'Expenses'
      : r.section === 'Car' || r.section === 'Insurance' ? 'Car & insurance'
      : 'Client & current loan';
  }
  return rows;
};

/** All deal properties Upload Record writes (later lines win on a clash). */
export const buildDealWrite = (s: AppState, extras: MapExtras = {}): Record<string, string> =>
  Object.assign({}, ...buildMapRows(s, extras).map(r => r.write));

/** Text for the (i) popover of one field. */
export const describeMapping = (p: PropPair | null | undefined): string =>
  p ? `HubSpot deal property: ${p.amount}${p.freq ? ` + ${p.freq}` : ` (${PER[p.unit ?? 'monthly']}, no frequency field)`}${p.desc ? ` + ${p.desc} (name)` : ''}\nFetched from and uploaded to this property.` : NOT_MAPPED;

/** Plain-text list of every field for the deal note. */
export const buildMappingNoteRows = (s: AppState, extras: MapExtras = {}) =>
  buildMapRows(s, extras).filter(r => r.key === 'meta:surplus' || !/^(meta|none|debt|chg|lump|ip):/.test(r.key)).map(r => ({ section: r.section, label: r.label, value: r.value, props: r.props ? [r.props.amount, r.props.freq, r.props.desc].filter(Boolean).join(' + ') : '', note: r.note ?? '', skip: r.skip ?? '' }));

/** Fields "Fetch from HubSpot" reads that Upload Record never writes (older fact-find fields). */
export const fetchOnlyFields = () =>
  DEAL_PROPS.filter(p => !WRITABLE_DEAL_PROPS.has(p) && !/_frequency2?$|_description$/.test(p))
    .map(p => ({ prop: p, label: FETCH_ONLY_LABELS[p] ?? p.replace(/_+/g, ' ').trim(), reference: FETCH_REFERENCE_PROPS.has(p) }));
