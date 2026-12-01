-- Migração 134 (01/12/2026): Processo legislativo › Pautas e Relatórios.
-- Pedido do usuário: subseção com Listas, Pautas (comissão permanente ou estrutura criada pelo gabinete) e Pautas previstas
-- (lidas da agenda da ALESC pela rotina da meia-noite). Guarda de onde a pauta veio (link do PDF da ALESC, para o botão
-- "Montar" saber que ela já foi montada) e a estrutura escolhida (comissão ou outra, para oferecer de novo na próxima).
-- Tabela já existente (gab_pautas): não precisa de GRANT novo. Capacidade: ~150 bytes por pauta. Sem cron, sem polling.

alter table public.gab_pautas add column if not exists fonte text;
alter table public.gab_pautas add column if not exists estrutura text;

-- o bloco Listas cria documentos do tipo 'lista' (proposições sem relator nem comissão vinculada)
alter table public.gab_pautas drop constraint if exists gab_pautas_tipo_check;
alter table public.gab_pautas add constraint gab_pautas_tipo_check check (tipo in ('pauta', 'resumo', 'lista'));
