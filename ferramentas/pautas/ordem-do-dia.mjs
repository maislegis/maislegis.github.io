// Ordem do Dia do Plenário (02/12/2026, pedido do usuário). Gabinete › Processo legislativo › Pautas e Relatórios › Ordem do Dia.
// O usuário pede a montagem (por documento ou pelo que consta no site) e a sessão vira um documento no padrão das pautas
// (gab_pautas, tipo "pauta", estrutura "Plenário"), para acompanhar e anotar. No fim do dia, a sessão já realizada é
// conferida: o resultado de cada proposição (aprovado, rejeitado…), a fase e a votação nominal entram como encaminhamento.
// Fonte: e-Legis › Sessões Plenárias › {sessão} › Ordem do Dia (e o extrato de cada votação nominal).
// Grava dados/painel/ordem-do-dia.json (GitHub Pages). O Gabinete, ao abrir a aba Ordem do Dia, monta o documento de cada
// sessão que ainda não existe (com os resumos do painel) e aplica a conferência quando a sessão vem marcada como conferida.
// Uso: node ferramentas/pautas/ordem-do-dia.mjs SESSAO[:conferida] ... [--publicar]   (SESSAO = código do e-Legis, ex.: NQL35)
//      sem SESSAO: lê a lista de sessões, confere as realizadas dos últimos 7 dias que já estão no arquivo (rotina do fim do dia)
//      e acrescenta as dos próximos 7 dias com Ordem do Dia publicada (rotina das pautas: meia-noite, segunda e terça)
// Tamanho (REGRA DE OURO): 1 página por sessão + 1 extrato por votação nominal (0,7 s entre pedidos); arquivo de ~10–20 KB
// por sessão (só números, ementas e resultados); no banco, ~50 KB por sessão montada. Nada de polling.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), EL = "https://portalelegis.alesc.sc.gov.br";
const UA = { "User-Agent": "Mozilla/5.0 (Macintosh) SimulaLEGIS-ordem-do-dia (poucas consultas)" }, espera = (ms) => new Promise((r) => setTimeout(r, ms));
const PARL = { n: "55777", u: "Napoleão Bernardes" }, DEP = "Napoleão Bernardes";
const limpa = (s) => String(s || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
async function pegar(u, h = {}) { for (let t = 1; t <= 3; t++) { try { const r = await fetch(u, { headers: { ...UA, ...h } }); if (r.ok) return await r.text(); } catch (e) {} await espera(1500 * t); } throw new Error("falha em " + u); }

const ST = { aprovado: "aprovado", aprovada: "aprovado", rejeitado: "rejeitado", rejeitada: "rejeitado", retirado: "retirado", "retirado de pauta": "retirado", "pedido de vista": "vista", vista: "vista", "veto mantido": "veto_mantido", "veto derrubado": "veto_derrubado" };

// 09/12/2026 (usuário): a Ordem do Dia acompanha só os itens normativos — vetos, projetos de lei, PLC, PEC, PRS e PDL. Pedidos de
// informação, indicações, moções e requerimentos (RQS, RPL…) ficam de fora.
const NORMA = new Set(["MSV", "PL", "PLC", "PEC", "PRS", "PDL"]), normativo = (n) => NORMA.has(String(n).split(/[\s.\/]/)[0]);
async function sessao(cod, conferida) {
  const h = await pegar(`${EL}/sessoes-plenarias/${cod}/ordem-do-dia`);
  const nome = limpa((h.match(/<h4 class="card-title[^"]*">([\s\S]*?)<\/h4>/) || [])[1]).replace(/\s*\d{2}\/\d{2}\/\d{4}.*$/, "");
  const lista = await pegar(`${EL}/sessoes-plenarias`); const bl = lista.split(`/sessoes-plenarias/${cod}/`)[0].slice(-1500);
  const dh = [...bl.matchAll(/(\d{2})\/(\d{2})\/(\d{4}) · (\d{2}:\d{2})/g)].pop(), d = dh ? `${dh[3]}-${dh[2]}-${dh[1]}` : null, hr = dh ? dh[4] : null;
  const itens = h.split('<div class="border-bottom mb-3">').slice(1).map((b) => {
    const a = b.match(/href="\/proposicoes\/(\w+)">([^<]+)<\/a>/); if (!a) return null;
    const [tipo, num, ano] = a[2].replace(/\.\//, "/").split("/"), badges = [...b.matchAll(/badge text-bg-(\w+)">([^<]+)/g)].map((m) => [m[1], limpa(m[2])]);
    return { id: a[1], tipo: tipo.replace(/\.$/, ""), num: String(+num), ano, n: `${tipo.replace(/\.$/, "")} ${num.padStart(4, "0")}/${ano}`,
      res: (badges.find((x) => x[0] !== "light") || [])[1] || "", vot: (badges.find((x) => x[0] === "light") || [])[1] || "",
      autor: limpa((b.match(/<li>([\s\S]*?)<\/li>/) || [])[1]).replace(/^Deputad[oa] /, ""), ementa: limpa((b.match(/<p class="fst-italic[^"]*">([\s\S]*?)<\/p>/) || [])[1]),
      ext: (b.match(/\/extrato-votacao\/(\w+)/) || [])[1] || null }; }).filter((x) => x && normativo(x.n));
  const ENC = {}, agora = new Date().toISOString();
  for (const it of itens) {
    if (!conferida) continue;
    const s = ST[it.res.toLowerCase()], obs = [];
    if (!s && it.res) obs.push(it.res);
    if (it.ext) { await espera(700); try { const t = limpa(await pegar(`${EL}/extrato-votacao/${it.ext}`, { "X-Requested-With": "XMLHttpRequest" }));
      const fase = (t.match(/Discuss[ãa]o e Vota[çc][ãa]o em ([^ ]+ Turno|Turno Único|Reda[çc][ãa]o Final)/i) || [])[1];
      const sim = (t.match(/ Sim\b/g) || []).length, nao = (t.match(/ N[ãa]o\b/g) || []).length, abs = (t.match(/ Absten[çc][ãa]o\b/g) || []).length;
      const meu = (t.match(new RegExp(DEP + " (Sim|N[ãa]o|Absten[çc][ãa]o)")) || [])[1];
      obs.push(`Votação nominal${fase ? " (" + fase.replace(/Turno/, "turno") + ")" : ""}: ${sim} sim, ${nao} não${abs ? ", " + abs + " abstenção" : ""}` + ` · ${DEP}: ${meu || "não votou"}`); } catch (e) { obs.push(it.vot); } }
    else if (it.vot) obs.push(it.vot);
    ENC[it.id] = { ...(s ? { s } : {}), ...(obs.length ? { obs: obs.join(" · ").replace(/turno Único/, "turno único") } : {}), em: agora }; }
  return { cod, nome, d, h: hr, fonte: `${EL}/sessoes-plenarias/${cod}/ordem-do-dia`, conferida: conferida ? agora : null, itens: itens.map(({ id, n, autor, ementa }) => ({ id, n, autor, ementa })), enc: ENC };
}
// Pelo PDF (09/12/2026): a página da Ordem do Dia no e-Legis às vezes só abre na hora da sessão (erro 500 antes), mas o PDF
// da Ordem do Dia já sai na véspera. "COD --pdf=arquivo.pdf" lê os itens do PDF (tipo/número/ano, na ordem) e busca cada um
// na pesquisa do e-Legis (processo legislativo ou atividade parlamentar) para pegar o código, a ementa e a autoria.
// Data, hora e nome vêm da lista de sessões. Depois, quando a página abrir, rodar de novo sem --pdf (ou a conferência do fim do dia).
async function sessaoPdf(cod, pdf) {
  const tx = Object.values(JSON.parse(execFileSync("swift", [path.join(RAIZ, "ferramentas/comissoes/pdftexto.swift"), pdf], { encoding: "utf8", maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] }))).join("\n");
  const cods = [...tx.matchAll(/PROPOSI[ÇC][ÃA]O [\s\S]*?\b([A-Z]{2,4})\.?\/0*(\d+)\/(\d{4})/g)].map((m) => [m[1], m[2], m[3]]);
  const lista = await pegar(`${EL}/sessoes-plenarias`), bl = limpa(lista.split(`/sessoes-plenarias/${cod}/`)[0].slice(-1500));
  const dp = tx.match(/SESS[ÃA]O PLEN[ÁA]RIA \S+\s+(\d{2})\/(\d{2})\/(\d{4})/), d = dp ? `${dp[3]}-${dp[2]}-${dp[1]}` : null;
  const hm = [...bl.matchAll(/(\d{2})\/(\d{2})\/(\d{4}) · (\d{2}:\d{2})/g)].filter((m) => !d || `${m[3]}-${m[2]}-${m[1]}` === d).pop(), hr = hm ? hm[4] : "14:00";
  const nm = (tx.match(/(\d+ª) SESS[ÃA]O PLEN[ÁA]RIA (ORDIN[ÁA]RIA|EXTRAORDIN[ÁA]RIA)/) || []);
  const nome = nm[1] ? `${nm[1]} Sessão ${/^ORD/.test(nm[2]) ? "Ordinária" : "Extraordinária"}` : "Sessão Plenária";
  const itens = [];
  for (const [tipo, num, ano] of cods.filter((c) => NORMA.has(c[0]))) { const rot = `${tipo}${tipo.length === 2 ? "." : ""}/${num.padStart(4, "0")}/${ano}`; let it = null;
    for (const lugar of ["processo-legislativo", "atividade-parlamentar"]) { await espera(500);
      const h = await pegar(`${EL}/proposicoes/${lugar}?numeroPropositura=${+num}%2F${ano}`).catch(() => "");
      const k = h.split(/<h\d[^>]*>/).find((b) => new RegExp(`>${rot.replace(/[./]/g, "\\$&")}<`).test(b)); if (!k) continue;
      const id = (k.match(/href="\/proposicoes\/(\w+)"/) || [])[1], t = limpa(k);
      const em = (t.match(new RegExp(rot.replace(/[./]/g, "\\$&") + " (.*?) Entrada")) || [])[1] || "", au = (t.match(/Autoria (.*?) Setor atual/) || [])[1] || "";
      it = { id, n: `${tipo} ${num.padStart(4, "0")}/${ano}`, autor: au.replace(/^Deputad[oa] /, ""), ementa: em }; break; }
    if (it && it.id) itens.push(it); else console.log("não achei no e-Legis: " + rot); }
  return { cod, nome, d, h: hr, fonte: `${EL}/sessoes-plenarias/${cod}/ordem-do-dia`, conferida: null, pdf: 1, itens, enc: {} };
}
const PDF = (process.argv.find((a) => a.startsWith("--pdf=")) || "").slice(6);
const SAIDA = path.join(RAIZ, "dados/painel/ordem-do-dia.json"), A = (() => { try { return JSON.parse(fs.readFileSync(SAIDA, "utf8")); } catch (e) { return { S: [] }; } })();
let pedidos = process.argv.slice(2).filter((a) => !a.startsWith("--")).map((a) => a.split(":")).map(([cod, f]) => [cod, f === "conferida"]);
if (!pedidos.length) { // rotina do fim do dia: confere as sessões do arquivo já realizadas e ainda não conferidas (últimos 7 dias)
  const lim = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10), hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const L = await pegar(`${EL}/sessoes-plenarias`);
  pedidos = A.S.filter((x) => !x.conferida && x.d && x.d >= lim && x.d <= hoje && L.includes(`/sessoes-plenarias/${x.cod}/`) && L.split(`/sessoes-plenarias/${x.cod}/`)[0].slice(-600).includes("Realizada")).map((x) => [x.cod, true]);
  // 09/12/2026: também as sessões dos próximos 7 dias cuja Ordem do Dia já está publicada (botão ativo na lista) e que ainda
  // não estão no arquivo. Antes, sessão nova só entrava quando alguém pedia (a 119ª ficou de fora até o usuário reclamar).
  const ate = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10), tem = new Set(A.S.map((x) => x.cod.toLowerCase()));
  for (const m of L.matchAll(/(\d{2})\/(\d{2})\/(\d{4}) · \d{2}:\d{2}[\s\S]{0,900}?href="\/sessoes-plenarias\/(\w+)\/ordem-do-dia" class="([^"]*)"/g)) {
    const d = `${m[3]}-${m[2]}-${m[1]}`; if (d >= hoje && d <= ate && !/disabled/.test(m[5]) && !tem.has(m[4].toLowerCase())) { pedidos.push([m[4], false]); tem.add(m[4].toLowerCase()); } } }
for (const [cod, conf] of pedidos) { const S = PDF ? await sessaoPdf(cod, PDF) : await sessao(cod, conf); A.S = A.S.filter((x) => x.cod !== cod).concat(S);
  console.log(`${S.nome} · ${S.d} ${S.h}: ${S.itens.length} itens${conf ? `, ${Object.values(S.enc).filter((e) => e.s).length} com resultado` : " (para acompanhar)"}`); await espera(700); }
A.S.sort((a, b) => ((a.d || "") + (a.h || "") < (b.d || "") + (b.h || "") ? -1 : 1)); A.fonte = "e-Legis (ALESC) › Sessões Plenárias › Ordem do Dia e extratos de votação"; A.gerado = new Date().toISOString();
fs.writeFileSync(SAIDA, JSON.stringify(A));
if (pedidos.length && process.argv.includes("--publicar")) { const g = (a) => execFileSync("git", a, { cwd: RAIZ, encoding: "utf8" });
  try { g(["add", "dados/painel/ordem-do-dia.json"]); g(["commit", "-m", "Ordem do Dia do Plenário (conferência)", "--", "dados/painel/ordem-do-dia.json"]); g(["push", "-q", "origin", "HEAD:main"]); console.log("publicado"); } catch (e) { console.log("publicação: " + String(e.message).slice(0, 160)); } }
