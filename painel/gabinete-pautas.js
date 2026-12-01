// ---------- Processo legislativo › Pautas (01/12/2026, migração 126) ----------
// Faixa "Pautas" no topo do painel de Comissões: lista as pautas do gabinete (importadas de reunião ou montadas à mão),
// com Abrir · Copiar link · Apagar. "Nova pauta" liga o modo de seleção: tocar nas proposições da lista marca/desmarca
// (em vez de abrir o detalhe) e a barra embaixo cria a pauta com as marcadas, já com o link copiado.
// No detalhe de cada proposição, "Link do resumo" gera um link só daquela proposição.
// O link abre painel/pauta.html?c=CÓDIGO sem login (só leitura, função pauta_abrir). O conteúdo vai como foto do resumo
// da proposição (alesc-comissoes-resumos.json) e da tramitação no momento em que a pauta é criada.
const PTS = { L: [], sel: null, carregou: false };
const PT_SIG = { CTA: "CTASP", CTu: "CT" };
const ptEsc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const ptUrl = (t) => new URL("pauta.html?c=" + encodeURIComponent(t), location.href).href;
const ptMUDA = { "+": "Cria ou inclui", "-": "O que deixa de valer", "x": "Proíbe", "ok": "Permite", "~": "Altera", "$": "Dinheiro e tributos", "t": "Prazo", "p": "Penalidade" };
// foto de uma proposição no formato dos cartões da pauta (o mesmo do relatório impresso)
// linha do tempo (mesma lógica do gerador das pautas importadas): leitura, chegada às comissões, relator, pareceres
function ptLinha(x) { const n2s = {}; (x.fluxo || []).forEach((f) => { n2s[f.n] = PT_SIG[f.s] || f.s; }); const T = [];
  if (x.lido) T.push([x.lido, "Leitura no Expediente"]);
  (x.h || []).forEach(([s, d]) => { if (s === "arq") T.push([d, "Arquivado"]); else if (s !== "out") T.push([d, "Chegou à " + (PT_SIG[s] || s)]); });
  if (x.rel && x.relDist) T.push([x.relDist, "Relator designado: Dep. " + x.rel + (x.csig ? " (" + (PT_SIG[x.csig] || x.csig) + ")" : "")]);
  (x.tram || []).forEach((t) => { if (!/Parecer .*(Aprovado|Rejeitado)|Vista ao|Voto [Vv]ista|Diligência solicitado|Respondida a Diligência|Retirado/.test(t[1])) return;
    const sg = n2s[String(t[2] || "").replace(/^Comissão de /, "")] || "";
    const tx = t[1].replace(/Parecer (\S+) (Aprovado|Rejeitado)/, (m, a, b) => "Parecer " + a.toLowerCase() + " " + b.toLowerCase()).replace("Requerimento de Diligência solicitado", "Diligência pedida").replace("Vista ao(s) Deputado(s)", "Pedido de vista");
    T.push([t[0], tx + (sg ? " · " + sg : "")]); });
  T.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)); const vis = new Set();
  T.forEach((a) => { if (a[1].startsWith("Chegou à ")) { const c = a[1].slice(9); if (vis.has(c)) a[1] = "Voltou à " + c; vis.add(c); } }); return T; }
