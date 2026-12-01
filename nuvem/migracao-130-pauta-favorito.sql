-- Migração 130 (01/12/2026): Pautas › favoritar item.
-- Pedido do usuário: no mini painel de cada item (encaminhamento, link do e-Legis) há "favoritar"; o item favorito
-- fica com a etiqueta em destaque. Guardado junto das anotações do item (encaminhamentos[id].fav = true).
-- Segurança: só quem edita o gabinete (gab_edita). Capacidade: ~12 bytes por item. Sem cron, sem polling.

create or replace function public.pauta_favoritar(p_token text, p_item text, p_fav boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; atual jsonb; novo jsonb;
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  atual := coalesce(p.encaminhamentos -> p_item, '{}'::jsonb);
  atual := case when coalesce(p_fav, false) then atual || '{"fav": true}'::jsonb else atual - 'fav' end;
  novo := case when atual = '{}'::jsonb then p.encaminhamentos - p_item else p.encaminhamentos || jsonb_build_object(p_item, atual) end;
  update public.gab_pautas set encaminhamentos = novo where id = p.id;
  return novo;
end $$;
revoke all on function public.pauta_favoritar(text, text, boolean) from public;
grant execute on function public.pauta_favoritar(text, text, boolean) to authenticated;
