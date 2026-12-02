-- Migração 136 (02/12/2026): Pautas › editar o resumo dos itens e cópia pessoal de quem tem cadastro.
-- Pedido do usuário: (1) "uma função de editar, que permite ao usuário alterar as informações sobre o resumo e aqueles itens
-- que o sistema compila"; (2) cada pessoa trabalha no próprio navegador e, se quiser, salva uma cópia pessoal na conta,
-- com link próprio ("compartilhar o item limpo, e com as alterações"). A cópia oficial da pauta continua sendo da equipe.
-- 1) Texto editado de um item da cópia oficial: encaminhamentos[item].ed = { tema, ementa, D, nota } (até 12 KB).
-- 2) gab_pauta_copias: uma cópia por pessoa e por pauta (dados = { enc, ordem, notas, extras }, até 300 KB), com token próprio
--    para o link "minha versão" (pauta.html?c=PAUTA&v=TOKEN), que abre sem login, só leitura.
-- Capacidade: poucos KB por pessoa e por pauta; sem cron, sem polling.

create or replace function public.pauta_editar(p_token text, p_item text, p_ed jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; atual jsonb; novo jsonb;
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  if p_ed is not null and length(p_ed::text) > 12000 then raise exception 'texto grande demais'; end if;
  atual := coalesce(p.encaminhamentos -> p_item, '{}'::jsonb);
  atual := case when p_ed is null or p_ed = '{}'::jsonb then atual - 'ed' else atual || jsonb_build_object('ed', p_ed) end;
  novo := case when atual = '{}'::jsonb then p.encaminhamentos - p_item else p.encaminhamentos || jsonb_build_object(p_item, atual) end;
  update public.gab_pautas set encaminhamentos = novo where id = p.id;
  return novo;
end $$;
revoke all on function public.pauta_editar(text, text, jsonb) from public;
grant execute on function public.pauta_editar(text, text, jsonb) to authenticated;

create table if not exists public.gab_pauta_copias (
  id uuid primary key default gen_random_uuid(),
  pauta_token text not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  token text not null unique default replace(replace(encode(gen_random_bytes(12), 'base64'), '/', '_'), '+', '-'),
  dados jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (pauta_token, user_id));
grant select, insert, update, delete on public.gab_pauta_copias to authenticated;
grant select, insert, update, delete on public.gab_pauta_copias to service_role;
alter table public.gab_pauta_copias enable row level security;
drop policy if exists gab_pauta_copias_dono on public.gab_pauta_copias;
create policy gab_pauta_copias_dono on public.gab_pauta_copias for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- grava (ou atualiza) a cópia pessoal de quem está logado; devolve o token do link "minha versão"
create or replace function public.pauta_copia_salvar(p_pauta text, p_dados jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if auth.uid() is null then raise exception 'entre com a sua conta'; end if;
  if not exists (select 1 from public.gab_pautas where token = p_pauta) then raise exception 'pauta não encontrada'; end if;
  if length(coalesce(p_dados, '{}'::jsonb)::text) > 300000 then raise exception 'anotações grandes demais'; end if;
  insert into public.gab_pauta_copias (pauta_token, user_id, dados) values (p_pauta, auth.uid(), coalesce(p_dados, '{}'::jsonb))
    on conflict (pauta_token, user_id) do update set dados = excluded.dados, atualizado_em = now()
    returning token into t;
  return t;
end $$;
revoke all on function public.pauta_copia_salvar(text, jsonb) from public;
grant execute on function public.pauta_copia_salvar(text, jsonb) to authenticated;

-- a cópia de quem está logado, se existir
create or replace function public.pauta_copia_minha(p_pauta text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('token', token, 'dados', dados, 'em', atualizado_em)
  from public.gab_pauta_copias where pauta_token = p_pauta and user_id = auth.uid();
$$;
revoke all on function public.pauta_copia_minha(text) from public;
grant execute on function public.pauta_copia_minha(text) to authenticated;

-- link "versão de fulano": abre sem login, só leitura (quem abre trabalha a partir dela no próprio navegador)
create or replace function public.pauta_copia_abrir(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pauta', pauta_token, 'dados', dados, 'em', atualizado_em)
  from public.gab_pauta_copias where token = p_token;
$$;
revoke all on function public.pauta_copia_abrir(text) from public;
grant execute on function public.pauta_copia_abrir(text) to anon, authenticated;

-- o Supabase dá EXECUTE a anon por padrão em funções novas: só quem está logado usa estas três
revoke execute on function public.pauta_copia_salvar(text, jsonb) from anon;
revoke execute on function public.pauta_copia_minha(text) from anon;
revoke execute on function public.pauta_editar(text, text, jsonb) from anon;
