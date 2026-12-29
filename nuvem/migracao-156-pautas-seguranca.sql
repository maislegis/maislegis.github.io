-- Migração 156 (29/12/2026, pedido do usuário: pesquisar fragilidades de segurança abertas pelas funções novas).
-- 1) Correção da 155: a marcação que veio do e-Legis ("por": "e-Legis") é pública. Se a equipe comentasse ou remarcasse um
--    desses itens, a etiqueta continuava e o comentário/marcação da equipe sairia no link aberto. Conferido antes de
--    aplicar: nenhum caso existia. Agora: a remarcação da equipe tira a etiqueta (volta a ser só da equipe) e, no link
--    aberto, a observação só sai se for um dos quatro textos que a rotina escreve (ferramentas/pautas/encaminhar.mjs).
-- 2) As tabelas do gabinete tinham permissão de escrita para visitante sem login. O RLS já barrava (não há política para
--    visitante); a permissão sai para haver duas travas em vez de uma. Os links de líder e gestor usam funções, não mudam.
-- 3) Duas funções internas da apuração deixam de poder ser chamadas de fora.
create or replace function public.pauta_abrir(p_token text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare p public.gab_pautas; eq boolean; enc jsonb;
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then return null; end if;
  if coalesce((p.reuniao ->> 'so_admin')::boolean, false) and not coalesce(public.sou_admin(), false) then
    return jsonb_build_object('aguardando', true, 'titulo', p.titulo, 'data_reuniao', p.data_reuniao, 'reuniao', p.reuniao - 'so_admin');
  end if;
  if p.ult_acesso is null or p.ult_acesso < now() - interval '1 minute' then
    update public.gab_pautas set acessos = acessos + 1, ult_acesso = now() where id = p.id;
  end if;
  eq := coalesce(public.gab_edita(p.parlamentar), false);
  if eq or p.estrutura = 'Plenário' then enc := p.encaminhamentos;
  else select coalesce(jsonb_object_agg(k,
         case when v ->> 'por' = 'e-Legis' then jsonb_strip_nulls(jsonb_build_object('s', v -> 's', 'em', v -> 'em', 'por', v -> 'por', 'ed', v -> 'ed',
                'obs', case when v ->> 'obs' in ('Parecer contrário aprovado', 'Parecer pela manutenção do veto', 'Parecer pela derrubada do veto', 'Requerimento aprovado') then v -> 'obs' end))
              else jsonb_build_object('ed', v -> 'ed') end), '{}'::jsonb) into enc
       from jsonb_each(coalesce(p.encaminhamentos, '{}'::jsonb)) as x(k, v)
       where jsonb_typeof(v) = 'object' and (v ? 'ed' or v ->> 'por' = 'e-Legis');
  end if;
  return jsonb_build_object('tipo', p.tipo, 'origem', p.origem, 'titulo', p.titulo, 'subtitulo', p.subtitulo,
    'data_reuniao', p.data_reuniao, 'parlamentar', coalesce(p.gabinete, p.parlamentar), 'cartoes', p.cartoes, 'quadros', p.quadros,
    'gerado', coalesce(p.atualizado_em, p.criado_em), 'encaminhamentos', enc,
    'ordem', case when eq or p.estrutura = 'Plenário' then to_jsonb(p.ordem) end,
    'notas', case when eq or p.estrutura = 'Plenário' then to_jsonb(p.notas) end,
    'extras', case when eq or p.estrutura = 'Plenário' then p.extras end,
    'reuniao', p.reuniao, 'pode_editar', eq);
end $function$;

create or replace function public.pauta_encaminhar(p_token text, p_item text, p_status text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare p public.gab_pautas; atual jsonb; novo jsonb;
begin
  if p_status is not null and p_status <> '' and p_status not in ('aprovado', 'rejeitado', 'abstencao', 'diligencia', 'vista', 'retirado',
     'apensado', 'veto_mantido', 'veto_derrubado', 'veto_parcial', 'veto_admissivel', 'veto_inadmissivel') then
    raise exception 'encaminhamento inválido';
  end if;
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  atual := coalesce(p.encaminhamentos -> p_item, '{}'::jsonb) - 'por';
  if p_status is null or p_status = '' then atual := atual - 's' - 'em';
  else atual := atual || jsonb_build_object('s', p_status, 'em', now()); end if;
  novo := case when atual = '{}'::jsonb then p.encaminhamentos - p_item else p.encaminhamentos || jsonb_build_object(p_item, atual) end;
  update public.gab_pautas set encaminhamentos = novo where id = p.id;
  return novo;
end $function$;

do $$ declare t text; begin
  for t in select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relname like 'gab\_%' loop
    execute format('revoke insert, update, delete, truncate on public.%I from anon', t);
  end loop; end $$;

revoke execute on function public.apuracao_chamar_rotina() from public, anon, authenticated;
revoke execute on function public.apuracao_ligar_2026() from public, anon, authenticated;
