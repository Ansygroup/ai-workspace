-- AI Workspace — workspace_members (team seats) migration
-- Idempotent: safe to re-run.

-- ─── workspace_members ────────────────────────────────────────
-- A workspace can have multiple users (team seats).
-- Roles: 'owner' | 'admin' | 'member'
-- - owner: full control, can delete workspace, manage billing
-- - admin: can invite/remove members, create projects
-- - member: can read + create their own projects, chat
create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  invited_by uuid references auth.users(id) on delete set null,
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique (workspace_id, user_id)
);
create index if not exists workspace_members_workspace_idx on public.workspace_members(workspace_id);
create index if not exists workspace_members_user_idx on public.workspace_members(user_id);

-- Backfill: every existing workspace becomes its owner's "owner" membership
insert into public.workspace_members (workspace_id, user_id, role, accepted_at)
select id, owner_id, 'owner', now() from public.workspaces
on conflict (workspace_id, user_id) do nothing;

-- ─── invites (optional: email-based invites) ──────────────────
-- Token-based, no auth required to redeem. Owner sends link, recipient clicks.
create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role text not null default 'member' check (role in ('admin', 'member')),
  token text not null unique,
  invited_by uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists workspace_invites_workspace_idx on public.workspace_invites(workspace_id);
create index if not exists workspace_invites_token_idx on public.workspace_invites(token);

-- ─── RLS ─────────────────────────────────────────────────────
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;

-- workspace_members: members can see other members of their own workspace
drop policy if exists "wm_select_members" on public.workspace_members;
create policy "wm_select_members" on public.workspace_members
  for select using (
    exists (
      select 1 from public.workspace_members wm2
      where wm2.workspace_id = workspace_members.workspace_id
        and wm2.user_id = auth.uid()
    )
  );

-- workspace_members: only owners can insert (admins can too, but we keep it simple here)
drop policy if exists "wm_insert_owner" on public.workspace_members;
create policy "wm_insert_owner" on public.workspace_members
  for insert with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner_id = auth.uid()
    )
  );

drop policy if exists "wm_delete_owner" on public.workspace_members;
create policy "wm_delete_owner" on public.workspace_members
  for delete using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner_id = auth.uid()
    )
  );

-- workspace_invites: only owners can see/create invites for their workspaces
drop policy if exists "wi_select_owner" on public.workspace_invites;
create policy "wi_select_owner" on public.workspace_invites
  for select using (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner_id = auth.uid()
    )
  );

drop policy if exists "wi_insert_owner" on public.workspace_invites;
create policy "wi_insert_owner" on public.workspace_invites
  for insert with check (
    exists (
      select 1 from public.workspaces w
      where w.id = workspace_id and w.owner_id = auth.uid()
    )
  );
-- (Redeeming an invite happens via service role, so no insert policy for non-owners needed.)

-- updated_at trigger
drop trigger if exists touch_workspace_members on public.workspace_members;
-- (workspace_members has no updated_at column, so no trigger needed)
