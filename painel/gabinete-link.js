// Gabinete › Controle de Recursos › Link (03/12/2026, migração 140; protótipo aprovado em prototipos/link-recursos). O gestor do
// gabinete (Responsável) ou o administrador escolhe o recorte (anos, origem, função, instrumento, região, líder) e as etiquetas
// (Ranking, Top 3, Comparação, Cidades, R$ × voto, Coluna Líder, Selos do top 3, fotos de quem mais destinou, lente do mapa) e gera um endereço público SEM LOGIN (painel/recursos.html?c=),
// no esquema da pauta online. O link guarda um RETRATO do dia: as linhas do Controle sem campos internos (status vira a etapa
// pública, sem processo, observações e contatos; do contato só o nome do líder) e o top 3 de cada ano. Lista os links do
// gabinete com acessos, copiar, abrir e desativar. Usa os globais de gabinete.js (MEU, PARL, BASE, TODAS, S, ADM, PAPEL, lerTodas,
// casaDep, sigla, etapasStatus, instrSig, objAtual, contato, norm, esc, modal) e de gabinete-loa.js (LOA, loaCarregar, loaN).
const LK_FUN = [["Saúde", /sa[uú]de/i], ["Educação", /educa/i], ["FUNDAM", /fundam/i], ["Infraestrutura", /infra|mobil/i], ["Agricultura", /agric/i], ["Segurança", /segur/i], ["Social", /social|assist/i]];
const LK_ORI = { "EI-AN": "Emenda impositiva (LOA)", "EI-EX": "Excesso de receita", "EI-0,55": "Adicional 0,55%", "EI-BC": "Bancada regional", CS: "Convênio simplificado", CONV: "Convênio", OUT: "Outros" };
const LK_INSTR = { TE: "Transferência especial", CO: "Convênio", CS: "Convênio simplificado", ED: "Execução direta" };
const lkOri = (o) => { const s = sigla(o) || ""; return s.startsWith("EI") ? s.replace(" - ", "-") : s === "CS" || s === "CONV" ? s : "OUT"; };
const lkFun = (f) => (LK_FUN.find((x) => x[1].test(f || "")) || [f || "Outra"])[0];
// texto que acompanha o link convite (o gestor pode editar na janela antes de copiar; o link entra no fim)
const LK_CONVITE = `Olá!

Te convido a conhecer o relatório dinâmico das emendas impositivas.

+ dinâmico + simples + atualizado

- Todas as emendas
- Detalhes por município, ranking e dados estratégicos
- R$ x voto
- Compare`;
const lkGere = () => typeof PAPEL !== "undefined" && PAPEL === "responsavel";

