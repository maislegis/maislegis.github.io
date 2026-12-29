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
async function ptCarregar() { const { data, error } = await supabaseClient.from("gab_pautas").select("id,token,tipo,origem,titulo,subtitulo,data_reuniao,ids,criado_em,acessos,fonte,estrutura,reuniao,quadros").eq("parlamentar", PARL.n).order("criado_em", { ascending: false });
  if (!error) PTS.L = data || []; PTS.carregou = true; }
async function ptCopiar(t, msg, txt) { try { await navigator.clipboard.writeText(txt || ptUrl(t)); } catch (e) { prompt("Copie o link:", txt || ptUrl(t)); return; } ptAviso(msg || "Link copiado"); }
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
  const box = R.querySelector("#ptsBox");
  if (!PTS.carregou) { try { await ptCarregar(); } catch (e) {} }
  // desde 01/12/2026 a faixa de pautas mora em Processo legislativo › Pautas e Relatórios; aqui fica só o "Link do resumo"
  if (!box) { R.addEventListener("click", async (e) => { const b = e.target.closest("[data-plink]"); if (!b) return; e.stopPropagation(); const id = b.dataset.plink, x = D.L.find((y) => y.id === id); if (!x) return;
    b.disabled = true; try { const ja = PTS.L.find((p) => p.tipo === "resumo" && p.ids.length === 1 && p.ids[0] === id); const p = ja || await ptCriar(D, RES, [id], "resumo", "Resumo de proposição"); if (!ja) PTS.L.push(p); await ptCopiar(p.token, "Link do resumo copiado"); }
    catch (err) { alert("Não foi possível gerar o link: " + (err.message || err)); } finally { b.disabled = false; } }, true); return; }
  const redesenha = () => { box.innerHTML = ptFaixa(); ptBarraSel(); ptMarcas(R); };
  redesenha();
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

// ---------- Processo legislativo › Pautas e Ordem do Dia (até 08/12/2026 "Pautas e Relatórios") (01/12/2026, migrações 131–134) ----------
// Três abas: Previstas (reuniões de comissão das próximas 2 semanas com a pauta já divulgada pela ALESC, lidas pela rotina
// da meia-noite: dados/painel/pautas-previstas.json) · Pautas (+ nova, escolhendo a comissão ou outra estrutura; ou lendo o
// PDF da pauta da ALESC) · Listas (+ nova: proposições escolhidas, sem relator nem comissão). Tudo vira um documento no
// padrão das pautas (painel/pauta.html?c=…), com link aberto.
const corpoPTR = () => `<div class="rhb${S.fech.ptrB === false ? "" : " fech"}" id="ptrB"><h3 data-bk="ptrB">Pautas e Ordem do Dia<small>listas, pautas das comissões, pautas previstas na agenda da ALESC e Ordem do Dia do Plenário</small></h3><div id="ptrC"><p class="rh-nt">Carregando…</p></div></div>`;
// ---------- Processo legislativo › Pushing (02/12/2026, em construção) ----------
// Pedido do usuário: os itens marcados como "Favoritado" (favoritados nas pautas) vão receber aviso de cada nova
// movimentação no e-Legis. Por enquanto a subseção existe só como lugar reservado; a mecânica será desenhada depois.
const corpoPush = () => `<div class="rhb${S.fech.pshB === false ? "" : " fech"}" id="pshB"><h3 data-bk="pshB">Pushing<small>avisos de movimentação das proposições que você acompanha</small></h3><div><div class="obra">Em construção. Aqui vão aparecer as proposições marcadas como <b>Favoritado</b> (a estrela nas pautas) e o aviso de cada nova movimentação no e-Legis: relator designado, parecer, vista, diligência, entrada na Ordem do Dia, votação e sanção.</div></div></div>`;
// ---------- Processo legislativo › Pareceres e relatórios (05/12/2026, pedido do usuário) ----------
// Trabalhos prontos do gabinete sobre proposições (relatórios e pareceres), cada um num card com o link aberto.
// Para incluir um novo trabalho, basta acrescentar uma linha em PR_ITENS (o mais recente primeiro).
const PR_ITENS = [
  { tipo: "Relatório de proposição", data: "08/12/2026", tit: "PL 220, 164 e 230/2026 · Formação de condutores e as portarias do DETRAN/SC", url: "formacao-condutores-pl220.html",
    d: "O PL 220/2026 em 16 tópicos, cada um comparado com as portarias do DETRAN de 2026 (05, 06, 08, 11, 12 e 14): 8 atendidos, 6 em parte e 2 não. Linha do tempo, manifestações da PGE, SEF e DETRAN na diligência, propostas da AIASC, e a situação do PL 164 (Habilita SC) e do PL 230 (Educação para o Trânsito)." },
  { tipo: "Relatório de veto", data: "08/12/2026", tit: "MSV 997/2025 · Derrubada do veto à Denúncia Segura (PL 346/2023)", url: "veto-denuncia-segura.html", pl: "veto-denuncia-segura-plenario.html",
    d: "Resumo executivo, o projeto e a base legal (Lei Maria da Penha, CPP e Lei 9.807/1999), as 3 razões do veto (Polícia Civil) e a análise sumária que o fundamentou, cada uma com tabela de contraponto, argumentos de mérito, discurso para a tribuna e anexo comparando a lei federal com o que o projeto acrescenta." },
  { tipo: "Relatório de veto", data: "08/12/2026", tit: "MSV 2061/2026 · Derrubada do veto ao atendimento prioritário às pessoas com epilepsia (PL 578/2024)", url: "veto-epilepsia.html", pl: "veto-epilepsia-plenario.html",
    d: "Resumo executivo, o projeto e a base legal (Lei 10.048/2000), as 4 razões do veto (PGE e Saúde), cada uma com tabela de contraponto: Tema 917, ausência de despesa obrigatória (ADI 7.633), prioridade na fila não é equiparação à deficiência (ADI 7.028 e fibromialgia no TJSC). Argumentos de mérito, discurso para a tribuna e pontos de atenção." },
  { tipo: "Relatório de veto", data: "08/12/2026", tit: "MSV 1658/2026 · Derrubada do veto ao desconto no IPVA (PL 8/2025)", url: "veto-ipva-bom-condutor.html", pl: "veto-ipva-bom-condutor-plenario.html",
    d: "Resumo executivo, o projeto e a base legal (CTB, art. 268-A, § 6º, e o termo do Cadastro Positivo), as 7 razões do veto e a objeção dos municípios, cada uma com tabela de contraponto, argumentos de mérito, discurso para a tribuna e anexos (arrecadação e cenários de adesão)." },
  { tipo: "Relatório de veto", data: "08/12/2026", tit: "MSV 1416/2025 · Derrubada do veto à remessa postal de documentos (PL 123/2024)", url: "veto-remessa-postal.html", pl: "veto-remessa-postal-plenario.html",
    d: "Resumo executivo, o projeto e a base legal (LC 741/2019), as 5 razões do veto (PGE e Arquivo Público), cada uma com tabela de contraponto: Tema 917, envio pago pelo solicitante, sigilo e LGPD, Governo sem Papel e os prontuários da Polícia Científica. Argumentos de mérito, discurso para a tribuna e anexo das leis federais." },
  { tipo: "Lista de proposições", data: "07/12/2026", tit: "Vetos a projetos do Dep. Napoleão · CCJ 08/12/2026", url: "pauta.html?c=9FjkH0WyXh4CcW6HNFMMaISi",
    d: "Os 3 vetos do Governador a projetos de autoria do Dep. Napoleão na CCJ de 08/12 (relator: Dep. Fabiano da Luz): MSV 1416/2025 (remessa postal de documentos), MSV 1658/2026 (desconto de 5% no IPVA) e MSV 2061/2026, extrapauta (atendimento prioritário a pessoas com epilepsia)." },
  { tipo: "Relatório de proposição", data: "05/12/2026", tit: "PLC 30/2026 · Saneamento básico (MIRAE-SC)", url: "saneamento-plc30.html",
    d: "Análise do projeto, governança e peso do Governo do Estado, Marco Legal, outros estados, PLC 40/2023 e PL 231/2025, checklist, manifestações, conclusão, 14 emendas e requerimento de diligência, com o mapa de SC do saneamento." }];
const corpoPR = () => `<div class="rhb${S.fech.prB === false ? "" : " fech"}" id="prB"><h3 data-bk="prB">Pareceres e relatórios<small>trabalhos do gabinete sobre as proposições, com link aberto</small></h3><div class="prL">${PR_ITENS.map((x) => `<div class="prC"><div class="prT"><span class="prK">${esc(x.tipo)}</span><span class="prD">${esc(x.data)}</span></div><b>${esc(x.tit)}</b><p>${esc(x.d)}</p><div class="prB">${x.pl ? `<a class="pl" href="${esc(x.pl)}" target="_blank" rel="noopener">Instrução de plenário ↗</a>` : ""}<a href="${esc(x.url)}" target="_blank" rel="noopener">${x.pl ? "Relatório completo ↗" : "Abrir ↗"}</a><button type="button" data-prlk="${esc(x.url)}" data-prt="${esc(x.tit)}">Copiar link</button></div></div>`).join("")}</div></div>`;
document.addEventListener("click", async (e) => { const b = e.target.closest("[data-prlk]"); if (!b) return; const u = new URL(b.dataset.prlk, location.href).href;
  try { await navigator.clipboard.writeText(b.dataset.prt + "\n" + u); const o = b.textContent; b.textContent = "✓ Link copiado"; setTimeout(() => (b.textContent = o), 1800); } catch (er) { prompt("Copie o link:", u); } });
(() => { const st = document.createElement("style"); st.textContent = `.prL{ display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:12px; margin-top:16px; }
.prC{ background:var(--sup2,#1B2022); border:1px solid var(--linha); border-radius:16px; padding:16px 18px; display:flex; flex-direction:column; gap:8px; }
.prC b{ font-size:15.5px; letter-spacing:-.01em; color:var(--texto); } .prC p{ margin:0; font-size:13px; line-height:1.5; color:var(--sec); }
.prT{ display:flex; align-items:center; gap:8px; } .prK{ font:600 11px Inter,system-ui,sans-serif; color:#BFD3EA; background:rgba(43,95,217,.18); border-radius:999px; padding:3px 10px; } .prD{ margin-left:auto; font-size:12px; color:var(--ter); }
.prB{ display:flex; flex-wrap:wrap; gap:8px; margin-top:auto; padding-top:6px; } .prB a,.prB button{ font:600 12.5px Inter,system-ui,sans-serif; border-radius:999px; padding:7px 15px; cursor:pointer; text-decoration:none; }
.prB a{ background:#F2F4F5; color:#0B0F0D; } .prB a:hover{ background:#fff; } .prB a.pl{ background:#1FA83A; color:#fff; } .prB a.pl:hover{ background:#23BE42; } .prB button{ background:none; color:var(--sec); border:1px solid rgba(242,244,245,.16); } .prB button:hover{ color:var(--texto); border-color:var(--sec); }`; document.head.appendChild(st); })();
const PTR = { prev: null, ag: null, odj: null, aba: "pau", M: null, od: { g: "data", sit: "", tipo: "", aut: "", q: "", sel: new Set() } };
const ptrSem = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const ptrDia = (d) => { const x = new Date(d + "T12:00:00"); return x.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "") + " " + x.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }); };
const ptrHora = (h) => { const m = String(h || "").match(/^(\d{1,2}):(\d{2})/); return m ? `${+m[1]}h${m[2] === "00" ? "" : m[2]}` : ""; };
const ptrTitulo = (est, d, h) => [est, [d ? d.split("-").reverse().join("/") : "", ptrHora(h)].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
async function ptrDados() { const v = new Date().toISOString().slice(0, 10), j = (u) => fetch(u + "?v=" + v).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!CMP_D) { CMP_D = await j("../dados/painel/alesc-comissoes-tram.json"); CMP_R = (await j("../dados/painel/alesc-comissoes-resumos.json")) || { R: {} }; }
  [PTR.prev, PTR.ag, PTR.odj] = await Promise.all([j("../dados/painel/pautas-previstas.json"), j("../dados/painel/agenda-alesc.json"), j("../dados/painel/ordem-do-dia.json")]);
  try { const L = JSON.parse(localStorage.getItem("ptrPrev") || "null"); if (L && L.gerado && (!PTR.prev || L.gerado > PTR.prev.gerado) && Date.now() - new Date(L.gerado) < 864e5) PTR.prev = ptrComManuais(L, PTR.prev); } catch (_) {}
  try { await ptCarregar(); } catch (e) {} }
