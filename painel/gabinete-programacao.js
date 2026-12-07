// Gabinete › Administrativo › Agenda › "Agenda <parlamentar>" (07/12/2026): a Programação semanal legislativa, no mesmo
// texto que o gabinete do Napoleão Bernardes montava à mão toda semana para o WhatsApp:
//   PROGRAMAÇÃO SEMANAL LEGISLATIVA DE 7 A 11/12/26
//   Terça-feira, 8 de dezembro
//   - 9h30 - Conjunta (CCJ/CFT/Trabalho) (Plenário)
//   - 10h - CCJ (Sala Nº 01)
//   - 16h - Ordem do Dia
//   Quinta-feira, 10 de dezembro
//   - 09h Sessão
// Entram: reuniões das comissões de que o parlamentar é titular (presidente, vice ou membro — a página da ALESC não lista
// suplentes), Ordem do Dia nas sessões ordinárias de segunda a quarta (16h) e a sessão de quinta (no horário marcado).
// Fonte: dados/painel/agenda-alesc.json (rotina diária, ferramentas/agenda/agenda.mjs). O texto de sábado fica gravado em
// dados/painel/programacao-semanal.json (ferramentas/agenda/programacao.mjs). Só funções puras: este arquivo é usado
// pelo navegador (script global) e pela rotina no Node (module.exports no fim).
const PG_MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const PG_DIA = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const pgNorm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const pgIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const pgDt = (s) => new Date(s + "T12:00:00");
const pgMais = (s, n) => { const d = pgDt(s); d.setDate(d.getDate() + n); return pgIso(d); };

// semana da programação: de segunda a sexta. No sábado e no domingo já vale a semana seguinte; de segunda a sexta, a atual.
function pgSemana(hoje) { const d = pgDt(hoje), w = d.getDay(); return pgMais(hoje, w === 0 ? 1 : w === 6 ? 2 : 1 - w); }

// nomes curtos, como o gabinete escreve
const PG_SIGLA = { "constituicao e justica": "CCJ", "financas e tributacao": "CFT", "trabalho, administracao e servico publico": "Trabalho" };
const pgNucleo = (nome) => String(nome || "").replace(/^Comiss[ãa]o (de |da |do |dos |das )?/i, "").trim();
function pgCurto(nome) { const n = pgNucleo(nome), s = PG_SIGLA[pgNorm(n)]; if (s) return { sig: s, longo: s };
  const c = n.split(/,| e /)[0].trim(); return { sig: c, longo: "Comissão de " + c }; }
function pgLocal(l) { l = String(l || "").trim(); const m = l.match(/sala\s*n[ºo°]?\s*(\d+)/i); if (m) return "Sala Nº " + m[1].padStart(2, "0");
  if (/^plen[áa]rio deputado osni/i.test(l)) return "Plenário"; return l; }
const pgHora = (h) => { const m = String(h || "").match(/^(\d{1,2}):(\d{2})/); if (!m) return ""; return +m[1] + "h" + (m[2] === "00" ? "" : m[2]); };

// comissões de que o parlamentar é titular: { nucleo normalizado: { nome, papel } }
function pgMinhas(comissoes, nomeUrna) { const eu = pgNorm(nomeUrna), R = {};
  Object.entries(comissoes || {}).forEach(([k, c]) => { const papel = pgNorm(c.presidente) === eu ? "presidente" : pgNorm(c.vice) === eu ? "vice-presidente" : (c.membros || []).some((x) => pgNorm(x) === eu) ? "membro" : null;
    if (papel) R[pgNorm(pgNucleo(k))] = { nome: k, papel }; }); return R; }

// comissões que participam de uma reunião (a conjunta vem com com: [] e os nomes no título)
function pgComDaReuniao(e, comissoes) { if ((e.com || []).length) return e.com; const t = pgNorm(e.t);
  return Object.keys(comissoes || {}).map((k) => [k, t.indexOf(pgNorm(pgNucleo(k)))]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1]).map(([k]) => k); }

// linhas da semana: [{ d, h, tx, tipo }]
function pgLinhas(alesc, nomeUrna, seg) { const sex = pgMais(seg, 4), C = (alesc || {}).comissoes || {}, MC = pgMinhas(C, nomeUrna), L = [], vistos = new Set();
  ((alesc || {}).eventos || []).forEach((e) => { if (e.d < seg || e.d > sex) return;
    if (e.tipo === "comissao") { const cs = pgComDaReuniao(e, C); if (!cs.some((c) => MC[pgNorm(pgNucleo(c))])) return;
      const conj = /conjunta/i.test(e.t) && cs.length > 1, nome = conj ? `Conjunta (${cs.map((c) => pgCurto(c).sig).join("/")})` : pgCurto(cs[0]).longo, loc = pgLocal(e.local);
      const tx = `${pgHora(e.h)} - ${nome}${/extraordin/i.test(e.t) ? " – extraordinária" : ""}${loc ? ` (${loc})` : ""}`, k = e.d + tx; if (vistos.has(k)) return; vistos.add(k);
      L.push({ d: e.d, h: e.h, tx, tipo: "comissao" }); return; }
    if (e.tipo === "plenario" && /ordin[áa]ria/i.test(e.t + " " + (e.cat || ""))) { const w = pgDt(e.d).getDay();
      const it = w === 4 ? { d: e.d, h: e.h, tx: `${String(+String(e.h).slice(0, 2)).padStart(2, "0")}h${String(e.h).slice(3, 5) === "00" ? "" : String(e.h).slice(3, 5)} Sessão`, tipo: "sessao" } : { d: e.d, h: "16:00", tx: "16h - Ordem do Dia", tipo: "ordem" };
      if (!vistos.has(e.d + it.tx)) { vistos.add(e.d + it.tx); L.push(it); } } });
  return L.sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h)); }

function pgTitulo(seg) { const a = pgDt(seg), b = pgDt(pgMais(seg, 4)), aa = String(b.getFullYear()).slice(2), mm = (d) => String(d.getMonth() + 1).padStart(2, "0");
  return `PROGRAMAÇÃO SEMANAL LEGISLATIVA DE ${a.getMonth() === b.getMonth() ? a.getDate() : `${a.getDate()}/${mm(a)}`} A ${b.getDate()}/${mm(b)}/${aa}`; }
const pgCabDia = (d) => { const x = pgDt(d); return `${PG_DIA[x.getDay()]}, ${x.getDate()} de ${PG_MES[x.getMonth()]}`; };

// texto pronto para o WhatsApp
function pgTexto(linhas, seg) { const G = {}; linhas.forEach((l) => (G[l.d] = G[l.d] || []).push(l));
  const dias = Object.keys(G).sort(); let s = pgTitulo(seg);
  if (!dias.length) return s + "\n\nSem reuniões das comissões nem sessões marcadas na agenda da ALESC para esta semana.";
  dias.forEach((d) => { s += `\n\n${pgCabDia(d)}\n` + G[d].map((l) => "- " + l.tx).join("\n"); }); return s; }

function pgProgramacao(alesc, nomeUrna, hoje) { const seg = pgSemana(hoje), linhas = pgLinhas(alesc, nomeUrna, seg); return { semana: seg, linhas, texto: pgTexto(linhas, seg) }; }

if (typeof module !== "undefined") module.exports = { pgProgramacao, pgSemana, pgLinhas, pgTexto, pgMinhas, pgCabDia, pgTitulo };
