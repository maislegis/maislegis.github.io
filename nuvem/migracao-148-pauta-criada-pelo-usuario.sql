-- 148 · Reunião criada pelo usuário na Pauta da Semana (09/12/2026, pedido do usuário)
-- Na Pauta da Semana (painel/pautas-semana.html), o botão "+" deixa qualquer pessoa cadastrada criar a sua própria
-- reunião (comissão, data, horário, local, relatores e matérias). A pauta é gravada em gab_pautas com o mesmo formato
-- das pautas do Gabinete (o link pauta.html?c=… abre sem login, igual às outras), num espaço só dela:
-- parlamentar = 'u:' || id do perfil. Só ela vê a reunião na sua lista; quem recebe o link só abre.
-- Como: gab_papel passa a dizer 'responsavel' quando o espaço é o da própria pessoa. Assim as regras que já existem
-- (RLS de gab_pautas por gab_edita, anotações e encaminhamentos em pauta.html) valem para a dona da pauta sem
-- política nova. Os espaços dos gabinetes (número do parlamentar) não mudam: 'u:<uuid>' nunca coincide com eles,
-- e as vistas anteriores (pauta_vistas_anteriores) só olham pautas do mesmo espaço.
-- Tamanho (REGRA DE OURO): ~20 KB por pauta criada; 100 pautas de usuários ≈ 2 MB (0,4% dos 500 MB). Sem cron.
create or replace function public.gab_papel(p text) returns text
language sql stable security definer set search_path = public as $$
  select case when exists (select 1 from public.admins where perfil_id = (select auth.uid())) then 'responsavel'
    when p = 'u:' || (select auth.uid())::text then 'responsavel'
    else (select e.papel from public.gab_equipe e where e.parlamentar = p and e.perfil_id = (select auth.uid()) and e.status = 'ativo' limit 1) end;
$$;
revoke all on function public.gab_papel(text) from public, anon;
grant execute on function public.gab_papel(text) to authenticated;
