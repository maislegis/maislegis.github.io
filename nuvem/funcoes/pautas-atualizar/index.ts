// @ts-nocheck
// Edge Function "pautas-atualizar" (01/12/2026, aprovada pelo usuário: "Sim, crie").
// Botão "Atualizar agora" das Pautas previstas (Gabinete › Processo legislativo › Pautas e Relatórios): lê no e-Legis a
// agenda das comissões das próximas 2 semanas e os PDFs das pautas divulgadas, separa relatores e matérias (mesmo leitor
// de painel/pauta-leitor.js) e devolve só o resultado (~20 KB). Não grava nada. Quem liga as matérias aos ids é o navegador.
// REGRA DE OURO (comunicado em 01/12/2026): saída ~20 KB por toque (0,2% dos 5 GB/mês mesmo com 20 toques/dia); sem cron;
// só usuário logado da equipe de algum gabinete (gab_edita); resultado guardado 60 s para não repetir a leitura no e-Legis.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import { getDocumentProxy } from "https://esm.sh/unpdf@0.12.1";
import { lerPautaTexto } from "./leitor.ts";

const EL = "https://portalelegis.alesc.sc.gov.br", UA = { "User-Agent": "Mozilla/5.0 (+LEGIS pautas; sob demanda)" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
let CACHE: { em: number; dados: unknown } | null = null;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const limpa = (s: string) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
const iso = (br: string) => { const m = String(br).match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
const dia = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
async function pegar(u: string) { for (let t = 1; t <= 3; t++) { try { const r = await fetch(u, { headers: UA }); if (r.ok) return r; } catch (_) { /* tenta de novo */ } await espera(1200 * t); } throw new Error("falha ao ler " + u); }

async function ler() {
  const hoje = new Date(), ate = new Date(hoje.getTime() + 14 * 864e5), R: any[] = [];
  for (let pg = 1; pg <= 6; pg++) {
    const h = await (await pegar(`${EL}/comissoes-permanentes/agenda/pesquisar?q=&inicio=${dia(hoje)}&fim=${dia(ate)}&page=${pg}`)).text();
    const cards = h.split('<div class="card card-alesc mb-3">').slice(1).filter((c) => /<h6 class="mb-1">/.test(c)); if (!cards.length) break;
    for (const c of cards) { const hs = [...c.matchAll(/(\d{2}:\d{2})/g)].map((x) => x[1]), d = iso((c.match(/\d{2}\/\d{2}\/\d{4}/) || [])[0] || ""), t = limpa((c.match(/<h6 class="mb-1">([\s\S]*?)<\/h6>/) || [])[1] || "");
      const pa = c.match(/href="(\/comissoes-permanentes\/agenda\/anexo\/[^"]+)"[^>]*><strong>([^<]+)/);
      const coms = [...t.matchAll(/Comiss[ãa]o (?:de |da |do |dos |das )[A-ZÁÉÍÓÚÂÊÔÃÕÇ][^,]*?(?=,| e Comiss|$)/g)].map((x) => x[0].trim());
      if (d) R.push({ d, h: hs[0] || null, t, local: limpa((c.match(/Local:\s*([\s\S]*?)<\/p>/) || [])[1] || "") || null, com: coms, pauta: pa ? { t: limpa(pa[2]), u: EL + pa[1] } : null, canc: /badge bg-danger[^>]*>\s*Cancelad/i.test(c) ? 1 : undefined }); }   // cancelada (14/12/2026)
    if (cards.length < 10) break; await espera(500); }
  await Promise.all(R.filter((r) => r.pauta).map(async (r) => {
    try { const buf = new Uint8Array(await (await pegar(r.pauta.u)).arrayBuffer()), doc = await getDocumentProxy(buf); let txt = "";
      for (let i = 1; i <= doc.numPages; i++) { const tc = await (await doc.getPage(i)).getTextContent(); txt += tc.items.map((x: any) => x.str + (x.hasEOL ? "\n" : "")).join("") + "\n"; }
      const P = lerPautaTexto(txt, []); r.reuniao = P.reuniao || null; r.grupos = P.grupos;
      r.itens = P.itens.map((x: any) => ({ n: x.n, g: x.g || "", ...(x.dv ? { dv: 1 } : {}), ...(x.outro ? { outro: 1 } : {}), autor: x.autor, ementa: String(x.ementa || "").slice(0, 600) })); if (!r.itens.length) r.semItens = 1; }
    catch (e) { r.erro = String((e as Error).message).slice(0, 120); } }));
  return { fonte: "ALESC — agenda das comissões e PDF de cada pauta (leitura sob demanda)", gerado: new Date().toISOString(), de: dia(hoje), ate: dia(ate), R, aoVivo: 1 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
    const { data: u } = await sb.auth.getUser(); if (!u?.user) return json({ erro: "entre com a conta do gabinete" }, 401);
    const { parlamentar } = await req.json().catch(() => ({ parlamentar: "" }));
    const { data: ok } = await sb.rpc("gab_edita", { p: String(parlamentar || "") }); if (!ok) return json({ erro: "só a equipe do gabinete pode atualizar" }, 403);
    if (CACHE && Date.now() - CACHE.em < 60e3) return json(CACHE.dados);
    const dados = await ler(); CACHE = { em: Date.now(), dados }; return json(dados);
  } catch (e) { return json({ erro: String((e as Error).message).slice(0, 200) }, 500); }
});
