// Works out which reminders the phone should have queued. Pure: returns a plan, does not touch the OS.
import { AppState, addDays, dayKey, dosesFor, groupByTime, partOfDay, shortName } from './model';

export type PlannedReminder = { id: string; at: Date; title: string; body: string; data: Record<string, string> };

// iOS keeps at most 64 pending local notifications per app; stay safely below.
const MAX_PENDING = 56;
const MAX_DAYS = 7;
export const NAG_AFTER_MIN = 30;

export function planReminders(state: AppState, now: Date): PlannedReminder[] {
  const ds = dosesFor(state.meds);
  if (!state.setupDone || !ds.length) return [];
  const slots = groupByTime(ds);
  const perDay = slots.length * 2; // one reminder + one follow-up nag per time slot
  const days = Math.max(1, Math.min(MAX_DAYS, Math.floor((MAX_PENDING - 1) / perDay)));
  const out: PlannedReminder[] = [];
  const at = (day: Date, min: number) => {
    const d = new Date(day);
    d.setHours(Math.floor(min / 60), min % 60, 0, 0);
    return d;
  };

  for (let i = 0; i < days; i++) {
    const day = addDays(now, i);
    const k = dayKey(day);
    const dayLog = state.log[k] || {};
    for (const [time, list] of slots) {
      const pending = list.filter((d) => !dayLog[d.key]?.taken);
      const when = at(day, list[0].min);
      if (pending.length && when > now) {
        const crit = pending.some((d) => d.med.critical);
        out.push({
          id: `rem|${k}|${time}`,
          at: when,
          title: `Time for your ${partOfDay(list[0].min)} meds`,
          body: pending.map((d) => shortName(d.med)).join(', ') + (crit ? '. Includes a critical medicine.' : '.'),
          data: { day: k, time },
        });
      }
    }
    for (const [time, list] of slots) {
      const pending = list.filter((d) => !dayLog[d.key]?.taken);
      const when = at(day, list[0].min + NAG_AFTER_MIN);
      if (pending.length && when > now) {
        const crit = pending.filter((d) => d.med.critical);
        const names = pending.map((d) => shortName(d.med)).join(', ');
        out.push({
          id: `nag|${k}|${time}`,
          at: when,
          title: pending.length === 1 ? `${names} isn’t ticked yet` : `${pending.length} ${time} doses aren’t ticked yet`,
          body:
            (pending.length === 1 ? `${pending[0].med.name} ${pending[0].med.dose} (${time}).` : `${names}.`) +
            (crit.length ? ` ${crit.map((d) => shortName(d.med)).join(' and ')} protect${crit.length === 1 ? 's' : ''} your stent.` : '') +
            ' Took it? Open the app to tick. Missed it? Tell us why.',
          data: { day: k, time },
        });
      }
    }
  }

  for (const [sk, ms] of Object.entries(state.snooze)) {
    const [k, key] = sk.split('|');
    const d = ds.find((x) => x.key === key);
    if (d && ms > now.getTime() && !state.log[k]?.[key]?.taken) {
      out.push({
        id: `snz|${sk}`,
        at: new Date(ms),
        title: 'Reminder',
        body: `Did you manage to take ${shortName(d.med)}? Tick it once you do.`,
        data: { day: k, key },
      });
    }
  }

  // If the app isn't opened for a while, the queue runs out. Ask the patient to open it.
  out.push({
    id: 'keepalive',
    at: at(addDays(now, days), 9 * 60),
    title: 'Open On My Meds',
    body: 'Open the app so we can keep your reminders coming.',
    data: {},
  });

  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX_PENDING + 4);
}
