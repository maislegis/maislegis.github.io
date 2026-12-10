-- Migração 151 (10/12/2026): observações internas (indicações) da homenagem de cada deputado.
-- Ficam separadas de retro_ajustes (migração 150, leitura aberta) porque NÃO podem ser lidas por quem abre o link:
-- aqui só o administrador (gab_pode) lê e grava. notas: { "<chave da tela>": "texto" }. ~40 linhas, poucos KB.
create table if not exists public.retro_notas (
  parlamentar text primary key,
  notas jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid()
);
grant select, insert, update, delete on public.retro_notas to authenticated;
grant select, insert, update, delete on public.retro_notas to service_role;
alter table public.retro_notas enable row level security;
drop policy if exists retro_notas_admin on public.retro_notas;
create policy retro_notas_admin on public.retro_notas for all to authenticated using ((select public.gab_pode())) with check ((select public.gab_pode()));
