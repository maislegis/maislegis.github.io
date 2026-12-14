-- Migração 153 (14/12/2026): pauta guardada só para o administrador.
-- Pedido do usuário: a pauta da Reunião Conjunta de 15/12 (enviada pela Coordenadoria antes de a ALESC publicar) fica
-- "aguardando" para quem não é administrador, inclusive pelo link pauta.html?c=. Marca: gab_pautas.reuniao.so_admin = true.
-- Quem não é admin recebe só {aguardando, titulo, data_reuniao, reuniao}, sem as matérias. Para liberar, apagar a marca:
--   update gab_pautas set reuniao = reuniao - 'so_admin' where token = '...';
-- Capacidade: nada novo gravado; uma consulta a admins por abertura de pauta marcada.
create or replace function public.pauta_abrir(p_token text)
 returns jsonb language plpgsql security definer set search_path to 'public'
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
  else select coalesce(jsonb_object_agg(k, jsonb_build_object('ed', v -> 'ed')), '{}'::jsonb) into enc
       from jsonb_each(coalesce(p.encaminhamentos, '{}'::jsonb)) as x(k, v) where jsonb_typeof(v) = 'object' and v ? 'ed';
  end if;
  return jsonb_build_object('tipo', p.tipo, 'origem', p.origem, 'titulo', p.titulo, 'subtitulo', p.subtitulo,
    'data_reuniao', p.data_reuniao, 'parlamentar', coalesce(p.gabinete, p.parlamentar), 'cartoes', p.cartoes, 'quadros', p.quadros,
    'gerado', coalesce(p.atualizado_em, p.criado_em), 'encaminhamentos', enc,
    'ordem', case when eq or p.estrutura = 'Plenário' then to_jsonb(p.ordem) end,
    'notas', case when eq or p.estrutura = 'Plenário' then to_jsonb(p.notas) end,
    'extras', case when eq or p.estrutura = 'Plenário' then p.extras end,
    'reuniao', p.reuniao, 'pode_editar', eq);
end $function$;

update public.gab_pautas set reuniao = coalesce(reuniao, '{}'::jsonb) || '{"so_admin": true}'::jsonb
 where token = 'mnUqO-stdIjm3FQs8E4fCqgu';
