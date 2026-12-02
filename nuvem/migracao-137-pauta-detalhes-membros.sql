-- Migração 137 (02/12/2026): Pautas › detalhes do encaminhamento e situação dos membros da comissão.
-- Pedido do usuário:
--  · Aprovado → "com emenda?" e o tipo de emenda (aparece na etiqueta do item);
--  · Vista → quais membros pediram vista;
--  · Diligência → órgão/entidade, se já houve resposta e o resumo da resposta;
--  · legenda dos membros da comissão (mesmo os que não relatam), com ausência e substituição — a barra de andamento passa a
--    descontar os itens de relator ausente.
-- Detalhes ficam em encaminhamentos[item] (chaves ema, vq, dl; até 4 KB); membros em encaminhamentos['_membros'] (até 8 KB).
-- Só quem edita o gabinete (gab_edita). Capacidade: poucos KB por pauta. Sem cron, sem polling.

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
  atual := coalesce(p.encaminhamentos -> p_item, '{}'::jsonb) - 'ema' - 'vq' - 'dl';
  atual := atual || jsonb_strip_nulls(jsonb_build_object('ema', d -> 'ema', 'vq', d -> 'vq', 'dl', d -> 'dl'));
  novo := case when atual = '{}'::jsonb then p.encaminhamentos - p_item else p.encaminhamentos || jsonb_build_object(p_item, atual) end;
  update public.gab_pautas set encaminhamentos = novo where id = p.id;
  return novo;
end $$;
revoke all on function public.pauta_detalhe(text, text, jsonb) from public;
revoke execute on function public.pauta_detalhe(text, text, jsonb) from anon;
grant execute on function public.pauta_detalhe(text, text, jsonb) to authenticated;

create or replace function public.pauta_membros(p_token text, p_mb jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; novo jsonb;
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  if p_mb is not null and length(p_mb::text) > 8000 then raise exception 'lista grande demais'; end if;
  novo := case when p_mb is null or p_mb = '{}'::jsonb then p.encaminhamentos - '_membros' else p.encaminhamentos || jsonb_build_object('_membros', p_mb) end;
  update public.gab_pautas set encaminhamentos = novo where id = p.id;
  return novo;
end $$;
revoke all on function public.pauta_membros(text, jsonb) from public;
revoke execute on function public.pauta_membros(text, jsonb) from anon;
grant execute on function public.pauta_membros(text, jsonb) to authenticated;