// retrato: linhas do Controle do gabinete aberto + top 3 de cada ano (LOA 2027 pelo parecer; 2023-2026 pelo Portal)
async function lkRetrato() {
  await lerTodas(); const ix = {}; BASE.mun.forEach((m, i) => { ix[norm(m.n)] = i; });
  let PAR = null, nomeDep = null;
  if (typeof loaCarregar === "function") { await loaCarregar(); if (LOA.L) { PAR = LOA.L; const m = PAR.find((x) => loaN(x.dep) === loaN(PARL.u)); nomeDep = m ? m.dep : null; } }
  const DOCS = new Map((TODAS || []).filter((e) => e.k && e.doc).map((e) => [e.k, String(e.doc)]));
  const usados = new Set(), sim = (a, b) => { const A = new Set(norm(a).split(/\W+/)); return norm(b).split(/\W+/).filter((t) => t.length > 3 && A.has(t)).length; };
  const r = MEU.map((x) => { const mi = ix[norm(x.municipio || "")] ?? -1; let n = /^\d+$/.test(String(x.numero || "")) ? +x.numero : null;
    if (n == null && +x.ano === 2027 && PAR && nomeDep) { const c = PAR.filter((p) => p.dep === nomeDep && !usados.has(p.n) && Math.abs(p.v - (+x.valor || 0)) < 1 && (mi < 0 ? !p.assoc : norm(p.mun) === norm(x.municipio)));
      const b = c.sort((a, z) => sim(z.obj, x.objeto) - sim(a.obj, x.objeto))[0]; if (b) { n = b.n; usados.add(b.n); } }
    const st = etapasStatus(x.status_manual).t, md = instrSig(x.modalidade);
    const lid = [...new Set([...contato(x, "lider").map((c) => c.nome), ...(x.lideranca ? [x.lideranca] : [])].filter(Boolean).map((s) => String(s).trim()))].join(", ");
    const doc = n != null && +x.ano <= 2026 ? (DOCS.get(`${+x.ano}-${String(n).padStart(6, "0")}`) || "") : "";   // CNPJ do Portal, para a busca
    return [+x.ano || 0, n, mi, objAtual(x).replace(/\s+/g, " ").trim(), x.funcao || "", LK_INSTR[md] ? md : "", Math.round((+x.valor || 0) * 100) / 100, lkOri(x.origem), st === "—" ? "Indicada" : st, String(x.beneficiario || "").slice(0, 140), lid, doc, String(x.justificativa || "").replace(/\s+/g, " ").trim().slice(0, 2000)]; });   // [12] justificação do Espelho (14/12/2026)
  const top = {}, rank = (lin, eu) => { const M = new Map(); lin.forEach(([dep, mi, v]) => { if (mi == null || mi < 0) return; const m = M.get(mi) || new Map(); m.set(dep, (m.get(dep) || 0) + v); M.set(mi, m); });
    const o = {}; M.forEach((m, mi) => { const A = [...m].sort((a, b) => b[1] - a[1]), p = A.findIndex((a) => eu(a[0])); if (p >= 0 && p < 3) o[mi] = [p + 1, Math.round(A.reduce((s, a) => s + a[1], 0)), A.length, A.slice(0, 3).map((a) => [a[0], Math.round(a[1])])]; }); return o; };
  const meus = casaDep(PARL);
  [2023, 2024, 2025, 2026].forEach((a) => { top[a] = rank((TODAS || []).filter((e) => e.ano === a).map((e) => [e.dep, e.mi, e.v || 0]), (d) => meus.has(d)); });
  if (PAR && nomeDep) top[2027] = rank(PAR.filter((p) => p.assoc).map((p) => [p.dep, ix[norm(p.mun)], p.v]), (d) => d === nomeDep);
  return { dep: { u: PARL.u, p: PARL.p, n: PARL.n }, r, top, comp: await lkComp(ix, PAR) };
}

// comparação e fotos (Comparação; "Quem mais destinou ≥ R$ 1 mi" no mapa): o que CADA deputado destinou em cada ano e município.
// 2023-2026: Portal da Transparência SC (emendas ativas); 2027: parecer da LOA. Bancadas ficam de fora. Os nomes do Portal (civis)
// e da LOA (de urna) viram um deputado só pela tabela dados/painel/deputados-emendas.json (nome, partido e foto em dados/fotos),
// gerada por prototipos/link-recursos/ferr/comp.py; nome que não estiver lá entra com o próprio nome e sem foto.
// Saída: dp = [nome, partido, foto]; eu = o deputado do gabinete; tot[ano] = [[dep, valor, emendas, municípios]];
// md[ano][município] = [dep, valor, dep, valor, ...] do maior ao menor (≈ 120 KB; o link inteiro fica perto de 200 KB).
async function lkComp(ix, PAR) {
  let M; try { M = await (await fetch("../dados/painel/deputados-emendas.json?cb=1")).json(); } catch (e) { return null; }
  const dp = M.dp.map((x) => x.slice()), nomes = { ...M.nomes };
  const idx = (n) => { if (n in nomes) return nomes[n]; if (/^BANCADA/.test(norm(n))) return (nomes[n] = -1); let k = dp.findIndex((x) => norm(x[0]) === norm(n)); if (k < 0) { dp.push([n, "", null]); k = dp.length - 1; } return (nomes[n] = k); };
  const lin = {}; (TODAS || []).forEach((e) => { if (e.sit && e.sit !== "Ativo") return; (lin[e.ano] = lin[e.ano] || []).push([e.dep, e.mi, +e.v || 0]); });
  (PAR || []).forEach((p) => { (lin[2027] = lin[2027] || []).push([p.dep, p.assoc ? ix[norm(p.mun)] : null, +p.v || 0]); });
  const tot = {}, md = {};
  Object.entries(lin).forEach(([a, L]) => { const T = new Map(), Mm = new Map();
    L.forEach(([dep, mi, v]) => { const d = idx(dep); if (d < 0) return; const t = T.get(d) || [0, 0, new Set()]; t[0] += v; t[1]++; if (mi != null && mi >= 0) { t[2].add(mi); const m = Mm.get(mi) || new Map(); m.set(d, (m.get(d) || 0) + v); Mm.set(mi, m); } T.set(d, t); });
    tot[a] = [...T].map(([d, t]) => [d, Math.round(t[0]), t[1], t[2].size]).sort((x, y) => y[1] - x[1]);
    md[a] = {}; Mm.forEach((m, mi) => { md[a][mi] = [...m].sort((x, y) => y[1] - x[1]).flatMap(([d, v]) => [d, Math.round(v)]); }); });
  const foto = `sc-2026/estadual/${PARL.n}.jpg`; let eu = dp.findIndex((x) => x[2] === foto); if (eu < 0) eu = dp.findIndex((x) => norm(x[0]) === norm(PARL.u));
  return { dp, eu, tot, md };
}

