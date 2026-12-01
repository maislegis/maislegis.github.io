-- Migração 129 (01/12/2026): Pautas › anotações em linhas no final do documento.
-- Pedido do usuário: ao final de cada pauta/relatório, um campo de observações em linhas (extrapauta e outros);
-- cada linha usada abre uma nova embaixo. A equipe do gabinete escreve; quem abre o link vê as linhas preenchidas.
-- A versão original (?limpa=1) não mostra. Capacidade: até 100 linhas de 500 caracteres (< 50 KB no pior caso).
-- Sem cron, sem polling.

alter table public.gab_pautas add column if not exists notas text[];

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
    'gerado', coalesce(p.atualizado_em, p.criado_em), 'encaminhamentos', p.encaminhamentos, 'ordem', to_jsonb(p.ordem),
    'notas', to_jsonb(p.notas), 'pode_editar', coalesce(public.gab_edita(p.parlamentar), false));
end $$;
revoke all on function public.pauta_abrir(text) from public;
grant execute on function public.pauta_abrir(text) to anon, authenticated;

create or replace function public.pauta_notas(p_token text, p_notas text[])
returns void language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; L text[];
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  select array_agg(left(btrim(x), 500) order by o) into L from unnest(p_notas) with ordinality as u(x, o) where nullif(btrim(x), '') is not null;
  if cardinality(L) > 100 then raise exception 'linhas demais (máx. 100)'; end if;
  update public.gab_pautas set notas = L where id = p.id;
end $$;
revoke all on function public.pauta_notas(text, text[]) from public;
grant execute on function public.pauta_notas(text, text[]) to authenticated;
