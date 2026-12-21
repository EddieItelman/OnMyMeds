// Pure logic for the server-side missed-dose check. No Deno or Node APIs, so it runs in the
// Supabase Edge Function and in the app's unit tests alike. Mirrors doseStatus() in src/domain/model.ts.

export type ServerMed = { id: string; name: string; dose: string; times: string[]; critical: boolean };
export type ServerEvent = { dose_key: string; taken: boolean };
export type ServerSupporter = { alerts_on: boolean; name: string; phone: string; crit_grace_min: number; grace_min: number };
export type Overdue = { doseKey: string; med: ServerMed; time: string; minutesLate: number };

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
};

/** Local date (YYYY-MM-DD) and minutes since midnight in the patient's time zone. */
export function localNow(now: Date, tz: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  return { day: `${parts.year}-${parts.month}-${parts.day}`, min: Number(parts.hour) * 60 + Number(parts.minute) };
}

/**
 * Doses that should trigger a supporter alert now: past their grace period, not ticked,
 * and not alerted already today. Grace 0 means "never alert" for non-critical medicines.
 */
export function findOverdue(
  meds: ServerMed[],
  events: ServerEvent[],
  supporter: ServerSupporter | null,
  nowMin: number,
  alreadyAlerted: Set<string>,
): Overdue[] {
  if (!supporter?.alerts_on || !supporter.phone) return [];
  const taken = new Set(events.filter((e) => e.taken).map((e) => e.dose_key));
  const out: Overdue[] = [];
  for (const med of meds) {
    const grace = med.critical ? supporter.crit_grace_min : supporter.grace_min;
    if (!grace) continue;
    for (const time of med.times) {
      const key = `${med.id}@${time}`;
      const late = nowMin - toMin(time);
      if (late >= grace && !taken.has(key) && !alreadyAlerted.has(key)) out.push({ doseKey: key, med, time, minutesLate: late });
    }
  }
  return out;
}

const shortName = (name: string) => name.split(' (')[0];

/**
 * One SMS per run per patient, listing every overdue dose. Names only the medicines that are late,
 * never the full list.
 */
export function supporterMessage(patientName: string, lang: 'en' | 'he', items: Overdue[]): string {
  const who = patientName || (lang === 'he' ? 'המטופל/ת' : 'Your contact');
  const list = items.map((o) => `${shortName(o.med.name)} (${o.time})`).join(', ');
  const crit = items.some((o) => o.med.critical);
  if (lang === 'he') {
    return (
      `On My Meds: ${who} עוד לא אישר/ה נטילה של ${list}.` +
      (crit ? ' זו תרופת לב קריטית, כדאי ליצור קשר עכשיו.' : ' כדאי לבדוק מה שלומו/ה.') +
      ' להפסקת הודעות: STOP'
    );
  }
  return (
    `On My Meds: ${who} hasn’t confirmed taking ${list}.` +
    (crit ? ' This is a critical heart medicine, please check in with them now.' : ' A quick check-in would help.') +
    ' Reply STOP to opt out.'
  );
}

/** Israeli mobile numbers to E.164. Returns null when it doesn't look like a mobile number. */
export function toE164IL(raw: string): string | null {
  const d = raw.replace(/[^\d+]/g, '');
  if (/^\+9725\d{8}$/.test(d)) return d;
  if (/^9725\d{8}$/.test(d)) return '+' + d;
  if (/^05\d{8}$/.test(d)) return '+972' + d.slice(1);
  return null;
}
