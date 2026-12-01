-- Migração 125 (01/12/2026): dados do certificado de emenda (gerar direto no sistema).
-- Pedido do usuário: "Gerar certificado" no menu da emenda, no padrão aprovado (DESIGN-CERTIFICADO.md).
-- A coluna guarda o que o gabinete ajustou para o certificado, para não precisar refazer:
--   { "destino": "AMA São Bento do Sul",   -- nome curto do beneficiário (entidade); vazio = cidade
--     "objeto":  "Terapias multidisciplinares de reabilitação",  -- objeto resumido; vazio = objeto da emenda
--     "emenda":  "2867",                    -- nº da emenda na LOA (SOE, após a transmissão)
--     "o": "h" | "v", "cera": "vermelho" | "azul" }
-- Capacidade: ~200 bytes por emenda (~20 KB para as 97 da LOA 2027). Nada de cron, nada de tabela nova.
alter table public.gab_itens add column if not exists cert jsonb;
comment on column public.gab_itens.cert is 'Ajustes do certificado de emenda (destino curto, objeto resumido, nº da emenda LOA, orientação, cor do selo).';
