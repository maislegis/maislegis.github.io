// Emendas das matérias em pauta (08/12/2026, avaliação do sistema de pautas: "muitas pessoas questionaram a ausência da
// indicação de emendas"). Causa: só as pautas montadas à mão (Conjunta e CFT de 01/12) traziam emendas; as montadas pelo
// botão "Montar" e pela rotina da meia-noite não tinham esse campo, e a lista de documentos do cache (comissoes/textos.mjs)
// é lida uma vez só, então emenda nova nunca aparecia.
// Agora: para cada proposição das pautas previstas (dados/painel/pautas-previstas.json) e da Ordem do Dia
// (dados/painel/ordem-do-dia.json), lê a aba Documentos do e-Legis, separa os documentos do tipo "Emenda" e, para cada
// emenda ainda não lida, baixa o PDF uma vez e tira dele o autor (assinatura, "Gabinete Deputado X" ou "Sala das
// Comissões / Deputado X") e o objeto (a primeira frase depois do título). Grava dados/painel/alesc-emendas.json, que a
// página da pauta (painel/pauta.html) lê pelo id da proposição.
// Tamanho (REGRA DE OURO): só e-Legis e GitHub Pages, nada no Supabase. ~200–400 proposições por noite × 1 página
// (pausa de 0,4 s) + 1 PDF por emenda nova; arquivo de ~30–80 KB. Guarda por 120 dias o que saiu das pautas.
// Uso: node ferramentas/pautas/emendas.mjs   (chamado também por ferramentas/pautas/previstas.mjs antes de publicar)
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const SAIDA = "dados/painel/alesc-emendas.json", TMP = path.join(RAIZ, "ferramentas/pautas/_cache/emendas");
const EL = "https://portalelegis.alesc.sc.gov.br", UA = { "User-Agent": "Mozilla/5.0 (Macintosh) SimulaLEGIS-pesquisa (pautas; poucas consultas)" };
fs.mkdirSync(TMP, { recursive: true });
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms)), log = (s) => console.log(`[${new Date().toLocaleTimeString("pt-BR")}] emendas: ${s}`);
const ler = (f) => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8")); } catch (e) { return null; } };
async function pegar(u, bin) { for (let t = 1; t <= 3; t++) { try { const r = await fetch(u, { headers: UA, redirect: "follow" }); if (r.ok) return bin ? Buffer.from(await r.arrayBuffer()) : await r.text(); if (r.status < 500 && r.status !== 429) throw new Error(`${r.status} em ${u}`); } catch (e) { if (t === 3) throw e; } await espera(2500 * t); } }
const limpa = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
const iso = (br) => { const m = String(br || "").match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
const MIN = new Set(["da", "de", "do", "das", "dos", "e"]);
const nomeProprio = (s) => s.toLowerCase().split(/\s+/).map((w, i) => (i && MIN.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
const nome = (s) => { s = String(s || "").replace(/\s+/g, " ").trim().replace(/[,.;]+$/, ""); return s === s.toUpperCase() ? nomeProprio(s) : s; };

// tipo da emenda pelo nome do documento ("EMENDA MODIFICATIVA AO PROJETO…" → "Modificativa")
function tipoDe(t) { t = t.toLowerCase();
  if (/subemenda/.test(t)) return "Subemenda"; if (/substitutiv[ao] global/.test(t)) return "Substitutivo global";
  for (const [r, n] of [[/aditiva/, "Aditiva"], [/modificativa/, "Modificativa"], [/supressiva/, "Supressiva"], [/substitutiva/, "Substitutiva"], [/reda[çc][ãa]o/, "De redação"], [/aglutinativa/, "Aglutinativa"]]) if (r.test(t)) return n;
  return "Emenda"; }
// autor e objeto a partir do texto do PDF
function lerPdf(tx) { const L = tx.split(/\n/).map((s) => s.trim()).filter(Boolean); let autor = "", rel = false;
  const ass = tx.match(/assinado eletronicamente por ([^,\n]+),/i); if (ass) autor = nome(ass[1]);
  if (!autor) { const i = L.findIndex((s) => /^GABINETE (DO )?DEPUTAD[OA]$/i.test(s)); if (i >= 0 && L[i + 1]) autor = nome(L[i + 1]); }
  if (!autor) { const i = L.findIndex((s) => /^Sala das (Comiss|Sess)/i.test(s));
    if (i >= 0) for (const s of L.slice(i + 1, i + 6)) { const m = s.match(/^Deputad[oa](?: Estadual)? (.+)$/i); if (m) { autor = nome(m[1]); break; }
      if (/^Deputad[oa]( Estadual)?$/i.test(s)) { autor = nome(L[L.indexOf(s) - 1] || ""); break; } } }
  if (autor) { const i = L.findIndex((s) => s.toLowerCase().includes(autor.toLowerCase().split(" ").pop())); if (i >= 0 && L.slice(i + 1, i + 3).some((s) => /^Relator/i.test(s))) rel = true; }
  if (!autor) { const c = L.find((s) => /^COMISS[ÃA]O DE /i.test(s)); if (c) { const j = L.indexOf(c); autor = nome(c + (L[j + 1] && /^[A-ZÇÃÉÊÍÓÔÚ ]+$/.test(L[j + 1]) && !/^EMENDA/.test(L[j + 1]) ? " " + L[j + 1] : "")); } }
  if (autor && !/^Comiss/i.test(autor) && !/^Dep/i.test(autor)) autor = "Dep. " + autor;
  // objeto: o que vem depois do título "EMENDA … Nº 0000/0000", até os dois-pontos ou ~220 caracteres
  const t = L.findIndex((s) => /EMENDA .*N[ºo°]/i.test(s)); let ob = "";
  if (t >= 0) { let r = L.slice(t + 1).join(" ").replace(/^\d{4}\/\d{4}\s*/, "");
    ob = (r.match(/^(.{20,240}?)(:|“|"|\.\s+(?=Art\.|[A-ZÀ-Ú][a-zà-ú]{3,}\s))/) || [, r.slice(0, 220)])[1].trim().replace(/\s+(com|a|à|o|que|de|da|do)$/i, ""); }
  return { autor: autor + (rel ? " (relator)" : ""), ob }; }

// texto do PDF (09/12/2026): fica em _cache/emendas/{doc}.txt (fora do git) para o mini resumo
function textoPdf(doc, pdf) { const tx = JSON.parse(execFileSync("swift", [path.join(RAIZ, "ferramentas/comissoes/pdftexto.swift"), pdf], { encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] }))[doc] || "";
  fs.writeFileSync(path.join(TMP, doc + ".txt"), tx); return tx; }
// mini resumo da emenda (09/12/2026, pedido do usuário: "não basta indicar que existe emenda e linkar, vamos tentar o mini
// resumo da emenda, com o link ao final"). O "objeto" tirado do PDF quase sempre é só "O Projeto de Lei nº X passa a ter a
// seguinte redação". Quem escreve é a IA local (Gemma, pelo Ollama, a mesma de ferramentas/comissoes/resumos-local.mjs), uma
// frase por emenda, guardada como 6º campo da emenda. Sem o Ollama, vale a 1ª frase da justificação ("A presente emenda
// suprime…") ou o começo do texto novo, e a IA tenta de novo na noite seguinte. Só e-Legis e o próprio Mac; nada no Supabase.
function resumoSimples(tx) { const T = String(tx || "").replace(/\uFFFC/g, " ").replace(/[ \t]+/g, " ");
  const corta = (s, n = 260) => { s = s.replace(/\s+/g, " ").replace(/\s+([,.;:])/g, "$1").trim(); if (s.length <= n) return s; const c = s.slice(0, n), p = Math.max(c.lastIndexOf(". "), c.lastIndexOf("; ")); return p > n * 0.55 ? c.slice(0, p + 1) : c.replace(/\s+\S*$/, "") + "…"; };
  const j = T.split(/\n\s*JUSTIFICA(?:[ÇC][ÃA]O|TIVA)\s*\n/i)[1];
  if (j) { const m = j.replace(/\s+/g, " ").match(/((?:A|Esta|A presente)\s+(?:presente\s+)?emenda\s+(?:suprime|acrescenta|altera|modifica|inclui|retira|substitui|corrige|ajusta|prev[êe]|estabelece|visa|tem)[\s\S]{20,400}?\.)(\s|$)/i); if (m) return corta(m[1]); }
  const L = T.split(/\n/).map((s) => s.trim()).filter(Boolean), t = L.findIndex((s) => /EMENDA .*(N[ºo°.]|PROJETO)/i.test(s)); if (t < 0) return "";
  let r = L.slice(t + 1).join(" ").split(/Sala das (Comiss|Sess)|JUSTIFICA/i)[0].replace(/[.…]{6,}/g, " … ");
  const nova = r.match(/seguintes? (?:reda[cç][aã]o|altera[cç][oõ]es)[^:]*:\s*([\s\S]+)/i); if (nova) r = nova[1];
  return corta(r.replace(/^[“"‘'\s]+/, "").replace(/[”"’']\s*$/, "")); }
const OL = "http://localhost:11434", OBIN = "/Applications/Ollama.app/Contents/Resources/ollama", MODELO = "gemma4:12b";
const SYS_EM = "Você resume UMA emenda a um projeto de lei da Assembleia Legislativa de Santa Catarina para assessores de gabinete. Responda só com JSON {\"r\": \"...\"}. O campo r tem UMA frase em português simples, de 60 a 240 caracteres, dizendo o que a emenda muda no projeto e o efeito prático (ex.: \"Tira do projeto a regra que transferia o cadastro ao responsável legal do inimputável.\", \"Reescreve o projeto: a isenção de ICMS passa a valer só para barcos de até 6,2 m e motores de até 40 HP.\"). Comece com verbo (Tira, Inclui, Muda, Reescreve, Corrige…). Não repita o número do projeto nem o tipo da emenda, não diga \"a emenda\", não invente nada que não esteja no texto.";
let OPROC = null; const ovivo = async () => { try { return (await fetch(OL + "/api/version")).ok; } catch (e) { return false; } };
async function abrirOllama() { if (await ovivo()) return true; if (!fs.existsSync(OBIN)) return false;
  const { spawn } = await import("node:child_process"); OPROC = spawn(OBIN, ["serve"], { env: { ...process.env, OLLAMA_NO_CLOUD: "1" }, stdio: "ignore" });
  for (let i = 0; i < 30 && !(await ovivo()); i++) await espera(1000); return ovivo(); }
async function resumoIA(tx, tipo, proj) { const user = `Emenda ${tipo} ao ${proj}.\n\nTexto da emenda (PDF):\n${String(tx).replace(/Documento assinado[\s\S]{0,300}?\d{2}:\d{2}\.?/g, "").slice(0, 9000)}`;
  for (let k = 1; k <= 2; k++) { const r = await fetch(OL + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(4 * 60e3),
      body: JSON.stringify({ model: MODELO, stream: false, format: "json", think: false, keep_alive: "1m", options: { num_ctx: 8192, temperature: 0.2, num_predict: 300 }, messages: [{ role: "system", content: SYS_EM }, { role: "user", content: user }] }) });
    const j = await r.json(); if (!r.ok) throw new Error(r.status + " " + JSON.stringify(j).slice(0, 120));
    let w = ""; try { w = String(JSON.parse(String(j.message.content).trim().replace(/^```(json)?\s*|\s*```$/g, "")).r || "").trim(); } catch (e) {}
    if (w.length >= 40) return w.length > 260 ? w.slice(0, 258).replace(/\s+\S*$/, "") + "…" : w; }
  return ""; }

const prev = ler("dados/painel/pautas-previstas.json") || { R: [] }, od = ler("dados/painel/ordem-do-dia.json") || { S: [] };
const ids = [...new Set([...(prev.R || []).flatMap((r) => (r.itens || []).map((i) => i.id)), ...(od.S || []).flatMap((S) => (S.itens || []).map((i) => i.id))].filter(Boolean))];
const ant = ler(SAIDA) || { P: {} }, hoje = new Date().toISOString().slice(0, 10), corte = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10);
const P = Object.fromEntries(Object.entries(ant.P || {}).filter(([, v]) => v.v >= corte));
const lidas = process.argv.includes("--reler") ? new Map() : new Map(Object.values(P).flatMap((v) => v.E.map((x) => [x[4], x])));
log(`${ids.length} proposições nas pautas e na Ordem do Dia`);
let nE = 0, novas = 0, falhas = 0;
for (const id of ids) {
  // 09/12/2026: fonte trocada para a aba "Emendas" da proposição (número, autor oficial, tipo, data e o PDF); a aba
  // Documentos não marca todas e o autor tirado do PDF às vezes era só quem assinou. O PDF fica só para o objeto.
  try { const h = await pegar(`${EL}/proposicoes/${id}/emendas`); await espera(400);
    const ems = h.split('<li class="timeline-item').slice(1).map((b) => { const ps = [...b.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => limpa(m[1]));
      const m = (ps[0] || "").match(/^Emenda\s+N[ºo°]\s*(\d+)\s+de\s+(.+)$/i) || [];
      return { doc: (b.match(/href="\/documentos\/([A-Za-z0-9]+)"/) || [])[1], num: m[1] || "", autor: (m[2] || "").replace(/^Deputad[oa]\s+/i, "Dep. "), tipo: limpa((b.match(/<span class="badge[^>]*>([\s\S]*?)<\/span>/) || [])[1]), d: iso(ps.find((p) => /\d{2}\/\d{2}\/\d{4}/.test(p))) }; }).filter((d) => d.doc);
    const E = [];
    for (const d of ems) { const ant = lidas.get(d.doc); let ob = ant ? ant[3] : null;
      if (ob === null) { ob = ""; novas++;
        try { const pdf = path.join(TMP, d.doc + ".pdf"); fs.writeFileSync(pdf, await pegar(`${EL}/documentos/${d.doc}`, true)); await espera(400);
          ob = lerPdf(textoPdf(d.doc, pdf)).ob; fs.rmSync(pdf); } catch (e) {} }
      E.push([d.autor, (d.num ? "Nº " + d.num + " · " : "") + tipoDe(d.tipo), d.d || "", ob, d.doc, ...(ant && ant[5] ? [ant[5]] : [])]); }
    E.sort((a, b) => (a[2] < b[2] ? -1 : 1)); P[id] = { v: hoje, E }; nE += E.length; }
  catch (e) { falhas++; log(`${id}: ${String(e.message).slice(0, 100)}`); } }
// mini resumo das emendas que ainda não têm (6º campo): "ia:" quando escrito pela IA, "tx:" quando tirado do texto
const semRs = Object.entries(P).flatMap(([id, v]) => v.E.filter((x) => !x[5] || /^tx:/.test(x[5])).map((x) => [id, x])), MAXR = +(process.argv.find((a) => a.startsWith("--max-resumos=")) || "=400").split("=")[1];
if (semRs.length) { const ia = await abrirOllama(); let nr = 0, nia = 0; log(`${semRs.length} emendas sem mini resumo${ia ? "" : " (Ollama indisponível: só o texto da justificação)"}`);
  const proj = Object.fromEntries((prev.R || []).flatMap((r) => r.itens || []).concat((od.S || []).flatMap((S) => S.itens || [])).map((i) => [i.id, i.n || ""]));
  for (const [id, x] of semRs.slice(0, MAXR)) { const doc = x[4], ft = path.join(TMP, doc + ".txt"); let tx = "";
    try { if (fs.existsSync(ft)) tx = fs.readFileSync(ft, "utf8"); else { const pdf = path.join(TMP, doc + ".pdf"); fs.writeFileSync(pdf, await pegar(`${EL}/documentos/${doc}`, true)); await espera(400); tx = textoPdf(doc, pdf); fs.rmSync(pdf); } } catch (e) {}
    if (tx.replace(/\s/g, "").length < 80) continue; let r = "";
    if (ia) try { r = await resumoIA(tx, x[1].replace(/^Nº \d+ · /, "").toLowerCase(), proj[id] || "projeto"); if (r) { r = "ia:" + r; nia++; } } catch (e) { log(`resumo ${doc}: ${String(e.message).slice(0, 80)}`); }
    if (!r && !x[5]) { const s = resumoSimples(tx); if (s) r = "tx:" + s; }
    if (r) { x[5] = r; nr++; } }
  if (OPROC) try { OPROC.kill(); } catch (e) {}
  log(`mini resumo: ${nr} emendas (${nia} pela IA)`); }
fs.writeFileSync(path.join(RAIZ, SAIDA), JSON.stringify({ fonte: "e-Legis (ALESC), aba Documentos de cada proposição; autor e objeto lidos do PDF da emenda", gerado: new Date().toISOString(), P }));
log(`${ids.length - falhas} proposições conferidas, ${nE} emendas (${novas} lidas agora)${falhas ? `, ${falhas} falhas` : ""}`);
