// Pautas previstas (01/12/2026, aprovado pelo usuário: "Aprovo, pode fazer"). Processo legislativo › Pautas e Relatórios.
// Todo dia à meia-noite (ou no primeiro horário em que o Mac ligar): lê a agenda das comissões permanentes das próximas
// 2 semanas, baixa o PDF de cada pauta já divulgada, separa relatores e matérias (painel/pauta-leitor.js) e liga cada
// matéria ao banco do painel de Comissões (alesc-comissoes-tram.json). Grava dados/painel/pautas-previstas.json
// (GitHub Pages; nada vai para o Supabase). O botão "Montar" do Gabinete transforma uma delas em pauta do sistema.
// Se houver matéria sem resumo, a IA local (Gemma, resumos-local.mjs) escreve antes da publicação.
// Tamanho (REGRA DE OURO, comunicado em 01/12/2026): 2–3 páginas da agenda + 10 a 20 PDFs de ~250 KB (até ~5 MB no Mac),
// 1 pedido a cada 0,7 s; arquivo gerado ~50–100 KB; no máximo 1 commit por dia, só quando muda; Supabase não é tocado.
// Uso: node ferramentas/pautas/previstas.mjs [--sem-publicar] [--sem-ia]
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm"; import { execFileSync } from "node:child_process";
const DIR = path.dirname(new URL(import.meta.url).pathname), RAIZ = path.resolve(DIR, "../.."), SAIDA = "dados/painel/pautas-previstas.json";
const CACHE = path.join(DIR, "_cache"), LOG = path.join(RAIZ, "ferramentas/diario/_cache/rotina.log");
fs.mkdirSync(CACHE, { recursive: true });
const UA = { "User-Agent": "Mozilla/5.0 (Macintosh) SimulaLEGIS-pautas (poucas consultas)" }, EL = "https://portalelegis.alesc.sc.gov.br";
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (s) => { const l = `[${new Date().toLocaleString("pt-BR")}] pautas previstas: ${s}`; console.log(l); try { fs.appendFileSync(LOG, l + "\n"); } catch (e) {} };
async function pegar(u, bin) { for (let t = 1; t <= 3; t++) { try { const r = await fetch(u, { headers: UA }); if (r.ok) return bin ? Buffer.from(await r.arrayBuffer()) : await r.text(); if (r.status < 500 && r.status !== 429) throw new Error(`${r.status} em ${u}`); } catch (e) { if (t === 3) throw e; } await espera(1500 * t); } }
const limpa = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
const iso = (br) => { const m = String(br).match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
// janela (07/12/2026, pedido do usuário "vamos montar as pautas de pelo menos as duas últimas semanas"): das 2 semanas
// passadas às 2 próximas. As já lidas ficam no _cache (o PDF de cada pauta é baixado uma vez só).
const dia = (d) => d.toISOString().slice(0, 10), hoje = new Date(), ate = new Date(hoje.getTime() + 14 * 864e5), desde = new Date(hoje.getTime() - 15 * 864e5);
vm.runInThisContext(fs.readFileSync(path.join(RAIZ, "painel/pauta-leitor.js"), "utf8"));
const ler = (f) => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8")); } catch (e) { return null; } };

// 1) reuniões das comissões nas próximas 2 semanas (mesma página que a rotina da agenda lê)
const R = [];
for (let pg = 1; pg <= 6; pg++) {
  const h = await pegar(`${EL}/comissoes-permanentes/agenda/pesquisar?q=&inicio=${dia(desde)}&fim=${dia(ate)}&page=${pg}`);
  const cards = h.split('<div class="card card-alesc mb-3">').slice(1).filter((c) => /<h6 class="mb-1">/.test(c)); if (!cards.length) break;
  for (const c of cards) { const hs = [...c.matchAll(/(\d{2}:\d{2})/g)].map((x) => x[1]), d = iso((c.match(/\d{2}\/\d{2}\/\d{4}/) || [])[0]), t = limpa((c.match(/<h6 class="mb-1">([\s\S]*?)<\/h6>/) || [])[1]);
    const pa = c.match(/href="(\/comissoes-permanentes\/agenda\/anexo\/[^"]+)"[^>]*><strong>([^<]+)/);
    const coms = [...t.matchAll(/Comiss[ãa]o (?:de |da |do |dos |das )[A-ZÁÉÍÓÚÂÊÔÃÕÇ][^,]*?(?=,| e Comiss|$)/g)].map((x) => x[0].trim());
    if (!d) continue; const local = limpa((c.match(/Local:\s*([\s\S]*?)<\/p>/) || [])[1]) || null;
    // cancelada (14/12/2026, pedido do usuário): o e-Legis marca o card com o selo vermelho "Cancelado"
    const canc = /badge bg-danger[^>]*>\s*Cancelad/i.test(c) ? 1 : undefined;
    R.push({ d, h: hs[0] || null, t, local, com: coms, pauta: pa ? { t: limpa(pa[2]), u: EL + pa[1] } : null, canc });
    // 08/12/2026: um mesmo card da agenda pode trazer MAIS DE UMA pauta (ex.: 6ª Conjunta CCJ·CFT·CTASP e 5ª Conjunta
    // CFT·CTASP às 9h30 no Plenário). Cada anexo "Pauta ..." a mais vira uma reunião própria, com o nome da pauta no
    // título (o link fixo ?r= fica diferente); "Resumo das matérias" e outros anexos continuam fora.
    const pas = [...c.matchAll(/href="(\/comissoes-permanentes\/agenda\/anexo\/[^"]+)"[^>]*><strong>([^<]+)/g)].filter((x) => /^\s*pauta/i.test(limpa(x[2])));
    for (const x of pas.slice(1)) if (!pa || x[1] !== pa[1]) { const pt = limpa(x[2]), suf = (pt.match(/conjunta\s*-?\s*(.+)$/i) || [])[1];
      R.push({ d, h: hs[0] || null, t: suf ? "Reunião Conjunta das Comissões · " + suf.trim() : t + " · " + pt, local, com: [], pauta: { t: pt, u: EL + x[1] }, canc }); } }
  if (cards.length < 10) break; await espera(700); }