// todas as proposições: o painel de Comissões, ao abrir, separa as que estão fora das comissões em CMP_D.F (02/12/2026: a
// Ordem do Dia, que só tem proposições fora das comissões, aparecia vazia quando Comissões era aberto antes)
const ptrL = () => (CMP_D ? (CMP_D.F ? CMP_D.L.concat(CMP_D.F) : CMP_D.L) : []);
const ptrRES = () => (CMP_R && CMP_R.R) || {};
const ptrConh = () => [...new Set(Object.values((PTR.ag && PTR.ag.comissoes) || {}).flatMap((c) => [c.presidente, c.vice, ...(c.membros || [])]).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt"));
const ptrEstruturas = () => [...new Set([...Object.keys((PTR.ag && PTR.ag.comissoes) || {}), ...PTS.L.map((p) => p.estrutura).filter(Boolean)])].sort((a, b) => a.localeCompare(b, "pt"));
// devolução de vista: o relator do bloco é quem pediu vista; o original é o primeiro relator designado na comissão
// 09/12/2026: a coleta marca o pedido de vista (4ª posição "v" em rels) e o voto de cada cartão (5ª). Com essa marca, o
// relator original é o último da relatoria e o voto dele vai junto (ex.: PL 411/2024 na CPD: José Milton Scheffer, favorável;
// vista de Sargento Lima). Sem a marca (dado antigo), vale a regra de antes: o primeiro designado é o original.
function ptrVistaMarcada(x, rel) { const k = rel ? ptrSem(rel) : "", F = (x && x.fluxo) || [];
  for (const f of [...F.filter((f) => f.st === "atual"), ...F.filter((f) => f.st !== "atual")]) { const L = f.rels || [], V = L.filter((r) => r[3] === "v" && (!k || ptrSem(r[0]) === k));
    if (!V.length) continue; const vs = V.sort((a, b) => (a[1] < b[1] ? 1 : -1))[0], R = L.filter((r) => r[3] !== "v").sort((a, b) => (a[1] < b[1] ? 1 : -1)), ou = R[0];
    // vista coletiva: 3 ou mais pedidos de vista no mesmo dia (ex.: PL 632/2026 na CFT, toda a comissão em 02/12/2026)
    if (ou) return { rel: ou[0], em: ou[1], vista: L.filter((r) => r[3] === "v" && r[1] === vs[1]).length >= 3 ? "coletiva" : vs[0], vem: vs[1], ...(ou[4] ? { voto: String(ou[4]).replace(/^Parecer /i, "") } : {}), aberta: !vs[2] }; }
  return null; }
function ptrVista(x, rel) { if (!x || !rel) return null; const mk = ptrVistaMarcada(x, rel) || ptrVistaMarcada(x, ""); if (mk) return mk; const k = ptrSem(rel);
  for (const f of x.fluxo || []) { const L = f.rels || []; if (!L.some((r) => ptrSem(r[0]) === k)) continue;
    const ou = L.filter((r) => ptrSem(r[0]) !== k).sort((a, b) => (a[1] < b[1] ? -1 : 1))[0], vs = L.filter((r) => ptrSem(r[0]) === k).sort((a, b) => (a[1] < b[1] ? 1 : -1))[0];
    if (ou) return { rel: ou[0], em: ou[1], vista: vs[0], vem: vs[1] }; }
  return null; }
function ptrBusca(q) { const s = ptrSem(q).trim(); if (s.length < 2 || !CMP_D) return [];
  const m = s.match(/^(?:([a-z]+)\.?\s*)?0*(\d{1,4})(?:\/(\d{4}))?$/);
  return ptrL().filter((x) => m ? (+x.num === +m[2] && (!m[1] || ptrSem(x.tipo) === m[1]) && (!m[3] || x.ano === m[3])) : ptrSem(x.ementa + " " + (x.resumo || "")).includes(s)).slice(0, 8); }
// destaque do gabinete: autoria do parlamentar do gabinete ou veto a projeto dele (mesma regra do painel de Comissões e da pauta)
function ptrDoGab(x) { const nm = ptrSem(PARL && (PARL.u || PARL.nome)).replace(/^dep(utad[oa])?\.?\s+/, "").trim(); if (!x || nm.length < 4) return 0;
  if (ptrSem(x.autor).includes(nm)) return 1;
  if (x.tipo === "MSV" && new RegExp("autoria d[oa]s? (senhora? )?(deputad[oa] )?" + nm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(ptrSem(x.ementa))) return 2;
  return 0; }
// dados formais da reunião: os gravados na pauta ou, nas montadas antes de 01/12 à noite, os da pauta prevista de mesma fonte
function ptrReu(p) { if (p.reuniao) return p.reuniao; const r = p.fonte && PTR.prev && (PTR.prev.R || []).find((y) => y.pauta && y.pauta.u === p.fonte); return r ? { t: r.t, local: r.local || "", d: r.d, h: r.h || "" } : null; }
const ptrN = (x) => `${x.tipo} ${String(x.num).padStart(4, "0")}/${x.ano}`;
// --- tela ---
// "Atualizar agora" (Edge Function pautas-atualizar): relê a agenda e as pautas da ALESC na hora, sem esperar a rotina da meia-noite
const ptrAtuHtml = () => `<div class="ptratu"><span>Agenda da ALESC lida em <b>${PTR.prev ? new Date(PTR.prev.gerado).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—"}</b>${PTR.prev && PTR.prev.aoVivo ? " (atualizada agora)" : " (rotina da meia-noite)"}</span><button data-ptratu${PTR.lendo ? " disabled" : ""}>${PTR.lendo ? "Lendo a agenda da ALESC…" : "↻ Atualizar agora"}</button></div>`;
// 14/12/2026: a leitura ao vivo do e-Legis não conhece as pautas enviadas pela Coordenadoria (dados/painel/pautas-manuais.json,
// que a rotina põe no arquivo do site): elas entram na reunião ainda sem pauta, como na Pauta da semana
// reunião desativada (14/12/2026): lista desat do arquivo; some das previstas, da leitura ao vivo e das pautas montadas
const ptrDesat = (x) => (((PTR.prev && PTR.prev.desat) || [])).some((y) => y.d === x.d && (y.h || "") === (x.h || "") && y.t === x.t);
function ptrComManuais(viva, arq) { const man = ((arq && arq.R) || []).filter((r) => r.manual || r.nova);   // 15/12/2026: nova sem pauta (ex.: Ética) também if (arq && arq.desat) { viva.desat = arq.desat; viva.R = (viva.R || []).filter((v) => !arq.desat.some((y) => y.d === v.d && (y.h || "") === (v.h || "") && y.t === v.t)); }
  viva.R = (viva.R || []).map((v) => (!v.pauta && man.find((m) => m.d === v.d && m.h === v.h && m.t === v.t)) || v);
  // adiada (15/12/2026): o novo horário vem do arquivo do site
  viva.R.forEach((v) => { const a = ((arq && arq.R) || []).find((x) => x.adiada && x.d === v.d && x.h === v.h && x.t === v.t); if (a) v.adiada = a.adiada; const c = ((arq && arq.R) || []).find((x) => x.continua && x.d === v.d && x.h === v.h && x.t === v.t); if (c) { v.continua = c.continua; v.continuaLocal = c.continuaLocal; } const l = ((arq && arq.R) || []).find((x) => x.localMan && x.d === v.d && x.h === v.h && x.t === v.t); if (l) v.local = l.local; });
  // reunião nova da Coordenadoria (não está na agenda da ALESC): entra junto com a leitura ao vivo
  viva.R = viva.R.concat(man.filter((m) => m.nova && (!viva.de || m.d >= viva.de) && !viva.R.some((v) => v.d === m.d && v.h === m.h && v.t === m.t))); return viva; }
async function ptrAtualizar() { if (PTR.lendo) return; PTR.lendo = true; ptrDesenhar();
  try { const { data, error } = await supabaseClient.functions.invoke("pautas-atualizar", { body: { parlamentar: PARL.n } });
    if (error || !data || data.erro) { let msg = (data && data.erro) || (error && error.message) || "sem resposta"; try { const c = error && error.context && (await error.context.json()); if (c && c.erro) msg = c.erro; } catch (_) {} throw new Error(msg); }
    const idx = new Map(ptrL().map((x) => [`${x.tipo}|${+x.num}|${x.ano}`, x.id]));
    (data.R || []).forEach((r) => (r.itens || []).forEach((x) => { const m = String(x.n).match(/^(\S+)\s+0*(\d+)\/(\d{4})/) || []; x.id = idx.get(`${m[1]}|${+m[2]}|${m[3]}`) || null; if (x.id) { delete x.autor; delete x.ementa; } }));
    ptrComManuais(data, PTR.prev); PTR.prev = data; try { localStorage.setItem("ptrPrev", JSON.stringify(data)); } catch (_) {}
    const n = (data.R || []).filter((r) => (r.itens || []).length).length; ptAviso(`Agenda atualizada: ${n} ${n === 1 ? "reunião" : "reuniões"} com pauta divulgada`); }
  catch (e) { alert("Não foi possível atualizar agora: " + (e.message || e) + "\nA rotina da meia-noite continua valendo."); }
  finally { PTR.lendo = false; ptrDesenhar(); } }
// ---- semanas e dias (02/12/2026): subtítulos por semana (abre e fecha; só a semana corrente aberta, a não ser que o usuário
// mude) e por dia, com botões de grupo: Zoom de todas as reuniões, mensagem com os links das pautas e Montar todas
const ptrHoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
const ptrSeg = (d) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toLocaleDateString("sv-SE"); };
const ptrDdm = (d) => d.split("-").reverse().slice(0, 2).join("/");
function ptrSemAberta(wk) { try { const M = JSON.parse(localStorage.getItem("ptrSem") || "{}"); if (wk in M) return M[wk]; } catch (_) {} return wk === ptrSeg(ptrHoje()); }
function ptrSemGuardar(wk, v) { try { const M = JSON.parse(localStorage.getItem("ptrSem") || "{}"); M[wk] = v; localStorage.setItem("ptrSem", JSON.stringify(M)); } catch (_) {} }
// L: [{ d, h, html, r (prevista) , p (montada) }] · caixa: classe do contêiner dos itens do dia
function ptrSemanas(L, caixa, op) { op = op || {}; const nm1 = op.nome || ["reunião", "reuniões"]; PTR.GRP = {}; const W = new Map();
  L.forEach((x) => { const wk = ptrSeg(x.d); if (!W.has(wk)) W.set(wk, new Map()); const D = W.get(wk); if (!D.has(x.d)) D.set(x.d, []); D.get(x.d).push(x); });
  const cur = ptrSeg(ptrHoje()), ord = [...W.keys()].sort((a, b) => { const ka = a === cur ? 0 : a > cur ? 1 : 2, kb = b === cur ? 0 : b > cur ? 1 : 2; return ka - kb || (ka === 2 ? (a < b ? 1 : -1) : (a < b ? -1 : 1)); });
  const bts = (k, refs) => { PTR.GRP[k] = refs; if (op.semBts) return ""; const nm = refs.filter((x) => x.r && x.r.pauta && (x.r.itens || []).length && !PTS.L.some((p) => p.fonte === x.r.pauta.u)).length;
    return `<span class="ptgb"><button data-grp="${k}" data-gac="zoom" title="Copiar os convites do Zoom de todas as reuniões">Zoom</button><span class="ptlkw"><button data-grp="${k}" data-gac="links" title="Copiar a mensagem com os links das pautas"${PTR.lkm === k ? ' class="on"' : ""}>🔗 Links ▾</button>${PTR.lkm === k ? `<span class="ptlkm"><button data-grp="${k}" data-gac="links-com">Só com pauta definida</button><button data-grp="${k}" data-gac="links-todas">Todas as reuniões<i>as sem pauta abrem quando ela sair</i></button></span>` : ""}</span>${nm ? `<button data-grp="${k}" data-gac="montar" title="Montar de uma vez as pautas que ainda não foram montadas">Montar ${nm === 1 ? "a pendente" : "as " + nm}</button>` : ""}</span>`; };
  return ord.map((wk) => { const D = W.get(wk), fim = new Date(wk + "T12:00:00"); fim.setDate(fim.getDate() + 6); const ab = ptrSemAberta(wk), tot = [...D.values()].reduce((n, a) => n + a.length, 0), refs = [...D.values()].flat();
    const dias = [...D.keys()].sort().map((d) => { const I = D.get(d).sort((a, b) => ((a.h || "99") < (b.h || "99") ? -1 : 1));
      return `<div class="ptrdia${d === ptrHoje() ? " hoje" : ""}"><b>${new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" })}</b><small>${d === ptrHoje() ? "hoje · " : ""}${I.length} ${I.length === 1 ? nm1[0] : nm1[1]}</small>${bts("dia|" + d, I)}</div><div class="${caixa}">${I.map((x) => x.html).join("")}</div>`; }).join("");
    return `<div class="ptsem${ab ? " ab" : ""}" data-sem="${wk}"><div class="ptsemh"><button class="ptsemt" data-semt="${wk}"><i>${ab ? "▾" : "▸"}</i><b>Semana de ${ptrDdm(wk)} a ${ptrDdm(fim.toLocaleDateString("sv-SE"))}</b><small>${wk === cur ? "esta semana · " : ""}${tot} ${tot === 1 ? nm1[0] : nm1[1]}</small></button>${bts("sem|" + wk, refs)}</div>${ab ? `<div class="ptsemc">${dias}</div>` : ""}</div>`; }).join(""); }
// Capa das Pautas (06/12/2026; ideia combinada em 04/12): só na aba Pautas (comissões). Em vez das semanas em sanfona, um
// seletor de semanas lado a lado com a "semana em foco" no centro, e a semana em colunas por dia (terça a quinta sempre;
// outros dias se houver reunião). Cada dia e a semana têm os botões Zoom, Links e Montar. Ordem do Dia e Listas seguem em
// sanfona (ptrSemanas). A semana escolhida fica só nesta visita (PTR.foco); ao abrir, vem a semana corrente.
function ptrCapa(L) { const W = new Map(); L.forEach((x) => { const wk = ptrSeg(x.d); if (!W.has(wk)) W.set(wk, []); W.get(wk).push(x); });
  const cur = ptrSeg(ptrHoje()), sem = [...W.keys()].sort(), soma = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return x.toLocaleDateString("sv-SE"); };
  // a partir de quinta-feira (e no fim de semana), a semana em foco passa a ser a próxima (07/12/2026, pedido do usuário)
  const dw = new Date(ptrHoje() + "T12:00:00").getDay(), base = dw >= 4 || dw === 0 ? soma(cur, 7) : cur;
  if (!PTR.foco || !W.has(PTR.foco)) PTR.foco = W.has(base) ? base : (sem.find((w) => w >= base) || sem.find((w) => w > cur) || sem[sem.length - 1]);
  const wk = PTR.foco, iw = sem.indexOf(wk); PTR.GRP = {};
  const pend = (refs) => refs.filter((x) => x.r && !x.r.canc && x.r.pauta && (x.r.itens || []).length && !PTS.L.some((p) => p.fonte === x.r.pauta.u)).length;
  const bts = (k, refs) => { PTR.GRP[k] = refs; if (!refs.length) return ""; const nm = pend(refs);
    return `<span class="ptgb"><button data-grp="${k}" data-gac="zoom" title="Copiar os convites do Zoom de todas as reuniões">Zoom</button><span class="ptlkw"><button data-grp="${k}" data-gac="links" title="Copiar a mensagem com os links das pautas"${PTR.lkm === k ? ' class="on"' : ""}>🔗 Links ▾</button>${PTR.lkm === k ? `<span class="ptlkm"><button data-grp="${k}" data-gac="links-com">Só com pauta definida</button><button data-grp="${k}" data-gac="links-todas">Todas as reuniões<i>as sem pauta abrem quando ela sair</i></button></span>` : ""}</span>${nm ? `<button data-grp="${k}" data-gac="montar" title="Montar de uma vez as pautas que ainda não foram montadas">Montar ${nm === 1 ? "a pendente" : "as " + nm}</button>` : ""}</span>`; };
  // desfoque progressivo (06/12/2026): a semana em foco no centro; as vizinhas aparecem dos lados, mais apagadas e
  // desfocadas quanto mais longe estão; tocar numa delas traz para o foco
  const dist = (w) => Math.min(3, Math.abs(sem.indexOf(w) - iw));
  const chips = sem.map((w) => { const n = W.get(w).length; return `<button class="pcw${w === wk ? " on" : ""}${w === cur ? " cur" : ""} d${dist(w)}" data-pcfoco="${w}"><b>${ptrDdm(w)} a ${ptrDdm(soma(w, 6))}</b><small>${w === cur ? "esta semana · " : ""}${n} ${n === 1 ? "reunião" : "reuniões"}</small></button>`; }).join("");
  const painel = (w) => { const I = W.get(w) || [], foco = w === wk, D = new Map(); [1, 2, 3].forEach((k) => D.set(soma(w, k), [])); I.forEach((x) => { if (!D.has(x.d)) D.set(x.d, []); D.get(x.d).push(x); });
    const dias = [...D.keys()].sort(), nMont = I.filter((x) => x.p).length, nPrev = I.length - nMont;
    const cols = dias.map((d) => { const J = D.get(d).sort((a, b) => ((a.h || "99") < (b.h || "99") ? -1 : 1)), dt = new Date(d + "T12:00:00");
      return `<div class="pccol${d === ptrHoje() ? " hoje" : ""}${J.length ? "" : " vazio"}"><div class="pcdh"><span><b>${dt.toLocaleDateString("pt-BR", { weekday: "long" }).replace("-feira", "")}</b><small>${ptrDdm(d)}${d === ptrHoje() ? " · hoje" : ""}${J.length ? ` · ${J.length} ${J.length === 1 ? "reunião" : "reuniões"}` : ""}</small></span>${foco ? bts("dia|" + d, J) : ""}</div>
        <div class="pcl">${J.length ? J.map((x) => x.html).join("") : `<p class="pcz">Sem reunião de comissão</p>`}</div></div>`; }).join("");
    return `<div class="pcp${foco ? " on" : ""} d${dist(w)}"${foco ? "" : ` data-pcfoco="${w}" title="Ver esta semana"`}><div class="pchd"><div><b>Semana de ${ptrDdm(w)} a ${ptrDdm(soma(w, 6))}</b><small>${w === cur ? "esta semana · " : w > cur ? "próxima · " : ""}${I.length} ${I.length === 1 ? "reunião" : "reuniões"}${nMont ? ` · ${nMont} ${nMont === 1 ? "pauta montada" : "pautas montadas"}` : ""}${nPrev ? ` · ${nPrev} ${nPrev === 1 ? "prevista" : "previstas"}` : ""}</small></div>${foco ? bts("sem|" + w, I) : ""}</div>
      <div class="pcgrid" style="--n:${dias.length}">${cols}</div></div>`; };
  const viz = [wk];   // 07/12/2026: só a semana em foco, sem as vizinhas desfocadas ao fundo (pedido do usuário); troca pelas setas e pelas etiquetas
  // link aberto da pauta da semana (07/12/2026): a mesma capa para quem recebe o link, com a escolha de reuniões e matérias;
  // vai com o deputado do gabinete, para as matérias dele já virem marcadas
  const depSl = String((typeof PARL !== "undefined" && PARL && (PARL.u || PARL.nome)) || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").trim().replace(/\s+/g, "-");
  const lkAb = new URL("pautas-semana.html", location.href).href;   // parlamentar só quando quem abre escolhe (07/12/2026)
  const lida = PTR.prev ? new Date(PTR.prev.gerado).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";
  const rodape = `<div class="pcab"><span class="pcag">Agenda da ALESC lida em <b>${lida}</b>${PTR.prev && PTR.prev.aoVivo ? " · agora" : ""}<button data-ptratu${PTR.lendo ? " disabled" : ""} title="Ler de novo a agenda da ALESC">${PTR.lendo ? "lendo…" : "↻ atualizar"}</button></span>
    <span class="pclk"><a href="${ptEsc(lkAb)}" target="_blank" rel="noopener" title="A pauta da semana para quem recebe o link, sem login">Pauta da semana · link aberto ↗</a><button data-ptcopab="${ptEsc(lkAb)}" title="Copia o link aberto da pauta da semana, com as matérias do deputado em destaque">🔗</button></span></div>`;
  return `<div class="pcapa"><div class="pcsel"><button class="pcar" data-pcfoco="${sem[iw - 1] || wk}"${iw > 0 ? "" : " disabled"} title="Semana anterior">‹</button><div class="pcws" id="pcws">${chips}</div><button class="pcar" data-pcfoco="${sem[iw + 1] || wk}"${iw < sem.length - 1 ? "" : " disabled"} title="Próxima semana">›</button></div>${rodape}
    <div class="pctr">${viz.map(painel).join("")}</div></div>`; }
// dados formais de cada reunião de um grupo (prevista ou montada) e o link da pauta, se já montada
function ptrRefInfo(x) { if (x.p) return { R: zoomReuniao(ptrReu(x.p), x.p.titulo, x.p.data_reuniao), link: ptUrl(x.p.token) };
  const r = x.r, ja = r.pauta && PTS.L.find((p) => p.fonte === r.pauta.u); return { R: { t: r.t, local: r.local || "", d: r.d, h: r.h || "" }, link: ja ? ptUrl(ja.token) : null, pdf: r.pauta ? r.pauta.u : null, fixo: ptrLinkReuniao(r) }; }
// link fixo da reunião (07/12/2026): já existe antes da pauta; quem abre vê "Aguardando a publicação da pauta" até ela ser montada
const ptrReuChave = (r) => [r.d, String(r.h || "").replace(":", ""), String((r.com && r.com.length ? r.com.join(" ") : r.t) || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60)].join("-");
const ptrLinkReuniao = (r) => new URL("pauta.html?r=" + encodeURIComponent(ptrReuChave(r)), location.href).href;
async function ptrGrupo(k, ac, btn) { const refs = ((PTR.GRP || {})[k] || []).filter((x) => (x.p || x.r) && !x.cons), rot = k.startsWith("dia|") ? new Date(k.slice(4) + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" }) : "semana de " + ptrDdm(k.slice(4));
  const I = refs.map(ptrRefInfo).sort((a, b) => ((a.R.d + a.R.h) < (b.R.d + b.R.h) ? -1 : 1)), copia = async (t, msg) => { try { await navigator.clipboard.writeText(t); ptAviso(msg); } catch (_) { prompt("Copie:", t); } };
  if (ac === "zoom") { const T = I.map((i) => { const sl = zoomSala(i.R.local); return sl ? zoomTexto(i.R, sl) : null; }).filter(Boolean);
    if (!T.length) { alert("Nenhuma dessas reuniões tem sala conhecida."); return; } return copia(T.join("\n\n— — —\n\n"), `Convites do Zoom copiados (${T.length})`); }
  if (ac === "links") { PTR.lkm = PTR.lkm === k ? null : k; ptrDesenhar(); return; }
  // 07/12/2026: duas opções — só as reuniões com pauta definida, ou todas (as sem pauta vão com o link fixo da reunião,
  // que mostra "Aguardando a publicação da pauta" até a pauta ser montada)
  if (ac === "links-com" || ac === "links-todas") { PTR.lkm = null; ptrDesenhar(); const todas = ac === "links-todas", J = todas ? I : I.filter((i) => i.link);
    if (!J.length) { alert("Nenhuma dessas reuniões tem pauta definida ainda. Use \"Todas as reuniões\" para mandar os links que abrem quando a pauta sair."); return; }
    const T = [`Pautas das comissões · ${rot}`, ""].concat(J.map((i) => [i.R.t, `🗓️ ${zoomData(i.R.d)} · 🕔 ${zoomHora(i.R.h)}${i.R.local ? " · 📍 " + i.R.local : ""}`, i.link ? i.link : (i.fixo ? i.fixo + "\n(pauta ainda não publicada; o link abre quando ela sair)" : "Pauta ainda não divulgada"), ""].join("\n")));
    return copia(T.join("\n").trim(), `Mensagem com ${J.length} ${J.length === 1 ? "reunião" : "reuniões"} copiada`); }
  if (ac === "montar") { const pend = refs.filter((x) => x.r && !x.r.canc && x.r.pauta && (x.r.itens || []).length && !PTS.L.some((p) => p.fonte === x.r.pauta.u)).map((x) => x.r);
    if (!pend.length || !confirm(`Montar ${pend.length} ${pend.length === 1 ? "pauta" : "pautas"} (${rot})?\n\nCada uma vira um documento no formato do sistema, com link, organizado por relator.`)) return;
    btn.disabled = true; let ok = 0;
    for (const r of pend) { try { const est = (r.com && r.com[0]) || ""; PTR.M = Object.assign({ tipo: "pauta", estrutura: "", data: "", hora: "", titulo: "", tituloEd: false, sub: "", fonte: null, origem: "manual" }, ptrDeLeitura(r, { estrutura: ptrEstDe(r, est), data: r.d, hora: r.h || "", sub: [r.reuniao, r.local].filter(Boolean).join(" · "), fonte: r.pauta.u, origem: "importada", reuniao: { t: r.t, local: r.local || "", d: r.d, h: r.h || "" } }));
      ptrAutoTitulo(); await ptrCriar(); ok++; } catch (e) { console.error(e); } }
    PTR.M = null; ptrDesenhar(); ptAviso(`${ok} ${ok === 1 ? "pauta montada" : "pautas montadas"}`); } }
function ptrDesenhar() { const R = document.getElementById("ptrC"); if (!R) return;
  if (PTR.aba === "prev") PTR.aba = "pau";
  const P = PTS.L.filter((p) => p.tipo === "pauta" && !ptrEhOD(p) && !(p.reuniao && ptrDesat(p.reuniao))), POD = PTS.L.filter((p) => p.tipo === "pauta" && ptrEhOD(p)), Li = PTS.L.filter((p) => p.tipo === "lista"), V = ((PTR.prev && PTR.prev.R) || []).filter((r) => (r.d >= new Date().toISOString().slice(0, 10) || r.pauta) && !ptrDesat(r));
  const ab = (k, t, n) => `<button class="ptra${PTR.aba === k ? " on" : ""}" data-ptraba="${k}">${t}<small>${n}</small></button>`;
  // cartão (02/12/2026, 3ª versão): situação em selo colorido · nome forte e data embaixo · andamento (Ordem do Dia) · Abrir + menu Links
  const card = (p) => { const od = ptrEhOD(p), cons = ptrEhCons(p), conf = od && /conferida/.test(p.subtitulo || ""), pa = p.tipo === "pauta", d = diaDe(p), hj = ptrHoje();
    // cancelada (14/12/2026): a agenda da ALESC marca a reunião com o selo "Cancelado" — etiqueta bordô
    const canc = pa && p.fonte && ((PTR.prev && PTR.prev.R) || []).some((y) => y.canc && y.pauta && y.pauta.u === p.fonte);
    // adiada (15/12/2026): novo horário guardado nas previstas; risca o antigo no cartão
    const adi = pa && ((PTR.prev && PTR.prev.R) || []).find((y) => y.adiada && ((p.fonte && y.pauta && y.pauta.u === p.fonte) || (p.reuniao && y.d === p.reuniao.d && y.h === p.reuniao.h && y.t === p.reuniao.t)));
    const cont = pa && ((PTR.prev && PTR.prev.R) || []).find((y) => y.continua && ((p.fonte && y.pauta && y.pauta.u === p.fonte) || (p.reuniao && y.d === p.reuniao.d && y.h === p.reuniao.h && y.t === p.reuniao.t)));   // continuação (15/12/2026)
    const [k, rot] = canc ? ["canc", "Cancelada"] : adi ? ["adi", "Adiada"] : p.tipo === "lista" ? ["lis", "Lista"] : conf ? ["ok", "Conferida"] : d === hj ? ["hoje", od ? "Hoje · em andamento" : "Hoje"] : d < hj ? (od ? ["pend", "Aguarda conferência"] : ["feita", "Realizada"]) : ["prev", "Prevista"];
    const pt = String(p.titulo || "").split(" · "), nome = cons ? "Consolidada do dia" : pt[0], quando2 = cons ? (p.subtitulo || "").replace(/^.*?·\s*(\d+ sessões).*$/, "$1") : pt.slice(1).join(" · ") || new Date(p.criado_em).toLocaleDateString("pt-BR");
    const q = p.quadros || [], tot = +((q[0] || [])[0]) || p.ids.length, fe = od ? +((q[2] || [])[0]) || 0 : null;
    const menu = PTR.menu === p.id ? `<div class="ptmn">${pa ? `<small>Links do documento</small><button data-ptlk="o" data-tk="${ptEsc(p.token)}">Original<i>limpo, sem anotações</i></button>${od ? `<button data-ptlk="r" data-tk="${ptEsc(p.token)}"${conf ? "" : ' class="off"'}>Resultado<i>${conf ? "com o resultado conferido" : "disponível depois da conferência"}</i></button>` : `<button data-ptlk="a" data-tk="${ptEsc(p.token)}">Com anotações<i>cópia com as marcações de agora</i></button>`}
        ${typeof ZOOM_IC !== "undefined" ? `<small>Reunião</small><button data-ptrzoom="${ptEsc(p.id)}">Zoom<i>copiar o convite da sala</i></button><a href="${YT_ALESC}" target="_blank" rel="noopener">YouTube<i>canal da ALESC</i></a>` : ""}` : `<button data-ptcop="${ptEsc(p.token)}">Copiar link</button>`}<hr><button class="ptdel" data-ptapg="${ptEsc(p.id)}">Apagar</button></div>` : "";
    return `<div class="ptc ptc3 k-${k}${cons ? " cons" : ""}"><div class="pth"><span class="pst">${rot}</span>${cons ? `<span class="ptk">Plenário</span>` : od ? `<span class="ptk">Plenário</span>` : ""}</div>
      <b class="ptt">${ptEsc(nome)}</b><small class="ptd">${adi ? ptEsc(quando2).replace(ptrHora(adi.h), `<s>${ptrHora(adi.h)}</s> ${ptrHora(adi.adiada)}`) : ptEsc(quando2)}</small>${cont ? `<small class="ptd">${ptrHora(cont.continua)}${cont.continuaLocal ? " · " + ptEsc(cont.continuaLocal) : ""} <span class="pcx cont">Continuação</span></small>` : ""}
      ${od && tot ? `<div class="ptpg"><span><i style="width:${Math.round(100 * fe / tot)}%"></i></span><small>${fe} de ${tot} com resultado</small></div>` : `<small class="ptq">${tot} ${tot === 1 ? "matéria" : "matérias"}${p.acessos ? ` · aberta ${p.acessos}×` : ""}</small>`}
      <div class="ptf"><button class="ok" data-ptabre="${ptEsc(p.token)}">Pauta</button><span class="ptmw"><button class="ptmb${PTR.menu === p.id ? " on" : ""}" data-ptmenu="${ptEsc(p.id)}">Links <i>▾</i></button>${menu}</span></div></div>`; };
  let corpo = "";
  if (PTR.aba === "prev") { const ok = V.filter((r) => r.pauta && (r.itens || []).length);
    corpo = `<p class="ptrdica">Reuniões de comissão das próximas 2 semanas na agenda da ALESC. As que já têm pauta divulgada vêm lidas por relator; <b>Montar</b> transforma no formato do sistema.</p>${ptrAtuHtml()}
    ${V.length ? ptrSemanas((PTR.V = V).map((r, vi) => ({ d: r.d, h: r.h, r, html: (() => { const ja = r.pauta && PTS.L.find((p) => p.fonte === r.pauta.u), n = (r.itens || []).length, g = (r.grupos || []).length;
      return `<div class="prv${r.pauta && n ? "" : " sem"}${r.canc ? " canc" : ""}"><span class="prvd"><b>${ptrDia(r.d)}</b>${r.adiada ? `<s>${ptrHora(r.h)}</s> ${ptrHora(r.adiada)}` : ptrHora(r.h)}${r.continua ? `<br>${ptrHora(r.continua)}` : ""}</span><span class="prvt"><b>${ptEsc((r.com && r.com.length ? r.com.join(" e ") : r.t))}${r.canc ? ` <span class="pcx">Cancelada</span>` : r.adiada ? ` <span class="pcx adi">Adiada</span>` : ""}${r.continua ? ` <span class="pcx cont">Continuação às ${ptrHora(r.continua)}${r.continuaLocal ? " · " + ptEsc(r.continuaLocal.replace(/^.*sala n[ºo°]?\s*(\d+).*$/i, "sala $1")) : ""}</span>` : ""}</b><small>${ptEsc(r.reuniao || r.t)}${r.local ? " · " + ptEsc(r.local) : ""}</small></span>
        <span class="prvn">${r.pauta ? (n ? `${n} ${n === 1 ? "matéria" : "matérias"}${g ? ` · ${g} ${g === 1 ? "relator" : "relatores"}` : ""}` : r.erro ? "não foi possível ler" : "sem matérias") : "pauta ainda não divulgada"}</span>
        <span class="ptb">${r.pauta ? `<a href="${ptEsc(r.pauta.u)}" target="_blank" rel="noopener">PDF</a>` : ""}${typeof ZOOM_IC !== "undefined" ? `<button class="tv" data-ptrzi="${vi}" title="Copiar o convite do Zoom da sala da reunião">${ZOOM_IC}</button><a class="tv yt" href="${YT_ALESC}" target="_blank" rel="noopener" title="Assistir no canal da ALESC no YouTube">${YT_IC}</a>` : ""}${ja ? `<button data-ptabre="${ptEsc(ja.token)}">Abrir</button><button data-ptcop="${ptEsc(ja.token)}">Copiar link</button>` : r.pauta && n ? `<button class="ok" data-ptrmonta="${ptEsc(r.pauta.u)}">Montar</button>` : ""}</span></div>`; })() })), "prvl") : `<p class="rh-nt">Nenhuma reunião de comissão marcada nas próximas 2 semanas.</p>`}
    ${ok.length ? "" : ""}`; }
  // grupos por data (pautas: dia da reunião; listas: dia em que foram criadas), do mais recente para o mais antigo; no dia, pelo horário
  const quando = (p) => new Date(p.tipo === "pauta" && p.data_reuniao ? p.data_reuniao : p.criado_em), diaDe = (p) => quando(p).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const porData = (L) => { const G = new Map(); L.slice().sort((a, b) => quando(a) - quando(b)).forEach((p) => { const k = diaDe(p); if (!G.has(k)) G.set(k, []); G.get(k).push(p); });
    return [...G.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([d, L]) => `<div class="ptrdia"><b>${new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })}</b><small>${L.length} ${L.length === 1 ? (L[0].tipo === "lista" ? "lista" : "reunião") : (L[0].tipo === "lista" ? "listas" : "reuniões")}</small></div><div class="ptsl">${L.map(card).join("")}</div>`).join(""); };
  // calendário: em cada dia, as pautas montadas e as reuniões previstas na agenda da ALESC que ainda não foram montadas
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  PTR.PV = ((PTR.prev && PTR.prev.R) || []).filter((r) => r.d >= hoje && !(r.pauta && PTS.L.some((p) => p.fonte === r.pauta.u)));
  const cardPrev = (r, i) => { const n = (r.itens || []).length;
    return `<div class="ptc ptc3 ${r.canc ? "k-canc" : "k-prev"} prvc"><div class="pth"><span class="pst">${r.canc ? "Cancelada" : r.adiada ? "Adiada" : r.pauta && n ? "Prevista · a montar" : r.pauta ? "Prevista · sem matérias lidas" : "Prevista · pauta não divulgada"}</span></div>
      <b class="ptt">${ptEsc((r.com && r.com.length ? r.com.join(" e ") : r.t))}</b><small class="ptd">${r.d.split("-").reverse().join("/")}${r.h ? ", " + (r.adiada ? `<s>${ptrHora(r.h)}</s> ${ptrHora(r.adiada)}` : ptrHora(r.h)) : ""}${r.local ? " · " + ptEsc(r.local) : ""}</small>
      <small class="ptq">${n ? `${n} ${n === 1 ? "matéria" : "matérias"}` : ptEsc(r.reuniao || "")}</small>
      <div class="ptf">${r.pauta && n && !r.canc ? `<button data-ptrmonta="${ptEsc(r.pauta.u)}">Montar</button>` : ""}${r.pauta ? `<a class="ptfa" href="${ptEsc(r.pauta.u)}" target="_blank" rel="noopener">PDF</a>` : ""}${typeof ZOOM_IC !== "undefined" ? `<button data-ptrzp="${i}" title="Copiar o convite do Zoom da sala da reunião">Zoom</button>` : ""}</div></div>`; };
  const calendario = () => { const L = P.map((p) => ({ d: diaDe(p), h: quando(p).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }), p, html: card(p) }))
      .concat(PTR.PV.map((r, i) => ({ d: r.d, h: r.h || "99:99", r, html: cardPrev(r, i) })));
    if (!L.length) return `<p class="rh-nt">Nenhuma pauta ainda.</p>`; return ptrCapa(L);
    const G = new Map();
    return [...G.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([d, L]) => { L.sort((a, b) => (a[0] < b[0] ? -1 : 1)); const nm = L.filter((x) => !x[1].includes("prvc")).length, np = L.length - nm;
      return `<div class="ptrdia"><b>${new Date(d + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })}</b><small>${[nm ? `${nm} ${nm === 1 ? "montada" : "montadas"}` : "", np ? `${np} ${np === 1 ? "prevista" : "previstas"}` : ""].filter(Boolean).join(" · ")}</small></div><div class="ptsl">${L.map((x) => x[1]).join("")}</div>`; }).join(""); };
  if (PTR.aba === "pau") corpo = calendario();
  if (PTR.aba === "lis") corpo = `${Li.length ? porData(Li) : `<p class="rh-nt">Nenhuma lista ainda. Uma lista reúne proposições escolhidas por você, no mesmo padrão da pauta, sem relatores nem comissão.</p>`}`;
  if (PTR.aba === "od") { const fal = ((PTR.odj && PTR.odj.S) || []).filter((S) => !POD.some((p) => p.fonte === S.fonte));
    const SES = POD.filter((p) => !ptrEhCons(p)), dias = new Map(); SES.forEach((p) => { const d = diaDe(p); dias.set(d, (dias.get(d) || 0) + 1); });
    const L = SES.map((p) => ({ d: diaDe(p), h: quando(p).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }), p, html: card(p) }))
      .concat([...dias.entries()].filter(([, n]) => n > 1).map(([d, n]) => { const c = POD.find((p) => ptrEhCons(p) && p.fonte === "consolidada:" + d);
        return { d, h: "99:98", cons: 1, p: c, html: c ? card(c) : `<div class="ptc ptc3 k-prev cons"><div class="pth"><span class="pst">Consolidando…</span></div><b class="ptt">Consolidada do dia</b><small class="ptd">${n} sessões</small></div>` }; }))
      .concat(fal.map((S) => ({ d: S.d, h: S.h || "", html: `<div class="ptc ptc3 k-prev"><div class="pth"><span class="pst">Montando…</span><span class="ptk">Plenário</span></div><b class="ptt">${ptEsc(S.nome)}</b><small class="ptd">${S.d.split("-").reverse().join("/")}, ${ptrHora(S.h)}</small><small class="ptq">${S.itens.length} matérias</small></div>` })));
    corpo = `<p class="ptrdica">Sessões do Plenário. Depois de cada sessão, a versão é conferida com o resultado do e-Legis; nos dias com mais de uma sessão, a consolidada junta todas.</p>
      ${L.length ? ptrSemanas(L, "ptsl", { semBts: true, nome: ["documento", "documentos"] }) : `<p class="rh-nt">Nenhuma Ordem do Dia montada ainda.</p>`}
      <div class="odpr"><h3 data-odpr><i>${PTR.odPr ? "▾" : "▸"}</i><span>Prontas para o Plenário</span><small>${ptrOdBase().length} proposições aguardando discussão e votação ou a entrada na Ordem do Dia</small></h3><div>${PTR.odPr ? ptrOdHtml() : ""}</div></div>`;
    ptrOdSync(); }
  setTimeout(() => { const ws = document.getElementById("pcws"), on = ws && ws.querySelector(".pcw.on"); if (on) ws.scrollLeft = on.offsetLeft - (ws.clientWidth - on.offsetWidth) / 2; }, 0);
  // topo reorganizado (07/12/2026): abas à esquerda e as ações da aba à direita, numa linha só
  const acoes = PTR.aba === "pau" ? `<button class="ok" data-ptrnova="pauta">+ Nova pauta</button><label class="ptrpdf">Ler PDF da ALESC<input type="file" accept="application/pdf" data-ptrpdf hidden></label>` : PTR.aba === "lis" ? `<button class="ok" data-ptrnova="lista">+ Nova lista</button>` : "";
  R.innerHTML = `<div class="cmp ptr"><div class="ptrtop"><div class="ptrab">${ab("pau", "Pautas (comissões)", P.length + (PTR.PV || []).length)}${ab("od", "Ordem do Dia", POD.length)}${ab("lis", "Listas", Li.length)}</div>${acoes ? `<div class="ptrbt">${acoes}</div>` : ""}</div>${corpo}</div>${PTR.M ? ptrMontadorHtml() : ""}`; }
