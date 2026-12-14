// Conferidor lógico dos relatórios das comissões e dos parlamentares (14/12/2026, pedido do usuário: "estou inseguro a
// respeito dos resultados, conseguimos pensar em alguma atividade de revisão lógica?"). Roda DENTRO de
// painel/comissoes-relatorio.html (usa as mesmas funções que desenham os relatórios), aberto com ?conferir=1.
// Testa regras que nunca podem falhar e lista cada divergência (deputado, comissão, proposição). Nada é gravado.
// Também usado antes de gerar os PDFs (scratchpad pdfs.py): se houver ERRO, os PDFs não saem.
// Níveis: ERRO = impossível pela lógica; AVISO = fontes diferentes contando diferente (precisa de decisão); CASO = caso
// difícil para o usuário julgar.
async function conferirRelatorios() {
  const ks = D.comissoes.map((c) => c.chave);
  await Promise.all(ks.map((k) => PROPC[k] ? 0 : fetch(`../dados/painel/comissoes-props/${k}.json?h=${Date.now()}`).then((r) => r.ok ? r.json() : { L: [] }).then((j) => { PROPC[k] = j.L || []; }).catch(() => { PROPC[k] = []; })));
  const ANT = new Set(ANOS), B = BIENIO(), out = [], add = (nv, regra, onde, txt) => out.push({ nv, regra, onde, txt });
  const recorte = (an) => { ANOS = new Set(an); return { T: dadosDest(), an }; };
  const snap = {};
  for (const an of [...B.map((a) => [a]), B]) {
    const { T } = recorte(an), lab = an.join("+");
    snap[lab] = {};
    for (const o of T.dep) {
      const R = quadrosMembro(o), S = snap[lab][o.d] = { rel: o.rel, rc: R.rc, rl: R.rl, pres: R.pres, ev: o.ev.length, presR: o.presR, c: {} };
      const RE = D.relatorias_elegis?.[o.d] || {};
      for (const q of R.Q) { const k = q.x.c.chave, nm = `${o.d} · ${q.x.c.nome} · ${lab}`, L = q.minhas || [];
        S.c[k] = { rc: q.m.rc, rl: q.m.rl, pres: q.pres, reun: q.x.r.reun, n: L.length, lei: L.filter((y) => y.lei).length };
        if (q.m.rl > q.m.rc) add("ERRO", "Pareceres dados maior que relatorias recebidas", nm, `${q.m.rl} pareceres > ${q.m.rc} recebidas`);
        if (q.pres > q.x.r.reun) add("ERRO", "Presença maior que as reuniões da comissão", nm, `${q.pres} presenças > ${q.x.r.reun} reuniões`);
        const lei = L.filter((y) => y.lei).length; if (lei > L.length) add("ERRO", "Leis maior que as proposições relatadas", nm, `${lei} > ${L.length}`);
        if (q.m.rc !== L.length) add("AVISO", "Quadro 'relatorias recebidas' diferente da lista embaixo dele", nm, `quadro ${q.m.rc} · lista ${L.length}`);
        const lv = L.filter((y) => y.pv).length; if (q.m.rl !== lv) add("AVISO", "Quadro 'pareceres dados' diferente das proposições da lista com voto", nm, `quadro ${q.m.rl} · com voto na lista ${lv}`);
        const re = an.reduce((s, a) => s + (RE[k]?.[a] || 0), 0); if (re !== q.m.rc) add("AVISO", "Tabela 'Relatorias por comissão' diferente do quadro da comissão", nm, `tabela ${re} · quadro ${q.m.rc}`);
        const vis = new Map(); L.forEach((y) => vis.set(y.cod, (vis.get(y.cod) || 0) + 1)); [...vis].filter(([, n]) => n > 1).forEach(([c, n]) => add("ERRO", "Proposição repetida na lista", nm, `${c} aparece ${n} vezes`));
        L.forEach((y) => { const p = `${nm} · ${y.cod}`;
          if (y.lei && !y.ln) add("AVISO", "Virou lei sem o número da lei", p, "etiqueta sai 'Aprovado · virou lei'");
          if (y.lei && !y.pv && !y.sub) add("CASO", "Virou lei sem parecer deste relator na comissão", p, "a lei saiu sem voto dele registrado nesta comissão (parecer em plenário? avocada?)");
          if (y.arq && !y.pv && !y.sub) add("CASO", "Arquivada antes do parecer deste relator", p, ""); });
        if (q.x.r.reun && !q.pres && q.x.c && (q.x.c.membros || []).concat([q.x.c.presidente, q.x.c.vice]).includes(o.d)) add("CASO", "Membro sem nenhuma presença registrada", nm, `${q.x.r.reun} reuniões da comissão e nenhuma presença (entrou depois? suplente? licença?)`);
      }
      if (R.Q.filter((q) => q.cg).length !== o.cargos.length) add("ERRO", "Comissões em que atua diferente dos quadros de membro", `${o.d} · ${lab}`, `${o.cargos.length} na tabela · ${R.Q.filter((q) => q.cg).length} quadros`);
      if (R.rc !== o.rel) add("AVISO", "Total de relatorias da capa diferente da soma dos quadros", `${o.d} · ${lab}`, `capa ${o.rel} · soma dos quadros ${R.rc}`);
    }
    // comissão × membro: tabela de relatorias dos membros no relatório da comissão vs. lista de proposições da comissão
    for (const x of T.com) { const k = x.c.chave, L = PROPC[k] || [];
      for (const m of relMembros(x.c)) { const n = L.filter((y) => { const d1 = (y.rs || (y.rel ? [[y.rel, y.d]] : [])).filter(([r]) => mesmo(r, m.d)).map((z) => z[1]).filter(Boolean).sort()[0]; return d1 && an.includes(String(d1).slice(0, 4)); }).length;
        if (m.rc !== n) add("AVISO", "Relatório da comissão: relatorias do membro diferente da lista de proposições", `${x.c.nome} · ${m.d} · ${lab}`, `tabela ${m.rc} · lista ${n}`);
        if (m.rl > m.rc) add("ERRO", "Relatório da comissão: relatadas maior que recebidas", `${x.c.nome} · ${m.d} · ${lab}`, `${m.rl} > ${m.rc}`); }
      const semRel = L.filter((y) => !y.rel && (!y.d || an.includes(String(y.d).slice(0, 4)))).length; if (semRel) add("CASO", "Proposições da comissão sem relator", `${x.c.nome} · ${lab}`, `${semRel} proposições sem relator na lista`);
    }
  }
  // períodos: 2025 + 2026 = biênio
  const bl = B.join("+");
  for (const d of Object.keys(snap[bl])) { const s = (a, f) => f(snap[a]?.[d] || {}) || 0;
    for (const [f, t] of [[(x) => x.rel, "relatorias"], [(x) => x.rc, "relatorias recebidas"], [(x) => x.rl, "pareceres dados"], [(x) => x.pres, "presenças"], [(x) => x.ev, "eventos"], [(x) => x.presR, "reuniões presididas"]]) {
      const soma = B.reduce((z, a) => z + s(a, f), 0), bi = s(bl, f); if (soma !== bi) add("ERRO", "2025 + 2026 diferente do biênio", `${d}`, `${t}: ${B.map((a) => s(a, f)).join(" + ")} = ${soma}, biênio ${bi}`); } }
  ANOS = ANT;
  return out;
}
async function telaConferir() {
  const el = document.getElementById("doc"); el.innerHTML = `<div class="vz">Conferindo os relatórios…</div>`;
  const L = await conferirRelatorios(), nv = ["ERRO", "AVISO", "CASO"], cor = { ERRO: "#C62828", AVISO: "#B26A00", CASO: "#5B6670" };
  const por = {}; L.forEach((x) => { const k = x.nv + "|" + x.regra; (por[k] = por[k] || []).push(x); });
  window.CONFERIR = { n: L.length, erros: L.filter((x) => x.nv === "ERRO").length, L };
  el.innerHTML = `<div class="dr"><h2 style="font:800 22px Montserrat,Inter,sans-serif;margin:0 0 6px">Conferência lógica dos relatórios</h2>
    <p class="dr-p">${nv.map((n) => `<b style="color:${cor[n]}">${L.filter((x) => x.nv === n).length} ${n.toLowerCase()}${L.filter((x) => x.nv === n).length === 1 ? "" : "s"}</b>`).join(" · ")} — biênio ${BIENIO().join("–")}, cada ano e o biênio somado.</p>
    <p class="dr-nt">ERRO: impossível pela lógica (bloqueia os PDFs). AVISO: duas fontes contando diferente o mesmo número. CASO: situação que pede a sua decisão.</p>
    ${Object.entries(por).sort((a, b) => nv.indexOf(a[0].split("|")[0]) - nv.indexOf(b[0].split("|")[0]) || b[1].length - a[1].length).map(([k, X]) => `<details class="pg-d" style="margin-top:14px"><summary><b style="color:${cor[X[0].nv]}">${X[0].nv}</b> · ${e(X[0].regra)} <small>${X.length}</small></summary>
      <table class="dr-t"><tbody>${X.map((x) => `<tr><td>${e(x.onde)}</td><td>${e(x.txt)}</td></tr>`).join("")}</tbody></table></details>`).join("") || `<p class="dr-p">Nenhuma divergência.</p>`}
    <div id="conferir-fim" data-erros="${window.CONFERIR.erros}" data-total="${L.length}"></div></div>`;
}
