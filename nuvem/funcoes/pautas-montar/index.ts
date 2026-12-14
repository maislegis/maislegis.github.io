// @ts-nocheck
// Edge Function "pautas-montar" (06/12/2026, aprovada pelo usuário: "Sim, aprovo" — a rotina da meia-noite monta sozinha
// toda pauta de comissão lançada pela ALESC; o botão Montar do Gabinete continua para o que ficar para trás).
// Lê dados/painel/pautas-montar.json NO GITHUB PAGES (gerado e publicado por ferramentas/pautas/montar.mjs com o mesmo
// código do botão Montar) e grava em gab_pautas só as pautas cuja fonte ainda não existe. Não recebe dados de quem chama:
// só importa o arquivo do próprio site, então chamar de novo não faz mal (nada duplica, nada é alterado nem apagado).
// 14/12/2026: aceita também as pautas manuais (PDF enviado pela Coordenadoria, guardado em dados/painel/pautas-manuais/ no site).
// REGRA DE OURO (06/12/2026): 1 chamada por noite quando há pauta nova; 2–80 KB por pauta (~12 MB/ano no banco); sem cron.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
const ARQ = "https://maislegis.github.io/dados/painel/pautas-montar.json";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const CAMPOS = ["parlamentar", "gabinete", "tipo", "origem", "titulo", "subtitulo", "data_reuniao", "ids", "cartoes", "fonte", "estrutura", "reuniao", "quadros"];
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const r = await fetch(ARQ + "?t=" + Date.now()); if (!r.ok) return resp({ erro: "arquivo indisponível (" + r.status + ")" }, 502);
    const J = await r.json(), L = (J.L || []).filter((w: any) => w && w.tipo === "pauta" && /^https:\/\/(portalelegis\.alesc\.sc\.gov\.br\/|maislegis\.github\.io\/dados\/painel\/pautas-manuais\/)/.test(w.fonte || "")).slice(0, 40);
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: ja, error: e1 } = await sb.from("gab_pautas").select("fonte").eq("tipo", "pauta").in("fonte", L.map((w: any) => w.fonte));
    if (e1) return resp({ erro: e1.message }, 500);
    const tem = new Set((ja || []).map((x: any) => x.fonte)), novas = L.filter((w: any) => !tem.has(w.fonte)).map((w: any) => Object.fromEntries(CAMPOS.map((k) => [k, w[k] ?? null])));
    if (novas.length) { const { error: e2 } = await sb.from("gab_pautas").insert(novas); if (e2) return resp({ erro: e2.message }, 500); }
    return resp({ gerado: J.gerado, no_arquivo: L.length, ja_montadas: L.length - novas.length, montadas: novas.map((w: any) => w.titulo) });
  } catch (e) { return resp({ erro: String((e as Error).message).slice(0, 200) }, 500); }
});