// --- Ordem do Dia do Plenário (02/12/2026): sessões lidas do e-Legis (dados/painel/ordem-do-dia.json, ferramentas/pautas/ordem-do-dia.mjs)
// viram documentos no padrão das pautas (estrutura "Plenário"). Ao abrir a aba, quem é da equipe monta as que faltam e aplica a
// conferência (resultado de cada proposição) nas sessões já conferidas — sem apagar nada que a equipe tenha marcado.
const ptrEhOD = (p) => p.estrutura === "Plenário" || /\/sessoes-plenarias\//.test(p.fonte || "");
const ptrEhCons = (p) => /^consolidada:/.test(p.fonte || "");
// consolidada (02/12/2026): as sessões do dia num documento só. Cada proposição aparece uma vez, no bloco da última sessão em que
// foi votada; o resultado é o da última votação e a observação junta o que houve em cada sessão.
async function ptrConsolidar(d, row) { const SES = PTS.L.filter((p) => ptrEhOD(p) && !ptrEhCons(p) && new Date(p.data_reuniao).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }) === d).sort((a, b) => new Date(a.data_reuniao) - new Date(b.data_reuniao));
  if (SES.length < 2) return null; const { data: Q, error } = await supabaseClient.from("gab_pautas").select("id,cartoes,encaminhamentos").in("id", SES.map((p) => p.id)); if (error || !Q) throw error || new Error("sem dados");
  const M = new Map(), E = {}, curto = (p) => p.titulo.split(" · ")[0];
  SES.forEach((p) => { const q = Q.find((x) => x.id === p.id); if (!q) return; const en = q.encaminhamentos || {}, g = curto(p) + " · " + ptrHora(new Date(p.data_reuniao).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }));
    (q.cartoes || []).forEach((c) => { const k = c.id || c.n, a = en[k] || {}; M.delete(k); M.set(k, { ...c, grupo: g });
      const e = E[k] || {}; if (a.s) e.s = a.s; if (a.fav) e.fav = true; ["ema", "vq", "dl", "ap"].forEach((f) => { if (a[f] !== undefined) e[f] = a[f]; });
      if (a.obs) e.obs = (e.obs ? e.obs + "\n" : "") + curto(p) + ": " + a.obs.replace(/\n/g, " · "); E[k] = e; }); });
  const C = [...M.values()], conf = SES.every((p) => /conferida/.test(p.subtitulo || "")), quadros = [[String(C.length), C.length === 1 ? "matéria" : "matérias", 0], [String(SES.length), "sessões", 0], [String(Object.values(E).filter((e) => e.s).length), conf ? "com resultado conferido" : "com resultado", 0]];
  const sub = `Ordem do Dia consolidada · ${SES.length} sessões (${SES.map(curto).join(", ")})${conf ? " · versão conferida com o resultado das sessões (e-Legis)" : ""}`;
  if (row) { const { data: cur } = await supabaseClient.from("gab_pautas").select("encaminhamentos").eq("id", row.id).single(); const V = (cur && cur.encaminhamentos) || {};
    Object.entries(V).forEach(([k, a]) => { const e = E[k] || {}; E[k] = { ...e, ...a, obs: [e.obs, a.obs].filter(Boolean).filter((x, i, L) => L.indexOf(x) === i).join("\n") || undefined }; if (!E[k].obs) delete E[k].obs; });
    const { error: e2 } = await supabaseClient.from("gab_pautas").update({ cartoes: C, ids: C.map((c) => c.id).filter(Boolean), encaminhamentos: E, subtitulo: sub, quadros }).eq("id", row.id); if (e2) throw e2; row.subtitulo = sub; row.ids = C.map((c) => c.id).filter(Boolean); return row; }
  const r = { parlamentar: PARL.n, gabinete: PARL.u || PARL.n, tipo: "pauta", origem: "importada", titulo: `Ordem do Dia consolidada · ${d.split("-").reverse().join("/")}`, subtitulo: sub, data_reuniao: new Date(`${d}T23:00:00-03:00`).toISOString(),
    ids: C.map((c) => c.id).filter(Boolean), cartoes: C, encaminhamentos: E, fonte: "consolidada:" + d, estrutura: "Plenário", reuniao: { d, h: (SES[0].reuniao || {}).h || "14:00", t: "Sessões Plenárias da Assembleia Legislativa", local: "Plenário Deputado Osni Régis" }, quadros };
  const { data, error: e3 } = await supabaseClient.from("gab_pautas").insert(r).select("id,token,tipo,origem,titulo,subtitulo,data_reuniao,ids,criado_em,acessos,fonte,estrutura,reuniao,quadros").single(); if (e3) throw e3; PTS.L.unshift(data); return data; }
