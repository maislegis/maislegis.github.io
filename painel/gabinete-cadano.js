// Gabinete › Controle de Recursos › impressora · "Caderno de Emendas <ano>" (03/12/2026, pedido do usuário). Documento impresso (A4)
// no formato do Caderno de Emendas 2027 aprovado (protótipo prototipos/caderno-2027/montar.py), gerado na hora para qualquer ano:
// capa, sumário e os itens 1 a 4 — 1 Distribuição dos recursos por município (mapas + R$ por voto), 2 Ranking por região,
// 3 Ranking por município (onde o deputado está entre os 3 que mais destinaram) e 4 Relação das emendas (padrão da tabela do
// Controle, por região e em ordem alfabética de município). Os ofícios (a "apostila") não são montados pelo sistema.
// Fontes: Controle (MEU, emendas impositivas do ano), sc-base (municípios, região, contorno), votos do parlamentar (2026 para
// LOA 2027 em diante; 2022 para 2023-2026), ranking entre deputados pelo parecer da LOA 2027 (gabinete-loa.js) ou pelo Portal
// (TODAS, 2023-2026). Usa os globais de gabinete.js (MEU, PARL, BASE, TODAS, lerTodas, casaDep, sigla, supr, norm, esc, FUN_I,
// instrSig, regDe) e de gabinete-loa.js (LOA, loaCarregar, loaN).
const CA_AZ = ["#CFEFFA", "#A6DDF5", "#7CC4EE", "#559FE3", "#3A7AD6", "#2A57C0", "#1E3A9C"], CA_RX = ["#EEE6FB", "#DACCF6", "#C0ABEE", "#A288E2", "#8467D2", "#6849BB", "#4D3399"];
const caB0 = (v) => "R$ " + Math.round(+v || 0).toLocaleString("pt-BR");
const caMi = (v) => v >= 1e6 ? "R$ " + (v / 1e6).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " mi" : "R$ " + Math.round(v / 1e3).toLocaleString("pt-BR") + " mil";
const caNi = (n) => Math.round(+n || 0).toLocaleString("pt-BR");
const caNa = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// emendas impositivas do ano no Controle; só "EI - AN" (a da LOA) por padrão, ou todas as impositivas (excesso, adicional, bancada)
async function caDados(ano, todasEI) {
  await lerTodas(); const ix = {}; BASE.mun.forEach((m, i) => { ix[norm(m.n)] = i; });
  const R = MEU.filter((r) => +r.ano === ano && !supr(r) && /^EI/.test(sigla(r.origem)) && (todasEI || sigla(r.origem) === "EI - AN"));
  // LOA 2027: os números das emendas e o ranking entre deputados vêm do parecer da CFT (o Controle ainda não tem o número)
  let PAR = null, nomeDep = null;
  if (ano === 2027 && typeof loaCarregar === "function") { await loaCarregar(); if (LOA.L) { PAR = LOA.L; const m = PAR.find((x) => loaN(x.dep) === loaN(PARL.u)); nomeDep = m ? m.dep : null; } }
  const usados = new Set(), sim = (a, b) => { const A = new Set(caNa(a).split(/\W+/)), B = caNa(b).split(/\W+/); return B.filter((t) => t.length > 3 && A.has(t)).length; };
  const L = R.map((r) => { const mi = ix[norm(r.municipio || "")], est = mi == null;
    let n = /^\d+$/.test(String(r.numero || "")) ? +r.numero : null;
    if (n == null && PAR && nomeDep) { const c = PAR.filter((x) => x.dep === nomeDep && !usados.has(x.n) && Math.abs(x.v - (+r.valor || 0)) < 1 && (est ? !x.assoc : norm(x.mun) === norm(r.municipio)));
      const b = c.sort((a, z) => sim(z.obj, r.objeto) - sim(a.obj, r.objeto))[0]; if (b) { n = b.n; usados.add(b.n); } }
    const s = sigla(r.origem) || ""; return { r, n, mi, mun: est ? (r.beneficiario ? String(r.beneficiario).split(/[-–(]/)[0].trim() + " · Estado" : "Estado") : BASE.mun[mi].n,
      reg: est ? "Estado" : (BASE.mun[mi].assoc || regDe(r) || "—"), obj: (typeof objAtual === "function" ? objAtual(r) : r.objeto || "").trim(), fun: r.funcao || "", mod: instrSig(r.modalidade) || "", v: +r.valor || 0, sub: s.startsWith("EI") ? s.slice(5) || "AN" : "", ju: String(r.justificativa || "").replace(/\s+/g, " ").trim() }; });
  const v26 = ano >= 2027, VOT = (v26 ? PARL.v : PARL.v22) || PARL.v || [], vLab = v26 ? "2026" : "2022";
  // por município e por região
  const M = new Map(); L.forEach((x) => { if (x.mi == null) return; const o = M.get(x.mi) || { mi: x.mi, n: 0, v: 0, reg: x.reg }; o.n++; o.v += x.v; M.set(x.mi, o); });
  const MUN = [...M.values()].map((o) => ({ ...o, nome: BASE.mun[o.mi].n, vt: VOT[o.mi] || 0, rpv: VOT[o.mi] ? o.v / VOT[o.mi] : null })).sort((a, b) => b.v - a.v);
  const G = new Map(); MUN.forEach((o) => { const g = G.get(o.reg) || { reg: o.reg, v: 0, n: 0, m: 0, vt: 0 }; g.v += o.v; g.n += o.n; g.m++; G.set(o.reg, g); });
  BASE.mun.forEach((m, i) => { const g = G.get(m.assoc); if (g) g.vt += VOT[i] || 0; });
  const REG = [...G.values()].sort((a, b) => b.v - a.v);
  // ranking dos deputados em cada município: parecer (2027) ou Portal (2023-2026, todas as emendas do ano)
  const RK = new Map(), soma = (mun, dep, v) => { const m = RK.get(mun) || new Map(); m.set(dep, (m.get(dep) || 0) + v); RK.set(mun, m); };
  let euDeps = new Set();
  if (PAR) { PAR.forEach((x) => { if (x.assoc) soma(norm(x.mun), x.dep, x.v); }); if (nomeDep) euDeps.add(nomeDep); }
  else { (TODAS || []).filter((e) => e.ano === ano && e.mi != null).forEach((e) => soma(norm(BASE.mun[e.mi].n), e.dep, e.v || 0)); euDeps = casaDep(PARL); }
  const TOP = []; RK.forEach((m, mun) => { const A = [...m].sort((a, b) => b[1] - a[1]), i = A.findIndex((a) => euDeps.has(a[0])); if (i < 0 || i > 2) return;
    const mi = ix[mun]; TOP.push({ mun: mi != null ? BASE.mun[mi].n : mun, reg: mi != null ? BASE.mun[mi].assoc || "" : "", pos: i + 1, v: A[i][1], tot: A.reduce((s, a) => s + a[1], 0), nd: A.length, outros: A.filter((a, k) => k !== i).slice(0, 2) }); });
  TOP.sort((a, b) => a.pos - b.pos || b.v - a.v);
  return { ano, L, MUN, REG, TOP, VOT, vLab, tot: L.reduce((s, x) => s + x.v, 0), vt: VOT.reduce((s, x) => s + (x || 0), 0), fonteRk: PAR ? "parecer da CFT ao PL nº 0633/2026 (LOA 2027), Anexo I" : "Portal da Transparência SC (emendas de " + ano + ")" };
}

// mapa SVG: contorno de cada município (sc-base), rampa de 7 níveis por quantis; sem dado = cinza claro
function caMapa(D, valor, ramp, inverso, tit, leg) {
  const C = BASE.contorno, P = []; C.forEach((a) => a.forEach((r) => r.forEach((p) => P.push(p))));
  const lo0 = Math.min(...P.map((p) => p[0])), lo1 = Math.max(...P.map((p) => p[0])), la0 = Math.max(...P.map((p) => p[1])), la1 = Math.min(...P.map((p) => p[1]));
  const K = Math.cos(27.5 * Math.PI / 180), W = 600, Sx = W / ((lo1 - lo0) * K), H = (la0 - la1) * Sx, pj = (lo, la) => [(lo - lo0) * K * Sx, (la0 - la) * Sx];
  const V = new Map(); D.MUN.forEach((o) => { const v = valor(o); if (v != null) V.set(o.mi, inverso ? -v : v); });
  const vs = [...V.values()].sort((a, b) => a - b), q = [1, 2, 3, 4, 5, 6].map((k) => vs[Math.min(vs.length - 1, Math.floor(vs.length * k / 7))]);
  const niv = (x) => q.filter((t) => x >= t).length;
  const pts = C.map((a, i) => `<path d="${a.map((r) => "M" + r.map((p) => pj(p[0], p[1]).map((z) => z.toFixed(1)).join(",")).join("L") + "Z").join("")}" fill="${V.has(i) ? ramp[niv(V.get(i))] : "#F1F3F4"}" stroke="#fff" stroke-width=".5"/>`).join("");
  return `<figure class="mapa"><figcaption><b>${tit}</b></figcaption><svg viewBox="-10 -10 ${(W + 20).toFixed(0)} ${(H + 20).toFixed(0)}">${pts}</svg><div class="leg"><span>${leg[0]}</span>${ramp.map((c) => `<i style="background:${c}"></i>`).join("")}<span>${leg[1]}</span></div></figure>`;
}

function caFun(f) { const x = FUN_I.find(([re]) => re.test(f || "")); return x ? `<span class="fi"><svg viewBox="0 0 16 16">${x[2]}</svg><em>${esc(x[1].replace(/ \(.*\)/, ""))}</em></span>` : esc(f || "—"); }

function caDoc(D) {
  const e = esc, nm = PARL.u, ano = D.ano, MUN = D.MUN;
  const cab = (sec) => `<div class="cab"><div class="cabt"><b>Caderno de Emendas ${ano}</b><span>${sec}</span></div><div class="cabm">Gabinete do Deputado ${e(nm)}</div></div>`;
  const rod = () => `<div class="rod">Gabinete do Deputado ${e(nm)} · Caderno de Emendas ${ano} · fonte: Controle de Recursos do gabinete (emendas impositivas de ${ano}); ranking: ${D.fonteRk}; votos: TSE ${D.vLab}</div>`;
  const pg = [];
  // capa
  pg.push(`<section class="pag capa"><div class="capt"><div><small>Gabinete do Deputado Estadual</small><h1>${e(nm.toUpperCase()).replace(" ", "<br>")}</h1><h2>Caderno de Emendas ${ano}</h2><p>Emendas impositivas de ${ano} · distribuição dos recursos por município e região, ranking e relação das emendas</p></div></div>
    <div class="capk"><div><b>${caMi(D.tot)}</b><span>em emendas impositivas</span></div><div><b>${D.L.length}</b><span>emendas</span></div><div><b>${MUN.length}</b><span>municípios</span></div><div><b>${caNi(D.vt)}</b><span>votos em ${D.vLab}</span></div><div><b>${D.vt ? caB0(D.tot / D.vt) : "—"}</b><span>por voto</span></div></div>
    <div class="capm1">${caMapa(D, (o) => o.v, CA_AZ, false, `Recursos de ${ano} por município`, ["menos", "mais recursos"])}</div>
    <div class="capr">${new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" }).replace(/^./, (c) => c.toUpperCase())}</div></section>`);
  // sumário
  pg.push(`<section class="pag">${cab("Sumário")}<h3 class="tit">Sumário</h3><ol class="sum">
    <li><b>Distribuição dos recursos</b><span>Ranking dos municípios pela soma das emendas impositivas de ${ano}, com a relação R$ por voto de ${D.vLab}</span></li>
    <li><b>Ranking por região</b><span>Soma por associação de municípios, com R$ por voto</span></li>
    <li><b>Ranking por município</b><span>Municípios em que o deputado está entre os 3 que mais destinaram emendas impositivas em ${ano}</span></li>
    <li><b>Relação das emendas</b><span>Todas as emendas no padrão da tabela do Controle (nº, origem, objeto, função, instrumento e valor), separadas por região e em ordem alfabética de município</span></li></ol>${rod()}</section>`);
  // 1. distribuição
  const lin = (i, o) => `<tr><td class="n">${i}</td><td><b>${e(o.nome)}</b><small>${e(o.reg)}</small></td><td class="c">${o.n}</td><td class="b"><span class="bar"><i style="width:${(o.v / MUN[0].v * 100).toFixed(1)}%"></i></span></td><td class="v">${caB0(o.v)}</td><td class="v">${caNi(o.vt)}</td><td class="v">${o.rpv ? caB0(o.rpv) : "—"}</td></tr>`;
  const th = `<thead><tr><th>#</th><th>Município</th><th class="c">Emendas</th><th></th><th class="v">Recursos</th><th class="v">Votos ${D.vLab}</th><th class="v">R$ por voto</th></tr></thead>`;
  const CH = [0, 14]; for (let k = 44; k < MUN.length; k += 30) CH.push(k);
  CH.filter((k) => k < Math.max(MUN.length, 1)).forEach((k, ci, A) => { const fim = ci + 1 < A.length ? A[ci + 1] : MUN.length;
    pg.push(`<section class="pag">${cab("1 · Distribuição dos recursos")}${k === 0 ? `<h3 class="tit">1. Distribuição dos recursos por município</h3><p class="lead">Soma das emendas impositivas de ${ano} destinadas a cada município, do maior para o menor, com os votos recebidos em ${D.vLab} e a relação reais por voto.</p><div class="dup">${caMapa(D, (o) => o.v, CA_AZ, false, "Recursos destinados", ["menos", "mais"])}${caMapa(D, (o) => o.rpv, CA_RX, true, `Retorno: R$ por voto em ${D.vLab}`, ["mais R$/voto", "melhor retorno"])}</div>` : `<h3 class="tit">1. Distribuição dos recursos por município (continuação)</h3>`}
      <table class="tb">${th}<tbody>${MUN.slice(k, fim).map((o, i) => lin(k + i + 1, o)).join("")}</tbody></table>${fim >= MUN.length ? `<div class="tot"><span>Total · ${MUN.length} municípios · ${D.L.filter((x) => x.mi != null).length} emendas</span><span>${caB0(MUN.reduce((s, o) => s + o.v, 0))}</span></div>` : ""}${rod()}</section>`); });
  // 2. região
  const est = D.L.filter((x) => x.mi == null);
  pg.push(`<section class="pag">${cab("2 · Ranking por região")}<h3 class="tit">2. Ranking por região</h3><p class="lead">Soma por associação de municípios. O R$ por voto divide os recursos da região pelos votos do deputado em todos os municípios dela em ${D.vLab}.</p>
    <table class="tb"><thead><tr><th>#</th><th>Região</th><th class="c">Municípios</th><th class="c">Emendas</th><th></th><th class="v">Recursos</th><th class="v">Votos ${D.vLab}</th><th class="v">R$ por voto</th></tr></thead><tbody>
    ${D.REG.map((g, i) => `<tr><td class="n">${i + 1}</td><td><b>${e(g.reg)}</b></td><td class="c">${g.m}</td><td class="c">${g.n}</td><td class="b"><span class="bar"><i style="width:${(g.v / D.REG[0].v * 100).toFixed(1)}%"></i></span></td><td class="v">${caB0(g.v)}</td><td class="v">${caNi(g.vt)}</td><td class="v">${g.vt ? caB0(g.v / g.vt) : "—"}</td></tr>`).join("")}</tbody></table>
    ${est.length ? `<div class="nota">Fora dos rankings: ${est.length} emenda(s) destinada(s) ao Estado, sem município (${caB0(est.reduce((s, x) => s + x.v, 0))}).</div>` : ""}${rod()}</section>`);
  // 3. ranking por município (top 3), 28 linhas por página
  const T = D.TOP; for (let k = 0; k < Math.max(T.length, 1); k += 28) pg.push(`<section class="pag">${cab("3 · Ranking por município")}${k === 0 ? `<h3 class="tit">3. Ranking por município</h3><p class="lead">Municípios em que o Deputado ${e(nm)} está entre os 3 que mais destinaram emendas impositivas em ${ano} (soma de todas as emendas do ano para o município). São ${T.filter((o) => o.pos === 1).length} em 1º lugar e ${T.length} no top 3.</p>` : `<h3 class="tit">3. Ranking por município (continuação)</h3>`}
    ${T.length ? `<table class="tb"><thead><tr><th>Pos.</th><th>Município</th><th class="v">${e(nm.split(" ")[0])}</th><th class="v">Total do município</th><th class="v">%</th><th>Quem vem depois</th></tr></thead><tbody>
    ${T.slice(k, k + 28).map((o) => `<tr><td class="n"><span class="pos p${o.pos}">${o.pos}º</span></td><td><b>${e(o.mun)}</b><small>${e(o.reg)} · ${o.nd} deputados</small></td><td class="v">${caB0(o.v)}</td><td class="v">${caB0(o.tot)}</td><td class="v">${(o.v / o.tot * 100).toFixed(0)}%</td><td class="o">${o.outros.map(([a, v]) => `${e(a)} <small>${caB0(v)}</small>`).join("<br>")}</td></tr>`).join("")}</tbody></table>` : `<div class="nota">Sem dados de outros deputados para ${ano}.</div>`}${rod()}</section>`);
  // 4. relação das emendas: por região (subtítulos) e, em cada uma, ordem alfabética de município; paginação por altura estimada (mm)
  const REL = new Map(); D.L.forEach((x) => { const a = REL.get(x.reg) || []; a.push(x); REL.set(x.reg, a); });
  const REGS = [...REL.keys()].sort((a, b) => (a === "Estado") - (b === "Estado") || caNa(a).localeCompare(caNa(b)));
  REGS.forEach((r) => REL.get(r).sort((a, b) => caNa(a.mun).localeCompare(caNa(b.mun)) || (a.n || 0) - (b.n || 0)));
  // 14/12/2026 (pedido do usuário): a justificação do Espelho da emenda sai embaixo do objeto, em letra menor
  const alt = (o) => 3 + 3.2 * Math.max(1.7, Math.ceil(o.obj.length / 46)) + (o.ju ? 1.2 + 2.9 * Math.ceil((o.ju.length + 14) / 58) : 0);
  const blocos = []; let cur = [], h = 0, cap = 212;
  REGS.forEach((r) => { if (h + 14 + alt(REL.get(r)[0]) > cap) { blocos.push(cur); cur = []; h = 0; cap = 242; } cur.push(["h", r]); h += 14;
    REL.get(r).forEach((o) => { if (h + alt(o) > cap) { blocos.push(cur); cur = [["h", r + " (continuação)"]]; h = 14; cap = 242; } cur.push(["l", o]); h += alt(o); }); });
  blocos.push(cur);
  const thr = `<colgroup><col style="width:9mm"><col style="width:9mm"><col style="width:13mm"><col style="width:22mm"><col><col style="width:14mm"><col style="width:8mm"><col style="width:21mm"><col style="width:15mm"></colgroup><thead><tr><th>Nº</th><th>Ano</th><th>Origem</th><th>Município</th><th>Objeto</th><th class="c">Função</th><th class="c">Instr.</th><th class="v">Valor</th><th>Região</th></tr></thead>`;
  const lrel = (o) => `<tr><td class="n">${o.n || "—"}</td><td class="an">${ano}</td><td><span class="eia"><b>EI</b><span>${e(o.sub)}</span></span></td><td class="mu">${e(o.mun)}</td><td class="ob">${e(o.obj)}${o.ju ? `<span class="ju"><b>Justificação</b> ${e(o.ju)}</span>` : ""}</td><td class="c">${caFun(o.fun)}</td><td class="c md">${e(o.mod)}</td><td class="v"><span class="vp">${caB0(o.v)}</span></td><td class="rg">${e(o.reg)}</td></tr>`;
  const bh = (b) => { let out = "", ab = false; b.forEach(([k, v]) => { if (k === "h") { if (ab) out += "</tbody></table>"; const g = REL.get(v);
      out += `<h4 class="rsub">${e(v)}${g ? `<small>${g.length} emenda${g.length > 1 ? "s" : ""} · ${caB0(g.reduce((s, o) => s + o.v, 0))}</small>` : ""}</h4><table class="tb rel">${thr}<tbody>`; ab = true; } else out += lrel(v); });
    return out + (ab ? "</tbody></table>" : ""); };
  blocos.forEach((b, bi) => pg.push(`<section class="pag">${cab("4 · Relação das emendas")}${bi === 0 ? `<h3 class="tit">4. Relação das emendas</h3><p class="lead">Todas as ${D.L.length} emendas impositivas de ${ano}, por região e, dentro de cada região, em ordem alfabética de município. Origem: EI emenda impositiva (AN anual da LOA; EX excesso de receita; 0,55 adicional; BC bancada). Função: área da emenda. Instr.: TE transferência especial, CO convênio, ED execução direta. Embaixo do objeto, a justificação que consta no Espelho da emenda.</p>` : ""}${bh(b)}${bi === blocos.length - 1 ? `<div class="tot"><span>Total · ${D.L.length} emendas · ${REGS.length} regiões</span><span>${caB0(D.tot)}</span></div>` : ""}${rod()}</section>`));
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Caderno de Emendas ${ano} · ${e(nm)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet"><style>${CA_CSS}</style></head><body><div class="barra"><button onclick="print()">Imprimir ou salvar PDF</button></div>${pg.join("")}</body></html>`;
}

const CA_CSS = `@page{size:A4;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;background:#E9ECEE;font-family:Inter,system-ui,sans-serif;color:#1D2226}
.pag{width:210mm;height:297mm;overflow:hidden;margin:0 auto 18px;background:#fff;padding:16mm 15mm 18mm;position:relative;box-shadow:0 8px 30px rgba(0,0,0,.12);break-after:page;page-break-after:always}
@media print{body{background:#fff}.pag{margin:0;box-shadow:none}.barra{display:none}}
.barra{position:sticky;top:0;z-index:9;text-align:center;padding:10px;background:#E9ECEE;font:600 13px Inter,sans-serif}.barra button{background:#1D2226;color:#fff;border:0;border-radius:999px;padding:9px 18px;cursor:pointer;font:inherit}
.cab{display:flex;align-items:center;gap:12px;border-bottom:2px solid #A9AEB3;padding-bottom:8px;margin-bottom:14px}.cabt{flex:1;display:flex;flex-direction:column}.cabt b{font-size:11px}.cabt span{font-size:8px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#6B7178}.cabm{font-size:9px;color:#3F454B}
.rod{position:absolute;left:15mm;right:15mm;bottom:9mm;font-size:7px;color:#9AA0A4;border-top:.5px solid #DCDFE2;padding-top:4px}
.tit{font-size:18px;font-weight:800;margin:4px 0 6px}.lead{font-size:10px;color:#3F454B;line-height:1.5;margin:0 0 10px}
.tb{width:100%;border-collapse:collapse;font-size:9.5px}.tb th{font-size:7px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#6B7178;text-align:left;padding:6px 5px;border-bottom:1.5px solid #A9AEB3}.tb td{padding:5px;border-bottom:.5px solid #DCDFE2;vertical-align:middle}
.tb td b{font-size:10px}.tb td small{display:block;font-size:7.5px;color:#6B7178}.tb .n{color:#6B7178;width:26px}.tb .c{text-align:center}.tb .v{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.tb .o{font-size:8.5px}.tb .o small{display:inline;color:#6B7178}
.tb .b{width:80px;padding-right:0}.bar{display:inline-block;width:70px;height:5px;background:#EEF0F1;border-radius:3px;vertical-align:middle;overflow:hidden}.bar i{display:block;height:100%;background:#3FB25D}
.tot{display:flex;justify-content:space-between;font-weight:800;font-size:11px;padding:8px 5px;border-top:1.5px solid #A9AEB3}
.pos{display:inline-grid;place-items:center;width:26px;height:20px;border-radius:999px;font-weight:800;font-size:9px;background:#E4E7E9}.pos.p1{background:#E2B43F}.pos.p2{background:#C9CED2}.pos.p3{background:#D7A273}
.nota{font-size:9px;color:#3F454B;background:#F3F5F6;border-radius:6px;padding:8px 10px;margin-top:12px}
.sum{font-size:11px;line-height:1.5;padding-left:18px}.sum li{margin:10px 0}.sum b{display:block}.sum span{color:#6B7178;font-size:10px}
.capa{display:flex;flex-direction:column}.capt small{font-size:8px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#6B7178}
.capt h1{font-size:40px;line-height:.9;letter-spacing:-.02em;margin:6px 0 8px;font-weight:900}.capt h2{font-size:20px;margin:0;color:#259445}.capt p{font-size:10px;color:#3F454B;max-width:120mm;line-height:1.45}
.capk{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:14px 0}.capk div{background:#F3F5F6;border:1px solid #DCDFE2;border-radius:6px;padding:7px 9px}.capk b{display:block;font-size:14px}.capk span{font-size:7px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#6B7178}
.capm1{flex:1;display:flex;align-items:center}.capm1 .mapa{width:100%}.capr{font-size:9px;color:#6B7178;text-align:right;margin-top:8px}
.mapa{margin:0}.mapa figcaption{font-size:8px;margin-bottom:4px}.mapa figcaption b{display:block}.mapa svg{width:100%;height:auto}
.leg{display:flex;align-items:center;gap:2px;font-size:7px;color:#6B7178;margin-top:4px}.leg i{width:14px;height:7px;border-radius:2px}.leg span{margin:0 4px}
.dup{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 10px}
.rsub{font-size:11px;font-weight:800;margin:10px 0 4px;padding:5px 7px;background:#F3F5F6;border-left:3px solid #3F454B;display:flex;justify-content:space-between;align-items:baseline}.rsub small{font-size:8px;font-weight:600;color:#6B7178}
.rel{table-layout:fixed}.rel td{padding:5px 4px}.rel .n{color:#3F454B;font-variant-numeric:tabular-nums}.rel .an{font-size:9.5px}.rel .mu{font-weight:700}.rel .ob{font-size:8.6px;line-height:1.35}.rel .ju{display:block;margin-top:3px;font-size:7.6px;line-height:1.35;color:#3F454B;text-align:justify;text-align-last:left}.rel .ju b{font-weight:700;color:#6B7178}.rel .md{color:#3F454B}.rel .rg{font-size:6.8px;color:#6B7178}
.eia{display:inline-grid;grid-template-columns:1fr 1fr;width:42px;border-radius:5px;overflow:hidden;font-size:8px;font-weight:700;text-align:center}.eia b{background:#3F454B;color:#fff;padding:3px 0}.eia span{background:#E4E7E9;color:#3F454B;padding:3px 0;font-size:7px}
.fi{display:inline-flex;flex-direction:column;align-items:center;gap:1px}.fi svg{width:13px;height:13px;fill:none;stroke:#1D2226;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}.fi em{font-style:normal;font-size:5.8px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#6B7178}
.vp{display:inline-block;background:#E9ECEE;border-radius:5px;padding:3px 6px;font-weight:600;font-size:9px}`;

async function caAbrir(ano, todasEI) {
  const w = window.open("", "_blank"); if (!w) { alert("Libere as janelas pop-up deste site para abrir o caderno."); return; }
  w.document.write(`<p style="font:14px Inter,sans-serif;padding:40px">Montando o Caderno de Emendas ${ano}…</p>`);
  try { const D = await caDados(ano, todasEI); if (!D.L.length) { w.document.body.innerHTML = `<p style="font:14px Inter,sans-serif;padding:40px">Não há emendas impositivas de ${ano} no Controle deste gabinete.</p>`; return; }
    w.document.open(); w.document.write(caDoc(D)); w.document.close(); }
  catch (er) { w.document.body.innerHTML = `<p style="font:14px Inter,sans-serif;padding:40px">Não foi possível montar o caderno: ${esc(er.message || er)}</p>`; }
}

// impressora do Controle de Recursos (substitui o botão "Caderno"): imprimir setado (tabela do Controle com os filtros e a ordem
// atuais, gabinete-relatorio.js), caderno do ano (este arquivo), caderno de análise (gabinete-caderno.js) e, só para o
// administrador, a apostila (o caderno com os ofícios, montado à parte para trabalho único — abre o arquivo pronto).
// apostila: arquivo montado à parte (prototipos/caderno-2027) e guardado no Drive, pasta do ano (Gabinete › LOA › 2027)
const CA_APOSTILA = { 2027: "https://drive.google.com/drive/folders/1l3dClPwp7G4gjwX6VArxX9VkrVO9rmqp" };
function impMenu(bt) {
  document.getElementById("impMn")?.remove();
  const anos = [...new Set(MEU.filter((r) => /^EI/.test(sigla(r.origem))).map((r) => +r.ano).filter(Boolean))].sort((a, b) => b - a);
  const m = document.createElement("div"); m.id = "impMn"; m.className = "impmn";
  m.innerHTML = `<button data-imp="set"><b>Imprimir setado</b><span>A tabela do Controle como está: filtros, ordem e colunas</span></button>
    <div class="impca"><button data-imp="cad"><b>Imprimir caderno</b><span>Capa, distribuição, rankings e relação das emendas (itens 1 a 4)</span></button>
      <label>Ano <select id="impAno">${anos.map((a) => `<option${a === (S.ano || anos[0]) ? " selected" : ""}>${a}</option>`).join("")}</select></label>
      <label class="impck"><input type="checkbox" id="impTodas"> incluir excesso, adicional e bancada</label></div>
    ${typeof cadernoGab === "function" ? `<button data-imp="ana"><b>Caderno de análise</b><span>Indicação, cruzamentos e estudo de candidatos (escolha as seções)</span></button>` : ""}
    ${ADM ? `<button data-imp="apo"><b>Apostila</b><span>O caderno com os ofícios aos municípios · trabalho do administrador</span></button>` : ""}`;
  document.body.appendChild(m); const r = bt.getBoundingClientRect(); m.style.top = (r.bottom + window.scrollY + 6) + "px"; m.style.left = Math.max(12, Math.min(r.left + window.scrollX, window.innerWidth - 340)) + "px";
  const fecha = (e) => { if (!m.contains(e.target) && e.target !== bt && !bt.contains(e.target)) { m.remove(); document.removeEventListener("click", fecha, true); } };
  setTimeout(() => document.addEventListener("click", fecha, true), 0);
  m.onclick = (e) => { const b = e.target.closest("[data-imp]"); if (!b) return; const k = b.dataset.imp;
    if (k === "set") { m.remove(); relAbrir(); }
    else if (k === "cad") { const a = +m.querySelector("#impAno").value, t = m.querySelector("#impTodas").checked; m.remove(); caAbrir(a, t); }
    else if (k === "ana") { m.remove(); cadernoGab(); }
    else if (k === "apo") { m.remove(); const a = +m.querySelector("#impAno").value, u = CA_APOSTILA[a]; if (u) window.open(u, "_blank"); else alert(`Ainda não há apostila de ${a}. A de 2027 é a que existe.`); } };
}
