-- Pachequinho na nuvem (Supabase): perfis, quem segue quem, progresso e ranking.
-- Como usar: Supabase → SQL Editor → cole este arquivo inteiro → Run. Pode rodar de novo sem estragar nada.
-- Segurança: tudo com RLS. Qualquer pessoa logada lê perfis e quem segue quem (é o ranking);
-- cada um só escreve o próprio perfil, só segue em nome próprio e só enxerga o próprio progresso.

-- ---------- tabelas ----------

create table if not exists public.perfil (
  id            uuid primary key references auth.users (id) on delete cascade,
  usuario       text not null unique check (usuario ~ '^[a-z0-9_]{3,20}$'),
  nome          text not null check (char_length(btrim(nome)) between 1 and 30),
  avatar        jsonb not null default '{}'::jsonb
                check (jsonb_typeof(avatar) = 'object' and pg_column_size(avatar) < 2000),
  xp_total      integer not null default 0 check (xp_total between 0 and 1000000),
  xp_semana     integer not null default 0 check (xp_semana between 0 and 50000),
  semana        date not null default current_date,
  sequencia     integer not null default 0 check (sequencia between 0 and 10000),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.segue (
  seguidor  uuid not null references public.perfil (id) on delete cascade,
  seguido   uuid not null references public.perfil (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (seguidor, seguido),
  check (seguidor <> seguido)
);
create index if not exists segue_seguido_idx on public.segue (seguido);

create table if not exists public.progresso (
  id            uuid primary key references auth.users (id) on delete cascade,
  dados         jsonb not null check (jsonb_typeof(dados) = 'object' and pg_column_size(dados) < 2000000),
  atualizado_em timestamptz not null default now()
);

-- O @usuario não muda depois de criado; atualizado_em é sempre do servidor.
create or replace function public.perfil_antes_de_atualizar() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.usuario <> old.usuario then
    raise exception 'o @usuario não pode ser trocado';
  end if;
  new.criado_em := old.criado_em;
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists perfil_antes_de_atualizar on public.perfil;
create trigger perfil_antes_de_atualizar before update on public.perfil
  for each row execute function public.perfil_antes_de_atualizar();

-- ---------- RLS ----------

alter table public.perfil enable row level security;
alter table public.segue enable row level security;
alter table public.progresso enable row level security;

drop policy if exists perfil_ler on public.perfil;
create policy perfil_ler on public.perfil for select to authenticated using (true);
drop policy if exists perfil_criar on public.perfil;
create policy perfil_criar on public.perfil for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists perfil_editar on public.perfil;
create policy perfil_editar on public.perfil for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists segue_ler on public.segue;
create policy segue_ler on public.segue for select to authenticated using (true);
drop policy if exists segue_criar on public.segue;
create policy segue_criar on public.segue for insert to authenticated with check (seguidor = (select auth.uid()));
drop policy if exists segue_apagar on public.segue;
create policy segue_apagar on public.segue for delete to authenticated using (seguidor = (select auth.uid()));

drop policy if exists progresso_dono on public.progresso;
create policy progresso_dono on public.progresso for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Visitante sem login não vê nada.
revoke all on public.perfil, public.segue, public.progresso from anon;

-- ---------- ranking ----------
-- XP da semana só vale se foi gravado nesta semana (segunda-feira, horário de Brasília).
create or replace view public.ranking with (security_invoker = true) as
select p.id, p.usuario, p.nome, p.avatar, p.xp_total, p.sequencia,
       case when p.semana = date_trunc('week', now() at time zone 'America/Sao_Paulo')::date
            then p.xp_semana else 0 end as xp_semana,
       (select count(*) from public.segue s where s.seguido = p.id) as seguidores
from public.perfil p;

revoke all on public.ranking from anon;
grant select on public.ranking to authenticated;