async function ptrOdSync() { if (PTR.odSyncando || !PTR.odj || !CMP_D) return; PTR.odSyncando = true; let mudou = 0;
  try { const D = new Map(ptrL().map((x) => [x.id, x])), RES = ptrRES();
    for (const S of PTR.odj.S || []) { const row = PTS.L.find((p) => p.fonte === S.fonte), conf = !!S.conferida;
      const quadros = (C, E) => [[String(C.length), C.length === 1 ? "matéria" : "matérias", 0], [String(new Set(C.map((c) => c.autor)).size), "autores", 0], [String(Object.values(E).filter((e) => e.s).length), conf ? "com resultado conferido" : "com resultado", 0]];
      const sub = conf ? "Ordem do Dia · versão conferida com o resultado da sessão (e-Legis)" : "Ordem do Dia · para acompanhar a sessão";
      if (!row) { const C = S.itens.map((it) => { const x = D.get(it.id), c = x ? ptCartao(x, RES[x.id]) : { n: it.n, id: it.id, ementa: it.ementa, autor: it.autor, org: "", tema: "", D: [["Situação", "Proposição fora do painel de Comissões (já tramitou ou não passa por comissão)."]], nota: "", com: "", fluxo: [] };
          if (!c.ementa) c.ementa = it.ementa; if (!c.autor) c.autor = it.autor; return c; }), E = conf ? S.enc : {};
        const r = { parlamentar: PARL.n, gabinete: PARL.u || PARL.n, tipo: "pauta", origem: "importada", titulo: `${S.nome} · ${S.d.split("-").reverse().join("/")}, ${ptrHora(S.h)}`, subtitulo: sub,
          data_reuniao: new Date(`${S.d}T${S.h || "14:00"}:00-03:00`).toISOString(), ids: C.map((c) => c.id).filter(Boolean), cartoes: C, encaminhamentos: E, fonte: S.fonte, estrutura: "Plenário",
          reuniao: { d: S.d, h: S.h, t: S.nome + " da Assembleia Legislativa", local: "Plenário Deputado Osni Régis" }, quadros: quadros(C, E) };
        const { data, error } = await supabaseClient.from("gab_pautas").insert(r).select("id,token,tipo,origem,titulo,subtitulo,data_reuniao,ids,criado_em,acessos,fonte,estrutura,reuniao,quadros").single();
        if (!error && data) { PTS.L.unshift(data); mudou++; } continue; }
      if (conf && !/conferida/.test(row.subtitulo || "")) { const { data: cur } = await supabaseClient.from("gab_pautas").select("encaminhamentos,cartoes").eq("id", row.id).single(); if (!cur) continue;
        const E = { ...(cur.encaminhamentos || {}) }; Object.entries(S.enc || {}).forEach(([k, v]) => { const a = E[k] || {}; E[k] = { ...v, ...a, obs: [a.obs, v.obs].filter(Boolean).filter((x, i, L) => L.indexOf(x) === i).join("\n") || undefined }; if (!E[k].obs) delete E[k].obs; });
        const { error } = await supabaseClient.from("gab_pautas").update({ encaminhamentos: E, subtitulo: sub, quadros: quadros(cur.cartoes || [], E) }).eq("id", row.id); if (!error) { row.subtitulo = sub; mudou++; } } }
    const dS = new Map(); PTS.L.filter((p) => ptrEhOD(p) && !ptrEhCons(p)).forEach((p) => { const d = new Date(p.data_reuniao).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }); dS.set(d, (dS.get(d) || 0) + 1); });
    for (const [d, n] of dS) if (n > 1 && !PTS.L.some((p) => p.fonte === "consolidada:" + d)) { try { await ptrConsolidar(d); mudou++; } catch (e) { console.error(e); } }
    for (const c of PTS.L.filter((p) => ptrEhCons(p) && !/conferida/.test(p.subtitulo || ""))) { const d = c.fonte.slice(12);
      const SES = PTS.L.filter((p) => ptrEhOD(p) && !ptrEhCons(p) && new Date(p.data_reuniao).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }) === d);
      if (SES.length > 1 && SES.every((p) => /conferida/.test(p.subtitulo || ""))) { try { await ptrConsolidar(d, c); mudou++; } catch (e) { console.error(e); } } }
  } catch (e) { console.error(e); } PTR.odSyncando = false; if (mudou && PTR.aba === "od") ptrDesenhar(); }
