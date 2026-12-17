// Consolida o que coletar.mjs baixou em dados/painel/alesc-comissoes.json (16/11/2026).
// Reuniões: registros da agenda das comissões desde 01/02/2023, sem os cancelados e sem reservas de sala; a reunião
// conjunta conta para cada comissão participante. Relatorias: nas pautas, as matérias vêm agrupadas sob
// "DEPUTADO <relator>"; cada matéria conta uma vez por relator e comissão (ela volta à pauta até ser votada).
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { projetosDestaque } from "./projeto-destaque.mjs";
import { gerarAutoria } from "./autoria.mjs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, "../.."), CACHE = join(AQUI, "_cache");
const B = JSON.parse(readFileSync(join(CACHE, "bruto.json"), "utf8")), TX = JSON.parse(readFileSync(join(CACHE, "pautas-texto.json"), "utf8"));
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

// comissões permanentes: chave por palavra do nome (os nomes mudaram ao longo da legislatura)
const CHAVES = [["agricultura", /agricultura/], ["municipais", /assuntos municipais/], ["ccj", /constituicao e justica/], ["defesacivil", /defesa civil/], ["crianca", /crianca/],
  ["deficiencia", /deficiencia/], ["dh", /direitos humanos/], ["economia", /economia/], ["educacao", /educacao/], ["esportes", /esporte/], ["financas", /financas/], ["pesca", /pesca/],
  ["drogas", /drogas/], ["relacoes", /relacionamento institucional|mercosul/], ["saude", /saude/], ["seguranca", /seguranca publica/], ["trabalho", /trabalho administracao/],
  ["transportes", /transportes/], ["turismo", /turismo/], ["idoso", /idos/], ["consumidor", /consumidor/], ["etica", /etica e decoro/], ["ambiente", /meio ambiente/], ["animal", /animal/]];
const chaveDe = (txt) => { const n = norm(txt); return CHAVES.filter(([, re]) => re.test(n)).map(([k]) => k); };

// deputados: nome de exibição → partido; casar nomes das pautas (maiúsculas) e da composição
const PART = B.partidos, DEP = Object.keys(PART), DN = DEP.map((d) => [d, norm(d)]);
const ALIAS = { "soratto": "Estener Soratto", "marcos jose de abreu": "Marquito", "ze milton": "José Milton Scheffer", "massoc": "Massocco", "mauro de nadal": "Mauro De Nadal", "dr vicente": "Dr. Vicente Caropreso", "vicente caropreso": "Dr. Vicente Caropreso", "padre pedro": "Padre Pedro Baldissera", "pedro baldissera": "Padre Pedro Baldissera", "jose milton": "José Milton Scheffer", "pepe collaco": "Pepê Collaço", "sergio guimaraes": "Sérgio Guimarães", "jesse lopes": "Jessé Lopes", "antidio lunelli": "Antídio Lunelli", "mario motta": "Mário Motta", "mauricio eskudlark": "Maurício Eskudlark", "mauricio peixer": "Maurício Peixer" };
// casamento de nomes: exato → apelido → todas as palavras do nome → até 2 letras de diferença (erros de digitação das
// pautas, ex.: "Fernado Krelling", "Mári Motta"); procura primeiro os deputados em exercício, depois os candidatos de 2022
// (ex-deputados e suplentes que passaram pela Casa, com o partido de 2022)
const E22 = JSON.parse(readFileSync(join(RAIZ, "dados/painel/sc-estadual.json"), "utf8")).c.filter((c) => /eleito|suplente/i.test(c.s || ""));
const ANT = {}; E22.forEach((c) => { if (!(c.u in PART)) ANT[c.u] = c.p; });
const lev = (a, b) => { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; };
const CAND = [...DEP.map((d) => [d, norm(d)]), ...Object.keys(ANT).map((d) => [d, norm(d)])];
const QC = {}; const quem = (txt) => { const n = norm(txt).replace(/^(deputad[oa]) /, "").replace(/ (pp|pl|psd|mdb|pt|novo|pdt|psol|psdb)$/, ""); if (!n) return null; if (n in QC) return QC[n];
  let r = (CAND.find(([, x]) => x === n) || [])[0];
  if (!r) for (const [k, v] of Object.entries(ALIAS)) if (n.includes(k)) { r = v; break; }
  if (!r) { const tk = n.split(" "); r = (CAND.find(([, x]) => x.split(" ").every((w) => tk.includes(w)) || (tk.length > 1 && tk.every((w) => x.split(" ").includes(w)))) || [])[0]; }
  if (!r) { const tk = n.split(" "), hit = DEP.filter((d) => { const w = norm(d).split(" "); return tk.length === 1 ? w.includes(tk[0]) : norm(d).startsWith(n); }); if (hit.length === 1) r = hit[0]; }   // nome cortado na quebra de linha do PDF
  if (!r && n.length > 5) { let b = null, bd = 3; for (const [d, x] of CAND) { const k = lev(n, x); if (k < bd) { bd = k; b = d; } } r = b; }
  if (!r) r = txt.replace(/^DEPUTAD[OA]\s+/i, "").toLowerCase().replace(/(^|\s)\p{L}/gu, (m) => m.toUpperCase());
  return QC[n] = r; };
const partido = (d) => PART[d] || (ANT[d] ? ANT[d] + "*" : "—");

// composição atual
const COM = {}; for (const [nome, c] of Object.entries(B.comissoes)) { const [k] = chaveDe(nome); if (!k) continue;
  const mem = [c.presidente, c.vice, ...c.membros].filter(Boolean).map(quem), part = {}; mem.forEach((m) => { const p = partido(m); part[p] = (part[p] || 0) + 1; });
  COM[k] = { nome, presidente: quem(c.presidente), vice: quem(c.vice), membros: c.membros.map(quem), partidos: part, reunioes: { total: 0, ordinaria: 0, extraordinaria: 0, conjunta: 0, audiencia: 0, instalacao: 0, outra: 0, por_ano: {} }, relatorias: {}, materias: new Set() }; }

// reuniões
const TIPO = (t) => { const n = norm(t); return /audiencia publica/.test(n) ? "audiencia" : /conjunta/.test(n) ? "conjunta" : /instalacao/.test(n) ? "instalacao" : /extraordinaria/.test(n) ? "extraordinaria" : /ordinaria/.test(n) ? "ordinaria" : "outra"; };
let reun = 0; const visto = new Set();
// recorte por ano (04/12/2026, relatório das comissões): reuniões, matérias e relatorias de cada comissão em cada ano
const ANO = {}, MES = {}; const anoDe = (k, ano) => ((ANO[k] = ANO[k] || {})[ano] = ANO[k][ano] || { reun: { total: 0, ordinaria: 0, extraordinaria: 0, conjunta: 0, audiencia: 0, instalacao: 0, outra: 0 }, mat: new Set(), rel: {}, datas: [], vis: new Set() });
// 06/12/2026: as reuniões passam a ser contadas pela lista de PRESENÇA do e-Legis (_cache/presenca.json, presenca.py) —
// é o registro da reunião que aconteceu. A agenda (abaixo) continua só para achar as pautas e, se a presença faltar, como reserva.
const PRES = (() => { try { return JSON.parse(readFileSync(join(CACHE, "presenca.json"), "utf8")).reunioes; } catch { return null; } })();
const conta1 = (k, tp, d) => { const ano = d.slice(0, 4), R = COM[k].reunioes; R.total++; R[tp]++; R.por_ano[ano] = (R.por_ano[ano] || 0) + 1;
  const Y = anoDe(k, ano); Y.reun.total++; Y.reun[tp]++; Y.datas.push(d); const mes = d.slice(0, 7); (MES[mes] = MES[mes] || {})[k] = (MES[mes][k] || 0) + 1; };
