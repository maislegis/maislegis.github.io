-- Migração 135 (01/12/2026): Pautas › dados formais da reunião.
-- Pedido do usuário: "Copiar link" leva o nome formal da reunião da comissão com o link embaixo; e um botão (televisãozinha)
-- copia o convite do Zoom da sala onde a reunião acontece (Plenário, sala 1 ou sala 2), no formato da Coordenadoria.
-- Guarda em gab_pautas.reuniao {t: nome formal da agenda da ALESC, local, d, h}; pauta_abrir passa a devolver.
-- Tabela já existente: sem GRANT novo. Capacidade: ~200 bytes por pauta. Sem cron, sem polling.

alter table public.gab_pautas add column if not exists reuniao jsonb;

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
    'notas', to_jsonb(p.notas), 'extras', p.extras, 'reuniao', p.reuniao, 'pode_editar', coalesce(public.gab_edita(p.parlamentar), false));
end $$;
revoke all on function public.pauta_abrir(text) from public;
grant execute on function public.pauta_abrir(text) to anon, authenticated;
