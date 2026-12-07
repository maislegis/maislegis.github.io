-- Migração 142 (06/12/2026): Capa das Pautas (painel/pautas-semana.html, aberta sem login).
-- Pedido do usuário: clicar no cartão de uma reunião abre a pauta no padrão do +LEGIS (painel/pauta.html?c=CÓDIGO),
-- a mesma montada em Gabinete › Pautas e Relatórios. A capa não tem login, então não lê gab_pautas; esta função
-- devolve só o par fonte (link do PDF da ALESC / da sessão no e-Legis) → código do link, para as fontes pedidas.
-- Não devolve conteúdo: a pauta continua sendo aberta por pauta_abrir(token), como qualquer link compartilhado.
-- Capacidade: uma chamada por abertura da capa, resposta de ~3 KB (até 200 fontes). Sem tabela nova, sem cron, sem polling.

create or replace function public.pautas_links(p_fontes text[])
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(fonte, token), '{}'::jsonb) from (
    select distinct on (fonte) fonte, token from public.gab_pautas
    where tipo = 'pauta' and fonte is not null
      and fonte = any (coalesce(p_fontes[1:200], '{}'))
    order by fonte, criado_em desc) x;
$$;
revoke all on function public.pautas_links(text[]) from public;
grant execute on function public.pautas_links(text[]) to anon, authenticated, service_role;