function ptCartao(x, Z) {
  const D = [];
  if (Z && Z.f) D.push(["O que faz", Z.f]);
  if (Z && Z.muda) { const G = {}; Z.muda.forEach(([k, a, b]) => { const r = ptMUDA[k] || "Muda"; (G[r] = G[r] || []).push(a + (b ? " (" + b + ")" : "")); });
    Object.entries(G).forEach(([r, v]) => D.push([r, v.join("; ") + "."])); }
  if (Z && Z.pq) D.push(["Por quê", Z.pq]);
  if (Z && Z.fis) D.push(["Custo", Z.fis.filter(Boolean).join(" · ")]);
  const nota = [Z && Z.lei ? (Z.lei[2] || "Norma") + ": " + Z.lei[0] + (Z.lei[1] ? " (" + Z.lei[1] + ")" : "") : "", Z && Z.alerta ? Z.alerta : ""].filter(Boolean).join(" · ");
  return { n: `${x.tipo} ${String(x.num).padStart(4, "0")}/${x.ano}`, id: x.id, ementa: x.ementa || "", autor: x.autor || "", org: x.rel ? "Relator: " + x.rel : (x.com || ""),
    tema: Z ? Z.m : (x.resumo || ""), D: D.length ? D : [["Situação", x.sit || "—"]], nota: nota || (Z ? "" : "Resumo ainda em preparo; segue a ementa."),
    com: (x.fluxo || []).map((f) => PT_SIG[f.s] || f.s).join(" "), fluxo: (x.fluxo || []).map((f) => [PT_SIG[f.s] || f.s, f.st]), tl: ptLinha(x) }; }
async function ptCarregar() { const { data, error } = await supabaseClient.from("gab_pautas").select("id,token,tipo,origem,titulo,data_reuniao,ids,criado_em,acessos").eq("parlamentar", PARL.n).order("criado_em", { ascending: false });
  if (!error) PTS.L = data || []; PTS.carregou = true; }
