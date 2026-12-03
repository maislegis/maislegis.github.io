// Gabinete · Transparência SC · Emendas da LOA 2027 (03/12/2026, pedido do usuário). As 3.237 emendas impositivas aprovadas no
// parecer da CFT ao PL 0633/2026 (Anexo I), lidas do PDF por ferramentas/loa/parecer-emendas.py → dados/painel/loa-2027-emendas.json
// (~450 KB, GitHub Pages, carregado só quando o Ano escolhido é 2027; não toca o Supabase). Filtros por deputado autor, região
// (associação), município, área, órgão e busca; relatório impresso do filtro no padrão do relatório do Controle.
const LOA = { d: null, L: null, f: null, lim: 80, ord: ["v", -1], carregando: false };
const loaN = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
const loaReg = (x) => x.assoc || (x.mun === "Estado" ? "Estado (sem município)" : "Mais de um município");
async function loaCarregar() { if (LOA.d || LOA.carregando) return; LOA.carregando = true;
  try { const j = await (await fetch("../dados/painel/loa-2027-emendas.json?v=20261203")).json(); LOA.d = j;
    LOA.L = j.linhas.map((l) => ({ n: l[0], dep: l[1], mun: l[2], assoc: l[3], fun: j.fun[l[4]], uo: j.uo[l[5]], obj: l[6], v: l[7], pag: l[8] }));
    // deputado do gabinete aberto como filtro inicial (mesmo nome de urna; senão, todos)
    const meu = (typeof PARL !== "undefined" && PARL) ? LOA.L.find((x) => loaN(x.dep) === loaN(PARL.u)) : null;
    LOA.f = { dep: meu ? meu.dep : "", reg: "", mun: "", fun: "", uo: "", q: "", rk: "" };
    // ranking (03/12/2026): em cada município, a soma das emendas de cada deputado, do maior para o menor ("Estado" e emendas de
    // mais de um município ficam fora, porque não têm um município só)
    const M = new Map(); LOA.L.forEach((x) => { if (!x.assoc) return; const m = M.get(x.mun) || new Map(); m.set(x.dep, (m.get(x.dep) || 0) + x.v); M.set(x.mun, m); });
    LOA.rank = new Map([...M].map(([mun, m]) => { const A = [...m].sort((a, b) => b[1] - a[1]); return [mun, { A, tot: A.reduce((s, x) => s + x[1], 0) }]; })); }
  catch (e) { LOA.erro = String(e.message || e); } LOA.carregando = false; }
const loaPos = (mun, dep) => { const r = LOA.rank.get(mun); if (!r) return 0; const i = r.A.findIndex((a) => a[0] === dep); return i < 0 ? 0 : i + 1; };
function loaFiltra() { const f = LOA.f, q = loaN(f.q), rk = f.dep && f.rk ? +f.rk : 0;
  const L = LOA.L.filter((x) => (!f.dep || x.dep === f.dep) && (!rk || (loaPos(x.mun, f.dep) || 99) <= rk) && (!f.reg || loaReg(x) === f.reg) && (!f.mun || x.mun === f.mun) && (!f.fun || x.fun === f.fun) && (!f.uo || x.uo === f.uo)
    && (!q || q.split(" ").every((t) => loaN([x.n, x.mun, x.obj, x.dep, x.uo, x.assoc].join(" ")).includes(t))));
  const [k, d] = LOA.ord; return L.sort((a, b) => (k === "v" ? (a.v - b.v) : String(a[k]).localeCompare(String(b[k]), "pt") || b.v - a.v) * d); }
const loaUo = (u) => String(u || "").replace(/^\d+\s+/, "");
function loaOpts(campo, rot, chave) { const f = LOA.f, outros = { ...f, [chave]: "" }, sv = LOA.f; LOA.f = outros; const base = loaFiltra(); LOA.f = sv;
  const C = new Map(); base.forEach((x) => { const v = campo(x); const o = C.get(v) || { n: 0, v: 0 }; o.n++; o.v += x.v; C.set(v, o); });
  return `<label class="leq"><span>${rot}</span><select data-loaf="${chave}"><option value="">Todos</option>${[...C.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]), "pt")).map(([v, o]) => `<option value="${esc(v)}"${v === f[chave] ? " selected" : ""}>${esc(chave === "uo" ? loaUo(v) : v)} (${o.n})</option>`).join("")}</select></label>`; }
