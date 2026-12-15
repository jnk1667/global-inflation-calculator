-- Lock down tables the anon key can currently write.
-- Do not apply this until the app deploy that reads and writes these tables
-- through the service-role client is live. The about page keeps its anon SELECT.
--
-- Views debt_data_with_sources and latest_debt_by_currency are not defined
-- anywhere in this repository. The statements below are the live definitions
-- from project aklzirtdgceaxcseuvsy (pg_get_viewdef, 15 Dec 2026), recreated
-- with security_invoker = true. They are not placeholders.

-- about_content: the public about page reads with the anon key.
-- Writes already go through app/api/about-content using the service role.
drop policy if exists "Allow all operations on about_content" on public.about_content;
drop policy if exists "Public read about_content" on public.about_content;

create policy "about_content_select_anon"
  on public.about_content
  for select
  to anon
  using (true);

create policy "about_content_select_authenticated"
  on public.about_content
  for select
  to authenticated
  using (true);

revoke insert, update, delete, truncate, references, trigger on table public.about_content from anon, authenticated;
grant select on table public.about_content to anon, authenticated;

-- usage_statistics: no page reads this table with the anon key.
-- app/api/usage-stats uses the service role, which bypasses RLS.
drop policy if exists "Allow all operations on usage_statistics" on public.usage_statistics;
revoke select, insert, update, delete, truncate, references, trigger on table public.usage_statistics from anon, authenticated;

-- downloads and user_preferences: empty, unused by the app, RLS currently off.
-- Existing policies would not help while RLS is off, and the app has no Supabase Auth.
alter table public.downloads enable row level security;
alter table public.user_preferences enable row level security;

drop policy if exists "Users can insert their own downloads" on public.downloads;
drop policy if exists "Users can update their own downloads" on public.downloads;
drop policy if exists "Users can view their own downloads" on public.downloads;

drop policy if exists "Users can insert their own preferences" on public.user_preferences;
drop policy if exists "Users can update their own preferences" on public.user_preferences;
drop policy if exists "Users can view their own preferences" on public.user_preferences;

revoke select, insert, update, delete, truncate, references, trigger on table public.downloads from anon, authenticated;
revoke select, insert, update, delete, truncate, references, trigger on table public.user_preferences from anon, authenticated;

-- Recreate the two views so they run as the querying role.
drop view if exists public.debt_data_with_sources;
drop view if exists public.latest_debt_by_currency;

create view public.debt_data_with_sources
with (security_invoker = true) as
select
  d.id,
  d.record_date,
  d.currency_code,
  d.total_debt,
  d.debt_currency,
  d.source,
  d.created_at,
  s.country_name,
  s.last_updated,
  s.status
from public.national_debt_data d
left join public.debt_data_sources s on d.currency_code = s.currency_code
order by d.record_date desc;

create view public.latest_debt_by_currency
with (security_invoker = true) as
select distinct on (currency_code)
  currency_code,
  record_date,
  total_debt,
  debt_currency,
  source,
  created_at
from public.national_debt_data
order by currency_code, record_date desc;

revoke all on table public.debt_data_with_sources from anon, authenticated;
revoke all on table public.latest_debt_by_currency from anon, authenticated;
grant select on table public.debt_data_with_sources to anon, authenticated, service_role;
grant select on table public.latest_debt_by_currency to anon, authenticated, service_role;
