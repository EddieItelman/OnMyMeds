// Runs every 5 minutes (pg_cron). For each patient with a support person, finds doses that are
// past their grace time and not ticked, and texts the support person once per dose per day.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { findOverdue, localNow, supporterMessage, toE164IL } from '../_shared/overdue.ts';
import { makeSender } from '../_shared/sms.ts';

Deno.serve(async (req) => {
  if (req.headers.get('Authorization') !== `Bearer ${Deno.env.get('CRON_SECRET')}`) {
    return new Response('forbidden', { status: 403 });
  }
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const send = makeSender((k) => Deno.env.get(k));
  const now = new Date();

  const { data: supporters, error } = await db.from('supporters').select('*').eq('alerts_on', true).not('patient_consent_at', 'is', null);
  if (error) return new Response(error.message, { status: 500 });

  let alerts = 0;
  for (const sup of supporters ?? []) {
    const uid = sup.user_id as string;
    const to = toE164IL(sup.phone);
    if (!to) continue;
    const { data: profile } = await db.from('profiles').select('first_name, lang, tz').eq('id', uid).single();
    const { day, min } = localNow(now, profile?.tz || 'Asia/Jerusalem');
    const [{ data: meds }, { data: events }, { data: sent }] = await Promise.all([
      db.from('meds').select('id, name, dose, times, critical').eq('user_id', uid).eq('active', true),
      db.from('dose_events').select('dose_key, taken').eq('user_id', uid).eq('day', day),
      db.from('alerts_sent').select('dose_key').eq('user_id', uid).eq('day', day),
    ]);
    const overdue = findOverdue(meds ?? [], events ?? [], sup, min, new Set((sent ?? []).map((s) => s.dose_key)));
    if (!overdue.length) continue;

    // Claim the doses first, so two overlapping runs can't both text.
    const { data: claimed } = await db
      .from('alerts_sent')
      .upsert(overdue.map((o) => ({ user_id: uid, day, dose_key: o.doseKey, status: 'pending' })), { onConflict: 'user_id,day,dose_key', ignoreDuplicates: true })
      .select('dose_key');
    const mine = overdue.filter((o) => claimed?.some((c) => c.dose_key === o.doseKey));
    if (!mine.length) continue;

    const result = await send(to, supporterMessage(profile?.first_name || '', profile?.lang === 'he' ? 'he' : 'en', mine));
    await db
      .from('alerts_sent')
      .update({ status: result.status, provider_id: result.providerId ?? null })
      .eq('user_id', uid)
      .eq('day', day)
      .in('dose_key', mine.map((o) => o.doseKey));
    alerts++;
  }
  return Response.json({ checked: supporters?.length ?? 0, alerts });
});
