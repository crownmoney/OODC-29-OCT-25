import React, { useMemo, useState } from 'react';
import { X, Network, Copy, Check, Users, Wallet, ShoppingCart, Car, CreditCard, CalendarClock, Building2, UploadCloud, Calculator, ArrowLeftRight, ArrowRight, ArrowLeft, DownloadCloud } from 'lucide-react';
import { AppState } from '../types';
import { buildMapRows, fetchOnlyFields, MAP_GROUPS, MapGroup, MapRow } from '../services/hubspotMap';
import { CalcResults } from '../services/calcResults';

// "Check mapping": every calculator field, its current value and the HubSpot
// deal property it's fetched from / uploaded to, grouped into sections so the
// team can spot gaps.

const GROUP_INFO: Record<MapGroup, { icon: React.ElementType; blurb: string; tone: string }> = {
  'Client & current loan': { icon: Users, blurb: 'Borrowers, kids and the home loan.', tone: 'bg-sky-50 text-sky-800 border-sky-200' },
  'Income': { icon: Wallet, blurb: 'Matched to Net Income #1/#2 (and Other) by name or order.', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  'Expenses': { icon: ShoppingCart, blurb: 'Food, fun & fuel, hard, soft and other expense lines.', tone: 'bg-violet-50 text-violet-800 border-violet-200' },
  'Car & insurance': { icon: Car, blurb: 'Car section and the optional Insurance section.', tone: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  'Other debts to consolidate': { icon: CreditCard, blurb: 'Credit cards, car loans and personal loans from the Current Loan tab.', tone: 'bg-rose-50 text-rose-800 border-rose-200' },
  'Future changes': { icon: CalendarClock, blurb: 'Planned income/expense changes and one-off amounts. Written as a summary into OODC Additional Notes.', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
  'Investment properties': { icon: Building2, blurb: 'Each property from the Investments tab. Written as a summary into OODC Additional Notes.', tone: 'bg-teal-50 text-teal-800 border-teal-200' },
  'Calculated results': { icon: Calculator, blurb: 'Budget, bank vs Crown and debt-free ages worked out by the calculator. Written on every upload (these used to come from Zapier).', tone: 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200' },
  'Every upload': { icon: UploadCloud, blurb: 'Written to the deal every time Upload Record is clicked.', tone: 'bg-slate-50 text-slate-700 border-slate-200' },
};

type Filter = 'all' | 'two-way' | 'upload' | 'calculated' | 'fetch' | 'unmapped';

const DirBadge: React.FC<{ r: MapRow }> = ({ r }) => !r.dir ? null : (
  <span className="mb-1 flex flex-wrap items-center gap-1">
    {r.dir === 'two-way'
      ? <span title="Fetch from HubSpot reads this property, and Upload Record writes it" className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800"><ArrowLeftRight className="h-3 w-3" />Two-way</span>
      : <span title="Upload Record writes this property; Fetch doesn't put it into the calculator" className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800"><ArrowRight className="h-3 w-3" />Upload only</span>}
    {r.calculated && <span title="Worked out by the calculator, not typed in" className="inline-flex items-center gap-1 rounded-full bg-fuchsia-100 px-2 py-0.5 text-[10px] font-bold text-fuchsia-800"><Calculator className="h-3 w-3" />Calculated</span>}
    {r.refOnFetch && <span className="text-[10px] text-[var(--text-color-muted)]">shown on Fetch for reference</span>}
  </span>
);

const propText = (r: MapRow) => (r.props ? [r.props.amount, r.props.freq, r.props.desc].filter(Boolean).join(' + ') : r.suggested ? `NOT CREATED YET (suggested: ${r.suggested})` : 'NO PROPERTY');

const MappingCheck: React.FC<{ isOpen: boolean; onClose: () => void; appState: AppState; surplus?: number; results?: CalcResults }> = ({ isOpen, onClose, appState, surplus, results }) => {
  const [filter, setFilter] = useState<Filter>('all');
  const [copied, setCopied] = useState(false);
  const rows = useMemo(() => (isOpen ? buildMapRows(appState, { surplus, results }) : []), [isOpen, appState, surplus, results]);
  if (!isOpen) return null;
  const real = rows.filter(r => !/^(meta|none):|^ip:placeholder$/.test(r.key) || r.key === 'meta:surplus' || r.key === 'meta:scenario' || r.key === 'meta:addnotes');
  const fetchOnly = fetchOnlyFields();
  const count = {
    twoWay: real.filter(r => r.dir === 'two-way').length,
    upload: real.filter(r => r.dir === 'upload').length,
    calculated: real.filter(r => r.calculated).length,
    unmapped: real.filter(r => !r.props).length,
    fetch: fetchOnly.length,
  };
  const match = (r: MapRow) => filter === 'all' || (r.key.startsWith('none:') ? filter === 'unmapped'
    : filter === 'two-way' ? r.dir === 'two-way' : filter === 'upload' ? r.dir === 'upload' : filter === 'calculated' ? !!r.calculated : filter === 'unmapped' ? !r.props : false);
  const shown = rows.filter(match);
  const dirText = (r: MapRow) => (r.dir === 'two-way' ? 'Two-way' : r.dir === 'upload' ? 'Upload only' : 'No property') + (r.calculated ? ' (calculated)' : '');
  const copy = () => {
    const text = ['Section\tItem\tField\tValue\tHubSpot property\tDirection\tUploads as\tNote',
      ...rows.map(r => [r.group, r.item ?? '', r.label, r.value, propText(r), dirText(r), Object.keys(r.write).length ? Object.entries(r.write).map(([k, v]) => `${k}=${v}`).join('; ') : r.skip ?? 'not sent', r.note ?? ''].join('\t')),
      ...fetchOnly.map(f => ['Fetch only', '', f.label, '', f.prop, 'Fetch only (HubSpot to calculator)', 'not sent', f.reference ? 'shown on Fetch for reference' : ''].join('\t'))].join('\n');
    navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm print:hidden" role="dialog" aria-modal="true" aria-labelledby="map-title">
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-[var(--card-bg-color)] shadow-2xl">
        <header className="flex items-center justify-between border-b border-[var(--border-color)] px-6 py-4">
          <div>
            <h2 id="map-title" className="flex items-center gap-2 text-lg font-black text-[var(--text-color)]"><Network className="h-5 w-5 text-sky-600" /> Check mapping</h2>
            <p className="text-xs text-[var(--text-color-muted)]">Which HubSpot <strong>deal</strong> property each field uses, and which way it goes: <strong>Two-way</strong> = Fetch from HubSpot reads it and Upload Record to CRM writes it; <strong>Upload only</strong> = written on upload (calculated results, notes); <strong>Fetch only</strong> = read on Fetch, never written. Everything also goes into the Crown Money note on the deal.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-[var(--input-bg-color)]"><X className="h-5 w-5" /></button>
        </header>
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-color)] px-6 py-3">
          {([
            ['all', `All (${real.length + count.fetch})`, ''],
            ['two-way', `Two-way (${count.twoWay})`, 'Fetched from and uploaded to HubSpot'],
            ['upload', `Upload only (${count.upload})`, 'Calculator to HubSpot only'],
            ['calculated', `Calculated (${count.calculated})`, 'Worked out by the calculator; all upload only'],
            ['fetch', `Fetch only (${count.fetch})`, 'HubSpot to calculator only'],
            ['unmapped', `No HubSpot property (${count.unmapped})`, 'Goes into OODC Latest Scenario Info + note'],
          ] as [Filter, string, string][]).map(([f, label, tip]) => (
            <button key={f} onClick={() => setFilter(f)} title={tip}
              className={`rounded-full px-3 py-1 text-xs font-bold ${filter === f ? 'bg-sky-600 text-white' : 'bg-[var(--input-bg-color)] text-[var(--text-color)]'}`}>
              {label}
            </button>
          ))}
          <button onClick={copy} className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-[var(--border-color)] px-3 py-1 text-xs font-bold text-[var(--text-color)]">
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? 'Copied' : 'Copy list (to send for fixing)'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 border-b border-[var(--border-color)] px-6 py-3 text-xs sm:grid-cols-5">
          {[
            { icon: ArrowLeftRight, n: count.twoWay, t: 'Two-way', d: 'Fetch reads · Upload writes', c: 'text-emerald-700' },
            { icon: ArrowRight, n: count.upload, t: 'Upload only', d: 'Calculator → HubSpot', c: 'text-sky-700' },
            { icon: Calculator, n: count.calculated, t: 'Calculated', d: 'Results, upload only', c: 'text-fuchsia-700' },
            { icon: ArrowLeft, n: count.fetch, t: 'Fetch only', d: 'HubSpot → calculator', c: 'text-amber-700' },
            { icon: Network, n: count.unmapped, t: 'No property', d: 'Scenario Info + note', c: 'text-slate-600' },
          ].map(x => (
            <div key={x.t} className="rounded-lg border border-[var(--border-color)] px-3 py-2">
              <div className={`flex items-center gap-1.5 font-black ${x.c}`}><x.icon className="h-3.5 w-3.5" />{x.n} {x.t}</div>
              <div className="text-[10px] text-[var(--text-color-muted)]">{x.d}</div>
            </div>
          ))}
        </div>

        <div className="flex-1 space-y-5 overflow-auto px-6 py-4">
          {MAP_GROUPS.map(g => {
            const list = shown.filter(r => r.group === g);
            if (!list.length) return null;
            const info = GROUP_INFO[g];
            const Icon = info.icon;
            const groupReal = rows.filter(r => r.group === g && !/^(meta|none):|^ip:placeholder$/.test(r.key));
            const pending = groupReal.filter(r => !r.props).length;
            let lastItem = '';
            return (
              <section key={g} className="overflow-hidden rounded-xl border border-[var(--border-color)]">
                <div className={`flex flex-wrap items-center gap-3 border-b px-4 py-2.5 ${info.tone}`}>
                  <Icon className="h-5 w-5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-black">{g}</h3>
                    <p className="text-[11px] opacity-80">{info.blurb}</p>
                  </div>
                  {g !== 'Every upload' && groupReal.length > 0 && (
                    <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-bold">
                      {pending === 0 ? `${groupReal.length} mapped` : pending === groupReal.length ? `${pending} waiting for HubSpot properties` : `${groupReal.length - pending} mapped · ${pending} no property`}
                    </span>
                  )}
                </div>
                <table className="w-full text-left text-sm">
                  <thead className="bg-[var(--input-bg-color)] text-[10px] uppercase tracking-wider text-[var(--text-color-muted)]">
                    <tr><th className="px-3 py-1.5">Field</th><th className="px-3 py-1.5">Value now</th><th className="px-3 py-1.5">HubSpot deal property</th><th className="px-3 py-1.5">Uploads as</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-color)]">
                    {list.flatMap(r => {
                      const out: React.ReactNode[] = [];
                      if (r.item && r.item !== lastItem) {
                        lastItem = r.item;
                        out.push(<tr key={`${r.key}-h`} className="bg-[var(--input-bg-color)]/60"><td colSpan={4} className="px-3 pt-2.5 pb-1 text-xs font-black text-[var(--text-color)]">{r.item}</td></tr>);
                      }
                      out.push(
                        <tr key={r.key} className="align-top">
                          <td className={`px-3 py-2 font-semibold text-[var(--text-color)] ${r.item ? 'pl-6' : ''}`}>
                            {r.label}
                            {!r.item && r.section !== g && <span className="block text-[10px] font-normal text-[var(--text-color-muted)]">{r.section.replace(/^Expenses · /, '')}</span>}
                          </td>
                          <td className="px-3 py-2 text-[var(--text-color)]">{r.value}</td>
                          <td className="px-3 py-2">
                            <DirBadge r={r} />
                            {r.props ? <code className="font-mono text-xs text-sky-700">{r.props.amount}{r.props.freq ? <><br />{r.props.freq}</> : null}{r.props.desc ? <><br />{r.props.desc}</> : null}</code>
                              : r.suggested ? <><span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">Not created yet</span><span className="mt-1 block text-[11px] text-[var(--text-color-muted)]">Will be: <strong className="text-[var(--text-color)]">{r.suggested}</strong></span></>
                              : r.key.startsWith('none:') ? <span className="text-[11px] text-[var(--text-color-muted)]">{r.note}</span>
                              : <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">No property</span>}
                            {r.note && !r.suggested && !r.key.startsWith('none:') && <p className="mt-1 text-[11px] text-[var(--text-color-muted)]">{r.note}</p>}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-[var(--text-color)]">
                            {Object.keys(r.write).length ? Object.entries(r.write).map(([k, v]) => <div key={k} className={v.includes('\n') ? 'whitespace-pre-wrap' : ''}>{k} = {v.includes('\n') ? <><br />{v}</> : v}</div>)
                              : <span className={`font-sans ${r.skip?.includes('sample') ? 'font-semibold text-amber-700' : 'text-[var(--text-color-muted)]'}`}>{r.skip ?? (r.props ? 'not sent (no value)' : 'goes into OODC Latest Scenario Info + note')}</span>}
                          </td>
                        </tr>,
                      );
                      return out;
                    })}
                  </tbody>
                </table>
              </section>
            );
          })}
          {(filter === 'all' || filter === 'fetch') && fetchOnly.length > 0 && (
            <section className="overflow-hidden rounded-xl border border-[var(--border-color)]">
              <div className="flex flex-wrap items-center gap-3 border-b bg-amber-50 px-4 py-2.5 text-amber-800 border-amber-200">
                <DownloadCloud className="h-5 w-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-black">Fetch only (HubSpot → calculator)</h3>
                  <p className="text-[11px] opacity-80">Read by Fetch from HubSpot (mostly older fact-find fields). Upload Record never writes them.</p>
                </div>
                <span className="rounded-full bg-white/70 px-2.5 py-0.5 text-[11px] font-bold">{fetchOnly.length} fields</span>
              </div>
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--input-bg-color)] text-[10px] uppercase tracking-wider text-[var(--text-color-muted)]">
                  <tr><th className="px-3 py-1.5">Field</th><th className="px-3 py-1.5">HubSpot deal property</th><th className="px-3 py-1.5">On Fetch</th></tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-color)]">
                  {fetchOnly.map(f => (
                    <tr key={f.prop}>
                      <td className="px-3 py-2 font-semibold text-[var(--text-color)]">{f.label}</td>
                      <td className="px-3 py-2"><span className="mb-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800"><ArrowLeft className="h-3 w-3" />Fetch only</span><br /><code className="font-mono text-xs text-sky-700">{f.prop}</code></td>
                      <td className="px-3 py-2 text-[11px] text-[var(--text-color-muted)]">{f.reference ? 'Shown for reference' : 'Used when importing into the calculator'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default MappingCheck;