async function lkLista() { const { data, error } = await supabaseClient.from("gab_rec_links").select("id,token,titulo,ativo,acessos,ult_acesso,criado_em").eq("parlamentar", PARL.n).order("criado_em", { ascending: false }).limit(60);
  if (error) throw error; return data || []; }
const lkUrl = (t) => location.origin + location.pathname.replace(/[^/]*$/, "") + "recursos.html" + (t ? "?c=" + t : "");
const lkData = (s) => s ? new Date(s).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).replace(",", " às") : "";

async function linkAbrir() {
  const anos = [...new Set(MEU.map((x) => +x.ano).filter(Boolean))].sort((a, b) => b - a);
  const tem = (f) => (v) => MEU.some((x) => f(x) === v);
  const regs = [...new Set(MEU.map((x) => { const m = BASE.mun.find((b) => norm(b.n) === norm(x.municipio || "")); return m ? m.assoc || "" : "Estado"; }).filter(Boolean))].sort((a, b) => (a === "Estado") - (b === "Estado") || a.localeCompare(b));
  const lids = [...new Set(MEU.flatMap((x) => contato(x, "lider").map((c) => String(c.nome || "").trim())).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const G = [["ano", "Ano", anos.map(String), (v) => v], ["ori", "Origem", Object.keys(LK_ORI).filter(tem((x) => lkOri(x.origem))), (v) => LK_ORI[v]],
    ["fun", "Função", LK_FUN.map((f) => f[0]).filter(tem((x) => lkFun(x.funcao))), (v) => v], ["mod", "Instrumento", Object.keys(LK_INSTR).filter(tem((x) => instrSig(x.modalidade))), (v) => LK_INSTR[v]],
    ["reg", "Região", regs, (v) => v], ["lid", "Líder", lids, (v) => v]];
  // padrão (quem só gera e envia): a LOA do próximo exercício (a que está em votação ou já aprovada; em 12/2026, a LOA 2027),
  // emenda impositiva; sem ela no Controle, o exercício corrente; senão, o ano mais recente. Decisão do usuário, 03/12/2026.
  const exe = new Date().getFullYear(), aIni = anos.includes(exe + 1) ? exe + 1 : anos.includes(exe) ? exe : anos[0], ini = { ano: aIni ? [String(aIni)] : [], ori: ["EI-AN"] };
  const chips = (k, vals, rot) => vals.map((v) => `<label class="rkc"><input type="checkbox" data-lk="${k}" value="${esc(v)}"${(ini[k] || []).includes(v) ? " checked" : ""}><span>${esc(rot(v))}</span></label>`).join("");
  const ET = [["ranking", "Ranking", 1], ["top3", "Top 3", 1], ["cmp", "Comparação", 1], ["cid", "Cidades", 0], ["rpv", "R$ × voto", 1], ["lider", "Coluna Líder", 0], ["selos", "Selos do top 3 no mapa", 1], ["fotos", "Quem mais destinou no mapa (≥ R$ 1 mi)", 1]];
  modal(`<div class="mh"><div><div class="olho">Controle de Recursos</div><h3>Link do Controle</h3></div><button class="x" data-fecha>×</button></div>
    <div class="rkbox"><p class="rkd">Quem recebe o link abre sem login, já no recorte e nas etiquetas marcados aqui, e pode explorar à vontade. O link guarda os números de hoje (não muda sozinho). Cada pessoa mexe na sua própria tela: o que uma marca fica só no navegador dela e não muda a tela de quem também recebeu o link. Não vão: status interno, processo, observações e contatos; do líder, só o nome.</p>
      <div class="rkfast"><p><b>Montar direto no link:</b> gera o link com o recorte e as etiquetas marcados abaixo e abre numa aba nova. Lá você ajusta mapa, filtros e etiquetas e usa o botão Enviar para mandar exatamente aquela tela.</p><button class="btn" id="lkAbre">Gerar e abrir</button></div>
      <div class="rkfast"><p><b>Link convite:</b> o documento limpo, sem nada marcado e sem deputado escolhido. Quem recebe escolhe o parlamentar e vê os dados públicos (Portal da Transparência e LOA 2027); não leva o Controle do gabinete.</p><button class="btn sec" id="lkConv">Copiar convite</button>
        <textarea id="lkConvT" class="rkta" rows="11" aria-label="Texto do convite">${esc(LK_CONVITE)}</textarea></div>
      <label class="rkt"><span>Título</span><input id="lkTit" maxlength="120" value="${esc(ini.ano.length === 1 ? `Emendas de ${ini.ano[0]} · Dep. ${PARL.u}` : `Recursos do mandato · Dep. ${PARL.u}`)}"></label>
      <div class="rkg"><b>Recorte <button type="button" class="rklimpa" data-limpa="lk" title="Desmarcar todo o recorte">Limpar</button></b>${G.map(([k, t, vals, rot]) => vals.length ? `<div class="rkl"><em>${t}</em><div>${chips(k, vals, rot)}</div></div>` : "").join("")}</div>
      <div class="rkg"><b>Etiquetas <button type="button" class="rklimpa" data-limpa="et" title="Desmarcar todas as etiquetas">Limpar</button></b><div class="rkl"><em>Mostrar</em><div>${ET.map(([k, t, on]) => `<label class="rkc"><input type="checkbox" data-et="${k}"${on ? " checked" : ""}><span>${t}</span></label>`).join("")}</div></div>
        <div class="rkl"><em>Lente do mapa</em><div>${[["v", "Recursos"], ["v26", "R$ × voto 2026"], ["var", "R$ × voto 2022/26"]].map(([k, t], i) => `<label class="rkc"><input type="radio" name="lkLen" value="${k}"${i ? "" : " checked"}><span>${t}</span></label>`).join("")}</div></div>
        <div class="rkl"><em>O link leva</em><div><label class="rkc"><input type="radio" name="lkAlc" value="recorte" checked><span>Só o recorte marcado</span></label><label class="rkc"><input type="radio" name="lkAlc" value="todos"><span>Todos os recursos do gabinete, abrindo no recorte</span></label></div></div></div>
      <div class="rkg"><b>Links já gerados</b><div id="lkLs"><p class="rkd">Carregando…</p></div></div></div>
    <div class="mrod"><span class="av" id="lkMsg"></span><button class="btn sec" data-fecha>Fechar</button><button class="btn" id="lkGo">Gerar link</button></div>`, (m) => {
    const msg = (t) => { m.querySelector("#lkMsg").innerHTML = t; };
    m.querySelectorAll("[data-limpa]").forEach((b) => b.onclick = () => m.querySelectorAll(`[data-${b.dataset.limpa}]`).forEach((i) => { i.checked = false; }));
    const pinta = async () => { const box = m.querySelector("#lkLs"); try { const L = await lkLista();
        box.innerHTML = L.length ? L.map((x) => `<div class="rki${x.ativo ? "" : " off"}"><div><b>${esc(x.titulo)}</b><small>${lkData(x.criado_em)} · ${x.acessos} acesso${x.acessos === 1 ? "" : "s"}${x.ult_acesso ? " · último " + lkData(x.ult_acesso) : ""}${x.ativo ? "" : " · desativado"}</small></div>
          ${x.ativo ? `<button class="btn sec" data-cp="${esc(x.token)}">Copiar</button><a class="btn sec" href="${esc(lkUrl(x.token))}" target="_blank" rel="noopener">Abrir</a>${lkGere() ? `<button class="btn sec" data-off="${x.id}">Desativar</button>` : ""}` : (lkGere() ? `<button class="btn sec" data-on="${x.id}">Reativar</button>` : "")}${lkGere() ? `<button class="btn sec" data-del="${x.id}" data-tit="${esc(x.titulo)}" title="Excluir este link de vez">Excluir</button>` : ""}</div>`).join("") : `<p class="rkd">Nenhum link gerado ainda.</p>`; }
      catch (e) { box.innerHTML = `<p class="rkd">Não foi possível ler os links: ${esc(e.message || e)}</p>`; } };
    pinta();
    m.querySelector("#lkLs").onclick = async (e) => { const cp = e.target.closest("[data-cp]"), of = e.target.closest("[data-off]"), on = e.target.closest("[data-on]"), del = e.target.closest("[data-del]");
      // Excluir: apaga o link de vez (quem abrir verá que ele não existe); pede confirmação no padrão ✓ ✕
      if (del) { const ok = typeof confirmaVX === "function" ? await confirmaVX("Excluir este link?", `"${del.dataset.tit}" deixa de existir para sempre; quem abrir verá que ele não existe mais. Isso não pode ser desfeito.`) : confirm("Excluir este link de vez?");
        if (!ok) return; const { error } = await supabaseClient.from("gab_rec_links").delete().eq("id", del.dataset.del); if (error) { msg("Não foi possível excluir: " + esc(error.message)); return; } msg("Link excluído."); pinta(); return; }
      if (cp) { const u = lkUrl(cp.dataset.cp); try { await navigator.clipboard.writeText(u); msg("Link copiado."); } catch (_) { msg(`Copie: <input value="${esc(u)}" style="width:260px" onclick="this.select()">`); } return; }
      if (of || on) { const { error } = await supabaseClient.from("gab_rec_links").update({ ativo: !!on }).eq("id", (of || on).dataset[of ? "off" : "on"]); if (error) { msg("Não foi possível: " + esc(error.message)); return; } msg(on ? "Link reativado." : "Link desativado: quem abrir verá que ele não existe mais."); pinta(); } };
    // Gerar link (com o recorte da janela) ou Gerar e abrir (todos os recursos; abre numa aba para montar a tela lá)
    const gerar = async (b, abrir) => { if (!lkGere()) { msg("Só o gestor do gabinete (Responsável) gera links."); return; }
      const aba = abrir ? window.open("", "_blank") : null; b.disabled = true; msg("Montando o retrato…");
      try { const f = {}; m.querySelectorAll("[data-lk]:checked").forEach((i) => { const k = i.dataset.lk; (f[k] = f[k] || []).push(k === "ano" ? +i.value : i.value); });
        const e2 = [...m.querySelectorAll("[data-et]:checked")].map((i) => i.dataset.et), lente = m.querySelector("[name=lkLen]:checked").value, alc = m.querySelector("[name=lkAlc]:checked").value;
        const dados = await lkRetrato();
        if (alc === "recorte") { const ok = (x) => (!f.ano || f.ano.includes(x[0])) && (!f.ori || f.ori.includes(x[7])) && (!f.fun || f.fun.includes(lkFun(x[4]))) && (!f.mod || f.mod.includes(x[5]))
            && (!f.reg || f.reg.includes(x[2] >= 0 ? BASE.mun[x[2]].assoc || "" : "Estado")) && (!f.lid || x[10].split(",").map((s) => s.trim()).some((l) => f.lid.includes(l)));
          dados.r = dados.r.filter(ok); }
        if (!dados.r.length) throw new Error("o recorte não tem nenhum recurso");
        const titulo = m.querySelector("#lkTit").value.trim() || "Recursos do mandato";
        const { data, error } = await supabaseClient.from("gab_rec_links").insert({ parlamentar: PARL.n, gabinete: PARL.u, titulo, config: { f, e: e2, lente }, dados }).select("token").single();
        if (error) throw error; const u = lkUrl(data.token);
        if (aba) { aba.location.href = u; msg(`Link aberto numa aba nova: <a href="${esc(u)}" target="_blank" rel="noopener">abrir de novo</a>`); }
        else { try { await navigator.clipboard.writeText(u); } catch (_) {} msg(`Link gerado e copiado: <a href="${esc(u)}" target="_blank" rel="noopener">abrir</a>`); }
        pinta(); }
      catch (er) { if (aba) aba.close(); msg("Não foi possível gerar: " + esc(er.message || er)); }
      b.disabled = false; };
    m.querySelector("#lkGo").onclick = (e) => gerar(e.target, false);
    m.querySelector("#lkConv").onclick = async () => { const u = lkUrl(""), t = m.querySelector("#lkConvT").value.trim() + "\n\nAcesse: " + u;
      try { await navigator.clipboard.writeText(t); msg(`Convite copiado, com o link no fim: <a href="${esc(u)}" target="_blank" rel="noopener">abrir a página</a>`); } catch (_) { msg(`Copie: <input value="${esc(u)}" style="width:260px" onclick="this.select()">`); } };
    m.querySelector("#lkAbre").onclick = (e) => gerar(e.target, true);
  });
}
