-- 147 (09/12/2026): a devolução de vista (migração 146) falhou no PLC 30 e no PLC 31/2026 da Conjunta de 09/12.
-- 1) A pauta de 09/12 foi montada sem estrutura (conjunta sem lista de comissões; corrigido no Gabinete em 08/12) e a função
--    exigia estrutura igual ou "conjunta" nos dois lados; agora usa estrutura, ou o nome da reunião, ou o título.
-- 2) Item incluído como extrapauta na reunião anterior (PLC 31 em 08/12) fica em "extras", com chave própria e sem o código
--    do e-Legis; agora os itens também casam pelo número normalizado (PLC 31/2026 = PLC 0031/2026).
-- Só leitura; mesma resposta curta.
create or replace function public.pauta_vistas_anteriores(p_token text)
 returns jsonb
 language sql
 stable
 security definer
 set search_path to 'public'
as $function$
  with p as (select *, coalesce(estrutura, reuniao->>'t', titulo) est from public.gab_pautas where token = p_token),
  itens as (select coalesce(x->>'id', x->>'n') k,
      (select upper(m[1]) || ' ' || (m[2])::int || '/' || m[3] from regexp_match(coalesce(x->>'n', ''), '^([A-Za-z.]+)\s*0*(\d+)/(\d{4})') m) num
    from p, jsonb_array_elements(coalesce(p.cartoes, '[]'::jsonb)) x),
  ants as (select a.*, coalesce(a.estrutura, a.reuniao->>'t', a.titulo) est from public.gab_pautas a, p
    where a.id <> p.id and a.parlamentar = p.parlamentar and a.tipo = 'pauta'
      and a.data_reuniao < p.data_reuniao and a.data_reuniao > p.data_reuniao - interval '120 days'),
  aitens as (
    select a.id, a.data_reuniao, a.titulo, a.encaminhamentos, coalesce(y->>'id', y->>'n') k, y->>'grupo' grupo,
      (select upper(m[1]) || ' ' || (m[2])::int || '/' || m[3] from regexp_match(coalesce(y->>'n', ''), '^([A-Za-z.]+)\s*0*(\d+)/(\d{4})') m) num
    from ants a, p, jsonb_array_elements(coalesce(a.cartoes, '[]'::jsonb)) y
    where a.est = p.est or (p.est ilike '%conjunta%' and a.est ilike '%conjunta%')
    union all
    select a.id, a.data_reuniao, a.titulo, a.encaminhamentos, z->>'k', null,
      upper(z->>'tipo') || ' ' || (nullif(regexp_replace(coalesce(z->>'num', ''), '\D', '', 'g'), ''))::int || '/' || (z->>'ano')
    from ants a, p, jsonb_array_elements(coalesce(a.extras, '[]'::jsonb)) z
    where a.est = p.est or (p.est ilike '%conjunta%' and a.est ilike '%conjunta%')),
  ant as (
    select distinct on (i.k) i.k, x.encaminhamentos -> x.k enc, x.data_reuniao, x.titulo, x.grupo
    from itens i join aitens x on x.k = i.k or (i.num is not null and x.num = i.num)
    order by i.k, x.data_reuniao desc)
  select coalesce(jsonb_object_agg(k, jsonb_build_object('vq', enc->'vq', 'em', data_reuniao, 'rel', grupo, 'titulo', titulo)), '{}'::jsonb)
  from ant where enc->>'s' = 'vista';
$function$;
revoke all on function public.pauta_vistas_anteriores(text) from public;
grant execute on function public.pauta_vistas_anteriores(text) to anon, authenticated;
