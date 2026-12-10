-- Migração 149 — fechar funções internas que estavam abertas para qualquer pessoa (10/12/2026)
--
-- Por quê: a revisão de segurança de 09/12/2026 achou 10 funções SECURITY DEFINER
-- que qualquer visitante (papel anon, só com a chave pública) podia chamar por
-- /rest/v1/rpc/..., sem nenhuma checagem de quem chama. Com elas dava para:
--   * mandar aviso falso para o sino de qualquer usuário (criar_notificacao_interna);
--   * descobrir se um e-mail tem conta (bots_auth_id_por_email);
--   * dar, gastar ou consumir créditos de qualquer conta (conceder_credito,
--     conceder_creditos_interno, consumir_credito, gastar_creditos);
--   * aprovar/rejeitar/registrar pedidos de pagamento (aprovar_pedido_pagamento,
--     rejeitar_pedido_pagamento, registrar_pedido_pagamento, marcar_preferencia_pedido).
--
-- Quem usa de verdade continua funcionando:
--   * outras funções SECURITY DEFINER do banco (rodam como dono, não dependem do GRANT);
--   * Edge Functions (criar-pagamento, webhook-mercadopago, bots-aplicar), que usam service_role;
--   * rotinas locais e o SQL Editor, que entram como postgres/service_role.
--
-- As 4 funções "da própria conta" que chamavam essas internas rodavam com o papel de
-- quem chama (SECURITY INVOKER) e quebrariam com o REVOKE. Todas já limitam a ação a
-- auth.uid() e têm search_path fixo, então passam a SECURITY DEFINER (auth.uid() continua
-- lendo o login de quem chamou) e deixam de aceitar visitante sem login.

-- 1) As 4 "da própria conta": rodam como dono, só para quem está logado
alter function public.consumir_credito_proprio(uuid) security definer;
alter function public.gastar_creditos_proprio(uuid, integer, text, text) security definer;
alter function public.expirar_meus_desafios_vencidos() security definer;
alter function public.lembrar_meus_desafios_parados() security definer;

revoke execute on function public.consumir_credito_proprio(uuid) from public, anon;
revoke execute on function public.gastar_creditos_proprio(uuid, integer, text, text) from public, anon;
revoke execute on function public.expirar_meus_desafios_vencidos() from public, anon;
revoke execute on function public.lembrar_meus_desafios_parados() from public, anon;
grant execute on function public.consumir_credito_proprio(uuid) to authenticated, service_role;
grant execute on function public.gastar_creditos_proprio(uuid, integer, text, text) to authenticated, service_role;
grant execute on function public.expirar_meus_desafios_vencidos() to authenticated, service_role;
grant execute on function public.lembrar_meus_desafios_parados() to authenticated, service_role;

-- 2) As 10 internas: ninguém de fora chama; só service_role (e o dono, postgres)
do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'aprovar_pedido_pagamento', 'rejeitar_pedido_pagamento', 'registrar_pedido_pagamento',
      'marcar_preferencia_pedido', 'conceder_credito', 'conceder_creditos_interno',
      'consumir_credito', 'gastar_creditos', 'bots_auth_id_por_email', 'criar_notificacao_interna')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