const PRESD = {};   // presença por deputado, comissão e ano (para o Desempenho)
if (PRES) { const vp = new Set(), TP = { "ordinária": "ordinaria", "extraordinária": "extraordinaria", "conjunta": "conjunta", "preparatória": "instalacao" };
  // 06/12/2026 (pedido do usuário): a reunião de instalação (preparatória) não entra na contagem nem na presença
  // 14/12/2026 (achado do usuário): a Pessoa com Deficiência (e, antes, a Pessoa Idosa) aparece no e-Legis com DOIS nomes
  // ("Comissão de Defesa dos Direitos…" e "Comissão dos Direitos…") para a MESMA reunião, às vezes com hora ou dia diferente
  // e uma das listas em branco. Antes só juntava se dia e hora batessem e ficava com a primeira cópia: perdia a presença
  // (5 reuniões de 2025) e contava a reunião duas vezes. Agora junta pelo número da reunião no ano (comissão + ano + tipo +
  // nº), fica com a data da cópia que tem presença lançada e soma as listas (P vence J, que vence A).
  const GR = new Map();
  for (const r of PRES) { if (r.d > B.gerado.slice(0, 10) || r.tipo === "preparatória") continue;
    for (const k of chaveDe(r.com).filter((k) => COM[k])) { const cheia = r.m.some(([, st]) => st === "P"), dd = (a, b) => Math.abs(new Date(a) - new Date(b)) / 864e5;
      // a mesma reunião: mesma data e hora, ou (com o OUTRO nome da comissão) mesmo tipo e nº, até 2 dias de diferença.
      // Mesmo nome e mesmo nº em datas diferentes são reuniões diferentes (o e-Legis repete números)
      const g = GR.get(k + r.d + r.h) || [...GR.values()].find((x) => x.k === k && r.n && x.r.n === r.n && x.r.tipo === r.tipo && !x.nomes.has(r.com) && dd(x.r.d, r.d) <= 2);
      if (!g) GR.set(k + r.d + r.h, { k, r, m: cheia ? [...r.m] : [], cheia, nomes: new Set([r.com]) });
      else { g.nomes.add(r.com); if (cheia) { g.m.push(...r.m); if (!g.cheia) { g.r = r; g.cheia = true; } } } } }
  for (const { k, r: r0, m: mJ } of GR.values()) { const r = { ...r0, m: mJ };
    { conta1(k, TP[r.tipo] || "outra", r.d); if (!visto.has(r.d + r.h)) { visto.add(r.d + r.h); reun++; }
      const ano = r.d.slice(0, 4), comLista = r.m.some(([, st]) => st === "P");   // lista sem nenhum presente: presença não lançada, não entra no Desempenho
      // 14/12/2026 (conferência lógica): uma situação por deputado em cada reunião (P vence J, que vence A). Nas conjuntas a lista
      // do e-Legis vem com os blocos das comissões colados ("Comissão de X Membro da Comissão Frequência Justificativa NOME") e o
      // mesmo deputado aparecia várias vezes; o titular "(substituído por ...)" não conta presença; e na conjunta a presença só
      // conta para as comissões de que o deputado é membro (ou em que substituiu um membro)
      if (comLista) { const U = {}, rk = { P: 3, J: 2, A: 1 }, Ck = COM[k], memb = new Set([Ck.presidente, Ck.vice, ...Ck.membros].filter(Boolean));
        // 14/12/2026 (regra do usuário): quem SUBSTITUI só lê o voto — não ganha presença na comissão nem vira relator; o membro
        // substituído fica com a falta JUSTIFICADA ("X (substituído por Y)" e "Y (substituindo X)": X recebe J, Y não conta)
        const marca = (d, st) => { if (d && (!U[d] || rk[st] > rk[U[d]])) U[d] = st; };
        // a lista do e-Legis às vezes cola linhas: "A (substituído por B) Substituído - C" = A com a situação "Substituído" e,
        // depois, C com a situação que vem no fim (st); cada pedaço é tratado como uma linha
        const linhas = []; for (const [nm0, st] of r.m) { const ps = String(nm0).split(/Justificativa\s+/).pop().split(/\s+Substitu[ií]do\s*-\s*/); ps.forEach((x, i) => linhas.push([x, i === ps.length - 1 ? st : "J"])); }
        for (const [nm, st] of linhas) {
          if (/subst[ií]tu[ií]do por/i.test(nm)) { const t = quem(nm.replace(/\s*\(.*$/, "")); if (t && (r.tipo !== "conjunta" || memb.has(t))) marca(t, "J"); continue; }
          const sub = (nm.match(/substituindo ([^)]+)\)/i) || [])[1]; if (sub) { const t = quem(sub); if (t && (r.tipo !== "conjunta" || memb.has(t))) marca(t, "J"); continue; }
          const d = quem(nm.replace(/\s*\(.*$/, "")); if (!d) continue;
          if (r.tipo === "conjunta" && !memb.has(d)) continue;
          marca(d, st); }
        for (const [d, st] of Object.entries(U)) { const o = (((PRESD[d] = PRESD[d] || {})[k] = PRESD[d][k] || {})[ano] = PRESD[d][k][ano] || { P: 0, A: 0, J: 0 }); o[st]++; } } } } }
