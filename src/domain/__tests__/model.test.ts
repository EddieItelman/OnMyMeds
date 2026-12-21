/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  dayKey,
  doseStatus,
  dosesFor,
  freshState,
  medsFromPicks,
  parseTimes,
  pruneLog,
  SAMPLE_MEDS,
  takenCount,
  weekHistory,
} from '../model';

const buddy = { on: true, name: 'N', phone: '1', critGrace: 60, grace: 120 };
const find = (key: string) => dosesFor(SAMPLE_MEDS).find((d) => d.key === key)!;

test('doses are sorted by time, critical first within a slot', () => {
  const ds = dosesFor(SAMPLE_MEDS);
  assert.equal(ds.length, 6);
  assert.deepEqual(ds.slice(0, 2).map((d) => d.med.critical), [true, true]);
  assert.equal(ds.at(-1)!.time, '20:00');
});

test('status moves due -> late -> missed using critical and normal grace', () => {
  const tic = find('tic@08:00');
  const bis = find('bis@08:00');
  assert.equal(doseStatus(tic, undefined, 7 * 60, buddy).kind, 'due');
  assert.equal(doseStatus(tic, undefined, 8 * 60 + 59, buddy).kind, 'late');
  assert.equal(doseStatus(tic, undefined, 9 * 60, buddy).kind, 'over');
  assert.equal(doseStatus(bis, undefined, 9 * 60, buddy).kind, 'late');
  assert.equal(doseStatus(bis, undefined, 10 * 60, buddy).kind, 'over');
  assert.deepEqual(doseStatus(bis, { taken: true, at: '08:05' }, 23 * 60, buddy), { kind: 'ok', time: '08:05' });
});

test('"never alert" still shows a missed dose after 2 hours', () => {
  const bis = find('bis@08:00');
  assert.equal(doseStatus(bis, undefined, 10 * 60, { ...buddy, grace: 0 }).kind, 'over');
});

test('missed reason is carried in the status', () => {
  assert.equal(doseStatus(find('tic@08:00'), { reason: 'none' }, 9 * 60 + 30, buddy).reason, 'none');
});

test('parseTimes accepts loose input and rejects invalid times', () => {
  assert.deepEqual(parseTimes('8:00, 20:00 25:00 8:00 9:75 x'), ['08:00', '20:00']);
  assert.deepEqual(parseTimes(''), []);
});

test('meds from setup picks: DAPT is critical, times sorted, falls back to catalog times', () => {
  const meds = medsFromPicks({ tic: { dose: '90 mg', times: ['20:00', '08:00'] }, ato: { dose: '40 mg', times: [] } });
  assert.deepEqual(meds[0], { id: 'tic', name: 'Ticagrelor (Brilinta)', dose: '90 mg', cls: 'dapt', times: ['08:00', '20:00'], critical: true });
  assert.equal(meds[1].critical, false);
  assert.deepEqual(meds[1].times, ['20:00']);
});

test('week history counts only days since first use', () => {
  const today = new Date(2026, 11, 21, 12);
  const st = { ...freshState(), setupDone: true, meds: SAMPLE_MEDS, startedOn: '2026-12-19' };
  st.log['2026-12-19'] = { 'asa@08:00': { taken: true } };
  st.log['2026-12-20'] = Object.fromEntries(dosesFor(SAMPLE_MEDS).map((d) => [d.key, { taken: true }]));
  const w = weekHistory(st, today);
  assert.equal(w.length, 6);
  assert.deepEqual(w.map((x) => x.taken), [null, null, null, null, 1, 6]);
  assert.equal(takenCount(dosesFor(SAMPLE_MEDS), st.log['2026-12-20']), 6);
});

test('pruneLog drops entries older than 120 days', () => {
  const today = new Date(2026, 11, 21);
  const log = { '2026-01-01': {}, [dayKey(today)]: {} };
  assert.deepEqual(Object.keys(pruneLog(log, today)), [dayKey(today)]);
});

test('catalog: every group and class has English and Hebrew names; search finds brands', async () => {
  const { CATALOG, MED_CLASSES, searchCatalog, CATALOG_BY_ID } = await import('../catalog');
  const { makeT } = await import('../../i18n');
  for (const lang of ['en', 'he'] as const) {
    const t = makeT(lang);
    for (const c of CATALOG) {
      assert.notEqual(t(`grp_${c.g}`), `grp_${c.g}`);
      assert.notEqual(t(`grpNote_${c.g}`), `grpNote_${c.g}`);
    }
    for (const c of MED_CLASSES) assert.notEqual(t(`cls_${c}`), `cls_${c}`);
  }
  assert.deepEqual(searchCatalog('eliq').map((i) => i.id), ['api']);
  assert.ok(searchCatalog('statin').length >= 4);
  assert.equal(new Set(Object.keys(CATALOG_BY_ID)).size, CATALOG.reduce((n, c) => n + c.items.length, 0), 'ids are unique');
});

test('anticoagulants count as critical when picked', () => {
  const [m] = medsFromPicks({ api: { dose: '5 mg', times: ['08:00', '20:00'] } });
  assert.equal(m.critical, true);
  assert.equal(m.name, 'Apixaban (Eliquis)');
});
