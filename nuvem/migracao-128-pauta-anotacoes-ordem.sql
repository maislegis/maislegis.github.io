-- Migração 128 (01/12/2026): Pautas › observação por item e ordem própria.
-- Pedido do usuário: cada item da pauta/relatório tem um campo de observação, e a equipe pode reorganizar a ordem
-- dos itens. O link continua tendo duas versões: a original (limpa, ?limpa=1: ordem e texto como foram gerados,
-- sem marcações) e a salva (com encaminhamento, observações e a nova ordem).
-- Observação fica junto do encaminhamento (encaminhamentos[id] = {s, obs, em}); ordem = lista de chaves dos itens.
-- Segurança: só quem edita o gabinete (gab_edita). Capacidade: observações curtas (até 2.000 caracteres cada),
-- poucos KB por pauta. Sem cron, sem polling.

alter table public.gab_pautas add column if not exists ordem text[];

create or replace function public.pauta_abrir(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas;
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then return null; end if;
  if p.ult_acesso is null or p.ult_acesso < now() - interval '1 minute' then
    update public.gab_pautas set acessos = acessos + 1, ult_acesso = now() where id = p.id;
  end if;
  return jsonb_build_object('tipo', p.tipo, 'origem', p.origem, 'titulo', p.titulo, 'subtitulo', p.subtitulo,
    'data_reuniao', p.data_reuniao, 'parlamentar', coalesce(p.gabinete, p.parlamentar), 'cartoes', p.cartoes, 'quadros', p.quadros,
    'gerado', coalesce(p.atualizado_em, p.criado_em), 'encaminhamentos', p.encaminhamentos, 'ordem', to_jsonb(p.ordem),
    'pode_editar', coalesce(public.gab_edita(p.parlamentar), false));
end $$;
revoke all on function public.pauta_abrir(text) from public;
grant execute on function public.pauta_abrir(text) to anon, authenticated;

-- observação de um item (texto vazio = apaga a observação; o encaminhamento, se houver, continua)
create or replace function public.pauta_observar(p_token text, p_item text, p_obs text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; atual jsonb; novo jsonb; o text := nullif(btrim(coalesce(p_obs, '')), '');
begin
  if o is not null and length(o) > 2000 then raise exception 'observação longa demais (máx. 2.000 caracteres)'; end if;
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  atual := coalesce(p.encaminhamentos -> p_item, '{}'::jsonb);
  atual := case when o is null then atual - 'obs' else atual || jsonb_build_object('obs', o) end;
  novo := case when atual = '{}'::jsonb or atual = jsonb_build_object('em', atual->'em') then p.encaminhamentos - p_item
               else p.encaminhamentos || jsonb_build_object(p_item, atual) end;
  update public.gab_pautas set encaminhamentos = novo where id = p.id;
  return novo;
end $$;
revoke all on function public.pauta_observar(text, text, text) from public;
grant execute on function public.pauta_observar(text, text, text) to authenticated;

-- encaminhamento: agora preserva a observação do item ao marcar/desmarcar
create or replace function public.pauta_encaminhar(p_token text, p_item text, p_status text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; atual jsonb; novo jsonb;
begin
  if p_status is not null and p_status <> '' and p_status not in ('aprovado', 'rejeitado', 'diligencia', 'vista', 'retirado') then
    raise exception 'encaminhamento inválido';
  end if;
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  atual := coalesce(p.encaminhamentos -> p_item, '{}'::jsonb);
  if p_status is null or p_status = '' then atual := atual - 's' - 'em';
  else atual := atual || jsonb_build_object('s', p_status, 'em', now()); end if;
  novo := case when atual = '{}'::jsonb then p.encaminhamentos - p_item else p.encaminhamentos || jsonb_build_object(p_item, atual) end;
  update public.gab_pautas set encaminhamentos = novo where id = p.id;
  return novo;
end $$;
revoke all on function public.pauta_encaminhar(text, text, text) from public;
grant execute on function public.pauta_encaminhar(text, text, text) to authenticated;

-- nova ordem dos itens (lista de chaves); nulo = volta à ordem original
create or replace function public.pauta_ordenar(p_token text, p_ordem text[])
returns void language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas;
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  if p_ordem is not null and cardinality(p_ordem) > 500 then raise exception 'lista grande demais'; end if;
  update public.gab_pautas set ordem = p_ordem where id = p.id;
end $$;
revoke all on function public.pauta_ordenar(text, text[]) from public;
grant execute on function public.pauta_ordenar(text, text[]) to authenticated;
