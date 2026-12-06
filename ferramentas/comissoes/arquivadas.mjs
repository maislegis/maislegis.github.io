// Proposições ARQUIVADAS desde 01/02/2023 (06/12/2026, revisão dos números do relatório das comissões): a coleta diária
// (tramitacao.mjs) só lê as não arquivadas, então tudo o que virou lei ou foi arquivado na legislatura sumia das contas
// de pareceres, distribuições a relator, vistas e diligências. Esta coleta lê, uma vez, as arquivadas da legislatura
// (abas Tramitações e Comissões a tramitar) e guarda em _cache/prop-arq/ (fora do git; o consolidar.mjs soma com as
// não arquivadas). Custo: ~3.300 proposições × 2 páginas do e-Legis, com pausa de 0,5 s; nada no Supabase.
// Uso: node ferramentas/comissoes/arquivadas.mjs
import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const AQUI = dirname(fileURLToPath(import.meta.url)), CACHE = join(AQUI, "_cache/prop-arq");
mkdirSync(CACHE, { recursive: true });
const EL = "https://portalelegis.alesc.sc.gov.br", UA = { "User-Agent": "Mozilla/5.0 (Macintosh) SimulaLEGIS-pesquisa (painel de comissões; poucas consultas)" };
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms)), log = (s) => console.log(`[${new Date().toLocaleTimeString("pt-BR")}] ${s}`);
async function pegar(u) { for (let t = 1; t <= 4; t++) { try { const r = await fetch(u, { headers: UA, redirect: "follow" }); if (r.ok) return await r.text(); if (r.status < 500 && r.status !== 429) throw new Error(`${r.status} em ${u}`); } catch (e) { if (t === 4) throw e; } await espera(3000 * t); } }
const ent = (s) => String(s || "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const limpa = (s) => ent(String(s || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const iso = (br) => { const m = String(br || "").match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[2]}-${m[1]}` : null; };
function lerTram(tr) { const T = []; for (const li of tr.split('<li class="timeline-item').slice(1)) { const sit = limpa((li.match(/<p class="mb-1 fw-bold">([\s\S]*?)<\/p>/) || [])[1]), d = iso((li.match(/<small>\s*(\d{2}\/\d{2}\/\d{4})\s*<\/small>/) || [])[1]);
    const sm = [...li.matchAll(/<small class="text-center">([\s\S]*?)<\/small>/g)].map((x) => limpa(x[1]));
    const obs = limpa((li.match(/<p class="mb-1 text-primary fst-italic">\s*<small>([\s\S]*?)<\/small>/) || [])[1]) || null;
    T.push({ sit, d, de: sm[0] || null, para: sm[1] || null, ...(obs ? { obs } : {}) }); } return T.filter((x) => x.sit || x.d); }
const LISTA = [], LF = join(CACHE, "_lista.json");
if (existsSync(LF)) LISTA.push(...JSON.parse(readFileSync(LF, "utf8")));
else { for (let pg = 1, tot = 1; pg <= tot; pg++) {
    const h = await pegar(`${EL}/proposicoes/processo-legislativo?arquivados=1&inicio=2023-02-01&page=${pg}`);
    const n = limpa(h).match(/Exibindo \d+ - \d+ de ([\d.]+)/); if (n) tot = Math.ceil(+n[1].replace(/\./g, "") / 10);
    for (const c of h.split('<div class="card card-alesc mb-3">').slice(1)) { const id = (c.match(/href="\/proposicoes\/([A-Za-z0-9]{5})"/) || [])[1]; if (!id) continue;
      const t = c.replace(/<[^>]+>/g, "\n").split("\n").map((x) => limpa(x)).filter(Boolean), pega = (rot) => { const i = t.indexOf(rot); return i >= 0 ? t[i + 1] : null; };
      LISTA.push({ id, cod: t[0], ementa: t[1], entrada: iso(pega("Entrada")), autoria: pega("Autoria"), setor: pega("Setor atual"), situacao: pega("Situação atual"), arquivada: 1 }); }
    if (pg % 25 === 0) log(`lista: página ${pg}/${tot}`); await espera(500); }
  writeFileSync(LF, JSON.stringify(LISTA)); }
log(`lista: ${LISTA.length} arquivadas desde 01/02/2023`);
let i = 0;
for (const p of LISTA) { i++; const arq = join(CACHE, p.id + ".json"); if (existsSync(arq)) continue;
  let tr, ct; try { tr = await pegar(`${EL}/proposicoes/${p.id}/tramitacoes`); await espera(500); ct = await pegar(`${EL}/proposicoes/${p.id}/comissoes-tramitar`); await espera(500); }
  catch (e) { log(`${p.id}: falha (${String(e.message).slice(0, 60)})`); await espera(5000); continue; }
  const C = []; for (const li of ct.split('<li class="timeline-item').slice(1)) { const nome = limpa((li.match(/<p class="mb-2 fw-bold">([\s\S]*?)<\/p>/) || [])[1]); if (!nome) continue;
    const rows = [...li.matchAll(/<div class="row">\s*<div class="col-4 col-lg-8 text-nowrap">([\s\S]*?)<\/div>\s*<div class="col-4 col-lg-2 text-nowrap">([\s\S]*?)<\/div>\s*<div class="col-4 col-lg-2 text-nowrap">([\s\S]*?)<\/div>/g)].map((r) => ({ relator: limpa(r[1]), dist: iso(r[2]), concl: iso(r[3]) }));
    const pb = li.match(/<div class="flex-grow-1">\s*<strong>([\s\S]*?)<\/strong>(?:<br>)?\s*<em[^>]*>([\s\S]*?)<\/em>\s*<\/div>\s*<div class="text-end">([\s\S]*?)<\/div>/);
    C.push({ nome, aguarda: /aguardando distribui/i.test(li), relatores: rows, parecer: pb && limpa(pb[1]) !== "-" ? { res: limpa(pb[1]), txt: limpa(pb[2]), d: iso(pb[3]) } : null }); }
  writeFileSync(arq, JSON.stringify({ ...p, tram: lerTram(tr), comissoes: C }));
  if (i % 100 === 0) log(`detalhes: ${i}/${LISTA.length}`); }
log("ok");
