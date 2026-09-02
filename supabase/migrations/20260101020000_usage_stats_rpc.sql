-- AI Workspace — usage stats RPC (optional, for performance)
-- If this fails to install, getUserUsageStats falls back to a client-side aggregation.

create or replace function public.get_user_usage_stats(
  p_user_id uuid,
  p_since timestamptz
)
returns table (date date, count bigint)
language sql
security definer set search_path = public
as $$
  select
    date_trunc('day', created_at)::date as date,
    count(*) as count
  from public.usage_events
  where user_id = p_user_id
    and event_type = 'prompt'
    and created_at >= p_since
  group by 1
  order by 1;
$$;

-- Allow authenticated users to call this for their own user_id
-- (RLS already restricts the underlying table; this just exposes the aggregate.)
revoke all on function public.get_user_usage_stats(uuid, timestamptz) from public;
grant execute on function public.get_user_usage_stats(uuid, timestamptz) to authenticated, service_role;
