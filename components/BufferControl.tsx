import React from 'react';
import { Lightbulb } from 'lucide-react';
import { AppState } from '../types';
import SliderInput from './common/SliderInput';
import MapInfo from './common/MapInfo';
import FetchedBadge from './common/FetchedBadge';
import { SCALAR_PROPS } from '../services/hubspotMap';
import { fetchedTitle } from '../services/hubspotImport';
import { BUFFER_MAX, crownBuffer, crownLoanBeforeBuffer, recommendedBuffer } from '../services/buffer';

const money = (n: number) => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(n);

/**
 * Buffer: extra cash added to the new Crown Money loan so the client has
 * emergency money at settlement. $0 by default, up to $50,000.
 */
const BufferControl: React.FC<{ appState: AppState; setAppState: React.Dispatch<React.SetStateAction<AppState>> }> = ({ appState, setAppState }) => {
  const buffer = crownBuffer(appState);
  const base = crownLoanBeforeBuffer(appState);
  const rec = recommendedBuffer(base);
  const set = (v: number) => setAppState(prev => ({ ...prev, crownBuffer: Math.min(BUFFER_MAX, Math.max(0, Math.round(v))) }));
  return (
    <div>
      <SliderInput label="Buffer" badge={<><MapInfo props={SCALAR_PROPS.buffer} label="Buffer" /><FetchedBadge title={fetchedTitle(appState, 'buffer', buffer)} /></>} value={buffer} onChange={set} min={0} max={BUFFER_MAX} step={1000} unit="$" />
      <div className="mt-2 flex flex-wrap items-start gap-3 rounded-xl bg-[#F3EBF8] px-4 py-3 print:hidden">
        <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-[#9B4FB0]" />
        <div className="min-w-0 flex-1 text-sm leading-snug text-[#250B40]">
          <p>
            Extra cash added to the new loan so the client has emergency money at settlement, e.g. to pay bills until their next pay.
          </p>
          <p className="mt-1">
            <strong>Recommended: {money(rec)}</strong> for a new loan of {money(base)} (home loan{(appState.otherDebts || []).length ? ' + debts consolidated' : ''}).
            <span className="block text-xs text-[#583d77]">Guide: loan up to $500k → $10k · $500k–$750k → $15k · over $750k → $20k.</span>
          </p>
          {buffer > 0 && <p className="mt-1 text-xs text-[#583d77]">New Crown loan with buffer: <strong>{money(base + buffer)}</strong>.</p>}
        </div>
        {buffer !== rec && (
          <button type="button" onClick={() => set(rec)}
            className="shrink-0 rounded-lg bg-[#250B40] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#3b1a5e]">
            Use {money(rec)}
          </button>
        )}
      </div>
    </div>
  );
};

export default BufferControl;
