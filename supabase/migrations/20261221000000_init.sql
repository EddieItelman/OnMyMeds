-- On My Meds: milestone 2 schema.
-- Every table is owned by one patient (auth.users.id). Row level security lets a signed-in patient
-- see and change only their own rows. The missed-dose job runs with the service role.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null default '',
  hmo text not null default 'clalit' check (hmo in ('clalit', 'maccabi', 'meuhedet', 'leumit')),
  hospital text not null default '',
  lang text not null default 'en' check (lang in ('en', 'he')),
  tz text not null default 'Asia/Jerusalem',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meds (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,                       -- the app's own med id (catalog id or "m<timestamp>")
  name text not null,
  dose text not null default '',
  cls text not null default 'other',
  times text[] not null check (array_length(times, 1) >= 1),
  critical boolean not null default false,
  active boolean not null default true,   -- removed meds are kept inactive so history still makes sense
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.dose_events (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,                      -- the patient's local date
  dose_key text not null,                 -- "<med id>@HH:MM"
  taken boolean not null default false,
  taken_at text,                          -- local "HH:MM"
  reason text check (reason in ('forgot', 'none', 'side', 'other')),
  updated_at timestamptz not null default now(),
  primary key (user_id, day, dose_key)
);

create table public.supporters (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  phone text not null default '',          -- E.164, e.g. +972501234567
  alerts_on boolean not null default false,
  crit_grace_min int not null default 60 check (crit_grace_min between 15 and 240),
  grace_min int not null default 120 check (grace_min = 0 or grace_min between 30 and 720), -- 0 = never
  patient_consent_at timestamptz,          -- when the patient agreed to share missed doses with this person
  updated_at timestamptz not null default now()
);

create table public.alerts_sent (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  dose_key text not null,
  channel text not null default 'sms',
  status text not null,                    -- 'sent' | 'failed' | 'dry-run'
  provider_id text,
  sent_at timestamptz not null default now(),
  primary key (user_id, day, dose_key)    -- at most one alert per dose per day
);

alter table public.profiles enable row level security;
alter table public.meds enable row level security;
alter table public.dose_events enable row level security;
alter table public.supporters enable row level security;
alter table public.alerts_sent enable row level security;

create policy "own profile" on public.profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy "own meds" on public.meds for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own dose events" on public.dose_events for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own supporter" on public.supporters for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Patients may read which alerts went out about them; only the service role writes them.
create policy "read own alerts" on public.alerts_sent for select using (user_id = auth.uid());

create index dose_events_day on public.dose_events (day);
create index supporters_on on public.supporters (alerts_on) where alerts_on;

-- Keep 120 days of dose history (matches the app).
create or replace function public.prune_old_events() returns void language sql security definer as $$
  delete from public.dose_events where day < (now() at time zone 'Asia/Jerusalem')::date - 120;
  delete from public.alerts_sent where day < (now() at time zone 'Asia/Jerusalem')::date - 120;
$$;

-- Scheduling (run once in the SQL editor after deploying the function; needs pg_cron and pg_net enabled):
-- select cron.schedule('check-missed', '*/5 * * * *', $$
--   select net.http_post(
--     url := 'https://<project-ref>.supabase.co/functions/v1/check-missed',
--     headers := jsonb_build_object('Authorization', 'Bearer ' || '<CRON_SECRET>')
--   ) $$);
-- select cron.schedule('prune-old-events', '0 3 * * *', 'select public.prune_old_events()');