// --- Ordem do Dia (01/12/2026): tudo o que já está pronto para o Plenário, organizável por data, tipo, autor e situação ---
const PTR_OD_SIT = [[/Turno [ÚU]nico da Admissibilidade/i, "Admissibilidade (PEC)"], [/1º Turno|1o Turno|Primeiro Turno/i, "Votação em 1º turno"], [/2º Turno/i, "Votação em 2º turno"], [/Turno [ÚU]nico/i, "Votação em turno único"],
  [/Ordem do Dia \(Parecer CONTR/i, "Aguarda entrar na Ordem do Dia · parecer contrário"], [/autoriza[çc][ãa]o para entrar na Ordem do Dia/i, "Aguarda entrar na Ordem do Dia"], [/votação do Parecer .* em Plen[áa]rio/i, "Votação de parecer pedida (RQS)"]];
const ptrOdSit = (x) => { const m = PTR_OD_SIT.find(([re]) => re.test(x.sit || "")); return m ? m[1] : null; };
const ptrOdBase = () => (CMP_D ? ptrL().filter((x) => ptrOdSit(x)) : []);
function ptrOdFiltra() { const o = PTR.od, q = ptrSem(o.q).trim();
  return ptrOdBase().filter((x) => (!o.sit || ptrOdSit(x) === o.sit) && (!o.tipo || x.tipo === o.tipo) && (!o.aut || x.autor === o.aut) && (!q || ptrSem([ptrN(x), x.num, x.ementa, x.resumo, x.autor].join(" ")).includes(q))); }
const ptrOdDesde = (x) => x.chegou || x.entrou || x.prot || "";
function ptrOdGrupos(L) { const o = PTR.od, k = { data: (x) => ptrOdDesde(x), tipo: (x) => x.tipo, autor: (x) => x.autor || "—", sit: (x) => ptrOdSit(x) }[o.g] || ((x) => "");
  const rot = (v) => (o.g === "data" ? (v ? "Pronta desde " + new Date(v + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }) : "Sem data") : v);
  const G = new Map(); L.forEach((x) => { const v = k(x); if (!G.has(v)) G.set(v, []); G.get(v).push(x); });
  const ord = [...G.keys()].sort((a, b) => (o.g === "data" ? (a < b ? 1 : -1) : String(a).localeCompare(String(b), "pt")));
  return ord.map((v) => [rot(v), G.get(v).sort((a, b) => (b.ano - a.ano) || (a.tipo < b.tipo ? -1 : a.tipo > b.tipo ? 1 : +a.num - +b.num))]); }
function ptrOdLista() { const L = ptrOdFiltra(), o = PTR.od, R = ptrRES();
  if (!L.length) return `<p class="rh-nt">Nenhuma proposição com esses filtros.</p>`;
  return ptrOdGrupos(L).map(([t, G]) => `<div class="ptrdia"><b>${ptEsc(t)}</b><small>${G.length} ${G.length === 1 ? "proposição" : "proposições"}</small><button class="odg" data-odg="${ptEsc(G.map((x) => x.id).join(","))}">${G.every((x) => o.sel.has(x.id)) ? "Desmarcar o grupo" : "Marcar o grupo"}</button></div>
    <div class="odl">${G.map((x) => { const g = ptrDoGab(x); return `<div class="odw${PTR.odAb && PTR.odAb.has(x.id) ? " ab" : ""}" data-odw="${ptEsc(x.id)}"><div class="odi${o.sel.has(x.id) ? " on" : ""}${g ? " dogab" : ""}"><input type="checkbox" data-odx="${ptEsc(x.id)}"${o.sel.has(x.id) ? " checked" : ""}><b>${ptEsc(ptrN(x))}</b>
      <span class="odt">${g ? `<span class="dgb">Autoria</span>` : ""}${ptEsc(R[x.id] ? R[x.id].m : x.resumo || x.ementa)}<small>${ptEsc(x.autor || "")}</small></span>
      <span class="ods">${ptEsc(ptrOdSit(x))}<small>${ptrOdDesde(x) ? "desde " + ptrOdDesde(x).split("-").reverse().join("/") : ""}</small></span></div>${PTR.odAb && PTR.odAb.has(x.id) ? ptrResumo(x) : ""}</div>`; }).join("")}</div>`).join(""); }
// resumo da proposição no mesmo padrão do item aberto da pauta (ementa, tópicos, nota, comissões, e-Legis)
function ptrResumo(x) { const c = ptCartao(x, ptrRES()[x.id]), ok = (c.fluxo || []).map(([s, st]) => `<span class="cm${st === "ok" ? " okc" : ""}">${ptEsc(s)}${st === "ok" ? " ✓" : ""}</span>`).join(" ");
  return `<div class="odr"><div class="odrv"><b>Ementa</b><span>${ptEsc(c.ementa)}</span></div>${ok ? `<div class="odrv"><b>Comissões</b><span class="odcm">${ok}</span></div>` : ""}
    ${(c.D || []).map(([t, v]) => `<div class="odrv"><b>${ptEsc(t)}</b><span>${ptEsc(v)}</span></div>`).join("")}${c.nota ? `<div class="odrn">${ptEsc(c.nota)}</div>` : ""}
    <div class="odrb"><a href="https://portalelegis.alesc.sc.gov.br/proposicoes/${encodeURIComponent(x.id)}" target="_blank" rel="noopener">Abrir no e-Legis</a><span>${ptEsc(x.sit || "")}</span></div></div>`; }
function ptrOdHtml() { const B = ptrOdBase(), o = PTR.od, op = (v, t, cur) => `<option value="${ptEsc(v)}"${v === cur ? " selected" : ""}>${ptEsc(t)}</option>`;
  const conta = (f) => { const M = new Map(); B.forEach((x) => { const k = f(x); if (k) M.set(k, (M.get(k) || 0) + 1); }); return [...M.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]), "pt")); };
  return `<p class="ptrdica">Todas as proposições que já estão prontas para o Plenário (aguardando discussão e votação, ou aguardando entrar na Ordem do Dia), segundo o e-Legis. Marque as que quiser e crie uma lista no padrão das pautas.</p>
  <div class="odbar"><label>Agrupar por<select data-od="g">${op("data", "Data", o.g)}${op("sit", "Situação", o.g)}${op("tipo", "Tipo", o.g)}${op("autor", "Autor", o.g)}</select></label>
    <label>Situação<select data-od="sit">${op("", "Todas", o.sit)}${conta(ptrOdSit).map(([k, n]) => op(k, `${k} (${n})`, o.sit)).join("")}</select></label>
    <label>Tipo<select data-od="tipo">${op("", "Todos", o.tipo)}${conta((x) => x.tipo).map(([k, n]) => op(k, `${k} (${n})`, o.tipo)).join("")}</select></label>
    <label>Autor<select data-od="aut">${op("", "Todos", o.aut)}${conta((x) => x.autor).map(([k, n]) => op(k, `${k} (${n})`, o.aut)).join("")}</select></label>
    <label class="odq">Buscar<input data-od="q" value="${ptEsc(o.q)}" placeholder="número ou termo"></label></div>
  <div class="odsel"><span>${o.sel.size} ${o.sel.size === 1 ? "marcada" : "marcadas"}</span><button data-odtodas>Marcar as ${ptrOdFiltra().length} filtradas</button>${o.sel.size ? `<button data-odlimpa>Limpar</button>` : ""}<button class="ok" data-odcria${o.sel.size ? "" : " disabled"}>Criar lista da Ordem do Dia</button></div>
  <div id="ptrOdL">${ptrOdLista()}</div>`; }
function ptrOdSel() { const R = document.getElementById("ptrC"), o = PTR.od, b = R.querySelector(".odsel"); if (!b) return;
  b.querySelector("span").textContent = `${o.sel.size} ${o.sel.size === 1 ? "marcada" : "marcadas"}`; b.querySelector("[data-odcria]").disabled = !o.sel.size; }
// --- montador (nova pauta, nova lista, montar prevista, PDF lido) ---
function ptrNovo(tipo, base) { PTR.M = Object.assign({ tipo, estrutura: "", data: "", hora: "", titulo: "", tituloEd: false, sub: "", fonte: null, origem: "manual", G: [{ rel: "", itens: [] }] }, base || {}); ptrDesenhar(); }
// estrutura da reunião lida na agenda (08/12/2026): conjunta sem a lista de comissões ficava sem nome e o título saía só
// com data e hora ("09/12/2026, 10h"); agora vira "Reunião Conjunta das Comissões"
function ptrEstDe(r, est) { if (r.com && r.com.length > 1) return r.t.replace(/^Reuni[ãa]o (Ordin[áa]ria|Extraordin[áa]ria)( Presencial\/Virtual)? (da|das) /i, "");
  if (est) return est; if (/conjunta/i.test(r.t || "")) return "Reunião Conjunta das Comissões";
  return String(r.t || "").replace(/^Reuni[ãa]o (Ordin[áa]ria|Extraordin[áa]ria)( Presencial\/Virtual)? (da|das|de) /i, ""); }
function ptrDeLeitura(L, extra) { // L: { itens:[{n,tipo,num,ano,id?,g,dv,autor,ementa}], grupos }
  const idx = CMP_D ? new Map(ptrL().map((x) => [`${x.tipo}|${+x.num}|${x.ano}`, x.id])) : new Map(), G = [];
  const grupo = (g) => { let o = G.find((y) => y.rel === g); if (!o) { o = { rel: g, itens: [] }; G.push(o); } return o; };
  if ((L.itens || []).some((x) => !x.g)) grupo("");
  (L.grupos || []).forEach(grupo);
  (L.itens || []).forEach((x) => { const m = String(x.n).match(/^(\S+)\s+0*(\d+)\/(\d{4})/) || [], id = x.id !== undefined ? x.id : idx.get(`${m[1]}|${+m[2]}|${m[3]}`) || null;
    grupo(x.g || "").itens.push({ id: x.outro ? null : id, n: x.n, dv: !!x.dv, outro: !!x.outro, autor: x.autor || "", ementa: x.ementa || "" }); });
  return Object.assign({ G: G.length ? G : [{ rel: "", itens: [] }] }, extra); }
function ptrMontadorHtml() { const M = PTR.M, pa = M.tipo === "pauta", est = ptrEstruturas(), conh = ptrConh(), D = CMP_D ? new Map(ptrL().map((x) => [x.id, x])) : new Map();
  const tot = M.G.reduce((n, g) => n + g.itens.length, 0);
  return `<div class="ptrm" data-ptrm><div class="ptrmc"><div class="ptrmh"><b>${M.fonte ? "Montar pauta da ALESC" : pa ? "Nova pauta" : "Nova lista"}</b><button data-ptrfecha title="Fechar">✕</button></div>
    <div class="ptrmf">${pa ? `<label>Estrutura<select data-ptrest><option value="">Escolha a comissão…</option>${est.map((e) => `<option${e === M.estrutura ? " selected" : ""}>${ptEsc(e)}</option>`).join("")}${M.estrutura && !est.includes(M.estrutura) ? `<option selected>${ptEsc(M.estrutura)}</option>` : ""}<option value="__outra">Outra estrutura…</option></select></label>
      <label>Data<input type="date" data-ptrdata value="${ptEsc(M.data)}"></label><label>Hora<input type="time" data-ptrhora value="${ptEsc(M.hora)}"></label>` : ""}
      <label class="lg">Título<input data-ptrtit value="${ptEsc(M.titulo)}" placeholder="${pa ? "Ex.: Comissão de Constituição e Justiça · 08/12/2026, 10h" : "Ex.: Projetos de saúde para a reunião com a SES"}"></label></div>
    <datalist id="ptrDeps">${conh.map((c) => `<option value="${ptEsc(c)}">`).join("")}</datalist>
    <div class="ptrgs">${M.G.map((g, gi) => `<div class="ptrg" data-gi="${gi}">${pa ? `<div class="ptrgh"><span>Relator</span><input list="ptrDeps" data-ptrrel value="${ptEsc(g.rel)}" placeholder="${gi === 0 && !g.rel ? "sem relator (ex.: requerimentos)" : "Nome do deputado"}"><button data-ptrgdel title="Tirar este relator">✕</button></div>` : ""}
      ${g.itens.map((it, ii) => { const x = it.id && D.get(it.id); return `<div class="ptri${ptrDoGab(x) ? " dogab" : ""}" data-ii="${ii}"><b>${ptEsc(it.n)}</b><span>${ptrDoGab(x) ? `<span class="dgb">Autoria</span>` : ""}${ptEsc(x ? x.ementa : it.ementa || "")}${x || it.outro ? "" : `<em> · fora do painel de Comissões</em>`}</span>${pa ? `<label class="dvc" title="Devolução de vista"><input type="checkbox" data-ptrdv${it.dv ? " checked" : ""}>vista</label>` : ""}<button data-ptridel title="Tirar">✕</button></div>`; }).join("")}
      <div class="ptrq"><input data-ptrq placeholder="Adicionar proposição: número (ex.: 735 ou PL 735/2026) ou termo da ementa" autocomplete="off"><div class="ptrqr"></div></div></div>`).join("")}</div>
    ${pa ? `<button class="ptrmais" data-ptrgadd>+ Relator</button>` : ""}
    <div class="ptrmb"><span>${tot} ${tot === 1 ? "matéria" : "matérias"}</span><button data-ptrfecha>Cancelar</button><button class="ok" data-ptrcria${tot ? "" : " disabled"}>Criar e copiar link</button></div></div></div>`; }