log(`${R.length} reuniões (2 semanas passadas e 2 próximas), ${R.filter((r) => r.pauta).length} com pauta divulgada`);
// trava (07/12/2026): a agenda da ALESC às vezes volta vazia (site fora do ar ou atualizando, visto à 0h de 07/12). Nesse
// caso NÃO grava nem publica: mantém o arquivo anterior, para a capa e o Gabinete não ficarem sem as reuniões.
if (!R.length) { log("agenda da ALESC veio vazia: arquivo anterior mantido, nada publicado"); process.exit(0); }
// pautas manuais (14/12/2026, pedido do usuário): pauta enviada pela Coordenadoria antes de a ALESC publicar na agenda
// (dados/painel/pautas-manuais.json, PDF guardado no site). Só entra na reunião da agenda (mesmo dia, hora e título) que
// ainda está sem pauta; quando a ALESC publicar a dela, a da agenda vale.
// nova (14/12/2026, pedido do usuário): reunião que não está na agenda (as outras combinações do calendário de tramitação
// conjunta da Coordenadoria) entra como reunião própria, com dia, hora e local do arquivo — se a ALESC publicar uma igual, vale a dela.
for (const m of ((ler("dados/painel/pautas-manuais.json") || {}).M || [])) { if (m.nova && m.d >= dia(desde) && !R.some((x) => x.d === m.d && x.h === m.h && x.t === m.t)) R.push({ d: m.d, h: m.h, t: m.t, local: m.local || null, com: [], pauta: null, nova: 1 });
  const r = m.pauta && R.find((x) => x.d === m.d && x.h === m.h && x.t === m.t && !x.pauta); if (r) { r.pauta = m.pauta; r.manual = m.reuniao || 1; if (m.pdf) r.pdfLocal = m.pdf; if (m.so) r.so = m.so; if (m.so_admin) r.soAdm = 1; } }

