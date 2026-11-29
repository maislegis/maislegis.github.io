-- Migração 122 (29/11/2026): número fixo de cada emenda, pela ordem de criação.
-- Problema: nenhuma tela guardava o número — ele era a posição na lista. 87 das 95 emendas da LOA 2027 foram criadas
-- no mesmo instante (importação da planilha Controle em 19/11), então no empate a planilha do gabinete mostrava uma
-- ordem que mudava a cada edição e o link do gestor desempatava pelo código interno: o mesmo número apontava para
-- emendas diferentes em cada tela.
-- Agora: coluna gab_itens.num, preenchida uma vez pela ordem de criação (criado_em; no empate da importação, a linha
-- da planilha Controle anotada na observação; por fim o id). Emenda nova recebe o próximo número da sua lista
-- (gatilho). O número não muda com edição; emenda apagada deixa o número vago (não renumera). Gestor e líder recebem
-- o num e ordenam por ele.
-- Capacidade: 1 coluna inteira em ~100 linhas (< 1 KB). Nada de cron, nada de tráfego novo; o gatilho roda só no INSERT
-- (ou quando a emenda muda de lista).

alter table public.gab_itens add column if not exists num integer;

with o as (
  select id, row_number() over (partition by lista_id
           order by criado_em, (regexp_match(coalesce(observacao, ''), 'linha (\d+)'))[1]::int nulls last, id) n
  from public.gab_itens where lista_id is not null)
update public.gab_itens i set num = o.n from o where o.id = i.id and i.num is null;

create or replace function public.gab_itens_num()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.lista_id is null then return new; end if;
  if tg_op = 'UPDATE' and new.lista_id is not distinct from old.lista_id then return new; end if;
  if tg_op = 'INSERT' and new.num is not null then return new; end if;
  perform pg_advisory_xact_lock(hashtext('gab_itens_num:' || new.lista_id::text));
  select coalesce(max(num), 0) + 1 into new.num from public.gab_itens where lista_id = new.lista_id;
  return new;
end $$;
revoke all on function public.gab_itens_num() from public, anon, authenticated;

drop trigger if exists gab_itens_num on public.gab_itens;
create trigger gab_itens_num before insert or update of lista_id on public.gab_itens
  for each row execute function public.gab_itens_num();

create index if not exists gab_itens_lista_num on public.gab_itens (lista_id, num);

-- link do gestor: devolve o número e ordena por ele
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
        from public.gab_itens i where i.lista_id = l.lista_id and (i.municipio is not null or coalesce(i.valor, 0) > 0)), '[]'::jsonb),
    'pendentes', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'acao', p.acao, 'item_id', p.item_id, 'dados', p.dados,
        'enviado_em', p.atualizado_em) order by p.atualizado_em)
        from public.gab_link_propostas p where p.link_id = l.id and p.status = 'enviado'), '[]'::jsonb));
end $$;

-- link do líder/contato: devolve o número e ordena por ele
create or replace function public.link_abrir(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare l public.gab_links; li public.gab_listas; ids uuid[];
begin
  select * into l from public.gab_links where token = p_token;
  if not found then return null; end if;
  select * into li from public.gab_listas where id = l.lista_id;
  ids := public.link_itens_atuais(l);
  if l.ult_acesso is null or l.ult_acesso < now() - interval '1 minute' then
    update public.gab_links set acessos = acessos + 1, ult_acesso = now(), aberto_em = coalesce(aberto_em, now()) where id = l.id;
  end if;
  return jsonb_build_object(
    'nome', l.nome, 'titulo', l.titulo, 'limpo', l.limpo, 'travado', l.travado, 'pedido_reabrir_em', l.pedido_reabrir_em, 'prazo', l.prazo, 'enviado_em', l.enviado_em,
    'aberto', not l.fechado and now() < l.prazo,
    'itens', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'num', i.num, 'municipio', i.municipio, 'objeto', i.objeto, 'area', i.area,
        'natureza', i.natureza, 'valor', i.valor, 'benef_tipo', i.benef_tipo, 'beneficiario', coalesce(i.razao_social, i.beneficiario), 'cnpj', i.cnpj,
        'justificativa', i.justificativa, 'nota_lider', i.nota_lider,
        'parecer_lider', i.parecer_lider, 'nota_lider_resp', i.nota_lider_resp, 'nota_lider_resp_em', i.nota_lider_resp_em, 'lider_resp_por', i.lider_resp_por,
        'etq', case when i.marca is null then null else jsonb_build_object('n', i.marca, 'c',
          (select e->>'c' from jsonb_array_elements(coalesce(li.regras->'etiquetas', '[]'::jsonb)) e where e->>'n' = i.marca limit 1)) end)
        order by i.num nulls last, array_position(ids, i.id)) from public.gab_itens i where i.id = any(ids)), '[]'::jsonb),
    'propostas', coalesce((select jsonb_agg(jsonb_build_object('item_id', p.item_id, 'municipio', p.municipio, 'benef_tipo', p.benef_tipo,
        'beneficiario', p.beneficiario, 'cnpj', p.cnpj, 'objeto', p.objeto, 'objeto_fonte', p.objeto_fonte, 'justificativa', p.justificativa, 'status', p.status))
        from public.gab_link_propostas p where p.link_id = l.id and p.item_id = any(ids)), '[]'::jsonb));
end $$;