function ptrAutoTitulo() { const M = PTR.M; if (M.tipo === "pauta" && !M.tituloEd) M.titulo = ptrTitulo(M.estrutura, M.data, M.hora); }
async function ptrCriar() { const M = PTR.M, RES = ptrRES(), D = new Map(ptrL().map((x) => [x.id, x])), pa = M.tipo === "pauta", C = [], ids = [];
  M.G.forEach((g) => g.itens.forEach((it) => { const x = it.id && D.get(it.id);
    const c = x ? ptCartao(x, RES[x.id]) : it.outro ? { n: it.n, ementa: it.ementa || "", autor: "", tema: "", D: [], nota: "", com: "", fluxo: [], outro: 1 } : { n: it.n, ementa: it.ementa || "", autor: it.autor || "", tema: "", D: [["Situação", "Matéria fora do painel de Comissões (requerimento ou proposição que já saiu das comissões)."]], nota: "", com: "", fluxo: [] };
    if (pa && g.rel) c.grupo = "Relator: Dep. " + g.rel;
    // devolução de vista reconhecida sozinha (09/12/2026): a matéria está na pauta pelo parlamentar que pediu vista na comissão
    // atual (cartão "Pedido de Vista" do e-Legis), mesmo que o PDF da ALESC não escreva "devolução de vista"
    // (ou com o pedido de vista ainda em aberto na comissão atual, esteja a matéria no bloco de quem pediu ou no do relator)
    if (pa && !it.dv && x && (x.fluxo || []).some((f) => f.st === "atual" && (f.rels || []).some((r) => r[3] === "v" && (!r[2] || (g.rel && ptrSem(r[0]) === ptrSem(g.rel)))))) it.dv = true;
    if (pa && it.dv) { const v = ptrVista(x, g.rel); if (v) c.dv = v; else c.D.push(["Situação", "Volta à pauta com devolução de pedido de vista."]); }
    C.push(c); if (x) ids.push(x.id); }));
  const dr = M.data ? new Date(`${M.data}T${M.hora || "12:00"}:00-03:00`).toISOString() : null;
  const row = { parlamentar: PARL.n, gabinete: PARL.u || PARL.n, tipo: M.tipo, origem: M.origem, titulo: M.titulo.trim() || (pa ? "Pauta" : "Lista") + " · " + new Date().toLocaleDateString("pt-BR"), subtitulo: M.sub || null, data_reuniao: dr, ids, cartoes: C, fonte: M.fonte, estrutura: pa ? M.estrutura || null : null, reuniao: M.reuniao || null,
    quadros: [[String(C.length), C.length === 1 ? "matéria" : "matérias", 0], [String(new Set(C.map((c) => c.autor)).size), "autores", 0], [String(C.filter((c) => (c.fluxo || []).some((f) => f[1] === "ok")).length), "já com parecer de comissão", 0]] };
  const { data, error } = await supabaseClient.from("gab_pautas").insert(row).select("id,token,tipo,origem,titulo,data_reuniao,ids,criado_em,acessos,fonte,estrutura,reuniao").single();
  if (error) throw error; PTS.L.unshift(data); return data; }
// PDF da pauta lido no próprio navegador (pdf.js) com o mesmo leitor da rotina da meia-noite
async function ptrLerPdf(file) {
  if (!window.pdfjsLib) await new Promise((ok, no) => { const sc = document.createElement("script"); sc.integrity = "sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e"; sc.crossOrigin = "anonymous"; sc.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); });
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const doc = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise; let t = "";
  for (let i = 1; i <= doc.numPages; i++) { const c = await (await doc.getPage(i)).getTextContent(); t += c.items.map((x) => x.str + (x.hasEOL ? "\n" : "")).join("") + "\n"; }
  return window.lerPautaTexto(t, ptrConh()); }
async function ptrAbrir() { const R = document.getElementById("ptrC"); if (!R || R.dataset.ok) return; R.dataset.ok = "1";
  if (!document.getElementById("cmpCss") && typeof CMP_CSS !== "undefined") { const st = document.createElement("style"); st.id = "cmpCss"; st.textContent = CMP_CSS; document.head.appendChild(st); }
  try { await ptrDados(); } catch (e) { R.innerHTML = `<p class="rh-nt">Não foi possível carregar: ${ptEsc(e.message || e)}</p>`; return; }
  ptrDesenhar();
  R.addEventListener("click", async (e) => { const t = e.target, M = PTR.M;
    const a = t.closest("[data-ptraba]"); if (a) { PTR.aba = a.dataset.ptraba; ptrDesenhar(); return; }
    if (t.closest("[data-odpr]")) { PTR.odPr = !PTR.odPr; ptrDesenhar(); return; }
    const mn = t.closest("[data-ptmenu]"); if (mn) { PTR.menu = PTR.menu === mn.dataset.ptmenu ? null : mn.dataset.ptmenu; ptrDesenhar(); return; }
    if (PTR.menu && !t.closest(".ptmn")) { PTR.menu = null; ptrDesenhar(); }
    if (PTR.menu && t.closest(".ptmn [data-ptlk],.ptmn [data-ptrzoom],.ptmn a")) setTimeout(() => { PTR.menu = null; ptrDesenhar(); }, 0);
    const oc = t.closest("[data-odcons]"); if (oc) { oc.disabled = true; oc.textContent = "Consolidando…"; try { const p = await ptrConsolidar(oc.dataset.odcons); ptrDesenhar(); if (p) ptAviso("Ordem do Dia consolidada criada"); } catch (e) { alert("Não foi possível consolidar: " + (e.message || e)); ptrDesenhar(); } return; }
    const ab = t.closest("[data-ptabre]"); if (ab) { window.open(ptUrl(ab.dataset.ptabre), "_blank", "noopener"); return; }
    const lk = t.closest("[data-ptlk]"); if (lk) { if (lk.classList.contains("off")) { ptAviso("O link do resultado fica disponível depois que a sessão for conferida"); return; }
      const p = PTS.L.find((q) => q.token === lk.dataset.tk); if (!p) return; const v = lk.dataset.ptlk; let url = ptUrl(p.token) + (v === "o" ? "&limpa=1" : "");
      if (v === "a") { const { data: tv, error: er } = await supabaseClient.rpc("pauta_enviar_anotada", { p_token: p.token }); if (er || !tv) { alert("Não foi possível gerar a cópia anotada: " + ((er && er.message) || "")); return; } url += "&ver=" + encodeURIComponent(tv); }   // migração 143: cópia independente
      const nota = v === "o" ? (ptrEhOD(p) ? "Ordem do Dia (original, sem anotações)" : "Pauta (versão original, sem anotações)") : v === "r" ? "Ordem do Dia com o resultado da sessão" : "Pauta com as anotações do gabinete";
      ptCopiar(p.token, "Copiado: " + nota.charAt(0).toLowerCase() + nota.slice(1), typeof zoomCopiaLink === "function" ? zoomCopiaLink(zoomReuniao(ptrReu(p), p.titulo, p.data_reuniao), p.titulo, url, nota) : url); return; }
    const cp = t.closest("[data-ptcop]"); if (cp) { const p = PTS.L.find((q) => q.token === cp.dataset.ptcop); ptCopiar(cp.dataset.ptcop, "Copiado: nome da reunião, data, local e link da pauta", p && typeof zoomCopiaLink === "function" ? zoomCopiaLink(zoomReuniao(ptrReu(p), p.titulo, p.data_reuniao), p.titulo, ptUrl(p.token), "Pauta") : null); return; }
    const zb = t.closest("[data-ptrzoom]"); if (zb) { const p = PTS.L.find((q) => q.id === zb.dataset.ptrzoom); if (p) zoomCopiar(zb, zoomReuniao(ptrReu(p), p.titulo, p.data_reuniao), ptAviso); return; }
    const zp = t.closest("[data-ptrzp]"); if (zp) { const r = (PTR.PV || [])[+zp.dataset.ptrzp]; if (r) zoomCopiar(zp, { t: r.t, local: r.local || "", d: r.d, h: r.h }, ptAviso); return; }
    const zr = t.closest("[data-ptrzi]"); if (zr) { const r = (PTR.V || [])[+zr.dataset.ptrzi]; if (r) zoomCopiar(zr, { t: r.t, local: r.local || "", d: r.d, h: r.h }, ptAviso); return; }
    const ap = t.closest("[data-ptapg]"); if (ap) { const p = PTS.L.find((q) => q.id === ap.dataset.ptapg); if (!p) return;
      const ok = typeof confirmaVX === "function" ? await confirmaVX("Apagar este documento?", `"${ptEsc(p.titulo)}" sai da lista e o link deixa de funcionar.`) : confirm("Apagar? O link deixa de funcionar.");
      if (!ok) return; const { error } = await supabaseClient.from("gab_pautas").delete().eq("id", p.id); if (error) { alert("Não foi possível apagar: " + error.message); return; } PTS.L = PTS.L.filter((q) => q !== p); ptrDesenhar(); return; }
    if (t.closest("[data-ptratu]")) { ptrAtualizar(); return; }
    const cab = t.closest("[data-ptcopab]"); if (cab) { const u = cab.dataset.ptcopab; try { await navigator.clipboard.writeText("Pauta da semana · comissões da ALESC\n" + u); ptAviso("Link copiado · abre sem login"); } catch (_) { prompt("Copie o link:", u); } return; }
    const pf = t.closest("[data-pcfoco]"); if (pf) { if (!pf.disabled) { PTR.foco = pf.dataset.pcfoco; ptrDesenhar(); } return; }
    const sm = t.closest("[data-semt]"); if (sm) { const wk = sm.dataset.semt; ptrSemGuardar(wk, !ptrSemAberta(wk)); ptrDesenhar(); return; }
    const gb = t.closest("[data-grp]"); if (gb) { ptrGrupo(gb.dataset.grp, gb.dataset.gac, gb); return; }
    const nv = t.closest("[data-ptrnova]"); if (nv) { ptrNovo(nv.dataset.ptrnova); return; }
    const ow = t.closest("[data-odw]"); if (ow && !t.closest("input,a,.odr")) { PTR.odAb = PTR.odAb || new Set(); const k = ow.dataset.odw; PTR.odAb.has(k) ? PTR.odAb.delete(k) : PTR.odAb.add(k);
      const l = document.getElementById("ptrOdL"), y = ow.getBoundingClientRect().top; if (l) { l.innerHTML = ptrOdLista(); const n = l.querySelector(`[data-odw="${CSS.escape(k)}"]`); if (n) scrollBy(0, n.getBoundingClientRect().top - y); } return; }
    if (t.closest("[data-odtodas]")) { ptrOdFiltra().forEach((x) => PTR.od.sel.add(x.id)); ptrDesenhar(); return; }
    if (t.closest("[data-odlimpa]")) { PTR.od.sel.clear(); ptrDesenhar(); return; }
    const og = t.closest("[data-odg]"); if (og) { const ids = og.dataset.odg.split(","), todos = ids.every((i) => PTR.od.sel.has(i)); ids.forEach((i) => (todos ? PTR.od.sel.delete(i) : PTR.od.sel.add(i))); ptrDesenhar(); return; }
    if (t.closest("[data-odcria]")) { const D = new Map(ptrL().map((x) => [x.id, x])), ids = [];
      ptrOdGrupos(ptrOdBase().filter((x) => PTR.od.sel.has(x.id))).forEach(([, G]) => G.forEach((x) => ids.push(x.id)));
      ptrNovo("lista", { titulo: "Ordem do Dia · " + new Date().toLocaleDateString("pt-BR"), tituloEd: true, sub: "Proposições prontas para o Plenário (e-Legis)", G: [{ rel: "", itens: ids.map((id) => ({ id, n: ptrN(D.get(id)), dv: false })) }] }); return; }
    const mo = t.closest("[data-ptrmonta]"); if (mo) { const r = PTR.prev.R.find((y) => y.pauta && y.pauta.u === mo.dataset.ptrmonta); if (!r) return;
      const est = (r.com && r.com[0]) || ""; ptrNovo("pauta", ptrDeLeitura(r, { estrutura: ptrEstDe(r, est), data: r.d, hora: r.h || "", sub: [r.reuniao, r.local].filter(Boolean).join(" · "), fonte: r.pauta.u, origem: "importada", reuniao: { t: r.t, local: r.local || "", d: r.d, h: r.h || "" } })); ptrAutoTitulo(); ptrDesenhar(); return; }
    if (!M) return;
    if (t.closest("[data-ptrfecha]") || t.matches("[data-ptrm]")) { if (M.G.some((g) => g.itens.length) && !confirm("Fechar sem criar? O que foi montado se perde.")) return; PTR.M = null; ptrDesenhar(); return; }
    if (t.closest("[data-ptrgadd]")) { M.G.push({ rel: "", itens: [] }); ptrDesenhar(); return; }
    const gi = +(t.closest("[data-gi]") || {}).dataset?.gi;
    if (t.closest("[data-ptrgdel]")) { if (M.G[gi].itens.length && !confirm("Tirar este relator e as matérias dele?")) return; M.G.splice(gi, 1); if (!M.G.length) M.G.push({ rel: "", itens: [] }); ptrDesenhar(); return; }
    if (t.closest("[data-ptridel]")) { M.G[gi].itens.splice(+t.closest("[data-ii]").dataset.ii, 1); ptrDesenhar(); return; }
    const ad = t.closest("[data-ptradd]"); if (ad) { const x = ptrL().find((y) => y.id === ad.dataset.ptradd); if (x && !M.G.some((g) => g.itens.some((i) => i.id === x.id))) M.G[gi].itens.push({ id: x.id, n: ptrN(x), dv: false }); ptrDesenhar(); document.querySelector(`.ptrg[data-gi="${gi}"] [data-ptrq]`)?.focus(); return; }
    const cr = t.closest("[data-ptrcria]"); if (cr) { cr.disabled = true; try { const p = await ptrCriar(); PTR.M = null; PTR.aba = p.tipo === "lista" ? "lis" : "pau"; ptrDesenhar(); await ptCopiar(p.token, (p.tipo === "lista" ? "Lista" : "Pauta") + " criada · link copiado"); }
      catch (err) { cr.disabled = false; alert("Não foi possível criar: " + (err.message || err)); } return; } });
  R.addEventListener("change", async (e) => { const t = e.target, M = PTR.M;
    if (t.matches("[data-odx]")) { t.checked ? PTR.od.sel.add(t.dataset.odx) : PTR.od.sel.delete(t.dataset.odx); t.closest(".odi").classList.toggle("on", t.checked); ptrOdSel(); return; }
    if (t.matches("select[data-od]")) { PTR.od[t.dataset.od] = t.value; ptrDesenhar(); return; }
    if (t.matches("[data-ptrpdf]")) { const f = t.files && t.files[0]; if (!f) return; try { const L = await ptrLerPdf(f);
      if (!L.itens.length) { alert("Não encontrei matérias neste PDF. Confira se é a pauta de uma reunião de comissão."); return; }
      const est = ptrEstruturas().find((x) => ptrSem(x) === ptrSem(L.com)) || (L.com ? L.com.toLowerCase().replace(/^./, (c) => c.toUpperCase()) : "");
      ptrNovo("pauta", ptrDeLeitura(L, { estrutura: est, data: L.data || "", hora: L.hora || "", sub: L.reuniao ? L.reuniao.charAt(0) + L.reuniao.slice(1).toLowerCase() : "", origem: "importada" })); ptrAutoTitulo(); ptrDesenhar(); }
      catch (err) { alert("Não foi possível ler o PDF: " + (err.message || err)); } finally { t.value = ""; } return; }
    if (!M) return;
    if (t.matches("[data-ptrest]")) { let v = t.value; if (v === "__outra") { v = (prompt("Nome da estrutura (ex.: Reunião Conjunta das Comissões):") || "").trim(); if (!v) { ptrDesenhar(); return; } } M.estrutura = v; ptrAutoTitulo(); ptrDesenhar(); return; }
    if (t.matches("[data-ptrdata]")) { M.data = t.value; ptrAutoTitulo(); ptrDesenhar(); return; }
    if (t.matches("[data-ptrhora]")) { M.hora = t.value; ptrAutoTitulo(); ptrDesenhar(); return; }
    if (t.matches("[data-ptrdv]")) { const gi = +t.closest("[data-gi]").dataset.gi; M.G[gi].itens[+t.closest("[data-ii]").dataset.ii].dv = t.checked; return; } });
  R.addEventListener("input", (e) => { const t = e.target, M = PTR.M;
    if (t.matches("input[data-od]")) { PTR.od.q = t.value; const l = document.getElementById("ptrOdL"); if (l) l.innerHTML = ptrOdLista(); return; }
    if (!M) return;
    if (t.matches("[data-ptrtit]")) { M.titulo = t.value; M.tituloEd = true; return; }
    if (t.matches("[data-ptrrel]")) { M.G[+t.closest("[data-gi]").dataset.gi].rel = t.value.trim(); return; }
    if (t.matches("[data-ptrq]")) { const box = t.nextElementSibling, L = ptrBusca(t.value);
      box.innerHTML = L.map((x) => `<button data-ptradd="${ptEsc(x.id)}"><b>${ptEsc(ptrN(x))}</b><span>${ptEsc(x.ementa)}</span></button>`).join("") || (t.value.trim().length > 1 ? `<i>Nada encontrado no painel de Comissões.</i>` : ""); } });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && PTR.M) { PTR.M = null; ptrDesenhar(); } }); }
