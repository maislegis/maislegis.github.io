-- Migração 138 (02/12/2026): Pautas › "Apensado" passa a registrar a qual proposição o item foi apensado (pedido do usuário:
-- "o apensado deve ter a mesma função da Dil. e abrir o campo para o usuário inscrever o PL"). Guarda em
-- encaminhamentos[item].ap (texto curto, ex.: "PL 0123/2026"), junto de ema/vq/dl. Capacidade: bytes por item. Sem cron.
create or replace function public.pauta_detalhe(p_token text, p_item text, p_det jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; atual jsonb; novo jsonb; d jsonb;
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  if p_item = '_membros' then raise exception 'item inválido'; end if;
  d := coalesce(p_det, '{}'::jsonb);
  if length(d::text) > 4000 then raise exception 'detalhes grandes demais'; end if;
  atual := coalesce(p.encaminhamentos -> p_item, '{}'::jsonb) - 'ema' - 'vq' - 'dl' - 'ap';
  atual := atual || jsonb_strip_nulls(jsonb_build_object('ema', d -> 'ema', 'vq', d -> 'vq', 'dl', d -> 'dl', 'ap', d -> 'ap'));
  novo := case when atual = '{}'::jsonb then p.encaminhamentos - p_item else p.encaminhamentos || jsonb_build_object(p_item, atual) end;
  update public.gab_pautas set encaminhamentos = novo where id = p.id;
  return novo;
end $$;
revoke all on function public.pauta_detalhe(text, text, jsonb) from public;
revoke execute on function public.pauta_detalhe(text, text, jsonb) from anon;
grant execute on function public.pauta_detalhe(text, text, jsonb) to authenticated;
