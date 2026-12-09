/**
 * Destinations — local state shared by the catalogue, the detail page and the
 * "Send to…" hooks in Contacts and Lists. A tiny module-level store (no backend):
 * changes survive navigation between pages and reset on reload.
 */
import { useSyncExternalStore } from 'react';
import { DESTINATIONS, SYNCS, RUNS, nowIso } from './destinationsMock';

let state = { destinations: DESTINATIONS, syncs: SYNCS, runs: RUNS };
const listeners = new Set();
const set = (patch) => { state = { ...state, ...patch(state) }; listeners.forEach((l) => l()); };
let _id = 100;
const nextId = (p) => `${p}${_id++}`;

export const useDestinations = () => useSyncExternalStore(
  (l) => { listeners.add(l); return () => listeners.delete(l); },
  () => state,
);

export const connectedDestinations = (s) => s.destinations.filter((d) => d.status !== 'available');

export function addSync(sync, firstRun) {
  const id = nextId('s');
  set((s) => ({
    syncs: [{ ...sync, id, status: 'active' }, ...s.syncs],
    runs: firstRun ? [{ id: nextId('r'), syncId: id, destinationId: sync.destinationId, startedAt: nowIso(), ...firstRun }, ...s.runs] : s.runs,
  }));
  return id;
}

export function runSyncNow(syncId) {
  set((s) => {
    const sync = s.syncs.find((x) => x.id === syncId);
    const sent = Math.round((sync?.base ?? 1000) * 0.94);
    return { runs: [{ id: nextId('r'), syncId, destinationId: sync.destinationId, startedAt: nowIso(), status: 'success', sent, skipped: (sync?.base ?? 1000) - sent }, ...s.runs] };
  });
}

export function toggleSync(syncId) {
  set((s) => ({ syncs: s.syncs.map((x) => (x.id === syncId ? { ...x, status: x.status === 'paused' ? 'active' : 'paused' } : x)) }));
}

export function toggleDestination(destId) {
  set((s) => ({
    destinations: s.destinations.map((d) => (d.id !== destId ? d
      : { ...d, status: d.status === 'paused' ? (d.attention ? 'needs_attention' : 'connected') : 'paused' })),
  }));
}

export function connectDestination(destId, account) {
  set((s) => ({
    destinations: s.destinations.map((d) => (d.id === destId ? { ...d, status: 'connected', providerAccount: account } : d)),
  }));
}