(() => { if (document.getElementById("ptrCss")) return; const st = document.createElement("style"); st.id = "ptrCss"; st.textContent = `
.dgb{ display:inline-block; font:800 9px Inter,system-ui,sans-serif; letter-spacing:.08em; text-transform:uppercase; background:rgba(31,168,58,.14); color:#1FA83A; border:1px solid rgba(31,168,58,.45); border-radius:4px; padding:2px 6px; margin:0 6px 4px 0; vertical-align:1px; }
.cmp .lin.dogab,.cmp .card.dogab{ box-shadow:inset 4px 0 0 #1FA83A; } .cmp .lin.dogab .le .eto>b,.cmp .card.dogab .eto>b{ box-shadow:0 0 0 2px #1FA83A; }
.ptri.dogab{ box-shadow:inset 3px 0 0 #1FA83A; padding-left:8px; }
.ptr .ptrab{ display:flex; gap:6px; flex-wrap:wrap; margin:0 0 12px; }
.ptr .ptra{ font:600 13px Inter,system-ui,sans-serif; background:var(--sup2); color:var(--sec); border:1px solid var(--linha); border-radius:999px; padding:7px 14px; cursor:pointer; }
.ptr .ptra small{ font-weight:500; color:var(--ter); margin-left:6px; } .ptr .ptra.on{ background:var(--texto); color:var(--sup); border-color:var(--texto); } .ptr .ptra.on small{ color:var(--sup3); }
.ptr .ptrdica{ font-size:12.5px; color:var(--sec); margin:0 0 10px; line-height:1.45; }
.ptr .prvl{ display:grid; gap:6px; }
.ptr .prv{ display:grid; grid-template-columns:86px minmax(0,1fr) auto auto; gap:12px; align-items:center; background:var(--sup2); border:1px solid var(--linha); border-radius:10px; padding:9px 12px; }
.ptr .prv.sem{ opacity:.62; } .ptr .prvd{ display:grid; font-size:11.5px; color:var(--ter); } .ptr .prvd b{ font-size:12.5px; color:var(--texto); text-transform:capitalize; }
.ptr .prvt{ display:grid; gap:2px; min-width:0; } .ptr .prvt b{ font-size:13px; color:var(--texto); line-height:1.3; } .ptr .prvt small{ font-size:11.5px; color:var(--ter); }
.ptr .prvn{ font-size:12px; color:var(--sec); white-space:nowrap; }
.ptr .pcx{ display:inline-block; vertical-align:1px; margin-left:6px; font:700 10.5px Inter,system-ui,sans-serif; padding:2px 9px; border-radius:999px; background:#7A1F2B; color:#fff; } .ptr .prv.canc{ opacity:.8; }
.ptr .k-canc .pst{ background:#7A1F2B; color:#fff; } .ptr .k-adi .pst, .ptr .pcx.adi{ background:#B45309; color:#fff; } .ptr .ptd s, .ptr .prvd s{ opacity:.6; } .ptr .pcx.cont{ background:#E6EEF8; color:#1F4E8C; }
.ptr .ptb a,.ptr .ptb button{ font:600 11.5px Inter,system-ui,sans-serif; background:none; border:1px solid var(--linha2); color:var(--sec); border-radius:999px; padding:4px 10px; cursor:pointer; text-decoration:none; }
.ptr .ptrdia{ display:flex; align-items:baseline; gap:10px; margin:16px 0 8px; padding-bottom:6px; border-bottom:1px solid var(--linha); } .ptr .ptrdia:first-of-type{ margin-top:4px; }
.ptr .ptrdia b{ font-size:13px; font-weight:800; color:var(--texto); text-transform:capitalize; } .ptr .ptrdia small{ font-size:11.5px; color:var(--ter); }
.ptr .pcw.d1{ filter:blur(.4px); opacity:.6; } .ptr .pcw.d2{ filter:blur(1px); opacity:.42; } .ptr .pcw.d3{ filter:blur(1.6px); opacity:.3; } .ptr .pcw:hover{ filter:none; opacity:1; }
.ptr .pctr{ position:relative; display:grid; grid-template-columns:minmax(0,1fr); } .ptr .pctr.tem-a{ padding-left:7%; } .ptr .pctr.tem-p{ padding-right:7%; }
.ptr .pcp{ grid-row:1; grid-column:1; transition:transform .35s,filter .35s,opacity .35s; } .ptr .pcp.on{ position:relative; z-index:2; background:var(--fundo,#0B0F0D); border-radius:14px; box-shadow:0 18px 50px rgba(0,0,0,.45); }
.ptr .pcp:not(.on){ cursor:pointer; filter:blur(2.5px); opacity:.35; transform:scale(.92); pointer-events:auto; max-height:520px; overflow:hidden; z-index:1; } .ptr .pcp:not(.on):hover{ opacity:.55; filter:blur(1.5px); }
.ptr .pctr .pcp:not(.on):first-child{ transform:translateX(-9%) scale(.9); transform-origin:left center; } .ptr .pctr .pcp:not(.on):last-child{ transform:translateX(9%) scale(.9); transform-origin:right center; }
@media (max-width:760px){ .ptr .pctr{ padding:0!important; } .ptr .pcp:not(.on){ display:none; } }
.ptr .ptrtop{ display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin:0 0 6px; } .ptr .ptrtop .ptrab{ margin:0; } .ptr .ptrtop .ptrbt{ margin:0; }
.ptr .pcws{ position:relative; } .ptr .pcws::before,.ptr .pcws::after{ content:""; flex:0 0 calc(50% - 100px); }
.ptr .pcab{ display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin:-4px 2px 14px; font-size:11.5px; color:var(--ter); }
.ptr .pcag b{ color:var(--sec); font-weight:700; } .ptr .pcag button{ all:unset; cursor:pointer; margin-left:8px; color:var(--sec); font-weight:700; text-decoration:underline; text-underline-offset:2px; } .ptr .pcag button[disabled]{ cursor:wait; opacity:.6; }
.ptr .pclk{ display:inline-flex; gap:6px; align-items:center; } .ptr .pclk a,.ptr .pclk button{ font:600 12px Inter,system-ui,sans-serif; border:1px solid var(--linha2); color:var(--texto); background:none; border-radius:999px; padding:5px 12px; cursor:pointer; text-decoration:none; }
.ptr .pcapa{ margin-top:6px; } .ptr .pcab a{ background:#fff; color:#111; } .ptr .pcab button{ background:none; border:1px solid var(--linha2); color:var(--texto); } .ptr .pcsel{ display:flex; align-items:center; gap:6px; margin:4px 0 12px; }
.ptr .pcws{ display:flex; gap:6px; overflow-x:auto; scroll-behavior:smooth; scrollbar-width:none; padding:2px; flex:1; -webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent); mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent); } .ptr .pcws::-webkit-scrollbar{ display:none; }
.ptr .pcw{ flex:none; display:flex; flex-direction:column; align-items:flex-start; gap:1px; font:inherit; background:none; border:1px solid var(--linha2); color:var(--sec); border-radius:12px; padding:7px 14px; cursor:pointer; opacity:.7; transition:opacity .15s,transform .15s; }
.ptr .pcw b{ font-size:12.5px; font-weight:800; color:var(--texto); white-space:nowrap; } .ptr .pcw small{ font-size:10.5px; color:var(--ter); white-space:nowrap; } .ptr .pcw:hover{ opacity:1; }
.ptr .pcw.cur{ border-color:var(--sec); } .ptr .pcw.on{ opacity:1; background:var(--texto); border-color:var(--texto); transform:scale(1.04); } .ptr .pcw.on b{ color:#0B0F0D; } .ptr .pcw.on small{ color:#3F454B; }
.ptr .pcar{ flex:none; width:34px; height:34px; border-radius:50%; border:1px solid var(--linha2); background:none; color:var(--texto); font-size:18px; cursor:pointer; } .ptr .pcar[disabled]{ opacity:.3; cursor:default; }
.ptr .pchd{ display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; padding:12px 14px; border:1px solid var(--linha); border-radius:14px 14px 0 0; background:rgba(255,255,255,.02); }
.ptr .pchd b{ font-size:16px; font-weight:800; color:var(--texto); display:block; } .ptr .pchd small{ font-size:12px; color:var(--ter); }
.ptr .pcgrid{ display:grid; grid-template-columns:repeat(var(--n),minmax(250px,1fr)); border:1px solid var(--linha); border-top:0; border-radius:0 0 14px 14px; overflow-x:auto; }
.ptr .pccol{ border-right:1px solid var(--linha); min-width:0; } .ptr .pccol:last-child{ border-right:0; } .ptr .pccol.hoje{ background:rgba(52,232,74,.035); } .ptr .pccol.vazio{ opacity:.6; }
.ptr .pcdh{ display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px; padding:10px 12px; border-bottom:1px solid var(--linha); position:sticky; top:0; }
.ptr .pcdh b{ font-size:13.5px; font-weight:800; color:var(--texto); text-transform:capitalize; display:block; } .ptr .pcdh small{ font-size:11px; color:var(--ter); } .ptr .pccol.hoje .pcdh b{ color:#5FE873; }
.ptr .pcl{ display:flex; flex-direction:column; gap:8px; padding:10px; } .ptr .pcz{ font-size:12px; color:var(--ter); margin:6px 2px; }
@media (max-width:760px){ .ptr .pcgrid{ grid-template-columns:1fr; } .ptr .pccol{ border-right:0; border-bottom:1px solid var(--linha); } .ptr .pccol.vazio{ display:none; } }
.ptr .ptsem{ border:1px solid var(--linha); border-radius:12px; margin:0 0 10px; overflow:hidden; } .ptr .ptsem.ab{ background:rgba(255,255,255,.015); }
.ptr .ptsemh{ display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; padding:8px 10px 8px 6px; }
.ptr .ptsemt{ all:unset; cursor:pointer; display:flex; align-items:baseline; gap:8px; padding:4px 6px; } .ptr .ptsemt i{ font-style:normal; color:var(--ter); width:12px; } .ptr .ptsemt b{ font-size:14px; font-weight:800; color:var(--texto); } .ptr .ptsemt small{ font-size:11.5px; color:var(--ter); }
.ptr .ptsemc{ padding:0 12px 12px; } .ptr .ptsemc .ptrdia:first-child{ margin-top:2px; }
.ptr .ptrdia{ flex-wrap:wrap; } .ptr .ptgb{ display:inline-flex; gap:6px; margin-left:auto; } .ptr .ptgb button{ display:inline-flex; align-items:center; gap:5px; font:600 11px Inter,system-ui,sans-serif; background:none; border:1px solid var(--linha2); color:var(--sec); border-radius:999px; padding:4px 10px; cursor:pointer; }
.ptr .ptlkw{ position:relative; display:inline-flex; } .ptr .ptlkm{ position:absolute; right:0; top:calc(100% + 6px); z-index:50; display:flex; flex-direction:column; gap:4px; min-width:230px; padding:8px; border-radius:12px; background:var(--sup2,#1B2022); border:1px solid var(--linha2); box-shadow:0 12px 30px rgba(0,0,0,.45); } .ptr .ptlkm button{ justify-content:flex-start; flex-direction:column; align-items:flex-start; border:0!important; border-radius:8px!important; padding:8px 10px!important; font-size:12px!important; color:var(--texto)!important; } .ptr .ptlkm button:hover{ background:rgba(255,255,255,.06)!important; } .ptr .ptlkm i{ font-style:normal; font-weight:500; font-size:10.5px; color:var(--ter); } .ptr .ptgb button.on{ color:var(--texto); border-color:var(--sec); }
.ptr .ptgb button:hover{ color:var(--texto); border-color:var(--sec); } .ptr .ptgb button svg{ width:13px; height:13px; } .ptr .ptgb button[disabled]{ opacity:.5; }
.ptr .ptratu{ display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin:0 0 12px; padding:8px 12px; border:1px solid var(--linha); border-radius:10px; font-size:12px; color:var(--sec); }
.ptr .ptratu button{ font:600 12px Inter,system-ui,sans-serif; background:var(--texto); color:var(--sup); border:0; border-radius:999px; padding:6px 14px; cursor:pointer; } .ptr .ptratu button[disabled]{ opacity:.6; cursor:wait; }
.ptr .odbar{ display:flex; flex-wrap:wrap; gap:8px 10px; margin:0 0 10px; } .ptr .odbar label{ display:grid; gap:3px; font-size:10px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--ter); }
.ptr .odbar select,.ptr .odbar input{ font:400 12.5px Inter,system-ui,sans-serif; background:var(--sup2); color:var(--texto); border:1px solid var(--linha2); border-radius:8px; padding:6px 8px; max-width:220px; } .ptr .odq{ flex:1; min-width:160px; } .ptr .odq input{ max-width:none; }
.ptr .odsel{ display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:0 0 6px; font-size:12.5px; color:var(--sec); } .ptr .odsel span{ margin-right:auto; }
.ptr .odsel button,.ptr .odg{ font:600 11.5px Inter,system-ui,sans-serif; background:none; border:1px solid var(--linha2); color:var(--sec); border-radius:999px; padding:5px 11px; cursor:pointer; } .ptr .odsel .ok{ background:var(--texto); color:var(--sup); border-color:var(--texto); } .ptr .odsel button[disabled]{ opacity:.4; }
.ptr .odg{ margin-left:auto; padding:3px 9px; font-size:10.5px; }
.ptr .odl{ display:grid; gap:4px; } .ptr .odt .dgb{ justify-self:start; } .ptr .odw .odi{ cursor:pointer; } .ptr .odw.ab .odi{ border-bottom-left-radius:0; border-bottom-right-radius:0; }
.ptr .odr{ border:1px solid var(--linha); border-top:0; border-radius:0 0 10px 10px; background:var(--sup); padding:10px 14px 12px 42px; display:grid; gap:7px; margin-bottom:4px; }
.ptr .odrv{ display:grid; grid-template-columns:140px minmax(0,1fr); gap:12px; font-size:12.5px; line-height:1.45; } .ptr .odrv b{ font-size:10.5px; font-weight:800; letter-spacing:.06em; text-transform:uppercase; color:var(--ter); padding-top:2px; } .ptr .odrv span{ color:var(--texto); text-align:justify; }
.ptr .odcm .cm{ display:inline-block; font-size:10.5px; border:1px solid var(--linha2); border-radius:4px; padding:1px 5px; margin:0 3px 3px 0; color:var(--sec); } .ptr .odcm .okc{ color:var(--ok); border-color:var(--ok); }
.ptr .odrn{ font-size:11.5px; color:var(--sec); font-style:italic; } .ptr .odrb{ display:flex; justify-content:space-between; gap:10px; font-size:11.5px; color:var(--ter); } .ptr .odrb a{ color:var(--ok); font-weight:600; text-decoration:none; }
.ptr .ptc2{ gap:4px; padding:10px 12px 11px; } .ptr .pth{ display:flex; align-items:center; justify-content:space-between; gap:8px; }
.ptr .pth .ptx{ background:none; border:0; color:var(--ter); font-size:13px; cursor:pointer; padding:2px 4px; border-radius:6px; } .ptr .pth .ptx:hover{ color:var(--texto); background:var(--linha); }
.ptr .ptb2{ flex-wrap:wrap; align-items:center; gap:8px 10px; margin-top:8px; padding-top:9px; border-top:1px solid var(--linha); }
.ptr .ptg{ display:inline-flex; align-items:center; gap:5px; } .ptr .ptg>i{ font-style:normal; font-size:9px; font-weight:800; letter-spacing:.1em; text-transform:uppercase; color:var(--ter); margin-right:1px; }
.ptr .ptg+.ptg{ padding-left:10px; border-left:1px solid var(--linha); } .ptr .ptb .off{ opacity:.38; cursor:not-allowed; border-style:dashed; }
.ptr .ptc3{ position:relative; display:flex; flex-direction:column; gap:2px; padding:12px 14px 12px; border-radius:12px; transition:border-color .15s, transform .15s; }
.ptr .ptc3:hover{ border-color:var(--linha2); transform:translateY(-1px); }
.ptr .ptc3 .pth{ display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; }
.ptr .ptc3 .pst{ font:600 11px Inter,system-ui,sans-serif; padding:3px 10px; border-radius:999px; background:var(--linha); color:var(--sec); }
.ptr .ptc3 .ptk{ font:500 11px Inter,system-ui,sans-serif; color:var(--ter); }
.ptr .k-ok .pst{ background:rgba(76,175,108,.16); color:#4FB173; } .ptr .k-hoje .pst{ background:rgba(232,178,60,.18); color:#E2AE45; } .ptr .k-pend .pst{ background:rgba(120,150,200,.16); color:#8DA8D6; }
.ptr .k-hoje{ border-color:rgba(232,178,60,.45); }
.ptr .ptc3 .ptt{ font:700 15px Inter,system-ui,sans-serif; color:var(--texto); line-height:1.3; } .ptr .ptc3 .ptd{ font:500 12.5px Inter,system-ui,sans-serif; color:var(--sec); }
.ptr .ptc3 .ptq{ font-size:12px; color:var(--ter); margin-top:8px; }
.ptr .ptpg{ display:flex; align-items:center; gap:10px; margin-top:10px; } .ptr .ptpg>span{ flex:1; height:6px; border-radius:3px; background:var(--linha); overflow:hidden; } .ptr .ptpg i{ display:block; height:100%; background:#5FA87A; border-radius:3px; }
.ptr .ptpg small{ font-size:11.5px; color:var(--ter); white-space:nowrap; }
.ptr .ptc3 .ptf{ display:flex; align-items:center; gap:8px; margin-top:12px; }
.ptr .ptf button{ font:600 12.5px Inter,system-ui,sans-serif; border-radius:999px; padding:6px 14px; cursor:pointer; background:none; border:1px solid var(--linha2); color:var(--sec); }
.ptr .ptf .ptfa{ font:600 12.5px Inter,system-ui,sans-serif; border-radius:999px; padding:6px 14px; border:1px solid var(--linha2); color:var(--sec); text-decoration:none; }
.ptr .ptf button.ok{ background:var(--texto); color:var(--sup); border-color:var(--texto); } .ptr .ptf .ptmb i{ font-style:normal; font-size:10px; margin-left:2px; } .ptr .ptf .ptmb.on{ color:var(--texto); border-color:var(--sec); }
.ptr .ptmw{ position:relative; } .ptr .ptc3{ position:relative; } .ptr .ptc3:has(.ptmn){ z-index:40; } .ptr .pcgrid{ overflow:visible; } .ptr .pcp.on{ overflow:visible; } .ptr .pcl .ptf{ flex-wrap:wrap; row-gap:6px; } .ptr .pt-agu{ opacity:.45; cursor:not-allowed; display:inline-flex; flex-direction:column; align-items:center; line-height:1.05; } .ptr .pt-agu i{ font:600 9.5px Inter,system-ui,sans-serif; font-style:normal; text-transform:lowercase; } .ptr .ptmn{ position:absolute; z-index:30; left:0; top:calc(100% + 6px); min-width:230px; background:var(--sup2); border:1px solid var(--linha2); border-radius:12px; padding:6px; display:grid; gap:1px; box-shadow:0 12px 30px rgba(0,0,0,.35); }
.ptr .ptmn small{ font:700 9.5px Inter,system-ui,sans-serif; letter-spacing:.1em; text-transform:uppercase; color:var(--ter); padding:7px 10px 3px; }
.ptr .ptmn button,.ptr .ptmn a{ all:unset; cursor:pointer; display:flex; flex-direction:column; padding:7px 10px; border-radius:8px; font:600 13px Inter,system-ui,sans-serif; color:var(--texto); }
.ptr .ptmn button:hover,.ptr .ptmn a:hover{ background:var(--linha); } .ptr .ptmn i{ font:400 11.5px Inter,system-ui,sans-serif; font-style:normal; color:var(--ter); }
.ptr .ptmn .off{ opacity:.4; cursor:not-allowed; } .ptr .ptmn hr{ border:0; border-top:1px solid var(--linha); margin:4px 2px; } .ptr .ptmn .ptdel{ color:#E07A70; }
.ptr .ptc3.cons{ border-style:solid; border-color:var(--sec); background:var(--sup); }
.ptr .ptrdia.hoje>b{ color:#E2AE45; }
.ptr .odpr{ margin-top:18px; border-top:1px solid var(--linha); padding-top:12px; } .ptr .odpr h3{ display:flex; align-items:baseline; flex-wrap:wrap; gap:4px 10px; margin:0 0 8px; cursor:pointer; font:700 15px Inter,system-ui,sans-serif; color:var(--texto); }
.ptr .odpr h3 i{ font-style:normal; font-size:11px; color:var(--ter); width:12px; } .ptr .odpr h3 small{ font:400 12.5px Inter,system-ui,sans-serif; color:var(--ter); }
.ptr .prvc{ border-style:dashed; background:transparent; } .ptr .ptcons{ border-color:var(--sec); } .ptr .prvc .pte{ color:var(--ter); }
@media (max-width:700px){ .ptr .odr{ padding-left:14px; } .ptr .odrv{ grid-template-columns:1fr; gap:2px; } } .ptr .odi{ display:grid; grid-template-columns:18px 96px minmax(0,1fr) 190px; gap:10px; align-items:center; background:var(--sup2); border:1px solid var(--linha); border-radius:10px; padding:8px 11px; cursor:pointer; }
.ptr .odi.on{ border-color:var(--ok); background:var(--okb); } .ptr .odi.dogab{ box-shadow:inset 4px 0 0 #1FA83A; } .ptr .odi b{ font-size:12px; color:var(--texto); }
.ptr .odt{ font-size:12.5px; color:var(--texto); line-height:1.35; display:grid; gap:2px; } .ptr .odt small{ font-size:11px; color:var(--ter); }
.ptr .ods{ font-size:11.5px; color:var(--sec); display:grid; gap:2px; } .ptr .ods small{ font-size:10.5px; color:var(--ter); }
@media (max-width:700px){ .ptr .odi{ grid-template-columns:18px minmax(0,1fr); } .ptr .odi b{ grid-column:2; } .ptr .odt,.ptr .ods{ grid-column:2; } }
.ptr .ptb .tv{ display:inline-grid; place-items:center; padding:4px 10px; } .ptr .ptb .tv svg{ width:16px; height:16px; } .ptr .ptb .tv.yt{ padding:3px 8px; }
.ptr .ptb .ok,.ptr .ptrbt .ok,.ptrm .ok{ background:var(--texto); color:var(--sup); border-color:var(--texto); }
.ptr .ptrbt{ display:flex; gap:8px; margin:0 0 12px; } .ptr .ptrbt button,.ptr .ptrpdf{ font:600 12.5px Inter,system-ui,sans-serif; border:1px solid var(--linha2); background:var(--sup3); color:var(--texto); border-radius:999px; padding:7px 14px; cursor:pointer; }
@media (max-width:700px){ .ptr .prv{ grid-template-columns:70px minmax(0,1fr); } .ptr .prvn,.ptr .prv .ptb{ grid-column:2; } }
.ptrm{ position:fixed; inset:0; z-index:90; background:rgba(10,14,12,.55); display:grid; place-items:start center; overflow:auto; padding:40px 12px; }
.ptrmc{ width:min(860px,100%); background:var(--sup); color:var(--texto); border:1px solid var(--linha); border-radius:16px; box-shadow:0 30px 80px rgba(0,0,0,.45); font:13px Inter,system-ui,sans-serif; }
.ptrmh{ display:flex; justify-content:space-between; align-items:center; padding:14px 18px; border-bottom:1px solid var(--linha); } .ptrmh b{ font-size:15px; } .ptrmh button{ background:none; border:0; color:var(--sec); font-size:16px; cursor:pointer; }
.ptrmf{ display:grid; grid-template-columns:minmax(0,2fr) 150px 110px; gap:10px; padding:14px 18px 4px; } .ptrmf .lg{ grid-column:1 / -1; }
.ptrmf label{ display:grid; gap:4px; font-size:10.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color:var(--ter); }
.ptrm input,.ptrm select{ font:400 13px Inter,system-ui,sans-serif; background:var(--sup2); color:var(--texto); border:1px solid var(--linha2); border-radius:8px; padding:7px 9px; min-width:0; }
.ptrgs{ display:grid; gap:10px; padding:10px 18px; }
.ptrg{ border:1px solid var(--linha); border-radius:12px; padding:10px; background:var(--sup2); }
.ptrgh{ display:flex; align-items:center; gap:8px; margin-bottom:8px; } .ptrgh span{ font-size:10px; font-weight:800; letter-spacing:.12em; text-transform:uppercase; color:var(--ter); } .ptrgh input{ flex:1; }
.ptrgh button,.ptri button{ background:none; border:0; color:var(--ter); cursor:pointer; font-size:13px; }
.ptri{ display:grid; grid-template-columns:96px minmax(0,1fr) auto auto; gap:8px; align-items:center; padding:5px 2px; border-top:1px solid var(--linha); font-size:12px; }
.ptri b{ font-size:11.5px; } .ptri span{ color:var(--sec); overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; } .ptri em{ color:var(--ter); }
.ptri .dvc{ display:flex; gap:4px; align-items:center; font-size:11px; color:var(--ter); }
.ptrq{ position:relative; margin-top:6px; } .ptrq input{ width:100%; box-sizing:border-box; }
.ptrqr{ display:grid; } .ptrqr button{ display:grid; grid-template-columns:96px minmax(0,1fr); gap:8px; text-align:left; background:var(--sup); border:1px solid var(--linha); border-top:0; padding:6px 9px; cursor:pointer; color:var(--texto); font:12px Inter,system-ui,sans-serif; }
.ptrqr button:hover{ background:var(--sup3); } .ptrqr span{ color:var(--sec); overflow:hidden; white-space:nowrap; text-overflow:ellipsis; } .ptrqr i{ font-size:12px; color:var(--ter); padding:6px 2px; }
.ptrmais{ margin:0 18px; font:600 12px Inter,system-ui,sans-serif; background:none; border:1px dashed var(--linha2); color:var(--sec); border-radius:8px; padding:7px 14px; cursor:pointer; }
.ptrmb{ display:flex; align-items:center; gap:8px; justify-content:flex-end; padding:14px 18px; border-top:1px solid var(--linha); margin-top:12px; } .ptrmb span{ margin-right:auto; color:var(--ter); }
.ptrmb button{ font:600 13px Inter,system-ui,sans-serif; border:1px solid var(--linha2); background:none; color:var(--texto); border-radius:999px; padding:8px 16px; cursor:pointer; } .ptrmb button[disabled]{ opacity:.4; }
@media (max-width:700px){ .ptrmf{ grid-template-columns:1fr 1fr; } .ptrmf label:first-child{ grid-column:1 / -1; } .ptri{ grid-template-columns:80px minmax(0,1fr) auto; } .ptri .dvc{ grid-column:2; } }`;
  document.head.appendChild(st); })();