const ULTPRES = PRES ? PRES.reduce((m, r) => (r.d > m ? r.d : m), "") : "";
// 16-17/12/2026 (achado na atualização da tarde): a Coordenadoria lança a presença aos poucos e às vezes não lança a de
// uma reunião (ex.: Pessoa com Deficiência de 09/12). Antes a agenda só valia DEPOIS do último dia com presença, e as
// reuniões daquele dia (e dos anteriores) ainda sem presença sumiam da contagem. Agora, nas 3 semanas até o último dia
// lançado, a reunião da agenda conta se a comissão ainda não tem presença do MESMO tipo naquele dia; antes disso vale só
// a presença; depois do último dia, só a agenda.
const TPP = { "ordinária": "ordinaria", "extraordinária": "extraordinaria", "conjunta": "conjunta", "preparatória": "instalacao" };
const PDIA = new Set(); if (PRES) for (const r of PRES) for (const k of chaveDe(r.com)) PDIA.add(k + "|" + r.d + "|" + (TPP[r.tipo] || r.tipo));
const JANELA = ULTPRES ? new Date(new Date(ULTPRES).getTime() - 21 * 864e5).toISOString().slice(0, 10) : "";
const AGK = new Set();   // comissão|dia|tipo já contados pela agenda (a reunião criada pela Coordenadoria não conta de novo)
const semPres = (ks, d, tp) => (!PRES || d > ULTPRES) ? ks : d < JANELA ? [] : ks.filter((k) => !PDIA.has(k + "|" + d + "|" + tp));
for (const a of B.agenda) { if (a.cancelado || !/comiss/i.test(a.t) || /^reservad/i.test(a.t)) continue;
  if ((a.d || "") > B.gerado.slice(0, 10)) continue;   // agendadas para depois da coleta: ainda não aconteceram (04/12/2026)
  // 15/12/2026 (pedido do usuário: contar as reuniões de hoje): a Coordenadoria lança a presença no e-Legis dias depois da
  // reunião; enquanto isso, as reuniões da agenda posteriores à última data da lista de presença contam pela agenda
  const ks0 = chaveDe(a.t).filter((k) => COM[k]); if (!ks0.length) continue; a._ks = ks0; const ks = semPres(ks0, a.d || "", TIPO(a.t)); if (!ks.length) continue; ks.forEach((k) => AGK.add(k + "|" + a.d + "|" + TIPO(a.t)));
  const id = a.d + a.h + a.t; if (visto.has(id)) continue; visto.add(id); reun++; const tp = TIPO(a.t), ano = (a.d || "").slice(0, 4);
  ks.forEach((k) => { const R = COM[k].reunioes; R.total++; R[tp]++; R.por_ano[ano] = (R.por_ano[ano] || 0) + 1;
    const Y = anoDe(k, ano); Y.reun.total++; Y.reun[tp]++; Y.datas.push(a.d); const mes = (a.d || "").slice(0, 7); (MES[mes] = MES[mes] || {})[k] = (MES[mes][k] || 0) + 1; }); }

// 15/12/2026 (pedido do usuário): reunião criada pela Coordenadoria que não está na agenda da ALESC (pautas-manuais.json,
// "nova" e não desativada; ex.: Ética de 15/12, 13h30) conta como as da agenda enquanto a presença não for lançada
try { for (const m of JSON.parse(readFileSync(join(RAIZ, "dados/painel/pautas-manuais.json"), "utf8")).M || []) {
  if (!m.nova || m.desativada || m.d > B.gerado.slice(0, 10)) continue;
  const ks = semPres(chaveDe(m.t).filter((k) => COM[k]), m.d, TIPO(m.t)).filter((k) => !AGK.has(k + "|" + m.d + "|" + TIPO(m.t))); if (!ks.length) continue; const id = m.d + m.h + m.t; if (visto.has(id)) continue; visto.add(id); reun++;
  const tp = TIPO(m.t), ano = m.d.slice(0, 4);
  ks.forEach((k) => { const R = COM[k].reunioes; R.total++; R[tp]++; R.por_ano[ano] = (R.por_ano[ano] || 0) + 1;
    const Y = anoDe(k, ano); Y.reun.total++; Y.reun[tp]++; Y.datas.push(m.d); const mes = m.d.slice(0, 7); (MES[mes] = MES[mes] || {})[k] = (MES[mes][k] || 0) + 1; }); } } catch (e) {}

// audiências públicas (04/12/2026): na agenda o título quase nunca traz o nome da comissão, então o filtro acima as perde.
// Aqui contam todas por ano (o relatório usa a planilha de eventos, que diz a comissão, a partir de 2025).
const AUD = {}, vistoAud = new Set(); for (const a of B.agenda) { if (a.cancelado || !/audi[eê]ncia p[uú]blica/i.test(a.t) || (a.d || "") > B.gerado.slice(0, 10)) continue;
  const id = a.d + a.h + a.t; if (vistoAud.has(id)) continue; vistoAud.add(id); const ano = (a.d || "").slice(0, 4); AUD[ano] = (AUD[ano] || 0) + 1; }

