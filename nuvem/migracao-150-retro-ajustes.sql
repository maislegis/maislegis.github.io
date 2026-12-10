-- Migração 150 (10/12/2026): ajustes da homenagem de cada deputado (Painel das comissões › Destaques).
-- O administrador abre o cartão do deputado e ajusta cada tela da homenagem: texto e esconder. As observações internas
-- ficam em retro_notas (migração 151), que só o administrador lê.
-- Os itens não ajustados continuam automáticos (se atualizam com os dados). A música segue em retro_trilhas (migração 141).
-- itens: { "<chave da tela>": { "oculto": bool, "k": rótulo, "b": número/título grande, "t": frase, "s": linha de baixo } }
-- Leitura aberta (a homenagem abre sem login); só o administrador (gab_pode) grava. ~40 linhas, ~2 KB cada (~80 KB).
create table if not exists public.retro_ajustes (
  parlamentar text primary key,          -- nome como no painel (ex.: "Matheus Cadorin")
  itens jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid()
);
grant select on public.retro_ajustes to anon;
grant select, insert, update, delete on public.retro_ajustes to authenticated;
grant select, insert, update, delete on public.retro_ajustes to service_role;
alter table public.retro_ajustes enable row level security;
drop policy if exists retro_ajustes_ler on public.retro_ajustes;
create policy retro_ajustes_ler on public.retro_ajustes for select to anon, authenticated using (true);
drop policy if exists retro_ajustes_gravar on public.retro_ajustes;
create policy retro_ajustes_gravar on public.retro_ajustes for all to authenticated using ((select public.gab_pode())) with check ((select public.gab_pode()));