async function ptCopiar(t, msg) { try { await navigator.clipboard.writeText(ptUrl(t)); } catch (e) { prompt("Copie o link:", ptUrl(t)); return; } ptAviso(msg || "Link copiado"); }
function ptAviso(t) { document.getElementById("ptToast")?.remove(); const d = document.createElement("div"); d.id = "ptToast"; d.className = "pttoast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2400); }
async function ptCriar(D, RES, ids, tipo, titulo, sub) {
  const C = ids.map((id) => D.L.find((x) => x.id === id)).filter(Boolean).map((x) => ptCartao(x, RES[x.id]));
  const row = { parlamentar: PARL.n, gabinete: PARL.u || PARL.n, tipo, origem: "manual", titulo, subtitulo: sub || null, ids, cartoes: C,
    quadros: tipo === "pauta" ? [[String(C.length), C.length === 1 ? "matéria" : "matérias", 0], [String(new Set(C.map((c) => c.autor)).size), "autores", 0], [String(C.filter((c) => c.fluxo.some((f) => f[1] === "ok")).length), "já com parecer de comissão", 0]] : null };
  const { data, error } = await supabaseClient.from("gab_pautas").insert(row).select("id,token,tipo,origem,titulo,data_reuniao,ids,criado_em,acessos").single();
  if (error) throw error; if (tipo === "pauta") PTS.L.unshift(data); return data; }
function ptFaixa() { const P = PTS.L.filter((p) => p.tipo === "pauta");
  return `<div class="pts"><div class="ptsh"><span class="ptst">Pautas<small>${P.length ? P.length + (P.length === 1 ? " pauta" : " pautas") : "nenhuma ainda"}</small></span>
    <button class="ptnova${PTS.sel ? " on" : ""}" data-ptnova>${PTS.sel ? "Cancelar seleção" : "+ Nova pauta"}</button></div>
    ${PTS.sel ? `<div class="ptdica">Toque nas proposições da lista para marcar. Use a busca e os filtros para achar as que quiser.</div>` : ""}
    ${P.length ? `<div class="ptsl">${P.map((p) => `<div class="ptc"><span class="pte">${p.origem === "importada" ? "pauta de reunião" : "pauta"}</span><b>${ptEsc(p.titulo)}</b>
      <small>${p.ids.length} ${p.ids.length === 1 ? "matéria" : "matérias"} · criada em ${new Date(p.criado_em).toLocaleDateString("pt-BR")}${p.acessos ? ` · aberta ${p.acessos}×` : ""}</small>
      <span class="ptb"><button data-ptabre="${ptEsc(p.token)}">Abrir</button><button data-ptcop="${ptEsc(p.token)}">Copiar link</button><button data-ptapg="${ptEsc(p.id)}" title="Apagar">✕</button></span></div>`).join("")}</div>` : ""}</div>`; }
function ptBarraSel() { document.getElementById("ptSelBar")?.remove(); if (!PTS.sel) return;
  const n = PTS.sel.size, d = document.createElement("div"); d.id = "ptSelBar"; d.className = "ptselbar";
  d.innerHTML = `<span><b>${n}</b> ${n === 1 ? "proposição marcada" : "proposições marcadas"}</span><button data-ptok${n ? "" : " disabled"}>Criar pauta e copiar link</button>`; document.body.appendChild(d); }
function ptMarcas(R) { R.querySelectorAll(".lin[data-id], .card[data-id]").forEach((el) => el.classList.toggle("ptsel", !!PTS.sel && PTS.sel.has(el.dataset.id))); }
// chamada pelo painel de Comissões depois de montar a tela
async function pautasIniciar(R, D, RES) {
  const box = R.querySelector("#ptsBox"); if (!box) return;
  const redesenha = () => { box.innerHTML = ptFaixa(); ptBarraSel(); ptMarcas(R); };
  if (!PTS.carregou) { try { await ptCarregar(); } catch (e) {} } redesenha();
  new MutationObserver(() => ptMarcas(R)).observe(R.querySelector("#vista"), { childList: true, subtree: true });
  // seleção: intercepta o toque na proposição antes do detalhe abrir
  R.addEventListener("click", (e) => { if (!PTS.sel) return; const r = e.target.closest(".lin[data-id], .card[data-id]"); if (!r || e.target.closest(".dx")) return;
    e.stopPropagation(); e.preventDefault(); const id = r.dataset.id; PTS.sel.has(id) ? PTS.sel.delete(id) : PTS.sel.add(id); ptBarraSel(); ptMarcas(R); }, true);
  box.addEventListener("click", async (e) => { const t = e.target;
    if (t.closest("[data-ptnova]")) { PTS.sel = PTS.sel ? null : new Set(); redesenha(); return; }
    const ab = t.closest("[data-ptabre]"); if (ab) { window.open(ptUrl(ab.dataset.ptabre), "_blank", "noopener"); return; }
    const cp = t.closest("[data-ptcop]"); if (cp) { ptCopiar(cp.dataset.ptcop); return; }
    const ap = t.closest("[data-ptapg]"); if (ap) { const p = PTS.L.find((q) => q.id === ap.dataset.ptapg); if (!p) return;
      const ok = typeof confirmaVX === "function" ? await confirmaVX("Apagar esta pauta?", `"${ptEsc(p.titulo)}" sai da lista e o link deixa de funcionar.`) : confirm("Apagar esta pauta? O link deixa de funcionar.");
      if (!ok) return; const { error } = await supabaseClient.from("gab_pautas").delete().eq("id", p.id); if (error) { alert("Não foi possível apagar: " + error.message); return; }
      PTS.L = PTS.L.filter((q) => q !== p); redesenha(); } });
  document.addEventListener("click", async (e) => { const ok = e.target.closest("#ptSelBar [data-ptok]"); if (!ok || !PTS.sel || !PTS.sel.size) return;
    const tit = prompt("Nome da pauta (aparece no topo do documento):", "Pauta · " + new Date().toLocaleDateString("pt-BR")); if (!tit || !tit.trim()) return;
    const ordem = D.L.map((x) => x.id).filter((id) => PTS.sel.has(id)); ok.disabled = true;
    try { const p = await ptCriar(D, RES, ordem, "pauta", tit.trim(), "Resumo das proposições selecionadas pelo gabinete, a partir do texto de cada projeto (e-Legis/ALESC)."); PTS.sel = null; redesenha(); await ptCopiar(p.token, "Pauta criada · link copiado"); }
    catch (err) { ok.disabled = false; alert("Não foi possível criar a pauta: " + (err.message || err)); } });
  // "Link do resumo" no detalhe da proposição
  R.addEventListener("click", async (e) => { const b = e.target.closest("[data-plink]"); if (!b) return; e.stopPropagation(); const id = b.dataset.plink, x = D.L.find((y) => y.id === id); if (!x) return;
    b.disabled = true; try { const ja = PTS.L.find((p) => p.tipo === "resumo" && p.ids.length === 1 && p.ids[0] === id); const p = ja || await ptCriar(D, RES, [id], "resumo", "Resumo de proposição"); if (!ja) PTS.L.push(p); await ptCopiar(p.token, "Link do resumo copiado"); }
    catch (err) { alert("Não foi possível gerar o link: " + (err.message || err)); } finally { b.disabled = false; } }, true);
}
(() => { if (document.getElementById("ptCss")) return; const st = document.createElement("style"); st.id = "ptCss"; st.textContent = `
.cmp .pts{ margin:0 0 18px; border:1px solid var(--linha); background:var(--sup); border-radius:14px; padding:12px 14px; }
.cmp .ptsh{ display:flex; align-items:center; justify-content:space-between; gap:10px; }
.cmp .ptst{ font-size:15px; font-weight:800; color:var(--texto); } .cmp .ptst small{ font-size:12px; font-weight:500; color:var(--ter); margin-left:8px; }
.cmp .ptnova{ font:600 12.5px Inter,system-ui,sans-serif; background:var(--sup3); color:var(--texto); border:1px solid var(--linha2); border-radius:999px; padding:6px 13px; cursor:pointer; }
.cmp .ptnova.on{ background:var(--okb); border-color:var(--ok); color:var(--ok); }
.cmp .ptdica{ font-size:12px; color:var(--sec); margin-top:8px; }
.cmp .ptsl{ display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:8px; margin-top:10px; }
.cmp .ptc{ background:var(--sup2); border:1px solid var(--linha); border-radius:10px; padding:9px 11px; display:grid; gap:3px; }
.cmp .ptc b{ font-size:13px; color:var(--texto); line-height:1.3; } .cmp .ptc small{ font-size:11.5px; color:var(--ter); }
.cmp .pte{ justify-self:start; font-size:9.5px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color:var(--sec); border:1px solid var(--linha2); border-radius:4px; padding:1px 6px; }
.cmp .ptb{ display:flex; gap:6px; margin-top:4px; } .cmp .ptb button{ font:600 11.5px Inter,system-ui,sans-serif; background:none; border:1px solid var(--linha2); color:var(--sec); border-radius:999px; padding:4px 10px; cursor:pointer; }
.cmp .ptb button:hover{ color:var(--texto); border-color:var(--sec); } .cmp .ptb button[data-ptapg]{ margin-left:auto; }
.cmp .lin.ptsel,.cmp .card.ptsel{ background:var(--okb) !important; box-shadow:inset 3px 0 0 var(--ok); }
.ptselbar{ position:fixed; left:50%; bottom:22px; transform:translateX(-50%); z-index:95; display:flex; gap:14px; align-items:center; background:#1D2226; color:#F2F4F5; border:1px solid rgba(242,244,245,.16); border-radius:999px; padding:8px 8px 8px 18px; font:13px Inter,system-ui,sans-serif; box-shadow:0 14px 40px rgba(0,0,0,.4); }
.ptselbar button{ font:600 13px Inter,system-ui,sans-serif; background:#34E84A; color:#0B0F0D; border:0; border-radius:999px; padding:8px 16px; cursor:pointer; } .ptselbar button[disabled]{ opacity:.4; cursor:default; }
.pttoast{ position:fixed; left:50%; bottom:80px; transform:translateX(-50%); z-index:96; background:#1D2226; color:#fff; font:13px Inter,system-ui,sans-serif; border-radius:999px; padding:9px 16px; box-shadow:0 10px 30px rgba(0,0,0,.35); }`;
  document.head.appendChild(st); })();
