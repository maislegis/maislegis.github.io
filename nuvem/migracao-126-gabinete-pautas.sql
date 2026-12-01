-- Migração 126 (01/12/2026): Processo legislativo › Pautas.
-- Pedido do usuário: o gabinete monta uma "pauta" (lista de proposições: pauta importada de reunião de comissão ou
-- escolhida à mão na lista) e cada pauta — ou um resumo avulso de proposição — vira um documento HTML com link
-- próprio, que quem recebe abre SEM LOGIN, só para ler (como os links de líder e de gestor, migrações 103 e 109).
-- O conteúdo fica guardado como foto (jsonb "cartoes": ementa, tópicos, emendas, "o que deixa de valer",
-- comissões), para o link mostrar exatamente o que foi enviado.
-- Segurança: anon NÃO lê a tabela; só chama pauta_abrir(token), que devolve a pauta pelo código (18 bytes
-- aleatórios) e conta os acessos. Ver/criar/apagar: equipe do gabinete (gab_edita).
-- Capacidade: cada pauta tem de 2 a 80 KB (a Reunião Conjunta de 01/12, 18 matérias, ~45 KB); dezenas por ano,
-- bem abaixo de 5 MB. Cada abertura do link devolve o tamanho da pauta (~45 KB). Sem cron, sem polling.

create table if not exists public.gab_pautas (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_'),
  parlamentar text not null,               -- número do parlamentar (como em gab_listas)
  gabinete text,                            -- nome para o cabeçalho (ex.: Napoleão Bernardes)
  tipo text not null default 'pauta' check (tipo in ('pauta', 'resumo')),
  origem text not null default 'manual' check (origem in ('manual', 'importada')),
  titulo text not null,
  subtitulo text,
  data_reuniao timestamptz,
  ids text[] not null default '{}',          -- proposições (id do e-Legis), na ordem
  cartoes jsonb not null default '[]',        -- foto do conteúdo de cada proposição
  quadros jsonb,                              -- quadros de totais do cabeçalho
  criado_por uuid default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  ult_acesso timestamptz,
  acessos int not null default 0
);
grant select, insert, update, delete on public.gab_pautas to authenticated;
grant select, insert, update, delete on public.gab_pautas to service_role;
create index if not exists gab_pautas_parl on public.gab_pautas(parlamentar, criado_em desc);
alter table public.gab_pautas enable row level security;
drop policy if exists gab_pautas_equipe on public.gab_pautas;
create policy gab_pautas_equipe on public.gab_pautas for all to authenticated
  using (public.gab_edita(parlamentar)) with check (public.gab_edita(parlamentar));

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
    'gerado', coalesce(p.atualizado_em, p.criado_em));
end $$;
revoke all on function public.pauta_abrir(text) from public;
grant execute on function public.pauta_abrir(text) to anon, authenticated;
