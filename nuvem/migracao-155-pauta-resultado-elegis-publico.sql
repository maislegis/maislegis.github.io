-- Migração 155 (22/12/2026, pedido do usuário: "Sim, mostrar"): o resultado das pautas de comissão que veio do e-Legis
-- passa a aparecer também para quem abre o link da pauta sem login.
-- Contexto: em 21-22/12/2026 as pautas de fev a dez/2026 foram montadas e marcadas automaticamente
-- (ferramentas/pautas/encaminhar.mjs) com o registro do e-Legis no dia da reunião; essas marcações levam "por": "e-Legis".
-- Antes, pauta_abrir só entregava os encaminhamentos à equipe do gabinete (gab_edita) e no Plenário; o público via só
-- as edições ('ed'). Agora o público vê também os encaminhamentos com "por" = "e-Legis" (informação pública), só com
-- situação, observação e data. As marcações feitas pela equipe continuam visíveis só para a equipe.
-- Nenhuma tabela nova; só a função (sem GRANT novo).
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
         case when v ->> 'por' = 'e-Legis' then jsonb_strip_nulls(jsonb_build_object('s', v -> 's', 'obs', v -> 'obs', 'em', v -> 'em', 'por', v -> 'por', 'ed', v -> 'ed'))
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
