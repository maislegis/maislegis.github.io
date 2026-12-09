-- 145 (08/12/2026): orientação de ABSTENÇÃO na pauta (pedido do usuário, avaliação do sistema de pautas).
-- Só amplia a lista de encaminhamentos aceitos por pauta_encaminhar com 'abstencao'. Sem tabela nova, sem dado novo.

create or replace function public.pauta_encaminhar(p_token text, p_item text, p_status text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare p public.gab_pautas; atual jsonb; novo jsonb;
begin
  if p_status is not null and p_status <> '' and p_status not in ('aprovado', 'rejeitado', 'abstencao', 'diligencia', 'vista', 'retirado',
     'apensado', 'veto_mantido', 'veto_derrubado', 'veto_parcial', 'veto_admissivel', 'veto_inadmissivel') then
    raise exception 'encaminhamento inválido';
  end if;
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  atual := coalesce(p.encaminhamentos -> p_item, '{}'::jsonb);
  if p_status is null or p_status = '' then atual := atual - 's' - 'em';
  else atual := atual || jsonb_build_object('s', p_status, 'em', now()); end if;
  novo := case when atual = '{}'::jsonb then p.encaminhamentos - p_item else p.encaminhamentos || jsonb_build_object(p_item, atual) end;
  update public.gab_pautas set encaminhamentos = novo where id = p.id;
  return novo;
end $function$;
