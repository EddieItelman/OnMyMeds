/// <reference types="node" />
// Run with `npm test` (Node + tsx); the module itself has no runtime dependencies.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findOverdue, localNow, supporterMessage, toE164IL, type ServerMed } from './overdue.ts';

const meds: ServerMed[] = [
  { id: 'tic', name: 'Ticagrelor (Brilinta)', dose: '90 mg', times: ['08:00', '20:00'], critical: true },
  { id: 'bis', name: 'Bisoprolol (Cardiloc)', dose: '2.5 mg', times: ['08:00'], critical: false },
];
const sup = { alerts_on: true, name: 'Noa', phone: '050-555-0123', crit_grace_min: 60, grace_min: 120 };

test('critical alerts after its grace, non-critical later, taken and already-alerted doses skipped', () => {
  assert.deepEqual(findOverdue(meds, [], sup, 8 * 60 + 59, new Set()), []);
  assert.deepEqual(findOverdue(meds, [], sup, 9 * 60, new Set()).map((o) => o.doseKey), ['tic@08:00']);
  assert.deepEqual(findOverdue(meds, [], sup, 10 * 60, new Set()).map((o) => o.doseKey), ['tic@08:00', 'bis@08:00']);
  assert.deepEqual(findOverdue(meds, [{ dose_key: 'tic@08:00', taken: true }], sup, 10 * 60, new Set(['bis@08:00'])), []);
});

test('grace 0 means never alert for non-critical; alerts off means nothing', () => {
  assert.deepEqual(findOverdue(meds, [], { ...sup, grace_min: 0 }, 23 * 60, new Set()).map((o) => o.doseKey), ['tic@08:00', 'tic@20:00']);
  assert.deepEqual(findOverdue(meds, [], { ...sup, alerts_on: false }, 23 * 60, new Set()), []);
});

test('local time in Israel', () => {
  assert.deepEqual(localNow(new Date('2026-12-21T07:30:00Z'), 'Asia/Jerusalem'), { day: '2026-12-21', min: 9 * 60 + 30 });
  assert.deepEqual(localNow(new Date('2026-12-21T22:30:00Z'), 'Asia/Jerusalem'), { day: '2026-12-22', min: 30 });
});

test('message names only the late medicines, in the patient language', () => {
  const o = findOverdue(meds, [], sup, 9 * 60, new Set());
  const en = supporterMessage('Edi', 'en', o);
  assert.match(en, /Edi hasn’t confirmed taking Ticagrelor \(08:00\)/);
  assert.doesNotMatch(en, /Bisoprolol/);
  assert.match(supporterMessage('', 'he', o), /תרופת לב קריטית/);
});

test('Israeli mobile numbers to E.164', () => {
  assert.equal(toE164IL('050-555-0123'), '+972505550123');
  assert.equal(toE164IL('+972 50 555 0123'), '+972505550123');
  assert.equal(toE164IL('03-555-0141'), null);
});
