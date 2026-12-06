import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AppState, Frequency } from '../types';
import { CrownLogo } from './common/IconComponents';
import { CATEGORY_INFO, EXPENSE_CATEGORIES, categoryFor } from '../services/expenseCategories';

// Client-facing Income & Expenses page for coaches. "Print / Save as PDF"
// renders this (and nothing else) through the browser's print dialog, where
// "Save as PDF" gives the PDF to send to the client.

const TO_MONTHLY: Record<Frequency, number> = { weekly: 52 / 12, fortnightly: 26 / 12, monthly: 1, quarterly: 1 / 3, annually: 1 / 12 };
const PER: Record<Frequency, string> = { weekly: 'week', fortnightly: 'fortnight', monthly: 'month', quarterly: 'quarter', annually: 'year' };
const money = (n: number, dp = 0) => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', minimumFractionDigits: dp, maximumFractionDigits: dp }).format(n);
const monthly = (a: number, f: Frequency) => (a || 0) * (TO_MONTHLY[f] ?? 1);

export const printIncomeExpenses = () => {
  document.documentElement.classList.add('printing-ie');
  const done = () => { document.documentElement.classList.remove('printing-ie'); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  // Let the report render before the dialog opens.
  setTimeout(() => window.print(), 50);
};

const IncomeExpensesPrint: React.FC<{ appState: AppState }> = ({ appState }) => {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const el = document.createElement('div');
    el.id = 'ie-print-root';
    document.body.appendChild(el);
    setHost(el);
    return () => { el.remove(); };
  }, []);
  if (!host) return null;

  const names = (appState.people || []).map(p => p.name).filter(n => n && !/^person \d$/i.test(n.trim()));
  const incomes = (appState.incomes || []).filter(i => i.amount);
  const totalIncome = incomes.reduce((t, i) => t + monthly(i.amount, i.frequency), 0);
  const expenses = (appState.expenses || []).filter(e => e.amount);
  const groups = EXPENSE_CATEGORIES.map(c => {
    const list = expenses.filter(e => (EXPENSE_CATEGORIES.includes(e.category as any) ? e.category : categoryFor(e.name, e.category)) === c);
    return { c, list, total: list.reduce((t, e) => t + monthly(e.amount, e.frequency), 0) };
  });
  const totalExp = groups.reduce((t, g) => t + g.total, 0);
  const flex = groups.find(g => g.c === 'General Expenses')!.total;
  const today = new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });

  const Row: React.FC<{ label: string; amount: number; freq: Frequency }> = ({ label, amount, freq }) => (
    <tr><td>{label}</td><td className="r">{money(amount, amount % 1 ? 2 : 0)} a {PER[freq]}</td><td className="r">{money(monthly(amount, freq), 2)}</td></tr>
  );

  return createPortal(
    <div className="ie-print">
      <style>{`
        #ie-print-root { display: none; }
        @media print {
          html.printing-ie body > *:not(#ie-print-root) { display: none !important; }
          html.printing-ie #ie-print-root { display: block !important; }
          @page { size: A4; margin: 14mm 12mm; }
        }
        .ie-print { font-family: Inter, "Segoe UI", Arial, sans-serif; color: #1f1235; font-size: 11px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .ie-print header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #3b1d74; padding-bottom: 10px; margin-bottom: 14px; }
        .ie-print h1 { font-size: 22px; margin: 0; color: #3b1d74; }
        .ie-print .sub { color: #6b5a8c; font-size: 11px; }
        .ie-print h2 { font-size: 14px; margin: 16px 0 6px; color: #3b1d74; }
        .ie-print .sec { break-inside: avoid; margin-bottom: 10px; border: 1px solid #e3dcf1; border-radius: 8px; overflow: hidden; }
        .ie-print .sec-h { display: flex; justify-content: space-between; align-items: center; background: #f4f0fb; padding: 6px 10px; }
        .ie-print .sec-h b { font-size: 12.5px; }
        .ie-print .sec-h small { display: block; color: #6b5a8c; font-size: 10px; }
        .ie-print .tag { font-size: 9.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
        .ie-print .in { background: #dcfce7; color: #166534; } .ie-print .out { background: #f1f5f9; color: #475569; }
        .ie-print table { width: 100%; border-collapse: collapse; }
        .ie-print td, .ie-print th { padding: 4px 10px; border-top: 1px solid #f0ecf7; text-align: left; }
        .ie-print th { font-size: 9px; text-transform: uppercase; letter-spacing: .05em; color: #6b5a8c; }
        .ie-print .r { text-align: right; white-space: nowrap; }
        .ie-print tr.tot td { font-weight: 700; border-top: 1px solid #d8cfee; }
        .ie-print .totals { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 14px; break-inside: avoid; }
        .ie-print .card { border: 1px solid #e3dcf1; border-radius: 8px; padding: 8px 10px; }
        .ie-print .card span { display: block; color: #6b5a8c; font-size: 10px; }
        .ie-print .card b { font-size: 15px; }
        .ie-print .flex { background: #f0fdf4; border-color: #bbf7d0; }
        .ie-print .empty { color: #9a8cb4; font-style: italic; padding: 6px 10px; }
        .ie-print footer { margin-top: 16px; color: #6b5a8c; font-size: 9.5px; border-top: 1px solid #e3dcf1; padding-top: 8px; }
      `}</style>
      <header>
        <div>
          <h1>Income &amp; Expenses</h1>
          <div className="sub">{names.length ? names.join(' & ') : 'Client'}{appState.clientEmail ? ` · ${appState.clientEmail}` : ''} · {today}</div>
        </div>
        <CrownLogo className="h-10 w-auto" />
      </header>

      <h2>Income</h2>
      <div className="sec">
        <table>
          <thead><tr><th>Income</th><th className="r">Amount</th><th className="r">Per month</th></tr></thead>
          <tbody>
            {incomes.map(i => <Row key={i.id} label={i.name || 'Income'} amount={i.amount} freq={i.frequency} />)}
            {!incomes.length && <tr><td colSpan={3} className="empty">No income entered</td></tr>}
            <tr className="tot"><td>Total income</td><td /><td className="r">{money(totalIncome, 2)}</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Expenses</h2>
      {groups.map(g => {
        const info = CATEGORY_INFO[g.c];
        return (
          <div className="sec" key={g.c}>
            <div className="sec-h">
              <div><b>{info.title}</b><small>{info.hint}</small></div>
              <span className={`tag ${info.inFlex ? 'in' : 'out'}`}>{info.inFlex ? 'Included in your Flex' : 'Not in your Flex'}</span>
            </div>
            <table>
              <tbody>
                {g.list.map(e => <Row key={e.id} label={e.name || 'Expense'} amount={e.amount} freq={e.frequency} />)}
                {!g.list.length && <tr><td colSpan={3} className="empty">Nothing entered</td></tr>}
                <tr className="tot"><td>{info.title} total</td><td /><td className="r">{money(g.total, 2)}</td></tr>
              </tbody>
            </table>
          </div>
        );
      })}

      <div className="totals">
        <div className="card"><span>Total income</span><b>{money(totalIncome)}</b> a month</div>
        <div className="card"><span>Total expenses</span><b>{money(totalExp)}</b> a month</div>
        <div className="card"><span>Left over (before home loan)</span><b>{money(totalIncome - totalExp)}</b> a month</div>
        <div className="card flex"><span>Your Flex (General Expenses)</span><b>{money(flex)}</b> a month</div>
      </div>

      <footer>
        Only <b>General Expenses</b> are included in your Flex. FFF, Recurring Bills and Holidays are not. Monthly figures are converted from the amount and how often it is paid (weekly × 52 ÷ 12, fortnightly × 26 ÷ 12, quarterly ÷ 3, yearly ÷ 12).
        <br />Prepared by Crown Money. General information only, based on the figures provided.
      </footer>
    </div>,
    host,
  );
};

export default IncomeExpensesPrint;
