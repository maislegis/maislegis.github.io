-- Migração 154 (14/12/2026): justificação de cada emenda no Controle de Recursos (pedido do usuário: "no item de relação
-- das emendas, quero que conste a justificação delas", a do Espelho da emenda). Coluna nova gab_recursos.justificativa.
-- 2027: copiada da Indicação (gab_itens.justificativa, o mesmo texto que foi para o SOE e sai no Espelho), pela ligação
-- indicacao_id. 2026: preenchida à parte com a justificativa do Portal da Transparência SC (extrato da emenda,
-- emendaIdentificacao.dejustificativa). 2023-2025: o Portal não traz o texto.
-- Capacidade: ~220 linhas × ~600 caracteres ≈ 130 KB no banco. Sem tabela nova, sem cron.
alter table public.gab_recursos add column if not exists justificativa text;
update public.gab_recursos r set justificativa = nullif(trim(i.justificativa), '')
  from public.gab_itens i where r.indicacao_id = i.id and r.justificativa is null;
