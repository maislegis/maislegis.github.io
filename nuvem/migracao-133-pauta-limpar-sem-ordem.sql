-- Migração 133 (01/12/2026): Pautas › borracha só apaga as seleções.
-- Pedido do usuário: a ordem original virou um botão próprio ("Reset", com confirmação) no painel de ferramentas;
-- a borracha passa a apagar só as seleções (encaminhamentos, observações e favoritos) e mantém a ordem.
-- Segurança: só quem edita o gabinete (gab_edita). Capacidade: nenhuma. Sem cron, sem polling.

create or replace function public.pauta_limpar(p_token text)
returns void language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas;
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  update public.gab_pautas set encaminhamentos = '{}'::jsonb where id = p.id;
end $$;
revoke all on function public.pauta_limpar(text) from public;
grant execute on function public.pauta_limpar(text) to authenticated;