// relatorias (pautas)
const MAT = /\b(PL|PLC|PEC|PDL|PRS|MSV|MSG|OF|OFC|RQS|RQC|PR|RQ)\s*\.?\s*\/?\s*(\d{3,4})(?:\.\d)?\s*\/\s*(\d{4})/g;
let pautas = 0, semRel = 0;
// dois formatos de pauta: (a) "DEPUTADO <relator>" e as matérias embaixo; (b) a matéria e, depois dela,
// "Relator(a) Designado (a): Deputado <relator>" (pautas de 2023)
const RB = /Relator(?:\(a\))?a?(?: na Comiss[ãa]o [^:]{3,90})?\s*(?:Designad[oa]\s*(?:\(a\))?)?\s*:?\s*Deputad[oa]\s+([^;:]{3,45}?)\s*[;.]?\s*$/i;
for (const a of B.agenda) { if (!a._ks) continue;
  for (const an of a.anexos) { const t = TX[an.id]; if (!t) continue; pautas++;
    const cab = (t.match(/COMISS[ÃA]O (?:DE |DA |DO |DOS |DAS )[^\n,]{3,90}/) || [])[0], kc = (cab ? chaveDe(cab).filter((k) => COM[k]) : [])[0] || a._ks[0], C = COM[kc];
    const conta = (rel, cod) => { const R = C.relatorias[rel] = C.relatorias[rel] || new Set(); R.add(cod); C.materias.add(cod);
      const Y = anoDe(kc, (a.d || "").slice(0, 4)); Y.mat.add(cod); (Y.rel[rel] = Y.rel[rel] || new Set()).add(cod); };
    let rel = null, pend = [], achou = false, ultCods = [];
    for (const lin of t.split(/\n/)) { const l = lin.trim();
      const ra = l.match(/^DEPUTAD[OA]\s+([A-ZÁÉÍÓÚÂÊÔÃÕÇÜ][A-ZÁÉÍÓÚÂÊÔÃÕÇÜ'.\- ]{2,40})$/), rb = l.match(RB);
      if (ra) { rel = /-$/.test(ra[1].trim()) || ra[1].trim().length < 5 ? null : quem(ra[1]); pend = []; continue; }   // fragmento cortado ("MAUR", "MAS-"): não conta
      if (rb) { const r = /-$/.test(rb[1].trim()) || rb[1].trim().length < 5 ? null : quem(rb[1]); if (r) pend.forEach((cod) => conta(r, cod)); if (pend.length) achou = true; pend = []; rel = null; continue; }
      const cods = [...l.matchAll(MAT)].map((m) => `${m[1].replace("MSG", "MSV")}/${m[2].padStart(4, "0")}/${m[3]}`);
      // vista devolvida (05/12/2026): "PL./0357/2022 - DEVOLUÇÃO DE VISTA" ou a matéria e, na linha de baixo, "(Devolução de Vista)"
      if (/DEVOLU[ÇC][ÃA]O DE VISTAS?/i.test(l)) (cods.length ? cods : ultCods).forEach((cod) => anoDe(kc, (a.d || "").slice(0, 4)).vis.add(cod));
      if (cods.length) ultCods = cods;
      for (const m of l.matchAll(MAT)) { const cod = `${m[1].replace("MSG", "MSV")}/${m[2].padStart(4, "0")}/${m[3]}`; if (rel) { conta(rel, cod); achou = true; } else pend.push(cod); } }
    if (!achou) semRel++; } }

// saída
const anos = [...new Set(B.agenda.map((a) => (a.d || "").slice(0, 4)).filter(Boolean))].sort();
const comissoes = Object.entries(COM).map(([k, c]) => ({ chave: k, nome: c.nome, presidente: c.presidente, vice: c.vice, membros: c.membros, partidos: c.partidos, reunioes: c.reunioes,
  materias_relatadas: c.materias.size, relatorias: Object.entries(c.relatorias).map(([d, s]) => ({ deputado: d, partido: partido(d), materias: s.size, membro: [c.presidente, c.vice, ...c.membros].includes(d) })).sort((a, b) => b.materias - a.materias) }))
  .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
const porDep = {}; comissoes.forEach((c) => { [c.presidente, c.vice, ...c.membros].filter(Boolean).forEach((d) => { const o = porDep[d] = porDep[d] || { deputado: d, partido: partido(d), comissoes: 0, presidencias: 0, relatorias: 0, por_comissao: {} }; o.comissoes++; if (d === c.presidente) o.presidencias++; });
  c.relatorias.forEach((r) => { const o = porDep[r.deputado] = porDep[r.deputado] || { deputado: r.deputado, partido: r.partido, comissoes: 0, presidencias: 0, relatorias: 0, por_comissao: {} }; o.relatorias += r.materias; o.por_comissao[c.nome] = r.materias; }); });
const out = { fonte: "ALESC — portalelegis.alesc.sc.gov.br (comissões permanentes: composição, agenda e pautas) e alesc.sc.gov.br/deputados (partido atual)", gerado: B.gerado, periodo: { de: "2023-02-01", ate: B.gerado.slice(0, 10) },
  metodo: { reunioes: PRES ? "lista de presença do e-Legis (reunião registrada como realizada); a conjunta conta para cada comissão participante; a preparatória conta como instalação" : "registros da agenda das comissões, sem cancelados e reservas de sala; a reunião conjunta conta para cada comissão participante", relatorias: "matérias distintas sob cada 'DEPUTADO <relator>' nas pautas; uma matéria conta uma vez por relator e comissão, mesmo voltando à pauta" },
  totais: { reunioes_distintas: reun, pautas_lidas: pautas, pautas_sem_relator_identificado: semRel, comissoes: comissoes.length, anos },
  comissoes, deputados: Object.values(porDep).sort((a, b) => b.relatorias - a.relatorias) };
writeFileSync(join(RAIZ, "dados/painel/alesc-comissoes.json"), JSON.stringify(out));
// arquivo do relatório anual (dados/painel/alesc-comissoes-anual.json): por comissão e ano
const anual = { gerado: B.gerado, periodo: out.periodo, anos, metodo: out.metodo,
  comissoes: Object.entries(COM).map(([k, c]) => ({ chave: k, nome: c.nome, presidente: c.presidente, vice: c.vice, membros: c.membros, partidos: c.partidos,
    anos: Object.fromEntries(Object.entries(ANO[k] || {}).map(([ano, Y]) => [ano, { reunioes: Y.reun, materias: Y.mat.size, vistas: Y.vis.size, ultima: Y.datas.sort().at(-1) || null,
      relatores: Object.entries(Y.rel).map(([d, st]) => [d, partido(d), st.size]).sort((x, y) => y[2] - x[2]) }])) })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
  meses: MES };
// tramitação (e-Legis, só proposições NÃO arquivadas — alesc-tramitacao.json, atualizado pela rotina diária): pareceres
// votados por comissão e ano, diligências e vistas, e dias entre chegar à comissão e o parecer ser votado
try { const TR = JSON.parse(readFileSync(join(RAIZ, "dados/painel/alesc-tramitacao.json"), "utf8")), T = {};
  // 06/12/2026: somam-se as ARQUIVADAS da legislatura (arquivadas.mjs → _cache/prop-arq/), que antes ficavam de fora — sem
  // elas, o que virou lei ou foi arquivado não contava como parecer, distribuição, vista ou diligência
  const PA = join(CACHE, "prop-arq"), jaTem = new Set(TR.proposicoes.map((p) => p.id)); let nArq = 0;
  if (existsSync(PA)) for (const f of readdirSync(PA)) { if (!/^\w{5}\.json$/.test(f)) continue; const p = JSON.parse(readFileSync(join(PA, f), "utf8")); if (jaTem.has(p.id)) continue; TR.proposicoes.push(p); nArq++; }
  // 17/12/2026 (achado na atualização): a proposição que sai da lista diária (arquivada ou virou lei) só entrava de novo
  // depois de uma nova coleta das arquivadas, e até lá os pareceres dela sumiam do relatório (16→17/12: −32 proposições,
  // −35 pareceres na legislatura). Agora a última leitura dela, guardada em _cache/prop pela coleta diária, continua valendo.
  { const PC = join(CACHE, "prop"); for (const p of TR.proposicoes) jaTem.add(p.id);
    if (existsSync(PC)) for (const f of readdirSync(PC)) { if (!/^\w{5}\.json$/.test(f) || jaTem.has(f.slice(0, 5))) continue;
      try { const p = JSON.parse(readFileSync(join(PC, f), "utf8")); if ((p.entrada || "") < "2023-02-01" && !(p.tram || []).some((x) => (x.d || "") >= "2023-02-01")) continue; TR.proposicoes.push({ ...p, arquivada: 1 }); jaTem.add(p.id); nArq++; } catch (e) {} } }
  // designadas: proposições distribuídas a relator na comissão, pela data de distribuição (aba Comissões a tramitar)
  // temas das relatorias (06/12/2026, aba Destaques): mesmo classificador de temas do painel do Gabinete (painel-comissoes.mjs)
  const TEMAS = [["Utilidade pública", /utilidade p[úu]blica/i], ["Patrimônio e datas", /patrim[ôo]nio cultural|calend[áa]rio|dia estadual|semana estadual|m[êe]s estadual|denomina/i], ["Saúde", /sa[úu]de|hospital|m[ée]dic|doen[çc]a|c[âa]ncer|vacina|sus\b/i],
    ["Educação", /educa|escola|ensino|estudant|aluno|professor/i], ["Segurança", /seguran[çc]a p[úu]blica|pol[íi]cia|crime|viol[êe]ncia|penal|presos?\b/i], ["Animais", /anima(l|is)|c[ãa]es|gatos|fauna/i],
    ["Tributos e finanças", /tribut|imposto|icms|ipva|fiscal|or[çc]ament|cr[ée]dito suplementar|fundo/i], ["Servidores", /servidor|cargo|carreira|remunera|vencimento|quadro de pessoal/i], ["Meio ambiente", /ambient|clim|res[íi]duo|[áa]gua|florest/i],
    ["Pessoas com deficiência", /defici[êe]ncia|autis|tea\b/i], ["Mulheres e família", /mulher|fam[íi]lia|g[êe]nero|gestant|m[ãa]es?\b/i], ["Trânsito e transporte", /tr[âa]nsito|rodovi|transporte|ve[íi]culo/i]];
  const temaDe = (e) => (TEMAS.find(([, re]) => re.test(e)) || ["Outros"])[0], DTEMA = {};
    // 14/12/2026 (pedido do usuário, caso Ivan Naatz): "Parecer dado" sozinho não diz nada — o parecer do relator é sempre
    // votado na comissão (aprovado ou rejeitado; com voto vista, voto vencedor de outro deputado, diligência ou encaminhamento).
    // O resultado vem do andamento do e-Legis (a linha da própria comissão: "Parecer FAVORÁVEL Aprovado", "Voto vista
    // CONTRÁRIO Aprovado", "Requerimento de Diligência solicitado"...) e da observação, que diz de quem era o parecer votado.
    const RES = /^(Parecer (FAVORÁVEL|CONTRÁRIO|PRELIMINAR) (Aprovado|Rejeitado)|Parecer pela (MANUTENÇÃO|REJEIÇÃO) do Veto - (Aprovado|Rejeitado)|Voto vista (FAVORÁVEL|CONTRÁRIO) (Aprovado|Rejeitado)|Requerimento de Diligência solicitado|Requerimento à Comissão (APROVADO|REJEITADO)|Requerimento de Encaminhamento Solicitado|Aprovado|Rejeitado)$/i;
    const minus = (x) => String(x || "").toLowerCase();
    const rotRes = (t) => { const s = t.sit || "", o = t.obs || "", m = s.match(RES); if (!m) return null;
      const res = minus(m[3] || m[5] || m[7] || m[8] || (/aprovad/i.test(o) ? "aprovado" : /rejeitad/i.test(o) ? "rejeitado" : s)).replace(/o$/, "o");
      if (m[2]) return `Parecer ${minus(m[2])} · ${res}`;
      if (m[4]) return `Parecer pela ${minus(m[4])} do veto · ${res}`;
      if (m[6]) return `Voto vista ${minus(m[6])} · ${res}`;
      // 14/12/2026 (usuário): não existe "parecer pelo encaminhamento" — o parecer é sempre favorável (admissibilidade) ou
      // contrário; o que manda a matéria adiante para outra comissão foi aprovado, então é favorável
      if (/Encaminhamento/i.test(s) || /encaminhamento/i.test(o)) return `Parecer favorável · ${/rejeitad/i.test(o) ? "rejeitado" : "aprovado"}`;
      // requerimentos do relator não são parecer: diligência, apensamento, tramitação conjunta
      const ap = /REJEITADO/.test(s) ? "rejeitad" : "aprovad";
      if (/Dilig/i.test(s) || /dilig[eê]ncia/i.test(o)) return `Requerimento de diligência${/interna/i.test(o) ? " interna" : /externa/i.test(o) ? " externa" : /mesa/i.test(o) ? " à Mesa" : ""} · ${ap}o`;
      if (/apensa/i.test(o)) return `Requerimento de apensamento · ${ap}o`;
      if (/conjunta/i.test(o)) return `Requerimento de tramitação conjunta · ${ap}o`;
      if (/Requerimento/i.test(s)) return `Requerimento · ${ap}o`;
      return `Parecer · ${res}`; };
    const deQuem = (o) => { const m = String(o || "").match(/(?:Dep\.?|Deputad[oa])\s+(.+?)\s+(?:aprovad|rejeitad|pelo|pela|por)\b/i); return m ? quem(m[1]) || null : null; };
    // resultado da relatoria r na comissão c: a votação da comissão entre a distribuição e a conclusão (a que cita o relator, se houver)
    const resultado = (p, c, r) => { const E = (p.tram || []).filter((t) => t.de === c.nome && RES.test(t.sit || "") && (t.d || "") >= (r.dist || ""));
      // sem nenhuma votação da comissão depois da distribuição: a relatoria foi encerrada por despacho (redistribuição a outra
      // comissão, apensação, arquivamento) — não houve parecer votado
      if (!E.length) return r.concl && !r.voto ? "Relatoria encerrada sem votação na comissão" : null; const fim = r.concl || "9999", dentro = E.filter((t) => t.d <= fim), eu = quem(r.relator) || r.relator;
      if (r.concl && !dentro.length) return "Relatoria redistribuída";   // concluída sem votação na comissão: passou a outro relator
      // o parecer (ou voto vista) vem antes dos requerimentos: o relator pode pedir diligência e depois dar o parecer
      const ehP = (x) => /^(Parecer|Voto vista|Aprovado$|Rejeitado$)/i.test(x.sit) || /Encaminhamento/i.test(x.sit), DP = dentro.filter(ehP);
      const t = DP.find((x) => deQuem(x.obs) === eu) || DP.find((x) => x.d === r.concl) || DP.at(-1) || dentro.find((x) => deQuem(x.obs) === eu) || dentro.at(-1) || E.filter(ehP).find((x) => deQuem(x.obs) === eu) || E[0];
      const rt = rotRes(t), dq = deQuem(t.obs); return rt && dq && dq !== eu ? `${rt} · ${/^Requerimento/.test(rt) ? "pedido do" : /^Voto vista/.test(rt) ? "voto do" : "parecer do"} Dep. ${dq}` : rt; };
    // parecer de fato votado pela comissão (não conta a relatoria que passou a outro relator ou foi encerrada por despacho)
    const rotRel = (p, c, r) => r.voto || r.concl ? resultado(p, c, r) || r.voto || c.parecer?.res || "Parecer dado" : undefined;
    const votou = (p, c, r) => { const x = rotRel(p, c, r); return !!x && !/^(Relatoria (redistribuída|encerrada)|Requerimento)/.test(x); };
  // relatorias dos membros (10/12/2026): por comissão e relator, as recebidas (distribuídas a ele) e as relatadas (com voto)
  const RM = {};
  const DES = {}, DESD = {}; for (const p of TR.proposicoes) for (const c of p.comissoes || []) { const k = chaveDe(c.nome)[0]; if (!k) continue; const vistoP = new Set();
    // 10/12/2026: a linha com "v" é pedido de vista, não relatoria (antes contava como relatoria do deputado)
    // 14/12/2026 (conferência lógica): a matéria conta para o relator UMA vez, no ano da PRIMEIRA distribuição a ele nesta
    // comissão (antes contava em cada ano em que foi redistribuída a ele, e o biênio somava a mesma matéria duas vezes)
    const prim = {}; for (const r of c.relatores || []) { if (!r.dist || r.dist < "2023-02-01" || r.v) continue; const d0 = quem(r.relator); prim[d0] = prim[d0] && prim[d0].dist <= r.dist ? prim[d0] : r; if (votou(p, c, r)) prim["#v" + d0] = 1; }
    for (const r of c.relatores || []) { if (!r.dist || r.dist < "2023-02-01" || r.v) continue; const ano = r.dist.slice(0, 4), id = ano + p.id;
      if (prim[quem(r.relator)] === r) { const d0 = quem(r.relator), M = ((RM[k] = RM[k] || {})[d0] = RM[k][d0] || {}), Y = M[ano] = M[ano] || [new Set(), new Set()]; Y[0].add(p.id); if (prim["#v" + d0]) Y[1].add(p.id); }
      if (!vistoP.has(id)) { vistoP.add(id); ((DES[k] = DES[k] || {})[ano] = DES[k][ano] || new Set()).add(p.id); }
      const d = quem(r.relator); if (prim[d] !== r) continue; (((DESD[d] = DESD[d] || {})[k] = DESD[d][k] || {})[ano] = DESD[d][k][ano] || new Set()).add(p.id);
      const tm = temaDe(p.ementa || ""), TD = ((DTEMA[d] = DTEMA[d] || {})[ano] = DTEMA[d][ano] || {}); (TD[tm] = TD[tm] || new Set()).add(p.id); } }
  const tAno = (k, ano) => ((T[k] = T[k] || {})[ano] = T[k][ano] || { pareceres: 0, favoravel: 0, contrario: 0, veto: 0, rejeitado: 0, diligencias: 0, vistas: 0, dias: [] });
  const dd = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
  for (const p of TR.proposicoes) { let cur = null; const ini = {};
    for (const e of [...(p.tram || [])].sort((x, y) => (x.d || "").localeCompare(y.d || ""))) { const sit = e.sit || "", ano = (e.d || "").slice(0, 4);
      const kp = /^Comiss/.test(e.para || "") ? chaveDe(e.para)[0] : null, kd = /^Comiss/.test(e.de || "") ? chaveDe(e.de)[0] : null;
      if (/Aguardando aprecia/.test(sit) && kp) { cur = kp; if (!ini[kp]) ini[kp] = e.d; continue; }
      if (/^Parecer|^Voto vista/.test(sit) && kd && /Aprovado|Rejeitado/.test(sit)) { const Y = tAno(kd, ano); Y.pareceres++;
        if (/Rejeitado/.test(sit)) Y.rejeitado++; else if (/Veto/.test(sit)) Y.veto++; else if (/CONTR/.test(sit)) Y.contrario++; else Y.favoravel++;
        if (ini[kd] && !/Rejeitado/.test(sit)) { const n = dd(ini[kd], e.d); if (n >= 0) Y.dias.push(n); delete ini[kd]; } continue; }
      if (/Diligência solicitado/.test(sit) && cur) tAno(cur, ano).diligencias++;
      if (/^Vista ao/.test(sit) && (kd || cur)) tAno(kd || cur, ano).vistas++; } }
  const med = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
  anual.designadas = Object.fromEntries(Object.entries(DES).map(([k, A]) => [k, Object.fromEntries(Object.entries(A).map(([a, st]) => [a, st.size]))]));
  anual.relatorias_temas = Object.fromEntries(Object.entries(DTEMA).map(([d, A]) => [d, Object.fromEntries(Object.entries(A).map(([a, T]) => [a, Object.fromEntries(Object.entries(T).map(([t, st]) => [t, st.size]))]))]));
  anual.relatorias_membros = Object.fromEntries(Object.entries(RM).map(([k, M]) => [k, Object.fromEntries(Object.entries(M).map(([d, A]) => [d, Object.fromEntries(Object.entries(A).map(([a, [rc, rl]]) => [a, [rc.size, rl.size]]))]))]));
  anual.relatorias_elegis = Object.fromEntries(Object.entries(DESD).map(([d, C]) => [d, Object.fromEntries(Object.entries(C).map(([k, A]) => [k, Object.fromEntries(Object.entries(A).map(([a, st]) => [a, st.size]))]))]));
  anual.tramitacao = { gerado: TR.gerado, arquivadas_somadas: nArq, nota: nArq ? "proposições do e-Legis (não arquivadas e as arquivadas desde 01/02/2023)" : "proposições não arquivadas no e-Legis; as já arquivadas (inclusive as que viraram lei) não entram",
    comissoes: Object.fromEntries(Object.entries(T).map(([k, A]) => [k, Object.fromEntries(Object.entries(A).map(([ano, Y]) => [ano, { ...Y, dias: undefined, n_dias: Y.dias.length, media_dias: Y.dias.length ? Math.round(Y.dias.reduce((s, x) => s + x, 0) / Y.dias.length) : null, mediana_dias: med(Y.dias) }]))])) };
  // estoque agora: o que está parado em cada comissão (alesc-comissoes-tram.json)
  const CT = JSON.parse(readFileSync(join(RAIZ, "dados/painel/alesc-comissoes-tram.json"), "utf8")), E = {};
  const SG = Object.fromEntries((CT.coms || []).map(([n, sg]) => [sg, chaveDe(n)[0]]));
  // 06/12/2026: ativos HOJE — vista em curso (campo "vista" da proposição na comissão) e diligência em curso (pedida pela
  // comissão e ainda sem fim/resposta; nesse tempo a proposição fica fora da comissão, no gabinete ou no Expediente)
  const VA = {}, DA = {};
  for (const x of CT.L) { const kx = SG[x.csig]; if (kx && x.vista) VA[kx] = (VA[kx] || 0) + 1;
    let com = null, ativa = null; for (const [, sit, setor] of x.tram || []) { if (/^Comiss/.test(setor || "")) com = chaveDe(setor)[0] || com;
      if (/Dilig[êe]ncia solicitad|^Em Dilig/.test(sit)) ativa = ativa || com; else if (/Fim de [Dd]ilig|Respondida a Dilig|Cumprida a Dilig/.test(sit)) ativa = null; }
    if (ativa) DA[ativa] = (DA[ativa] || 0) + 1; }
  for (const x of CT.L) { const k = SG[x.csig]; if (!k) continue; const o = E[k] = E[k] || { total: 0, mais90: 0, dias: [], por_ano: {} }; o.total++; if (x.ano) o.por_ano[x.ano] = (o.por_ano[x.ano] || 0) + 1; if ((x.dias || 0) > 90) o.mais90++; o.dias.push(x.dias || 0); }
  anual.projetos_destaque = projetosDestaque(CT.L);
  // 10/12/2026 (pedido do usuário): todas as proposições que passaram por cada comissão nesta legislatura, em tramitação e
  // arquivadas, para o relatório da comissão (?doc=c-<chave>): ementa, mini resumo (só as em tramitação, alesc-comissoes-resumos),
  // autor, caminho pelas comissões, relator e voto nesta comissão e se virou lei. Um arquivo por comissão em
  // dados/painel/comissoes-props/<chave>.json (só é baixado quando o relatório daquela comissão abre).
  { const SIGN = { agricultura: "CAG", idoso: "CDPI", relacoes: "CRI", ...Object.fromEntries((CT.coms || []).map(([n, sg]) => [chaveDe(n)[0], sg])) };   // 14/12/2026: a lista de siglas do estoque só traz as comissões com matéria parada hoje
    let RSM = {}; try { RSM = JSON.parse(readFileSync(join(RAIZ, "dados/painel/alesc-comissoes-resumos.json"), "utf8")).R || {}; } catch (e) {}
    // 13/12/2026: número da norma (a observação do trâmite "Transformado em Lei" traz "Lei nº 20.118, de 01/12/2026"), para a etiqueta do relatório impresso
    const normaDe = (t) => { const m = String(t.obs || "").match(/(Lei Complementar|Lei|Emenda Constitucional|Resolução)\s*n?[º°o.]*\s*([\d.]+)(?:,?\s*de\s*(\d{1,2})\/(\d{1,2})\/(\d{4}))?/i);
      return m ? `${m[1]} nº ${m[2]}${m[5] ? `, de ${m[3].padStart(2, "0")}/${m[4].padStart(2, "0")}/${m[5]}` : ""}` : undefined; };   // 14/12/2026: com a data da norma (não a do trâmite)
    // 14/12/2026 (conferência por amostra, pedido do usuário): o que aconteceu DEPOIS das comissões — norma gerada (lei, resolução,
    // emenda constitucional), veto (total/parcial, a mensagem MSV e se foi mantido) e a fase atual de quem segue em tramitação
    const NORMA = /Transformad[oa] em Lei|Promulgad|Resultou na Resolu|Resultou em Emenda Constitucional/i;
    const vetoDe = (tr) => { const v = tr.find((t) => /^Veto (total|parcial)/i.test(t.sit || "")); if (!v) return undefined;
      const m = tr.map((t) => String(t.obs || "")).join(" ").match(/MSV\/0*(\d+)\/(\d{4})|Mensagem n?[º°o.]*\s*0*(\d+),? de (\d{4})/i);
      const r = tr.some((t) => /^Mantido o Veto/i.test(t.sit || "")) ? "mantido" : tr.some((t) => /Rejeitado o Veto|Veto rejeitado|Derrubad/i.test(t.sit || "")) ? "rejeitado" : undefined;
      return { t: /parcial/i.test(v.sit) ? "parcial" : "total", m: m ? `MSV ${m[1] || m[3]}/${m[2] || m[4]}` : undefined, r }; };
    const GEN = /assinatura de setor|providências|Publica|Publicad|ofício|Ofício|^Encaminhado|Documentos Anexados|Devolução|Aguardando resposta|leitura no Expediente|Lido no Expediente|Processo físico|Fez Juntada|Anexado|Aguardando geração/i;
    const FASES = [[/autorização para entrar na Ordem do Dia/i, "aguardando entrar na Ordem do Dia"], [/Discussão e Votação|Comunicado.*(Ordem do Dia|Plenário)|Aguardando Comunicado|Deixou de ser apreciado|Retirado - Recebeu Emenda/i, "na Ordem do Dia (Plenário)"],
      [/Votação da Redação Final|Redação Final - Providencie|Expedição do Autógrafo|^Aprovado$/i, "aguardando autógrafo"], [/Autógrafo expedido/i, "autógrafo submetido à análise do Governador"],
      [/^Veto|^Transformado$|do Veto/i, "vetado, veto em análise"], [/Fim de Dilig|Expirou o Prazo da Dilig/i, "diligência (decurso de prazo)"], [/Respondida a Dilig|Cumprida a Dilig|Diligência devolvida/i, "diligência respondida"],
      [/Dilig/i, "em diligência"], [/Aguardando encaminhamento às Comissões|Definidas as comissões/i, "aguardando distribuição às comissões"], [/Apensado ao|foi Apensado|^Apensado/i, "apensada a outro processo"],
      [/apreciação pela Comissão|Distribu[íi]do ao Relator|Vista|vista|Votação do Parecer|Parecer|Audiência|Requerimento/i, ""]];
    const faseDe = (tr) => { for (let i = tr.length - 1; i >= 0; i--) { const x = tr[i].sit || ""; if (GEN.test(x)) continue; const f = FASES.find(([re]) => re.test(x)); if (f) return f[1] || undefined; } return undefined; };
    const codF = (c) => { const m = String(c || "").match(/^(\w+)\.?\/0*(\d+)\/(\d{4})$/); return m ? `${m[1]} ${m[2]}/${m[3]}` : String(c || ""); };
    const PC = {};
    for (const p of TR.proposicoes) { const cs = (p.comissoes || []).map((c) => ({ c, k: chaveDe(c.nome)[0] })).filter((x) => x.k); if (!cs.length) continue;
      const arq = !!p.arquivada && p.arquivada !== "0", leiT = (p.tram || []).find((t) => NORMA.test(t.sit || "")), vt = vetoDe(p.tram || []), fs = !arq && !leiT ? faseDe(p.tram || []) : undefined;
      const rl = (c) => (c.relatores || []).filter((r) => !r.v), feito = (c) => !!(c.parecer || rl(c).some((r) => r.voto || r.concl));
      const cam = cs.map(({ c, k }) => [SIGN[k] || k, feito(c) ? "ok" : !arq && rl(c).length ? "atual" : "falta"]);
      for (const { c, k } of cs) { const R = rl(c), d = R.map((r) => r.dist).filter((x) => x && x >= "2023-02-01").sort()[0] || (R.some((r) => r.dist) ? "0" : null);   // 14/12/2026: matéria que veio da legislatura anterior e foi redistribuída nesta também entra
        if (!((d && d >= "2023-02-01") || (!d && (p.entrada || "") >= "2023-02-01"))) continue;
        const r0 = R.find((r) => votou(p, c, r)) || R.find((r) => r.voto || r.concl) || R[0];
        (PC[k] = PC[k] || []).push({ id: p.id, cod: codF(p.cod), e: p.ementa || "", w: RSM[p.id]?.w || RSM[p.id]?.m || undefined, a: p.autoria || "", cam, rel: r0 ? quem(r0.relator) || r0.relator : undefined,
          v: r0 && (r0.voto || r0.concl) ? resultado(p, c, r0) || r0.voto || c.parecer?.res || undefined : r0?.voto || c.parecer?.res || undefined, d: d || p.entrada || undefined,
          // 14/12/2026 (conferência lógica): TODOS os relatores que receberam a matéria nesta comissão [nome, data da distribuição, voto] —
          // antes só ficava um (o que votou), e quem recebeu e foi substituído sumia da lista do relatório do membro, mas contava no quadro
          rs: R.filter((r) => r.dist && r.dist >= "2023-02-01").map((r) => [quem(r.relator) || r.relator, r.dist, rotRel(p, c, r)].filter((x, i) => i < 2 || x)), lei: leiT ? leiT.d || true : undefined, ln: leiT ? normaDe(leiT) : undefined, arq: arq ? 1 : undefined, sit: arq ? undefined : p.situacao || undefined,
          vt, fs, vi: (c.relatores || []).filter((r) => r.v).map((r) => quem(r.relator) || r.relator), ch: (() => { const A = (p.tram || []).filter((t) => /apreciação pela Comissão/i.test(t.sit || "")).at(-1); return !arq && !leiT && !fs && A && A.para === c.nome ? A.d : undefined; })() });   // na comissão desde (só se ela está nesta comissão agora)
          const it = PC[k].at(-1); if (!it.vi.length) delete it.vi; } }
    const dirP = join(RAIZ, "dados/painel/comissoes-props"); mkdirSync(dirP, { recursive: true });
    for (const [k, L] of Object.entries(PC)) { L.sort((x, y) => String(y.d || "").localeCompare(String(x.d || ""))); writeFileSync(join(dirP, k + ".json"), JSON.stringify({ gerado: new Date().toISOString(), n: L.length, L })); }
    // 14/12/2026 (retrospectiva geral): proposições distintas que passaram pelas comissões, por ano da 1ª distribuição, e quantas
    // foram aprovadas (lei, resolução ou emenda constitucional) — sem baixar as listas de cada comissão
    { const U = {}; Object.values(PC).flat().forEach((x) => { const d = String(x.d || ""); if (!d) return; const q = U[x.id || x.cod]; if (!q || d < q[0]) U[x.id || x.cod] = [d, !!x.lei]; });
      const pa = {}; Object.values(U).forEach(([d, l]) => { const o = pa[d.slice(0, 4)] = pa[d.slice(0, 4)] || [0, 0]; o[0]++; if (l) o[1]++; }); anual.props_resumo = pa; }
    gerarAutoria(RAIZ); }   // 12/12/2026: autoria de cada deputado (retrospectiva › Suas proposições)
   // 10/12/2026: projeto de autoria em destaque (homenagem › Causas que abraçou)
  anual.estoque = { gerado: CT.gerado, comissoes: Object.fromEntries([...new Set([...Object.keys(E), ...Object.keys(VA), ...Object.keys(DA)])].map((k) => { const o = E[k] || { total: 0, mais90: 0, dias: [], por_ano: {} }; return [k, { total: o.total, mais90: o.mais90, mediana_dias: med(o.dias), por_ano: o.por_ano, vistas_ativas: VA[k] || 0, diligencias_ativas: DA[k] || 0 }]; })) };
} catch (e) { console.log("tramitação: " + e.message); }
anual.audiencias_agenda = AUD;
anual.presenca = PRES ? { fonte: "e-Legis › Comissões Permanentes › Presença", por_deputado: PRESD } : null;
anual.deputados_exercicio = PART;   // os 40 deputados em exercício → partido (aba Destaques: um cartão para cada um)
writeFileSync(join(RAIZ, "dados/painel/alesc-comissoes-anual.json"), JSON.stringify(anual));

// links abertos das retrospectivas (06/12/2026): d/<nome>/index.html para cada deputado com relatoria, presidência ou
// vaga em comissão. Página mínima com a prévia do WhatsApp (título, descrição e foto) que abre o painel na retrospectiva
// dele (comissoes-relatorio.html?retro=<nome>). SITE: endereço público do site — trocar aqui se o domínio mudar.
{ const SITE = "https://maislegis.github.io/";
  const slug = (n) => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim().replace(/ /g, "-");
  let FT = {}; try { const J = JSON.parse(readFileSync(join(RAIZ, "dados/painel/deputados-emendas.json"), "utf8")); for (const [n, i] of Object.entries(J.nomes || {})) if (J.dp?.[i]?.[2]) FT[slug(n)] = J.dp[i][2]; (J.dp || []).forEach(([n, , f]) => { if (f) FT[slug(n)] = f; }); } catch {}
  try { const C = JSON.parse(readFileSync(join(RAIZ, "dados/painel/fotos-correcoes.json"), "utf8")); for (const [n, f] of Object.entries(C)) if (!n.startsWith("_")) FT[slug(n)] = f; } catch {}
  const bi = anos.slice(-2).join("–"), esc = (x) => String(x).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const nomesD = new Set(Object.keys(PART)), sls = new Set([...nomesD].map(slug));   // um link para cada deputado em exercício
  for (const f of existsSync(join(RAIZ, "d")) ? readdirSync(join(RAIZ, "d")) : []) if (!sls.has(f)) rmSync(join(RAIZ, "d", f), { recursive: true, force: true });
  for (const d of nomesD) { const sl = slug(d), dir = join(RAIZ, "d", sl), alvo = `../../painel/comissoes-relatorio.html?retro=${sl}`; mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.html"), `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d)} · retrospectiva nas comissões ${bi}</title>
<meta property="og:title" content="${esc(d)} · retrospectiva nas comissões ${bi}">
<meta property="og:description" content="Relatorias, temas, presidência e eventos nas comissões da Assembleia Legislativa de Santa Catarina.">
${FT[sl] ? `<meta property="og:image" content="${SITE}dados/fotos/${esc(FT[sl])}">
` : ""}<meta http-equiv="refresh" content="0; url=${alvo}">
<script>location.replace("${alvo}" + (location.search ? "&" + location.search.slice(1) : "") + location.hash)</script></head><body><p><a href="${alvo}">Abrir a retrospectiva</a></p></body></html>
`);
    // vídeo mudo para postar (07/12/2026): d/<nome>/video/ → comissoes-relatorio.html?video=<nome> (gravado no aparelho de quem abre)
    const vd = join(dir, "video"), alvo3 = `../../../painel/comissoes-relatorio.html?video=${sl}`; mkdirSync(vd, { recursive: true });
    writeFileSync(join(vd, "index.html"), `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d)} · retrospectiva em vídeo ${bi}</title>
<meta property="og:title" content="${esc(d)} · retrospectiva nas comissões em vídeo">
<meta property="og:description" content="Vídeo vertical, no formato de story, para postar nas redes sociais.">
${FT[sl] ? `<meta property="og:image" content="${SITE}dados/fotos/${esc(FT[sl])}">` : ""}
<meta http-equiv="refresh" content="0; url=${alvo3}">
<script>location.replace("${alvo3}" + (location.search ? "&" + location.search.slice(1) : ""))</script></head><body><p><a href="${alvo3}">Abrir o vídeo</a></p></body></html>
`);
    // relatório completo do biênio (para imprimir ou salvar em PDF): d/<nome>/relatorio/ → comissoes-relatorio.html?doc=<nome>
    const rd = join(dir, "relatorio"), alvo2 = `../../../painel/comissoes-relatorio.html?doc=${sl}`; mkdirSync(rd, { recursive: true });
    writeFileSync(join(rd, "index.html"), `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(d)} · relatório nas comissões ${bi}</title>
<meta property="og:title" content="${esc(d)} · relatório completo nas comissões ${bi}">
<meta property="og:description" content="Comissões, relatorias, temas, presidência, eventos e frentes parlamentares na Assembleia Legislativa de Santa Catarina.">
${FT[sl] ? `<meta property="og:image" content="${SITE}dados/fotos/${esc(FT[sl])}">` : ""}
<meta http-equiv="refresh" content="0; url=${alvo2}">
<script>location.replace("${alvo2}" + (location.search ? "&" + location.search.slice(1) : ""))</script></head><body><p><a href="${alvo2}">Abrir o relatório</a></p></body></html>
`); }
  console.log(`retrospectivas: ${nomesD.size} links em d/`); }
console.log(`ok: ${comissoes.length} comissões, ${reun} reuniões, ${pautas} pautas lidas (${semRel} sem relator identificado), ${out.deputados.length} deputados`);
