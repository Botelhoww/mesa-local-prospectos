create type public.app_role as enum ('admin','member');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Ver próprio papel" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.is_team_member(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id)
$$;
revoke execute on function public.is_team_member(uuid) from public, anon;
grant execute on function public.is_team_member(uuid) to authenticated, service_role;

insert into public.user_roles (user_id, role) select id, 'admin' from auth.users where email = 'prospecao@midiasb.com.br';

drop policy "Autenticados gerenciam leads" on public.leads;
drop policy "Autenticados gerenciam interacoes" on public.interacoes;
drop policy "Autenticados gerenciam buscas" on public.buscas;
create policy "Equipe gerencia leads" on public.leads for all to authenticated using ((select public.is_team_member((select auth.uid())))) with check ((select public.is_team_member((select auth.uid()))));
create policy "Equipe gerencia interacoes" on public.interacoes for all to authenticated using ((select public.is_team_member((select auth.uid())))) with check ((select public.is_team_member((select auth.uid()))));
create policy "Equipe gerencia buscas" on public.buscas for all to authenticated using ((select public.is_team_member((select auth.uid())))) with check ((select public.is_team_member((select auth.uid()))));