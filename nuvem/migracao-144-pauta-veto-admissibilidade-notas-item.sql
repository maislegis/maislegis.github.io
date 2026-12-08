-- 144 (08/12/2026): votação do veto e notas e pareceres por item, na página da pauta.
-- 1) Veto tem votação própria: Admissível · Inadmissível · Derrubada total · Derrubada parcial · Retirado
--    (pedido do usuário). Entram as situações veto_admissivel e veto_inadmissivel; veto_derrubado e veto_parcial
--    já existiam (derrubada total e parcial); veto_mantido continua aceito para as marcações antigas.
-- 2) Cada item ganha um espaço "Notas e pareceres": nota técnica (nt) e parecer do relator (pr), guardados em
--    encaminhamentos[item].np. Até 3.000 caracteres em cada um (texto curto na linha da pauta que já existe:
--    no máximo ~6 KB por item, sem tabela nova, sem tráfego extra).

create or replace function public.pauta_encaminhar(p_token text, p_item text, p_status text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare p public.gab_pautas; atual jsonb; novo jsonb;
begin
  if p_status is not null and p_status <> '' and p_status not in ('aprovado', 'rejeitado', 'diligencia', 'vista', 'retirado',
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

create or replace function public.pauta_nota_item(p_token text, p_item text, p_nt text, p_pr text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare p public.gab_pautas; atual jsonb; novo jsonb; np jsonb;
begin
  select * into p from public.gab_pautas where token = p_token;
  if not found then raise exception 'pauta não encontrada'; end if;
  if not coalesce(public.gab_edita(p.parlamentar), false) then raise exception 'sem permissão'; end if;
  if p_item = '_membros' then raise exception 'item inválido'; end if;
  if length(coalesce(p_nt, '')) > 3000 or length(coalesce(p_pr, '')) > 3000 then raise exception 'texto grande demais'; end if;
  np := jsonb_strip_nulls(jsonb_build_object('nt', nullif(btrim(coalesce(p_nt, '')), ''), 'pr', nullif(btrim(coalesce(p_pr, '')), '')));
  atual := coalesce(p.encaminhamentos -> p_item, '{}'::jsonb) - 'np';
  if np <> '{}'::jsonb then atual := atual || jsonb_build_object('np', np); end if;
  novo := case when atual = '{}'::jsonb then p.encaminhamentos - p_item else p.encaminhamentos || jsonb_build_object(p_item, atual) end;
  update public.gab_pautas set encaminhamentos = novo where id = p.id;
  return novo;
end $function$;

revoke all on function public.pauta_nota_item(text, text, text, text) from public;
grant execute on function public.pauta_nota_item(text, text, text, text) to authenticated;
