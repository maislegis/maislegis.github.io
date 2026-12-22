// Histórico das pautas das comissões (21/12/2026, pedido do usuário: "a ideia é guardar todo o histórico a partir desse
// trabalho que vamos iniciar do início de 2026"). A Pauta da semana (painel/pautas-semana.html) lê pautas-previstas.json,
// que só guarda a janela de 2 semanas para trás e 2 para frente; o que saía da janela sumia da tela. Este arquivo guarda
// TODAS as reuniões já passadas desde 01/01/2026, uma vez só, e nunca apaga: dados/painel/pautas-historico-<ano>.json.
//
// De onde vem cada reunião:
//  1) as que passaram pela janela da rotina (pautas-previstas.json, d < hoje) entram como estão (com sala, ajustes etc.);
//  2) o preenchimento das semanas anteriores (--preencher) usa o que a coleta das comissões já guardou no Mac: a agenda
//     (ferramentas/comissoes/_cache/bruto.json) e o texto de cada pauta (_cache/pautas-texto.json). Sem acessar o e-Legis.
// Resultado de cada matéria (botão "Com resultado" da tela): calculado a cada execução pela tramitação guardada pela coleta
// das comissões (_cache/prop e _cache/prop-arq): o que o e-Legis registrou para a matéria NAQUELE dia (parecer aprovado,
// favorável ou contrário, veto, diligência, retirada). Sem registro no dia, a matéria fica "sem registro" — nada é inventado.
// Tamanho (REGRA DE OURO): ~2 KB por reunião, ~0,5 MB por ano no GitHub Pages; Supabase não é tocado; nada é baixado.
// Uso: node ferramentas/pautas/historico.mjs [--preencher] [--ano 2026]   (a rotina das pautas chama sem --preencher)
import fs from "node:fs"; import path from "node:path"; import vm from "node:vm";
const DIR = path.dirname(new URL(import.meta.url).pathname), RAIZ = path.resolve(DIR, "../.."), CC = path.join(RAIZ, "ferramentas/comissoes/_cache");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const EL = "https://portalelegis.alesc.sc.gov.br";
const ler = (f) => { try { return JSON.parse(fs.readFileSync(path.isAbsolute(f) ? f : path.join(RAIZ, f), "utf8")); } catch (e) { return null; } };
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);   // horário de Brasília
const chave = (r) => `${r.d}|${r.h || ""}|${r.t}`;
const P = ler("dados/painel/pautas-previstas.json") || { R: [] };
// um arquivo por ano; sem --ano, atualiza os anos que aparecem na janela da rotina (na virada do ano, os dois)
const ANOS = arg("--ano", null) ? [arg("--ano")] : [...new Set([...(P.R || []).filter((r) => r.d && r.d < hoje).map((r) => r.d.slice(0, 4)), hoje.slice(0, 4)])].filter((a) => a >= "2026");
for (const ANO of ANOS) rodar(ANO);
function rodar(ANO) { const SAIDA = `dados/painel/pautas-historico-${ANO}.json`;
const H = ler(SAIDA) || { fonte: "", gerado: "", R: [] }, M = new Map(H.R.map((r) => [chave(r), r]));

// 1) reuniões passadas da janela da rotina: a versão da rotina vale (tem sala, ajustes da Coordenadoria e pauta manual)
let nJan = 0; for (const r of P.R || []) if (r.d && r.d < hoje && r.d.startsWith(ANO)) { M.set(chave(r), { ...r, res: undefined }); nJan++; }

// 2) preenchimento das semanas anteriores à janela, pela agenda e pelos textos que a coleta das comissões já tem no Mac
let nPre = 0, semTexto = 0;
if (process.argv.includes("--preencher")) {
  vm.runInThisContext(fs.readFileSync(path.join(RAIZ, "painel/pauta-leitor.js"), "utf8"));
  const B = ler(path.join(CC, "bruto.json")) || { agenda: [] }, TX = ler(path.join(CC, "pautas-texto.json")) || {};
  const T = ler("dados/painel/alesc-comissoes-tram.json") || { L: [] }, IDX = new Map(T.L.map((x) => [`${x.tipo}|${+x.num}|${x.ano}`, x.id]));
  const AG = ler("dados/painel/agenda-alesc.json"), CONH = [...new Set(Object.values((AG && AG.comissoes) || {}).flatMap((c) => [c.presidente, c.vice, ...(c.membros || [])]).filter(Boolean))];
  const ini = `${ANO}-01-01`, fim = (P.de && P.de.startsWith(ANO)) ? P.de : hoje;
  for (const a of B.agenda) { if (!a.d || a.d < ini || a.d >= fim || a.cancelado || !/comiss/i.test(a.t) || /^reservad/i.test(a.t)) continue;
    const pas = (a.anexos || []).filter((x) => /^\s*pauta/i.test(x.nome));
    const base = { d: a.d, h: a.h || null, t: a.t, local: null, com: [] };
    const lista = pas.length ? pas.map((x, i) => { const suf = i ? (x.nome.match(/conjunta\s*-?\s*(.+)$/i) || [])[1] : null;
      return { ...base, t: i ? (suf ? "Reunião Conjunta das Comissões · " + suf.trim() : a.t + " · " + x.nome) : a.t, pauta: { t: x.nome, u: `${EL}/comissoes-permanentes/agenda/anexo/${x.id}` }, _id: x.id }; }) : [{ ...base, pauta: null }];
    for (const r of lista) { if (M.has(chave(r))) continue;
      if (r._id) { const txt = TX[r._id]; if (!txt) { semTexto++; r.erro = "texto da pauta não guardado"; }
        else { const L = globalThis.lerPautaTexto(txt, CONH); r.reuniao = L.reuniao || null; r.grupos = L.grupos;
          r.itens = L.itens.map((x) => { const id = IDX.get(`${x.tipo}|${+x.num}|${x.ano}`) || null;
            return { n: x.n, id, g: x.g || "", ...(x.dv ? { dv: 1 } : {}), ...(x.outro ? { outro: 1 } : {}), ...(id ? {} : { autor: x.autor, ementa: (x.ementa || "").slice(0, 600) }) }; });
          if (!r.itens.length) r.semItens = 1; } }
      delete r._id; M.set(chave(r), r); nPre++; } } }

// comissões da reunião pelo título (mesma regra da rotina das pautas): a pauta montada usa a comissão como título
for (const r of M.values()) if (!(r.com || []).length) r.com = [...String(r.t).matchAll(/Comiss[ãa]o (?:de |da |do |dos |das )[A-ZÁÉÍÓÚÂÊÔÃÕÇ][^,;·]*?(?=,|;| e Comiss| ·|$)/g)].map((x) => x[0].trim());
// 3) resultado de cada matéria, pela tramitação: registro do e-Legis no MESMO dia da reunião
const nrm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const codK = (c) => { const m = String(c || "").replace(/\./g, "").match(/^([A-Za-z]+)\/?\s*0*(\d+)\/(\d{4})/); return m ? `${m[1].toUpperCase()}|${+m[2]}|${m[3]}` : null; };
const PROP = new Map(); for (const d of ["prop-arq", "prop"]) { const pd = path.join(CC, d); if (!fs.existsSync(pd)) continue;
  for (const f of fs.readdirSync(pd)) { if (!/^\w{5}\.json$/.test(f)) continue; const p = ler(path.join(pd, f)); if (!p || Array.isArray(p)) continue; const k = codK(p.cod); if (k) PROP.set(k, p); } }
// a reunião é desta comissão? (nome da comissão do registro dentro do título da reunião, sem "Comissão de")
const daReuniao = (r, nome) => { const n = nrm(nome).replace(/^comissao (de |da |do |dos |das )?/, "").split(/[,;]| e /)[0].trim(); return n.length > 4 && nrm(r.t).includes(n); };
const propDe = (x) => { const m = String(x.n).match(/^(\S+)\s+0*(\d+)\/(\d{4})/); return m && PROP.get(`${m[1].toUpperCase()}|${+m[2]}|${m[3]}`); };
function resultado(r, x) { const p = propDe(x); if (!p) return null;
  // o e-Legis às vezes lança o parecer no dia seguinte (reunião de 10/02, registro de 11/02): vale até 2 dias depois quando o
  // registro é da própria comissão; de outro setor, só no mesmo dia
  const d2 = new Date(new Date(r.d).getTime() + 2 * 864e5).toISOString().slice(0, 10);
  const s = (p.tram || []).filter((t) => t && t.d >= r.d && t.d <= d2).map((t) => [nrm(t.sit), t]);
  const da = (re) => s.find(([n, t]) => re.test(n) && (daReuniao(r, t.de) || daReuniao(r, t.para))) || s.find(([n, t]) => re.test(n) && t.d === r.d);
  let z;
  if ((z = da(/manutencao do veto/))) return ["veto_mantido", "Parecer pela manutenção do veto"];
  if ((z = da(/derrubada do veto|rejeicao do veto/))) return ["veto_derrubado", "Parecer pela derrubada do veto"];
  if ((z = da(/parecer contrario aprovado/))) return ["contrario", "Parecer contrário aprovado"];
  if ((z = da(/parecer favoravel aprovado|parecer aprovado/))) return ["aprovado", "Parecer favorável aprovado"];
  if ((z = da(/diligencia/))) return ["diligencia", "Diligência"];
  if ((z = da(/vista/))) return ["vista", "Pedido de vista"];
  if ((z = da(/retirad/))) return ["retirado", "Retirado de pauta"];
  if ((z = da(/requerimento a comissao aprovado/))) return ["aprovado", "Requerimento aprovado"];
  // parecer concluído pelo relator nesta comissão no dia (aba Comissões a tramitar)
  for (const c of p.comissoes || []) if (daReuniao(r, c.nome) && (c.relatores || []).some((y) => y.concl >= r.d && y.concl <= d2)) return ["aprovado", "Parecer votado"];
  return null; }
let nRes = 0, nIt = 0;
for (const r of M.values()) { if (r.d >= hoje) continue; for (const x of r.itens || []) { if (x.outro) continue; nIt++;
    // a tela só mostra matéria com id: a que já saiu da tramitação ganha o id pela coleta das comissões (autor e ementa ficam)
    if (!x.id) { const p = propDe(x); if (p) { x.id = p.id; if (!x.autor && p.autoria) x.autor = p.autoria; if (!x.ementa && p.ementa) x.ementa = String(p.ementa).slice(0, 600); } } const v = resultado(r, x); if (v) { x.res = v; nRes++; } else delete x.res; } }

// 4) grava (ordem por dia e hora) só se mudou
const R = [...M.values()].filter((r) => r.d < hoje).sort((a, b) => (a.d + (a.h || "")).localeCompare(b.d + (b.h || "")) || a.t.localeCompare(b.t));
const D = { fonte: "ALESC — agenda das comissões permanentes e PDF de cada pauta (rotina das pautas e coleta das comissões); resultado pela tramitação do e-Legis no dia da reunião", gerado: new Date().toISOString(), ano: ANO, de: R[0]?.d || null, ate: R.at(-1)?.d || null, R };
const antes = H.R.length ? JSON.stringify({ ...H, gerado: 0 }) : "", mudou = JSON.stringify({ ...D, gerado: 0 }) !== antes;
if (mudou) fs.writeFileSync(path.join(RAIZ, SAIDA), JSON.stringify(D));
console.log(`histórico ${ANO}: ${R.length} reuniões (${nJan} da janela da rotina, ${nPre} preenchidas${semTexto ? `, ${semTexto} sem texto da pauta` : ""}); resultado em ${nRes} de ${nIt} matérias${mudou ? "" : " (sem mudança)"}`); }