// desativada (14/12/2026, pedido do usuário: "desativar a extraordinária"): a reunião sai do arquivo (não é lida nem montada)
// e fica na lista desat, que as telas usam para escondê-la também da leitura ao vivo e das pautas já montadas
const DESAT = ((ler("dados/painel/pautas-manuais.json") || {}).M || []).filter((m) => m.desativada).map((m) => ({ d: m.d, h: m.h, t: m.t }));
// adiada (15/12/2026, pedido do usuário: "CCJ das 10h adiada para 12h"): a reunião continua com a chave da agenda (d, h, t)
// e ganha adiada = novo horário; as telas riscam o horário antigo, mostram o novo e a etiqueta "adiada"
for (const m of ((ler("dados/painel/pautas-manuais.json") || {}).M || []).filter((m) => m.adiada)) for (const r of R) if (r.d === m.d && r.h === m.h && r.t === m.t) r.adiada = m.adiada;
// continua (15/12/2026, pedido do usuário: Direitos Humanos continua às 13h45): segundo horário embaixo, com a etiqueta "continuação"
for (const m of ((ler("dados/painel/pautas-manuais.json") || {}).M || []).filter((m) => m.continua)) for (const r of R) if (r.d === m.d && r.h === m.h && r.t === m.t) { r.continua = m.continua; if (m.continuaLocal) r.continuaLocal = m.continuaLocal; }
// local (15/12/2026, pedido do usuário: Assuntos Municipais na sala 2): a Coordenadoria troca a sala da agenda
for (const m of ((ler("dados/painel/pautas-manuais.json") || {}).M || []).filter((m) => m.local && !m.nova)) for (const r of R) if (r.d === m.d && r.h === m.h && r.t === m.t) { r.local = m.local; r.localMan = 1; }
for (const x of DESAT) for (let i = R.length - 1; i >= 0; i--) if (R[i].d === x.d && R[i].h === x.h && R[i].t === x.t) R.splice(i, 1);
// 2) cada pauta: PDF → texto → relatores e matérias → ligação com o banco do painel
const T = ler("dados/painel/alesc-comissoes-tram.json") || { L: [] }, IDX = new Map(T.L.map((x) => [`${x.tipo}|${+x.num}|${x.ano}`, x.id]));
const AG = ler("dados/painel/agenda-alesc.json"), CONH = [...new Set(Object.values((AG && AG.comissoes) || {}).flatMap((c) => [c.presidente, c.vice, ...(c.membros || [])]).filter(Boolean))];
const RES = (ler("dados/painel/alesc-comissoes-resumos.json") || {}).R || {}, semResumo = new Set(), semMini = new Set();  // semMini (07/12/2026): tem resumo, mas sem o mini resumo w (regra nova do RESUMOS.md)
for (const r of R) { if (!r.pauta) continue;
  const k = r.pauta.u.split("/").pop().replace(/[^\w-]/g, ""), pdf = path.join(CACHE, k + ".pdf");
  try { if (r.pdfLocal && fs.existsSync(path.join(RAIZ, r.pdfLocal))) fs.copyFileSync(path.join(RAIZ, r.pdfLocal), pdf);   // cópia guardada no site (14/12/2026)
    if (!fs.existsSync(pdf)) { fs.writeFileSync(pdf, await pegar(r.pauta.u, true)); await espera(700); }
    const txt = JSON.parse(execFileSync("swift", [path.join(RAIZ, "ferramentas/comissoes/pdftexto.swift"), pdf], { encoding: "utf8", maxBuffer: 64 << 20 }))[k] || "";
    const P = globalThis.lerPautaTexto(txt, CONH);
    r.reuniao = (r.manual ? (typeof r.manual === "string" ? r.manual : null) : P.reuniao) || null; r.grupos = P.grupos;
    r.itens = P.itens.map((x) => { const id = IDX.get(`${x.tipo}|${+x.num}|${x.ano}`) || null; if (id && !RES[id]) semResumo.add(id); else if (id && !RES[id].w && r.d >= dia(new Date())) semMini.add(id);
      return { n: x.n, id, g: x.g || "", ...(x.dv ? { dv: 1 } : {}), ...(x.outro ? { outro: 1 } : {}), ...(id ? {} : { autor: x.autor, ementa: x.ementa.slice(0, 600) }) }; });
    if (r.so) r.itens = r.itens.filter((x) => x.outro || r.so.includes(x.n));   // só as proposições que ficaram nesta reunião
    delete r.so; delete r.pdfLocal; if (!r.itens.length) r.semItens = 1; }
  catch (e) { r.erro = String(e.message).slice(0, 120); log(`falha na pauta de ${r.d} (${r.t.slice(0, 60)}): ${r.erro}`); } }
// limpa do cache os PDFs que já não estão na janela
const vivos = new Set(R.filter((r) => r.pauta).map((r) => r.pauta.u.split("/").pop().replace(/[^\w-]/g, "") + ".pdf"));
for (const f of fs.readdirSync(CACHE)) if (f.endsWith(".pdf") && !vivos.has(f)) fs.rmSync(path.join(CACHE, f));

// 3) IA local: resumos das matérias das pautas que ainda não têm (Gemma no próprio Mac; sem custo)
if ((semResumo.size || semMini.size) && !process.argv.includes("--sem-ia")) {
  log(`${semResumo.size} matérias das pautas sem resumo e ${semMini.size} sem o mini resumo: chamando a IA local`);
  try { execFileSync("node", [path.join(RAIZ, "ferramentas/comissoes/textos.mjs")], { cwd: RAIZ, stdio: "inherit", timeout: 20 * 60e3 });
    execFileSync("node", [path.join(RAIZ, "ferramentas/comissoes/resumos-local.mjs"), "--max", String(Math.min(60, semResumo.size + 10)), "--ate", "06:30", "--pausa", "10", ...(semMini.size ? ["--mini", [...semMini].join(",")] : [])], { cwd: RAIZ, stdio: "inherit", timeout: 3 * 3600e3 });
    execFileSync("node", [path.join(RAIZ, "ferramentas/comissoes/juntar-resumos.mjs")], { cwd: RAIZ, stdio: "inherit" }); }
  catch (e) { log("IA local: " + String(e.message).slice(0, 120)); } }

