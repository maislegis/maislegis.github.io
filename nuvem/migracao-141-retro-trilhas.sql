-- Migração 141 (07/12/2026): trilha escolhida para a retrospectiva de cada deputado (Painel das comissões › Destaques).
-- O usuário troca a música pelo cartão do deputado; a escolha vale para todos que abrirem o link da homenagem.
-- Leitura aberta (a homenagem abre sem login); só o administrador (gab_pode) grava. ~40 linhas, poucos KB.
create table if not exists public.retro_trilhas (
  parlamentar text primary key,          -- nome como no painel (ex.: "Matheus Cadorin")
  musica text not null,
  artista text not null,
  previa text not null,                  -- prévia oficial de 30 s (Apple Music / iTunes)
  link text,                             -- faixa completa no Apple Music
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid()
);
grant select on public.retro_trilhas to anon;
grant select, insert, update, delete on public.retro_trilhas to authenticated;
grant select, insert, update, delete on public.retro_trilhas to service_role;
alter table public.retro_trilhas enable row level security;
drop policy if exists retro_trilhas_ler on public.retro_trilhas;
create policy retro_trilhas_ler on public.retro_trilhas for select to anon, authenticated using (true);
drop policy if exists retro_trilhas_gravar on public.retro_trilhas;
create policy retro_trilhas_gravar on public.retro_trilhas for all to authenticated using ((select public.gab_pode())) with check ((select public.gab_pode()));
