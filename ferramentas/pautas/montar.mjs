// Montagem automática das pautas de comissão (06/12/2026, pedido do usuário: "a ideia é você montar qualquer pauta que
// tenha sido lançada"; o botão Montar do Gabinete continua para quando ele perceber que algo ficou para trás).
// Lê dados/painel/pautas-previstas.json (rotina da meia-noite), pergunta ao banco quais já foram montadas (função pública
// pautas_links, migração 142) e, para cada reunião com pauta lida e ainda não montada, monta o documento com O MESMO
// código do botão "Montar" do Gabinete (painel/gabinete-pautas.js: ptrDeLeitura + ptrCriar, carregados aqui sem tela).
// Não grava no banco direto: publica dados/painel/pautas-montar.json no site e chama a função pautas-montar
// (nuvem/funcoes/pautas-montar), que importa esse arquivo. Só acrescenta: nunca altera nem apaga pauta já montada nem as marcações da equipe.
// Tamanho (REGRA DE OURO, aprovado em 06/12): 2–80 KB por pauta (média ~20 KB), ~15 reuniões por semana → ~12 MB/ano no
// banco (2,5% dos 500 MB). Uma consulta pequena ao banco por execução, uma vez por noite. Sem cron novo, sem polling.
// Uso: node ferramentas/pautas/montar.mjs                → monta as pendentes, publica e grava no banco
//      node ferramentas/pautas/montar.mjs --sem-publicar → só gera dados/painel/pautas-montar.json
//      node ferramentas/pautas/montar.mjs --listar   → só lista as pendentes
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm";
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const SB = "https://uxqxhvzeptuedyggwguh.supabase.co", KEY = "sb_publishable_51xruPXb33u2lkXFuw1jjQ_fK4N-wph";
const PARL = { n: "55777", u: "Napoleão Bernardes" };
const ler = (f) => JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8"));

// --arquivo=CAMINHO: monta a partir de outro arquivo no mesmo formato (ex.: pautas passadas juntadas do histórico do git)
const ARQ = (process.argv.find((x) => x.startsWith("--arquivo=")) || "").slice(10);
const prev = ARQ ? JSON.parse(fs.readFileSync(ARQ, "utf8")) : ler("dados/painel/pautas-previstas.json");
const cand = (prev.R || []).filter((r) => r.pauta && r.pauta.u && (r.itens || []).length && !r.canc);   // reunião cancelada não é montada (14/12/2026)
// 08/12/2026: também a Ordem do Dia do Plenário (dados/painel/ordem-do-dia.json, ferramentas/pautas/ordem-do-dia.mjs). Antes ela
// só virava documento quando alguém da equipe abria a aba no Gabinete; agora a rotina monta com o mesmo código (ptrOdSync).
// Só sessões ainda não montadas; a conferência continua sendo aplicada pelo Gabinete.
const OD = ARQ ? { S: [] } : (() => { try { return ler("dados/painel/ordem-do-dia.json"); } catch (e) { return { S: [] }; } })();
const candOD = (OD.S || []).filter((S) => S.fonte && (S.itens || []).length && S.d >= new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10));
const q = await fetch(SB + "/rest/v1/rpc/pautas_links", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_fontes: cand.map((r) => r.pauta.u).concat(candOD.map((S) => S.fonte)).slice(0, 200) }) });
if (!q.ok) { console.error("montar: não consegui consultar as pautas já montadas (" + q.status + ")"); process.exit(1); }
const LK = await q.json(), pend = cand.filter((r) => !LK[r.pauta.u]), pendOD = candOD.filter((S) => !LK[S.fonte]);
if (process.argv.includes("--listar") || !(pend.length + pendOD.length)) {
  console.log(`montar: ${cand.length} pautas lidas, ${cand.length - pend.length} já montadas, ${pend.length} pendentes; Plenário: ${pendOD.length} pendentes`);
  pend.forEach((r) => console.log("  - " + r.d + " " + (r.h || "") + " " + r.t)); pendOD.forEach((S) => console.log("  - " + S.d + " " + (S.h || "") + " " + S.nome + " (Plenário)")); if (!pend.length) { } process.exit(0); }

