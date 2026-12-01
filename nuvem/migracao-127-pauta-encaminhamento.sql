-- Migração 127 (01/12/2026): Pautas › encaminhamento de cada item na reunião.
-- Pedido do usuário: embaixo de cada item da pauta, a equipe do gabinete marca o que aconteceu na reunião:
-- aprovado, rejeitado, diligência, vista ou retirado. Quem abre o link público vê a marcação, mas não muda.
-- Guardado na própria pauta (jsonb "encaminhamentos": { id_da_proposição: {s, em} }).
-- Segurança: só quem edita o gabinete (gab_edita) pode marcar; anon só lê pelo pauta_abrir.
-- Capacidade: ~60 bytes por item marcado (uma pauta de 57 itens < 4 KB). Sem cron, sem polling.

alter table public.gab_pautas add column if not exists encaminhamentos jsonb not null default '{}';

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
    'gerado', coalesce(p.atualizado_em, p.criado_em), 'encaminhamentos', p.encaminhamentos,
    'pode_editar', coalesce(public.gab_edita(p.parlamentar), false));
end $$;
revoke all on function public.pauta_abrir(text) from public;
grant execute on function public.pauta_abrir(text) to anon, authenticated;

-- p_status nulo ou vazio = desmarca o item
create or replace function public.pauta_encaminhar(p_token text, p_item text, p_status text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare p public.gab_pautas; novo jsonb;
begin
  if p_status is not null and p_status <> '' and p_status not in ('aprovado', 'rejeitado', 'diligencia', 'vista', 'retirado') then
    raise exception 'encaminhamento inválido';
  end if;
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  if p_status is null or p_status = '' then novo := p.encaminhamentos - p_item;
  else novo := p.encaminhamentos || jsonb_build_object(p_item, jsonb_build_object('s', p_status, 'em', now()));
  end if;
  update public.gab_pautas set encaminhamentos = novo where id = p.id;
  return novo;
end $$;
revoke all on function public.pauta_encaminhar(text, text, text) from public;
grant execute on function public.pauta_encaminhar(text, text, text) to authenticated;
