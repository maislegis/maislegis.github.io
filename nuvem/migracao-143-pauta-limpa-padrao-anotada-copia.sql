-- Migração 143 (07/12/2026): Pautas › o link é LIMPO para quem é de fora; a versão anotada vai como cópia independente.
-- Pedido do usuário: "quero enviar o link limpo da capa/painel para a pessoa montar as suas pautas de interesse, e quero
-- poder mandar os links limpos pelo whats como uma estrutura de links, e quando eu quiser também envio anotadas; as anotadas
-- que eu envio é como se fosse uma cópia independente com as anotações". Preocupação: as anotações da equipe não podem
-- chegar a quem recebe o link sem a equipe querer.
-- 1) pauta_abrir: quem não é da equipe (gab_edita) recebe a pauta SEM as anotações (encaminhamentos, ordem, observações
--    finais, extrapauta). Fica só a correção de texto dos itens (encaminhamentos[item].ed), que faz parte da estrutura.
--    Exceção: Ordem do Dia do Plenário (estrutura 'Plenário'), cujo "encaminhamento" é o resultado oficial da sessão.
--    O corte é feito no banco (não só na tela), para as anotações nem chegarem ao navegador de quem é de fora.
-- 2) "Enviar com anotações": pauta_enviar_anotada(token) grava uma FOTO das anotações de agora em gab_pauta_copias
--    (enviada = true, uma linha nova a cada envio) e devolve o código; o link pauta.html?c=PAUTA&ver=CÓDIGO abre essa foto.
--    O que a equipe anotar depois não muda a cópia enviada.
-- Capacidade: uma linha por envio anotado (de 2 a 50 KB); poucos envios por semana → < 5 MB/ano. Sem cron, sem polling.

alter table public.gab_pauta_copias add column if not exists enviada boolean not null default false;
alter table public.gab_pauta_copias drop constraint if exists gab_pauta_copias_pauta_token_user_id_key;
create unique index if not exists gab_pauta_copias_pessoal on public.gab_pauta_copias (pauta_token, user_id) where not enviada;

create or replace function public.pauta_copia_salvar(p_pauta text, p_dados jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if auth.uid() is null then raise exception 'entre com a sua conta'; end if;
  if not exists (select 1 from public.gab_pautas where token = p_pauta) then raise exception 'pauta não encontrada'; end if;
  if length(coalesce(p_dados, '{}'::jsonb)::text) > 300000 then raise exception 'anotações grandes demais'; end if;
  insert into public.gab_pauta_copias (pauta_token, user_id, dados) values (p_pauta, auth.uid(), coalesce(p_dados, '{}'::jsonb))
    on conflict (pauta_token, user_id) where not enviada do update set dados = excluded.dados, atualizado_em = now()
    returning token into t;
  return t;
end $$;

create or replace function public.pauta_copia_minha(p_pauta text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('token', token, 'dados', dados, 'em', atualizado_em)
  from public.gab_pauta_copias where pauta_token = p_pauta and user_id = auth.uid() and not enviada;
$$;

create or replace function public.pauta_enviar_anotada(p_token text)
returns text language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; t text;
begin
  if auth.uid() is null then raise exception 'entre com a sua conta'; end if;
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  insert into public.gab_pauta_copias (pauta_token, user_id, dados, enviada)
    values (p_token, auth.uid(), jsonb_build_object('enc', coalesce(p.encaminhamentos, '{}'::jsonb), 'ordem', to_jsonb(p.ordem), 'notas', to_jsonb(p.notas), 'extras', p.extras), true)
    returning token into t;
  return t;
end $$;

create or replace function public.pauta_abrir(p_token text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; eq boolean; enc jsonb;
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then return null; end if;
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
end $$;

revoke all on function public.pauta_abrir(text) from public;
grant execute on function public.pauta_abrir(text) to anon, authenticated;
revoke all on function public.pauta_copia_salvar(text, jsonb) from public, anon;
grant execute on function public.pauta_copia_salvar(text, jsonb) to authenticated;
revoke all on function public.pauta_copia_minha(text) from public, anon;
grant execute on function public.pauta_copia_minha(text) to authenticated;
revoke all on function public.pauta_enviar_anotada(text) from public, anon;
grant execute on function public.pauta_enviar_anotada(text) to authenticated;