// reunião conjunta vem sem comissão: a estrutura é o nome da reunião. O código do Gabinete, sem tela: document/location de mentira; o insert do supabaseClient só guarda a linha
const linhas = [], el = () => ({ textContent: "", id: "", style: {}, appendChild() {}, addEventListener() {} });
const ctx = { console, URL, Map, Set, Date, JSON, Math, Object, Array, String, Number, RegExp, Promise, encodeURIComponent,
  location: { href: "https://maislegis.github.io/painel/gabinete.html" }, localStorage: { getItem: () => null, setItem() {} },
  document: { getElementById: () => null, createElement: el, head: el(), addEventListener() {} }, addEventListener() {},
  PARL, supabaseClient: { from: () => ({ insert: (row) => { linhas.push(row); return { select: () => ({ single: async () => ({ data: { ...row, token: "x" }, error: null }) }) }; } }) } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(RAIZ, "painel/gabinete-pautas.js"), "utf8") + `
;CMP_D = __D; CMP_R = __R; PTR.prev = __P;
globalThis.__montar = async (r) => { const est = (r.com && r.com[0]) || r.t || ""; PTR.M = Object.assign({ tipo: "pauta", estrutura: "", data: "", hora: "", titulo: "", tituloEd: false, sub: "", fonte: null, origem: "manual" }, ptrDeLeitura(r, { estrutura: r.com && r.com.length > 1 ? r.t.replace(/^Reuni[ãa]o (Ordin[áa]ria|Extraordin[áa]ria)( Presencial\\/Virtual)? (da|das) /i, "") : est, data: r.d, hora: r.h || "", sub: [r.reuniao, r.local].filter(Boolean).join(" · "), fonte: r.pauta.u, origem: "importada", reuniao: { t: r.t, local: r.local || "", d: r.d, h: r.h || "" } }));
  ptrAutoTitulo(); await ptrCriar(); };`.replace("CMP_D = __D", "var CMP_D; CMP_D = __D").replace("CMP_R = __R", "var CMP_R; CMP_R = __R"),
  Object.assign(ctx, { __D: ler("dados/painel/alesc-comissoes-tram.json"), __R: ler("dados/painel/alesc-comissoes-resumos.json"), __P: prev }));
for (const r of pend) await ctx.__montar(r);
if (pendOD.length) await vm.runInContext(`PTR.odj = { S: __OD }; PTS.L = []; ptrOdSync()`, Object.assign(ctx, { __OD: pendOD }));

// publica dados/painel/pautas-montar.json (só esse arquivo), espera o GitHub Pages servir a versão nova e chama a
// função pautas-montar, que grava no banco só as pautas cuja fonte ainda não existe
import("node:child_process").then(async ({ execFileSync }) => {
  const gerado = new Date().toISOString(), arq = "dados/painel/pautas-montar.json";
  fs.writeFileSync(path.join(RAIZ, arq), JSON.stringify({ gerado, L: linhas }));
  console.log(`montar: ${linhas.length} pautas a montar (${Math.round(fs.statSync(path.join(RAIZ, arq)).size / 1024)} KB)`);
  linhas.forEach((w) => console.log(`  - ${w.titulo} · ${w.cartoes.length} matérias`));
  if (process.argv.includes("--sem-publicar")) return;
  const g = (...a) => execFileSync("git", a, { cwd: RAIZ, stdio: "pipe" }).toString();
  g("add", arq); g("commit", "-m", `Pautas montadas automaticamente: ${linhas.length} (${linhas.map((w) => w.titulo).join("; ").slice(0, 300)})`, "--", arq);
  let ok = false; for (let t = 0; t < 3 && !ok; t++) { try { g("pull", "--rebase", "--autostash", "-q", "origin", "main"); g("push", "-q", "origin", "main"); ok = true; } catch (e) { await new Promise((r) => setTimeout(r, 5000)); } }
  if (!ok) { console.error("montar: não consegui publicar o arquivo"); process.exit(1); }
  // espera o Pages (a cada 20 s, até 10 min) — consulta só o site, não o banco
  for (let t = 0; t < 30; t++) { await new Promise((r) => setTimeout(r, 20000));
    try { const j = await (await fetch("https://maislegis.github.io/" + arq + "?t=" + Date.now())).json(); if (j.gerado === gerado) break; } catch (e) {} }
  const f = await fetch(SB + "/functions/v1/pautas-montar", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + KEY } });
  const res = await f.json().catch(() => ({}));
  if (!f.ok || res.erro) { console.error("montar: a função pautas-montar falhou: " + (res.erro || f.status)); process.exit(1); }
  console.log(`montar: gravadas ${res.montadas.length} (já existiam ${res.ja_montadas})` + (res.montadas.length ? ": " + res.montadas.join("; ") : ""));
  // a pauta nova entra já na cópia do site (PAUTAS-REGRAS.md, regra 5)
  try { console.log(execFileSync("node", [path.join(RAIZ, "ferramentas/pautas/copia.mjs"), "--publicar"], { cwd: RAIZ, encoding: "utf8" }).trim()); } catch (e) { console.error("cópia das pautas: " + String(e.stderr || e.message).slice(0, 200)); }
});