// 4) grava e publica se mudou (ignora a hora)
// pauta manual só do administrador (14/12/2026): fica em pautaAdm/itensAdm; a capa só a mostra para quem é admin
for (const r of R) if (r.soAdm && r.pauta) { r.pautaAdm = r.pauta; r.itensAdm = r.itens || []; r.pauta = null; delete r.itens; delete r.soAdm; }
const D = { fonte: "ALESC — agenda das comissões permanentes (portalelegis.alesc.sc.gov.br) e PDF de cada pauta", gerado: new Date().toISOString(), de: dia(desde), ate: dia(ate), R, ...(DESAT.length ? { desat: DESAT } : {}) };
const antes = (() => { const a = ler(SAIDA); return a ? JSON.stringify({ ...a, gerado: 0, de: 0 }) : ""; })();
fs.writeFileSync(path.join(RAIZ, SAIDA), JSON.stringify(D));
// 3a) Ordem do Dia do Plenário (09/12/2026): sessões dos próximos dias com Ordem do Dia publicada entram no arquivo antes das
// emendas (que também leem as matérias do Plenário) e são montadas pela rotina de montagem (ferramentas/pautas/montar.mjs)
const ODA = "dados/painel/ordem-do-dia.json", odAntes = JSON.stringify((ler(ODA) || {}).S || []);
try { execFileSync("node", [path.join(RAIZ, "ferramentas/pautas/ordem-do-dia.mjs")], { cwd: RAIZ, stdio: "inherit", timeout: 10 * 60e3 }); } catch (e) { log("ordem do dia: " + String(e.message).slice(0, 120)); }
const odMudou = JSON.stringify((ler(ODA) || {}).S || []) !== odAntes;
// 3b) (depois de gravar as pautas, para ler as matérias novas) emendas das matérias em pauta (08/12/2026): e-Legis → dados/painel/alesc-emendas.json (ferramentas/pautas/emendas.mjs)
const EMA = "dados/painel/alesc-emendas.json", emSo = (a) => (a ? JSON.stringify(Object.entries(a.P).map(([k, v]) => [k, v.E]).sort()) : ""), emAntes = emSo(ler(EMA));
try { execFileSync("node", [path.join(RAIZ, "ferramentas/pautas/emendas.mjs")], { cwd: RAIZ, stdio: "inherit", timeout: 40 * 60e3 }); } catch (e) { log("emendas: " + String(e.message).slice(0, 120)); }
const emMudou = emSo(ler(EMA)) !== emAntes;

// 3c) histórico (21/12/2026, pedido do usuário: guardar todas as pautas desde jan/2026): as reuniões que já passaram vão para
// dados/painel/pautas-historico-<ano>.json, que nunca apaga, com o resultado de cada matéria (ferramentas/pautas/historico.mjs)
const histArqs = () => fs.readdirSync(path.join(RAIZ, "dados/painel")).filter((f) => /^pautas-historico-\d{4}\.json$/.test(f)).map((f) => "dados/painel/" + f);
const histSo = () => histArqs().map((f) => { const h = ler(f); return h ? JSON.stringify({ ...h, gerado: 0 }) : ""; }).join("|"), histAntes = histSo();
try { execFileSync("node", [path.join(RAIZ, "ferramentas/pautas/historico.mjs")], { cwd: RAIZ, stdio: "inherit", timeout: 5 * 60e3 }); } catch (e) { log("histórico: " + String(e.message).slice(0, 120)); }
const histMudou = histSo() !== histAntes;

const mudou = JSON.stringify({ ...D, gerado: 0, de: 0 }) !== antes;
log(`${R.filter((r) => r.itens).length} pautas lidas, ${R.reduce((n, r) => n + (r.itens || []).length, 0)} matérias${mudou ? "" : " (sem mudança)"}`);
if ((mudou || emMudou || odMudou || histMudou) && !process.argv.includes("--sem-publicar")) {
  try { const g = (a) => execFileSync("git", a, { cwd: RAIZ, encoding: "utf8" }); const arqs = [SAIDA, "dados/painel/alesc-comissoes-resumos.json", ...(emMudou ? [EMA] : []), ...(odMudou ? [ODA] : []), ...(histMudou ? histArqs() : [])];
    g(["add", ...arqs]); g(["commit", "-m", "Pautas previstas das comissões (rotina da meia-noite)", "--", ...arqs]); g(["push", "-q", "origin", "HEAD:main"]); log("publicado"); }
  catch (e) { log("publicação: " + String(e.message).slice(0, 160)); } }
