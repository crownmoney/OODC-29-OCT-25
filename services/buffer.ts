import { AppState } from '../types';

// Buffer: extra cash added to the new Crown Money loan so the client has
// emergency money at settlement (e.g. to pay bills until their next pay).
export const BUFFER_MAX = 50000;

/** Buffer amount in dollars (0 when not set). */
export const crownBuffer = (s: Pick<AppState, 'crownBuffer'>) => Math.min(BUFFER_MAX, Math.max(0, Number(s.crownBuffer) || 0));

/** New Crown loan before the buffer: home loan + debts being consolidated. */
export const crownLoanBeforeBuffer = (s: Pick<AppState, 'loan' | 'otherDebts'>) =>
  (s.loan?.amount || 0) + (s.otherDebts || []).reduce((t, d) => t + (d.amount || 0), 0);

/** Recommended buffer for a loan amount (a guide only). */
export const recommendedBuffer = (loanAmount: number) => (loanAmount <= 500000 ? 10000 : loanAmount <= 750000 ? 15000 : 20000);
