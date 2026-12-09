-- 146 (09/12/2026): devolução de vista como regra mestre (pedido do usuário). Até aqui a pauta só marcava "Devolução de
-- vista" quando o PDF da ALESC dizia; a vista marcada pela equipe numa reunião anterior (encaminhamento s='vista', com quem
-- pediu em vq) não era levada para a pauta seguinte. Caso real: PL 230/2026, vista da Dep. Luciane Carminatti na CTASP de
-- 02/12, de volta na CTASP de 09/12 sem a etiqueta.
-- pauta_vistas_anteriores(token): para cada item desta pauta, olha a reunião anterior mais recente (até 120 dias) da mesma
-- estrutura (ou, se esta for conjunta, de qualquer conjunta) do mesmo gabinete em que o item apareceu; se ali ele ficou em
-- vista, devolve { item: { vq, em, rel, titulo } }. Só leitura, sem tabela nova; resposta de poucos bytes.
create or replace function public.pauta_vistas_anteriores(p_token text)
 returns jsonb
 language sql
 stable
 security definer
 set search_path to 'public'
as $function$
  with p as (select * from public.gab_pautas where token = p_token),
  itens as (select coalesce(x->>'id', x->>'n') k from p, jsonb_array_elements(coalesce(p.cartoes, '[]'::jsonb)) x),
  ant as (
    select distinct on (i.k) i.k, a.encaminhamentos -> i.k enc, a.data_reuniao, a.titulo,
           (select y->>'grupo' from jsonb_array_elements(a.cartoes) y where coalesce(y->>'id', y->>'n') = i.k limit 1) grupo
    from p, itens i join public.gab_pautas a on true
    where a.id <> p.id and a.parlamentar = p.parlamentar and a.tipo = 'pauta'
      and a.data_reuniao < p.data_reuniao and a.data_reuniao > p.data_reuniao - interval '120 days'
      and (a.estrutura = p.estrutura or (p.estrutura ilike '%conjunta%' and a.estrutura ilike '%conjunta%'))
      and exists (select 1 from jsonb_array_elements(a.cartoes) y where coalesce(y->>'id', y->>'n') = i.k)
    order by i.k, a.data_reuniao desc)
  select coalesce(jsonb_object_agg(k, jsonb_build_object('vq', enc->'vq', 'em', data_reuniao, 'rel', grupo, 'titulo', titulo)), '{}'::jsonb)
  from ant where enc->>'s' = 'vista';
$function$;
revoke all on function public.pauta_vistas_anteriores(text) from public;
grant execute on function public.pauta_vistas_anteriores(text) to anon, authenticated;