function loaHtml() {
  if (!LOA.d) { if (!LOA.carregando && !LOA.erro) loaCarregar().then(() => { if (S.ano === 2027) desenhar(); }); return `<div class="obra">${LOA.erro ? "Não foi possível carregar as emendas da LOA 2027: " + esc(LOA.erro) : "Carregando as emendas da LOA 2027…"}</div>`; }
  const L = loaFiltra(), tot = L.reduce((s, x) => s + x.v, 0), f = LOA.f, ativos = ["dep", "reg", "mun", "fun", "uo", "q", "rk"].filter((k) => f[k]).length;
  const kp = (b, s, a) => `<div><b${a ? ' class="a"' : ""}>${b}</b><span>${s}</span></div>`;
  const seta = (k) => LOA.ord[0] === k ? (LOA.ord[1] > 0 ? " ↑" : " ↓") : "";
  const porReg = (() => { const G = new Map(); L.forEach((x) => { const k = loaReg(x); G.set(k, (G.get(k) || 0) + x.v); }); return [...G.entries()].sort((a, b) => b[1] - a[1]); })();
  const porFun = (() => { const G = new Map(); L.forEach((x) => G.set(x.fun, (G.get(x.fun) || 0) + x.v)); return [...G.entries()].sort((a, b) => b[1] - a[1]); })();
  const barras = (A, chave) => `<div class="loab">${A.slice(0, 8).map(([k, v]) => `<button class="loabi${f[chave] === k ? " on" : ""}" data-loaq="${chave}" data-v="${esc(k)}" title="${esc(k)}: ${fm(v)} · toque para filtrar"><span>${esc(k)}</span><i style="width:${tot ? Math.max(2, v / A[0][1] * 100) : 0}%"></i><b>${fm(v)}</b></button>`).join("")}${A.length > 8 ? `<small>+ ${A.length - 8}</small>` : ""}</div>`;
  return `<section class="bx loa"><div class="bxh"><h2>Emendas da LOA 2027</h2><p>Aprovadas no parecer da CFT (PL 0633/2026, Anexo I · relator dep. Marcos Vieira). Valores aprovados; o andamento aparece quando a execução começar no Portal.</p></div>
    <div class="leqs loaf">${loaOpts((x) => x.dep, "Deputado (autor)", "dep")}${loaOpts(loaReg, "Região", "reg")}${loaOpts((x) => x.mun, "Município", "mun")}${loaOpts((x) => x.fun, "Área", "fun")}${loaOpts((x) => x.uo, "Órgão", "uo")}</div>
    <div class="ctl loac"><input id="loaq" placeholder="Buscar: entidade, objeto, município ou nº da emenda" value="${esc(f.q)}">${ativos ? `<button class="btn sec" data-loalimpa>Limpar filtros</button>` : ""}<button class="btn" data-loaimp>Imprimir relatório</button></div>
    ${f.dep ? loaRankHtml() : `<p class="loarkd">Escolha um deputado para ver em quais municípios ele é o que mais destinou emendas (1º lugar ou entre os 3 primeiros).</p>`}
    <div class="kpis">${kp(fm(tot), "aprovado", 1)}${kp(ni(L.length), L.length === 1 ? "emenda" : "emendas")}${kp(ni(new Set(L.map((x) => x.mun)).size), "municípios")}${kp(ni(new Set(L.map((x) => x.dep)).size), "deputados")}</div>
    <div class="loag"><div><div class="olho pnt">Por região</div>${barras(porReg, "reg")}</div><div><div class="olho pnt">Por área</div>${barras(porFun, "fun")}</div></div>
    <div class="loat"><div class="loah"><button data-loao="n">Nº${seta("n")}</button><button data-loao="mun">Município${seta("mun")}</button><button data-loao="obj">Objeto${seta("obj")}</button><button data-loao="dep">Deputado${seta("dep")}</button><button data-loao="fun">Área${seta("fun")}</button><button data-loao="v" class="r">Valor${seta("v")}</button></div>
      ${L.slice(0, LOA.lim).map((x) => `<div class="loar"><span class="n">${x.n}</span><span class="m"><b>${esc(x.mun)}</b><small>${esc(loaReg(x))}</small></span><span class="o">${esc(x.obj)}<small>${esc(loaUo(x.uo))}</small></span><span class="d">${esc(x.dep)}</span><span class="f">${esc(x.fun)}</span><span class="v">${fm(x.v)}</span></div>`).join("") || `<p class="rh-nt" style="padding:12px 0">Nenhuma emenda com esses filtros.</p>`}
      ${L.length > LOA.lim ? `<button class="btn sec mais" data-loamais>Mostrar mais (${ni(L.length - LOA.lim)})</button>` : ""}</div>
    <div class="fonte">Fonte: ${esc(LOA.d.fonte)} · ${ni(LOA.L.length)} emendas, ${fm(LOA.L.reduce((s, x) => s + x.v, 0))} no total.</div></section>`; }
