-- Migração 123 (29/11/2026): emenda desativada.
-- Pedido do usuário: na planilha do gabinete, um botão "Desativar" tira a emenda da relação sem apagar; dá para
-- reativar depois. Desativada não conta (cota, totais, quadro, documento) e não aparece nos links do gestor, do líder
-- e do contato. O número fixo (migração 122) continua o mesmo.
-- Capacidade: 1 coluna (timestamptz, nula = ativa) em ~100 linhas. Nada de cron, nada de tráfego novo.

alter table public.gab_itens add column if not exists desativado_em timestamptz;

-- emendas do link do líder/contato: desativada sai (e, por isso, também não pode ser editada pelo link)
create or replace function public.link_itens_atuais(l public.gab_links)
returns uuid[] language sql stable security definer set search_path = public as $$
  select case
    when l.lideranca is null then coalesce((select array_agg(i.id order by array_position(l.itens, i.id))
      from public.gab_itens i where i.id = any(l.itens) and i.desativado_em is null), '{}'::uuid[])
    else coalesce((select array_agg(i.id order by coalesce(array_position(l.itens, i.id), 100000), i.criado_em, i.id)
      from public.gab_itens i
      where i.lista_id = l.lista_id and i.desativado_em is null and (i.municipio is not null or coalesce(i.valor, 0) > 0)
        and case when l.lideranca like 'contato:%'
          then substr(l.lideranca, 9) = any(regexp_split_to_array(coalesce(i.contato, ''), '\s*,\s*'))
          else i.lideranca = l.lideranca end), '{}'::uuid[])
  end
$$;
revoke all on function public.link_itens_atuais(public.gab_links) from public, anon, authenticated;

-- link do gestor: desativada sai da lista
create or replace function public.gestor_abrir(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare l public.gab_links; li public.gab_listas;
begin
  select * into l from public.gab_links where token = p_token and tipo = 'gestor';
  if not found then return null; end if;
  select * into li from public.gab_listas where id = l.lista_id;
  if l.ult_acesso is null or l.ult_acesso < now() - interval '1 minute' then
    update public.gab_links set acessos = acessos + 1, ult_acesso = now(), aberto_em = coalesce(aberto_em, now()) where id = l.id;
  end if;
  return jsonb_build_object(
    'nome', l.nome, 'titulo', l.titulo, 'prazo', l.prazo, 'enviado_em', l.enviado_em, 'cota', l.cota,
    'lista', coalesce(li.origem, li.apelido),
    'aberto', not l.fechado and now() < l.prazo,
    'itens', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'num', i.num, 'municipio', i.municipio, 'objeto', i.objeto, 'area', i.area,
        'natureza', i.natureza, 'valor', i.valor, 'lideranca', i.lideranca, 'contato', i.contato, 'justificativa', i.justificativa,
        'benef_tipo', i.benef_tipo, 'razao_social', coalesce(i.razao_social, case when i.benef_tipo = 'ent' then i.beneficiario end), 'cnpj', i.cnpj,
        'nota_lider', i.nota_lider, 'nota_gestor', i.nota_gestor, 'nota_gestor_em', i.nota_gestor_em, 'parecer_gestor', i.parecer_gestor,
        'etq', case when i.marca is null then null else jsonb_build_object('n', i.marca, 'c',
          (select e->>'c' from jsonb_array_elements(coalesce(li.regras->'etiquetas', '[]'::jsonb)) e where e->>'n' = i.marca limit 1)) end)
        order by i.num nulls last, i.criado_em, i.id)
        from public.gab_itens i where i.lista_id = l.lista_id and i.desativado_em is null and (i.municipio is not null or coalesce(i.valor, 0) > 0)), '[]'::jsonb),
    'pendentes', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'acao', p.acao, 'item_id', p.item_id, 'dados', p.dados,
        'enviado_em', p.atualizado_em) order by p.atualizado_em)
        from public.gab_link_propostas p where p.link_id = l.id and p.status = 'enviado'), '[]'::jsonb));
end $$;
