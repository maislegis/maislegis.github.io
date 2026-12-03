-- Migração 140 (03/12/2026): Controle de Recursos › Link. Pedido e protótipo aprovados pelo usuário em 03/12/2026.
-- O gestor do gabinete escolhe o recorte (anos, origem, função, instrumento, região, líder) e as etiquetas (Ranking,
-- Top 3, Coluna Líder, Selos, lente do mapa) e gera um endereço que quem recebe abre SEM LOGIN (painel/recursos.html?c=),
-- no mesmo esquema da pauta online (migração 126). O conteúdo é um RETRATO do dia (jsonb "dados": as linhas do Controle
-- sem campos internos — status interno, processo, observações e contatos ficam de fora; só o líder vai, pelo nome —,
-- o top 3 de cada ano e o parlamentar). "config" guarda a visão enviada (filtros, etiquetas e lente).
-- Segurança: anon NÃO lê a tabela; só chama rec_link_abrir(token) (código de 18 bytes aleatórios), que devolve o link
-- ativo e conta os acessos. Criar e desativar: gestor (Responsável) do gabinete ou o administrador (gab_gere);
-- listar: equipe (gab_le).
-- Capacidade: cada link ~150 KB (gabinete com ~500 linhas no Controle); dezenas por ano ⇒ poucos MB. Cada abertura
-- devolve ~150 KB: 1.000 aberturas/mês ≈ 0,15 GB, ~3% dos 5 GB de egress do plano gratuito. Sem cron, sem polling.

create table if not exists public.gab_rec_links (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_'),
  parlamentar text not null,
  gabinete text,
  titulo text not null,
  config jsonb not null default '{}',
  dados jsonb not null,
  ativo boolean not null default true,
  criado_por uuid default auth.uid(),
  criado_em timestamptz not null default now(),
  ult_acesso timestamptz,
  acessos int not null default 0
);
grant select, insert, update, delete on public.gab_rec_links to authenticated;
grant select, insert, update, delete on public.gab_rec_links to service_role;
create index if not exists gab_rec_links_parl on public.gab_rec_links(parlamentar, criado_em desc);
alter table public.gab_rec_links enable row level security;
drop policy if exists gab_rec_links_ver on public.gab_rec_links;
create policy gab_rec_links_ver on public.gab_rec_links for select to authenticated using (public.gab_le(parlamentar));
drop policy if exists gab_rec_links_criar on public.gab_rec_links;
create policy gab_rec_links_criar on public.gab_rec_links for insert to authenticated
  with check (public.gab_gere(parlamentar) and length(dados::text) < 600000);
drop policy if exists gab_rec_links_mudar on public.gab_rec_links;
create policy gab_rec_links_mudar on public.gab_rec_links for update to authenticated
  using (public.gab_gere(parlamentar)) with check (public.gab_gere(parlamentar));
drop policy if exists gab_rec_links_apagar on public.gab_rec_links;
create policy gab_rec_links_apagar on public.gab_rec_links for delete to authenticated using (public.gab_gere(parlamentar));

create or replace function public.rec_link_abrir(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.gab_rec_links;
begin
  select * into p from public.gab_rec_links where token = p_token and ativo;
  if not found then return null; end if;
  if p.ult_acesso is null or p.ult_acesso < now() - interval '1 minute' then
    update public.gab_rec_links set acessos = acessos + 1, ult_acesso = now() where id = p.id;
  end if;
  return jsonb_build_object('titulo', p.titulo, 'parlamentar', p.parlamentar, 'gabinete', p.gabinete, 'config', p.config,
    'dados', p.dados, 'gerado', p.criado_em);
end $$;
revoke all on function public.rec_link_abrir(text) from public;
grant execute on function public.rec_link_abrir(text) to anon, authenticated;