// municípios em que o deputado escolhido está em 1º ou entre os 3 primeiros na soma das emendas
function loaRankLista(dep, rk) { return [...LOA.rank].map(([mun, r]) => ({ mun, r, pos: r.A.findIndex((a) => a[0] === dep) + 1 })).filter((o) => o.pos > 0 && (!rk || o.pos <= rk))
  .map((o) => ({ ...o, v: o.r.A[o.pos - 1][1], assoc: (LOA.L.find((x) => x.mun === o.mun) || {}).assoc || "" })).sort((a, b) => a.pos - b.pos || b.v - a.v); }
function loaRankHtml() { const f = LOA.f, n1 = loaRankLista(f.dep, 1).length, n3 = loaRankLista(f.dep, 3).length, nt = loaRankLista(f.dep, 0).length, rk = +f.rk || 0;
  const ops = [["", `Todos os municípios (${nt})`], ["1", `1º lugar (${n1})`], ["3", `Top 3 (${n3})`]];
  const R = rk ? loaRankLista(f.dep, rk) : [];
  return `<div class="loark"><div class="loarkh"><b>Ranking nos municípios</b><span>onde ${esc(f.dep)} é quem mais destinou emendas impositivas</span></div>
    <div class="loarkb">${ops.map(([v, t]) => `<button class="${f.rk === v ? "on" : ""}" data-loark="${v}">${t}</button>`).join("")}</div>
    ${R.length ? `<div class="loarkt"><div class="loarkr h"><span>Pos.</span><span>Município</span><span>${esc(f.dep)}</span><span>% do município</span><span>Quem vem depois</span></div>
      ${R.map((o) => `<div class="loarkr"><span class="p p${o.pos}">${o.pos}º</span><span><b>${esc(o.mun)}</b><small>${esc(o.assoc)} · ${fm(o.r.tot)} no total, ${o.r.A.length} ${o.r.A.length === 1 ? "deputado" : "deputados"}</small></span><span class="v">${fm(o.v)}</span><span>${nf(o.v / o.r.tot * 100, 0)}%</span>
        <span class="o">${o.r.A.filter((a) => a[0] !== f.dep).slice(0, 2).map((a) => `${esc(a[0])} <i>${fm(a[1])}</i>`).join(" · ") || "ninguém mais"}</span></div>`).join("")}</div>` : ""}</div>`; }
