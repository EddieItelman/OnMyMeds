/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayKey, freshState, Med, SAMPLE_MEDS } from '../model';
import { planReminders } from '../schedule';
import { makeT } from '../../i18n';

const t = makeT('en');

const base = () => ({ ...freshState(), setupDone: true, meds: SAMPLE_MEDS });

test('nothing is planned before setup', () => {
  assert.equal(planReminders({ ...freshState(), meds: SAMPLE_MEDS }, new Date(), t).length, 0);
});

test('one reminder and one grouped follow-up per time slot, all in the future', () => {
  const now = new Date(2026, 11, 21, 7, 0);
  const plan = planReminders(base(), now, t);
  const today = plan.filter((r) => r.data.day === dayKey(now));
  assert.deepEqual(today.map((r) => r.id.split('|')[0] + '@' + r.at.getHours() + ':' + r.at.getMinutes()), [
    'rem@8:0',
    'nag@8:30',
    'rem@20:0',
    'nag@20:30',
  ]);
  assert.ok(plan.every((r) => r.at > now));
  assert.equal(plan.at(-1)!.id, 'keepalive');
});

test('ticked doses drop out of the follow-up; a fully ticked slot gets none', () => {
  const now = new Date(2026, 11, 21, 8, 10);
  const st = base();
  st.log[dayKey(now)] = { 'asa@08:00': { taken: true }, 'tic@08:00': { taken: true } };
  const nag = planReminders(st, now, t).find((r) => r.id === `nag|${dayKey(now)}|08:00`)!;
  assert.match(nag.body, /Bisoprolol, Ramipril/);
  assert.doesNotMatch(nag.body, /stent/);
  st.log[dayKey(now)]['bis@08:00'] = { taken: true };
  st.log[dayKey(now)]['ram@08:00'] = { taken: true };
  assert.equal(planReminders(st, now, t).find((r) => r.id === `nag|${dayKey(now)}|08:00`), undefined);
});

test('stays under the iOS limit of 64 pending notifications even with many times', () => {
  const meds: Med[] = ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'].map((t, i) => ({
    id: 'm' + i, name: 'Med ' + i, dose: '', cls: 'other', times: [t], critical: false,
  }));
  const plan = planReminders({ ...base(), meds }, new Date(2026, 11, 21, 5), t);
  assert.ok(plan.length <= 60, `planned ${plan.length}`);
  assert.ok(plan.some((r) => r.id === 'keepalive'));
});

test('a snooze adds a reminder until the dose is ticked', () => {
  const now = new Date(2026, 11, 21, 9, 0);
  const st = base();
  const k = dayKey(now);
  st.snooze = { [`${k}|tic@08:00`]: now.getTime() + 30 * 60_000, [`${k}|bis@08:00`]: now.getTime() - 1 };
  const ids = planReminders(st, now, t).map((r) => r.id);
  assert.ok(ids.includes(`snz|${k}|tic@08:00`));
  assert.ok(!ids.includes(`snz|${k}|bis@08:00`));
  st.log[k] = { 'tic@08:00': { taken: true } };
  assert.ok(!planReminders(st, now, t).some((r) => r.id.startsWith('snz')));
});

test('reminder text is translated', () => {
  const now = new Date(2026, 11, 21, 7, 0);
  const he = planReminders(base(), now, makeT('he'));
  assert.equal(he[0].title, 'הגיע הזמן לתרופות של הבוקר');
});
