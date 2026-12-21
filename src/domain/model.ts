// Pure app logic: no React, no device APIs. Easy to test and to reuse on a server later.
import { CATALOG_BY_ID, MedClass } from './catalog';

export type Med = {
  id: string;
  name: string;
  dose: string;
  cls: MedClass;
  times: string[]; // "HH:MM", 24h
  critical: boolean;
};

export type MissReason = 'forgot' | 'none' | 'side' | 'other';
export const REASON_LABEL: Record<MissReason, string> = {
  forgot: 'forgot',
  none: 'no pills',
  side: 'side effects',
  other: 'other reason',
};

export type DoseEntry = { taken?: boolean; at?: string; reason?: MissReason };

export type Buddy = {
  on: boolean;
  name: string;
  phone: string;
  critGrace: number; // minutes before a critical dose counts as missed
  grace: number; // minutes for other doses; 0 = never alert
};

export type AppState = {
  version: 1;
  setupDone: boolean;
  meds: Med[];
  // log[YYYY-MM-DD][medId@HH:MM]
  log: Record<string, Record<string, DoseEntry>>;
  buddy: Buddy;
  profile: { name: string; hmo: string; hospital: string };
  startedOn?: string; // first day of use, YYYY-MM-DD
  snooze: Record<string, number>; // `${day}|${doseKey}` -> epoch ms of the extra reminder
};

export const DEFAULT_HOSPITAL = 'the hospital where you had your stent';

export function freshState(): AppState {
  return {
    version: 1,
    setupDone: false,
    meds: [],
    log: {},
    buddy: { on: false, name: '', phone: '', critGrace: 60, grace: 120 },
    profile: { name: '', hmo: 'clalit', hospital: '' },
    snooze: {},
  };
}

export const SAMPLE_MEDS: Med[] = [
  { id: 'asa', name: 'Aspirin', dose: '100 mg', cls: 'dapt', times: ['08:00'], critical: true },
  { id: 'tic', name: 'Ticagrelor (Brilinta)', dose: '90 mg', cls: 'dapt', times: ['08:00', '20:00'], critical: true },
  { id: 'bis', name: 'Bisoprolol', dose: '2.5 mg', cls: 'bb', times: ['08:00'], critical: false },
  { id: 'ram', name: 'Ramipril', dose: '5 mg', cls: 'acei', times: ['08:00'], critical: false },
  { id: 'ato', name: 'Atorvastatin', dose: '80 mg', cls: 'statin', times: ['20:00'], critical: false },
];

// ---------- time helpers ----------
export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
};
export const fmt = (mins: number) => {
  const m = Math.max(0, Math.min(Math.round(mins), 24 * 60 - 1));
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
};
export const dayKey = (d: Date) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const minutesNow = (d: Date) => d.getHours() * 60 + d.getMinutes();
export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const partOfDay = (min: number) => (min < 12 * 60 ? 'morning' : min < 17 * 60 ? 'afternoon' : 'evening');
export const shortName = (m: Med) => m.name.split(' (')[0];

/** Parse "8:00, 20:00" into sorted, valid HH:MM strings. */
export function parseTimes(text: string): string[] {
  const ts = text
    .split(/[,\s]+/)
    .filter((x) => /^\d{1,2}:\d{2}$/.test(x))
    .map((x) => x.padStart(5, '0'))
    .filter((x) => toMin(x) < 24 * 60 && Number(x.slice(3)) < 60);
  return [...new Set(ts)].sort();
}

// ---------- doses ----------
export type Dose = { med: Med; time: string; key: string; min: number };

export function dosesFor(meds: Med[]): Dose[] {
  const out: Dose[] = [];
  meds.forEach((med) => med.times.forEach((time) => out.push({ med, time, key: med.id + '@' + time, min: toMin(time) })));
  return out.sort((a, b) => a.min - b.min || Number(b.med.critical) - Number(a.med.critical));
}

export function groupByTime(ds: Dose[]): [string, Dose[]][] {
  const g = new Map<string, Dose[]>();
  ds.forEach((d) => g.set(d.time, [...(g.get(d.time) || []), d]));
  return [...g.entries()];
}

export type DoseStatus = { kind: 'ok' | 'due' | 'late' | 'over'; text: string };

export function doseStatus(d: Dose, entry: DoseEntry | undefined, nowMin: number, buddy: Buddy): DoseStatus {
  if (entry?.taken) return { kind: 'ok', text: 'Taken at ' + entry.at };
  if (nowMin < d.min) return { kind: 'due', text: 'Due ' + d.time };
  const grace = (d.med.critical ? buddy.critGrace : buddy.grace) || 120;
  const reason = entry?.reason ? ' · ' + REASON_LABEL[entry.reason] : '';
  if (nowMin >= d.min + grace) return { kind: 'over', text: 'Missed since ' + d.time + reason };
  return { kind: 'late', text: 'Not ticked yet (' + d.time + ')' + reason };
}

export function takenCount(ds: Dose[], dayLog: Record<string, DoseEntry> | undefined) {
  return ds.filter((d) => dayLog?.[d.key]?.taken).length;
}

/** The last 6 days before today, oldest first; null where the app was not in use yet. */
export function weekHistory(state: AppState, today: Date) {
  const ds = dosesFor(state.meds);
  return Array.from({ length: 6 }, (_, i) => {
    const date = addDays(today, i - 6);
    const k = dayKey(date);
    const inUse = !!state.startedOn && k >= state.startedOn;
    return { date, taken: inUse ? takenCount(ds, state.log[k]) : null, total: ds.length };
  });
}

/** Build the med list from the setup picks. */
export function medsFromPicks(picks: Record<string, { dose: string; times: string[] }>): Med[] {
  return Object.entries(picks).map(([id, pk]) => {
    const c = CATALOG_BY_ID[id];
    return {
      id,
      name: c.name,
      dose: pk.dose,
      cls: c.cls,
      times: pk.times.length ? [...pk.times].sort() : c.times,
      critical: c.cls === 'dapt',
    };
  });
}

/** Keep only the last 120 days of log so storage stays small. */
export function pruneLog(log: AppState['log'], today: Date) {
  const cutoff = dayKey(addDays(today, -120));
  return Object.fromEntries(Object.entries(log).filter(([k]) => k >= cutoff));
}
