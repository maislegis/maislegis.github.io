-- Migração 139 (03/12/2026): primeiro acesso por gabinete, página inicial por papel, administração das equipes e ordem
-- dos títulos por usuário. Pedido do usuário em 03/12/2026:
--  * no 1º acesso a conta responde se atua com algum deputado estadual de SC; "sim" escolhe o parlamentar e vira pedido
--    de entrada na equipe (gab_pedir_entrada, migração 100), aprovado pelo gestor (Responsável) do gabinete;
--  * quem tem papel ativo numa equipe (e o administrador) abre no Gabinete; os demais (sem deputado ou aguardando) em
--    Eleições 2026;
--  * o administrador vê todas as equipes, inclui pessoas por e-mail e indica os gestores (Responsáveis);
--  * títulos e subtítulos reordenáveis por alças; a ordem fica salva na conta (vale em qualquer aparelho).
-- Capacidade: gab_preferencias ~1 linha por conta (resposta + ordem, < 2 KB; teto de 8 KB por linha na função) ⇒
-- 1.000 contas ≈ 2 MB no pior caso. Leitura: 1 chamada pequena por abertura de página (gab_inicio / gab_ordem_ler, < 1 KB);
-- escrita só ao responder a pergunta ou soltar uma alça. Sem cron, sem polling. Bem abaixo de 0,1% dos limites do plano.

create table if not exists public.gab_preferencias (
  perfil_id uuid primary key references auth.users(id) on delete cascade,
  pergunta text check (pergunta in ('sim','nao')),
  ordem jsonb not null default '{}'::jsonb,
  atualizado_em timestamptz not null default now()
);
alter table public.gab_preferencias enable row level security;
grant select, insert, update, delete on public.gab_preferencias to authenticated;
grant select, insert, update, delete on public.gab_preferencias to service_role;
drop policy if exists gab_preferencias_dono on public.gab_preferencias;
create policy gab_preferencias_dono on public.gab_preferencias for all to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));

-- situação da conta para escolher a página inicial: admin, resposta da pergunta, gabinete ativo e pedido pendente
create or replace function public.gab_inicio() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'adm', exists (select 1 from public.admins where perfil_id = (select auth.uid())),
    'pergunta', (select pergunta from public.gab_preferencias where perfil_id = (select auth.uid())),
    'ativo', (select parlamentar from public.gab_equipe where perfil_id = (select auth.uid()) and status = 'ativo' order by decidido_em desc nulls last limit 1),
    'pedido', (select jsonb_build_object('parlamentar', parlamentar, 'nome', parlamentar_nome) from public.gab_equipe
               where perfil_id = (select auth.uid()) and status = 'pedido' order by criado_em desc limit 1));
$$;

create or replace function public.gab_responder(p text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'entre com a sua conta'; end if;
  if p not in ('sim','nao') then raise exception 'resposta inválida'; end if;
  insert into public.gab_preferencias (perfil_id, pergunta) values (auth.uid(), p)
    on conflict (perfil_id) do update set pergunta = excluded.pergunta, atualizado_em = now();
  return p;
end $$;

create or replace function public.gab_ordem_ler() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select ordem from public.gab_preferencias where perfil_id = (select auth.uid())), '{}'::jsonb);
$$;

create or replace function public.gab_ordem_salvar(p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'entre com a sua conta'; end if;
  if jsonb_typeof(p) <> 'object' or length(p::text) > 8000 then raise exception 'ordem inválida'; end if;
  insert into public.gab_preferencias (perfil_id, ordem) values (auth.uid(), p)
    on conflict (perfil_id) do update set ordem = excluded.ordem, atualizado_em = now();
end $$;

-- administração: todas as equipes (com nome e e-mail) e inclusão direta por e-mail
create or replace function public.gab_admin_equipes()
returns table(id uuid, parlamentar text, parlamentar_nome text, perfil_id uuid, nome text, email text, papel text, status text, ok_origem boolean, criado_em timestamptz, decidido_em timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.admins where perfil_id = auth.uid()) then raise exception 'só a administração'; end if;
  return query select e.id, e.parlamentar, e.parlamentar_nome, e.perfil_id, coalesce(nullif(pf.nome, ''), 'Conta sem nome'), u.email::text, e.papel, e.status, e.ok_origem, e.criado_em, e.decidido_em
    from public.gab_equipe e left join public.perfis pf on pf.id = e.perfil_id left join auth.users u on u.id = e.perfil_id
    where e.status in ('pedido','ativo') order by e.parlamentar_nome, case e.status when 'pedido' then 0 else 1 end, case e.papel when 'responsavel' then 0 when 'editor' then 1 else 2 end, 5
    limit 2000;
end $$;

create or replace function public.gab_admin_incluir(p_email text, p_parlamentar text, p_nome text, p_papel text default 'leitor') returns text
language plpgsql security definer set search_path = public as $$
declare uid uuid; ex public.gab_equipe; adm uuid := auth.uid();
begin
  if not exists (select 1 from public.admins where perfil_id = adm) then raise exception 'só a administração'; end if;
  if p_parlamentar is null or p_parlamentar !~ '^[0-9]{2,6}$' then raise exception 'gabinete inválido'; end if;
  if p_papel not in ('responsavel','editor','leitor') then raise exception 'papel inválido'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if uid is null then raise exception 'nenhuma conta com esse e-mail (a pessoa precisa se cadastrar antes)'; end if;
  select * into ex from public.gab_equipe where parlamentar = p_parlamentar and perfil_id = uid and status in ('pedido','ativo') limit 1;
  if found then
    update public.gab_equipe set status = 'ativo', papel = p_papel, ok_origem = case when ok_origem = false then true else ok_origem end,
      aprovado_por = adm, decidido_em = coalesce(decidido_em, now()), atualizado_em = now() where id = ex.id;
  else
    insert into public.gab_equipe (parlamentar, parlamentar_nome, perfil_id, papel, status, aprovado_por, decidido_em)
      values (p_parlamentar, left(p_nome, 120), uid, p_papel, 'ativo', adm, now()) returning * into ex;
  end if;
  insert into public.gab_vinculo (dono, parlamentar, atualizado_em) values (uid, p_parlamentar, now())
    on conflict (dono) do nothing;
  insert into public.gab_preferencias (perfil_id, pergunta) values (uid, 'sim') on conflict (perfil_id) do update set pergunta = 'sim';
  perform public.criar_notificacao_interna(uid, 'gab_equipe', 'Você entrou na equipe',
    'A administração incluiu você na equipe do gabinete' || coalesce(' de ' || p_nome, '') || '. Papel: ' || p_papel || '.', ex.id);
  return p_papel;
end $$;

revoke all on function public.gab_inicio(), public.gab_responder(text), public.gab_ordem_ler(), public.gab_ordem_salvar(jsonb),
  public.gab_admin_equipes(), public.gab_admin_incluir(text, text, text, text) from public, anon;
grant execute on function public.gab_inicio(), public.gab_responder(text), public.gab_ordem_ler(), public.gab_ordem_salvar(jsonb),
  public.gab_admin_equipes(), public.gab_admin_incluir(text, text, text, text) to authenticated;
