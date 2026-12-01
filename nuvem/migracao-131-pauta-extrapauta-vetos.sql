-- Migração 131 (01/12/2026): Pautas › extrapauta por relator e status novos (apensado e vetos).
-- Pedido do usuário: (1) status "Apensado" junto dos tradicionais e um painel à parte para os vetos
-- (manutenção, derrubada, derrubada parcial); (2) no lugar das anotações finais, um botão "Extrapauta" em cada
-- relator: tipo da proposição, número, ementa e o mesmo status/observação/favorito das outras caixas.
-- Os itens extrapauta ficam em gab_pautas.extras (lista de {k, g, tipo, num, ano, ementa}); o status, a observação
-- e o favorito deles usam as funções que já existem (encaminhamentos[k]).
-- Segurança: só quem edita o gabinete (gab_edita). Capacidade: até 100 itens de ~1 KB (< 100 KB no pior caso, por
-- pauta). Sem cron, sem polling.

alter table public.gab_pautas add column if not exists extras jsonb;

create or replace function public.pauta_encaminhar(p_token text, p_item text, p_status text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; atual jsonb; novo jsonb;
begin
  if p_status is not null and p_status <> '' and p_status not in ('aprovado', 'rejeitado', 'diligencia', 'vista', 'retirado',
     'apensado', 'veto_mantido', 'veto_derrubado', 'veto_parcial') then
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

-- grava a lista inteira de itens extrapauta (nulo ou [] = nenhum)
create or replace function public.pauta_extras(p_token text, p_extras jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; L jsonb;
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  L := coalesce(p_extras, '[]'::jsonb);
  if jsonb_typeof(L) <> 'array' then raise exception 'formato inválido'; end if;
  if jsonb_array_length(L) > 100 then raise exception 'itens demais (máx. 100)'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('k', left(x->>'k', 40), 'g', left(coalesce(x->>'g', ''), 200),
      'tipo', left(x->>'tipo', 10), 'num', left(x->>'num', 10), 'ano', left(x->>'ano', 4), 'ementa', left(coalesce(x->>'ementa', ''), 1500))
      order by o), '[]'::jsonb)
    into L from jsonb_array_elements(L) with ordinality as u(x, o) where coalesce(x->>'k', '') <> '';
  update public.gab_pautas set extras = case when L = '[]'::jsonb then null else L end where id = p.id;
end $$;
revoke all on function public.pauta_extras(text, jsonb) from public;
grant execute on function public.pauta_extras(text, jsonb) to authenticated;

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
    'notas', to_jsonb(p.notas), 'extras', p.extras, 'pode_editar', coalesce(public.gab_edita(p.parlamentar), false));
end $$;
revoke all on function public.pauta_abrir(text) from public;
grant execute on function public.pauta_abrir(text) to anon, authenticated;
