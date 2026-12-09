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
          ob = lerPdf(JSON.parse(execFileSync("swift", [path.join(RAIZ, "ferramentas/comissoes/pdftexto.swift"), pdf], { encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] }))[d.doc] || "").ob; fs.rmSync(pdf); } catch (e) {} }
      E.push([d.autor, (d.num ? "Nº " + d.num + " · " : "") + tipoDe(d.tipo), d.d || "", ob, d.doc]); }
    E.sort((a, b) => (a[2] < b[2] ? -1 : 1)); P[id] = { v: hoje, E }; nE += E.length; }
  catch (e) { falhas++; log(`${id}: ${String(e.message).slice(0, 100)}`); } }
fs.writeFileSync(path.join(RAIZ, SAIDA), JSON.stringify({ fonte: "e-Legis (ALESC), aba Documentos de cada proposição; autor e objeto lidos do PDF da emenda", gerado: new Date().toISOString(), P }));
log(`${ids.length - falhas} proposições conferidas, ${nE} emendas (${novas} lidas agora)${falhas ? `, ${falhas} falhas` : ""}`);
