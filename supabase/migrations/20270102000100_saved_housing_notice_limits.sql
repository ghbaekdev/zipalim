-- Signed-in accounts can call the data API directly, so the size of a saved notice and
-- the number per account are limited here, not only in the app.
-- The longest published values on 2027-01-02: title 87, location 220, url 278, snapshot 344.
alter table public.saved_housing_notices
  add constraint saved_housing_notices_size check (
    char_length(notice_slug) <= 64
    and char_length(title) <= 500
    and char_length(location) <= 2000
    and (official_url is null or char_length(official_url) <= 2048)
    and (official_snapshot is null or octet_length(official_snapshot::text) <= 16384)
  );

create function account_private.limit_saved_housing_notices()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  -- One insert at a time per account, so parallel requests cannot pass the limit together.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.user_id::text, 20270102)
  );
  -- Saving a notice again is ignored by the app's upsert and must not fail at the limit.
  if not exists (
    select 1 from public.saved_housing_notices
      where user_id = new.user_id and notice_slug = new.notice_slug
  ) and (
    select count(*) from public.saved_housing_notices where user_id = new.user_id
  ) >= 1000 then
    raise check_violation using message = 'Too many saved notices';
  end if;
  return new;
end;
$$;
revoke all on function account_private.limit_saved_housing_notices()
  from public, anon, authenticated, service_role;

-- Triggers run in name order, so the active-owner check still comes first.
create trigger saved_housing_notices_row_limit
  before insert on public.saved_housing_notices
  for each row execute function account_private.limit_saved_housing_notices();