function loaLigar() { const R = $("#corpoAba"); if (!R || !$(".loa")) return;
  R.querySelectorAll("[data-loark]").forEach((b) => b.onclick = () => { LOA.f.rk = b.dataset.loark; LOA.lim = 80; desenhar(); });
  R.querySelectorAll("[data-loaf]").forEach((s) => s.onchange = () => { LOA.f[s.dataset.loaf] = s.value; LOA.lim = 80; desenhar(); });
  const q = $("#loaq"); let t = null; if (q) { q.oninput = () => { if (q.isComposing) return; clearTimeout(t); t = setTimeout(() => { LOA.f.q = q.value; LOA.lim = 80; desenhar(); const n = $("#loaq"); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 450); }; q.addEventListener("compositionend", () => q.oninput()); }
  R.querySelectorAll("[data-loaq]").forEach((b) => b.onclick = () => { const k = b.dataset.loaq; LOA.f[k] = LOA.f[k] === b.dataset.v ? "" : b.dataset.v; LOA.lim = 80; desenhar(); });
  R.querySelectorAll("[data-loao]").forEach((b) => b.onclick = () => { const k = b.dataset.loao; LOA.ord = [k, LOA.ord[0] === k ? -LOA.ord[1] : k === "v" ? -1 : 1]; desenhar(); });
  const m = R.querySelector("[data-loamais]"); if (m) m.onclick = () => { LOA.lim += 200; desenhar(); };
  const l = R.querySelector("[data-loalimpa]"); if (l) l.onclick = () => { LOA.f = { dep: "", reg: "", mun: "", fun: "", uo: "", q: "", rk: "" }; desenhar(); };
  const p = R.querySelector("[data-loaimp]"); if (p) p.onclick = loaImprimir; }
// relatório no padrão do relatório do Controle (papel claro, cabeçalho +LEGIS, quadros, tabela; cores preservadas na impressão)
function loaImprimir() { const w = window.open("", "_blank"); if (!w) { alert("Libere as janelas pop-up do navegador para este site."); return; }
  const L = loaFiltra(), f = LOA.f, tot = L.reduce((s, x) => s + x.v, 0), ag = new Date(), brl2 = (v) => "R$ " + Math.round(v).toLocaleString("pt-BR");
  const rk = f.dep && f.rk ? +f.rk : 0, RK = rk ? loaRankLista(f.dep, rk) : [];
  const filtro = [f.dep && "deputado " + f.dep, rk && (rk === 1 ? "municípios em que é o 1º" : "municípios em que está no top 3"), f.reg && "região " + f.reg, f.mun && "município " + f.mun, f.fun && "área " + f.fun, f.uo && "órgão " + loaUo(f.uo), f.q && `busca “${f.q}”`].filter(Boolean).join(" · ") || "todas as emendas impositivas";
  const grupo = (fn) => { const G = new Map(); L.forEach((x) => { const k = fn(x); const o = G.get(k) || { n: 0, v: 0 }; o.n++; o.v += x.v; G.set(k, o); }); return [...G.entries()].sort((a, b) => b[1].v - a[1].v); };
  const tab = (tit, A) => `<div class="bl"><div class="st2">${tit}</div><div class="tl th"><span></span><span>Emendas</span><span>R$</span><span>%</span></div>${A.map(([k, o]) => `<div class="tl"><span>${esc(k)}<i style="width:${tot ? o.v / A[0][1].v * 100 : 0}%"></i></span><span>${ni(o.n)}</span><span>${brl2(o.v)}</span><span>${tot ? nf(o.v / tot * 100, 1) : "0"}%</span></div>`).join("")}</div>`;
  const rel = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Emendas LOA 2027 · ${esc(filtro)}</title><style>
  @page{size:A4;margin:14mm 12mm}*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;box-sizing:border-box}body{font-family:Inter,system-ui,sans-serif;color:#111;margin:0;padding:0 3px}
  .agua{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:0}.agua span{font-size:110px;font-weight:800;color:rgba(0,0,0,.035);transform:rotate(-24deg)}
  .cab{display:flex;align-items:flex-end;justify-content:space-between;gap:12px}.wm{font-size:18px;font-weight:800;line-height:1}.wm span{color:#1FA83A}.wms{font-size:7px;font-weight:800;letter-spacing:.2em;color:#6B7178;text-transform:uppercase;margin-top:3px}
  .meta{text-align:right;font-size:9px;color:#3F454B;line-height:1.5}.regra{margin:10px 0 14px;height:2px;background:#A9AEB3;position:relative}.regra:after{content:"";position:absolute;left:0;right:0;top:4px;height:1px;background:#D3D6D8}
  .tit{font-size:16px;font-weight:800}.sub{font-size:9.5px;color:#3F454B;margin:2px 0 10px;line-height:1.45}.sub b{color:#111}
  .rres{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:4px 0 12px}.rres div{border:1px solid #DCDFE2;border-radius:6px;padding:6px 8px;background:#F3F5F6}.rres b{display:block;font-size:13px;font-variant-numeric:tabular-nums}.rres .ok b{color:#1FA83A}.rres span{font-size:7px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#6B7178}
  .grade{display:grid;grid-template-columns:1fr 1fr;gap:14px}.bl{page-break-inside:avoid;margin-bottom:14px}.st2{font-size:8px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#6B7178;margin:0 0 4px;padding-bottom:4px;border-bottom:1.5px solid #A9AEB3}
  .tl{display:grid;grid-template-columns:minmax(0,1fr) 44px 84px 38px;gap:6px;font-size:9px;padding:4px 0;border-bottom:.5px solid #DCDFE2;align-items:center;font-variant-numeric:tabular-nums}.tl span:nth-child(n+2){text-align:right}.tl span:first-child{position:relative;padding-bottom:3px}.tl span:first-child i{position:absolute;left:0;bottom:0;height:2px;background:#1FA83A;opacity:.6;border-radius:2px}.tl.th{font-size:7px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#6B7178;border-bottom:1px solid #C9CDD1}
  .pt{width:100%;border-collapse:collapse;margin-top:6px;font-size:9px}.pt thead th{font-size:7px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#6B7178;text-align:left;padding:7px 5px;border-bottom:1.5px solid #A9AEB3}.pt thead{display:table-header-group}
  .pt td{padding:6px 5px;border-bottom:.5px solid #DCDFE2;vertical-align:top}.pt tr{page-break-inside:avoid}.pt td b{display:block;font-size:9.5px}.pt td small{display:block;color:#6B7178;font-size:7.5px;margin-top:2px}.pt .n{color:#6B7178;width:30px}.pt .v{text-align:right;white-space:nowrap}
  .val{display:inline-block;padding:2px 7px;border-radius:999px;background:#E4E7E9;color:#3F454B;font-weight:700;font-variant-numeric:tabular-nums}.tot{display:flex;justify-content:space-between;font-weight:800;font-size:11px;padding:8px 0;border-top:1.5px solid #A9AEB3;margin-top:2px}
  .rod{margin-top:16px;font-size:7.5px;color:#9AA0A4;border-top:.5px solid #DCDFE2;padding-top:6px;line-height:1.5}</style></head><body>
  <div class="agua"><span>+LEGIS</span></div>
  <div class="cab"><div><div class="wm">+<span>LEGIS</span></div><div class="wms">Gabinete · Controle de recursos</div></div><div class="meta"><b>Gabinete do dep. ${esc((typeof PARL !== "undefined" && PARL && PARL.u) || "")}</b><br>${ag.toLocaleDateString("pt-BR")} ${ag.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</div></div><div class="regra"></div>
  <div class="tit">Emendas impositivas · LOA 2027</div><div class="sub">Filtro: <b>${esc(filtro)}</b><br>${esc(LOA.d.fonte)}</div>
  <div class="rres"><div class="ok"><b>${brl2(tot)}</b><span>aprovado</span></div><div><b>${ni(L.length)}</b><span>emendas</span></div><div><b>${ni(new Set(L.map((x) => x.mun)).size)}</b><span>municípios</span></div><div><b>${ni(new Set(L.map((x) => x.dep)).size)}</b><span>deputados</span></div></div>
  ${RK.length ? `<div class="bl"><div class="st2">Municípios em que ${esc(f.dep)} ${rk === 1 ? "é o deputado que mais destinou emendas" : "está entre os 3 que mais destinaram emendas"} · ${RK.length}</div>
    <table class="pt"><thead><tr><th>Pos.</th><th>Município</th><th style="text-align:right">${esc(f.dep)}</th><th style="text-align:right">Total do município</th><th style="text-align:right">%</th><th>Quem vem depois</th></tr></thead><tbody>
    ${RK.map((o) => `<tr><td class="n"><b>${o.pos}º</b></td><td><b>${esc(o.mun)}</b><small>${esc(o.assoc)} · ${o.r.A.length} ${o.r.A.length === 1 ? "deputado" : "deputados"}</small></td><td class="v"><span class="val">${brl2(o.v)}</span></td><td class="v">${brl2(o.r.tot)}</td><td class="v">${nf(o.v / o.r.tot * 100, 0)}%</td><td>${o.r.A.filter((a) => a[0] !== f.dep).slice(0, 2).map((a) => `${esc(a[0])} <small style="display:inline">${brl2(a[1])}</small>`).join("<br>") || "—"}</td></tr>`).join("")}</tbody></table></div>` : ""}
  <div class="grade">${tab("Por região", grupo(loaReg).slice(0, 14))}${tab("Por área", grupo((x) => x.fun))}</div>
  ${f.dep ? "" : `<div class="grade">${tab("Por deputado", grupo((x) => x.dep).slice(0, 20))}${tab("Por município (os 20 maiores)", grupo((x) => x.mun).slice(0, 20))}</div>`}
  <table class="pt"><thead><tr><th>Nº</th><th>Município</th><th>Objeto</th><th>Deputado</th><th>Área</th><th style="text-align:right">R$</th></tr></thead><tbody>
  ${L.map((x) => `<tr><td class="n">${x.n}</td><td><b>${esc(x.mun)}</b><small>${esc(loaReg(x))}</small></td><td>${esc(x.obj)}<small>${esc(loaUo(x.uo))}</small></td><td>${esc(x.dep)}</td><td>${esc(x.fun)}</td><td class="v"><span class="val">${brl2(x.v)}</span></td></tr>`).join("")}</tbody></table>
  <div class="tot"><span>Total · ${ni(L.length)} emendas</span><span>${brl2(tot)}</span></div>
  <div class="rod">Documento gerado pelo +LEGIS a partir do parecer conclusivo da Comissão de Finanças e Tributação ao PL nº 0633/2026 (LOA 2027), Anexo I — Emendas Parlamentares Impositivas. Valores aprovados no parecer; a execução (empenho, liquidação e pagamento) é acompanhada no Portal da Transparência SC.</div>
  <script>setTimeout(()=>print(),400)<\/script></body></html>`;
  w.document.write(rel); w.document.close(); }
const LOA_CSS = `.loa .loaf{flex-wrap:wrap;gap:8px}.loa .loaf .leq select{max-width:240px}.loa .loac{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.loa .loac input{flex:1;min-width:220px}
.loa .loag{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:14px 0}@media(max-width:800px){.loa .loag{grid-template-columns:1fr}}
.loa .loab{display:grid;gap:4px;margin-top:6px}.loa .loabi{all:unset;cursor:pointer;display:grid;grid-template-columns:minmax(0,150px) 1fr auto;gap:8px;align-items:center;font-size:12px;padding:3px 6px;border-radius:6px}.loa .loabi:hover,.loa .loabi.on{background:rgba(127,127,127,.12)}
.loa .loabi span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--sec,#B9BEC3)}.loa .loabi i{display:block;height:8px;border-radius:4px;background:var(--a,#2B5FD9);opacity:.75}.loa .loabi b{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}
.loa .loarkd{font-size:12.5px;opacity:.65;margin:8px 0}.loa .loark{border:1px solid rgba(127,127,127,.25);border-radius:12px;padding:12px 14px;margin:10px 0}
.loa .loarkh{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px}.loa .loarkh b{font-size:15px}.loa .loarkh span{font-size:12.5px;opacity:.65}
.loa .loarkb{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 4px}.loa .loarkb button{all:unset;cursor:pointer;font-size:12.5px;font-weight:600;padding:6px 14px;border-radius:999px;border:1px solid rgba(127,127,127,.35)}.loa .loarkb button.on{background:var(--texto,#eef0f1);color:var(--sup,#121416);border-color:transparent}
.loa .loarkr{display:grid;grid-template-columns:44px minmax(150px,1.2fr) 96px 90px minmax(0,1.6fr);gap:10px;align-items:start;padding:8px 2px;border-bottom:1px solid rgba(127,127,127,.18);font-size:13px}.loa .loarkr.h{font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;opacity:.6}
.loa .loarkr small{display:block;font-size:11px;opacity:.6;margin-top:2px}.loa .loarkr .v{font-weight:700;font-variant-numeric:tabular-nums}.loa .loarkr .o{font-size:12px;opacity:.8}.loa .loarkr .o i{font-style:normal;opacity:.7}
.loa .loarkr .p{display:inline-grid;place-items:center;width:30px;height:24px;border-radius:999px;font-weight:800;font-size:12px;background:rgba(127,127,127,.18)}.loa .loarkr .p1{background:#E2B43F;color:#2B2108}.loa .loarkr .p2{background:#B9C0C6;color:#1E2226}.loa .loarkr .p3{background:#C58C5C;color:#2B1808}
@media(max-width:800px){.loa .loarkr{grid-template-columns:40px 1fr auto}.loa .loarkr span:nth-child(4),.loa .loarkr .o{display:none}.loa .loarkr.h{display:none}}
.loa .loat{margin-top:12px}.loa .loah,.loa .loar{display:grid;grid-template-columns:48px minmax(120px,1.1fr) minmax(0,2.6fr) minmax(110px,1fr) 100px 96px;gap:10px;align-items:start;padding:9px 4px;border-bottom:1px solid rgba(127,127,127,.18)}
.loa .loah button{all:unset;cursor:pointer;font-size:10.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;opacity:.65}.loa .loah button.r,.loa .loar .v{text-align:right}
.loa .loar{font-size:13px}.loa .loar .n{opacity:.6;font-variant-numeric:tabular-nums}.loa .loar small{display:block;font-size:11px;opacity:.6;margin-top:2px}.loa .loar .v{font-weight:700;font-variant-numeric:tabular-nums}
@media(max-width:800px){.loa .loah{display:none}.loa .loar{grid-template-columns:1fr auto}.loa .loar .n,.loa .loar .f{display:none}.loa .loar .o{grid-column:1/-1}.loa .loar .d{opacity:.7}}`;
(() => { if (document.getElementById("loaCss")) return; const st = document.createElement("style"); st.id = "loaCss"; st.textContent = LOA_CSS; document.head.appendChild(st); })();
