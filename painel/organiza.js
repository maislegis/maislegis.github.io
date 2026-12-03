/* Organização por usuário (03/12/2026, migração 139): títulos e subtítulos ganham uma alça à esquerda (⋮⋮) para arrastar e mudar
   a posição, com mouse e toque (mesma técnica das alças da pauta digital, painel/pauta.html). A ordem de cada usuário fica salva
   na conta (gab_ordem_salvar → gab_preferencias.ordem, vale em qualquer aparelho) com cópia neste navegador (localStorage).
   A ordem padrão continua a das decisões do site (ex.: ALESC por último; Controle de Recursos 1º bloco do Administrativo):
   quem nunca arrastou vê a ordem padrão, e item novo que ainda não está na ordem salva fica na posição padrão.
   Uso: slOrg.ligar(contêiner, chave, seletorDosItens, chaveDoItem(el), cabeçalhoDoItem(el)) depois de cada desenho. */
(function () {
  const LS = "sl_ordem", CSS_ID = "slOrgCss";
  let ORD = {}; try { ORD = JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) { ORD = {}; }
  const REG = []; // contêineres ligados, para reaplicar quando a ordem da conta chegar
  const cli = () => (typeof supabaseClient !== "undefined" && supabaseClient) ? supabaseClient : null;
  const sess = async () => { const c = cli(); if (!c) return null; try { return (await c.auth.getSession()).data.session; } catch (e) { return null; } };
  (async () => { const s = await sess(); if (!s) return; try { const r = await cli().rpc("gab_ordem_ler"); if (r.data && typeof r.data === "object") { ORD = r.data; try { localStorage.setItem(LS, JSON.stringify(ORD)); } catch (e) {} REG.forEach((g) => aplicar(g)); } } catch (e) {} })();
  let tSalvar = null;
  const salvar = () => { try { localStorage.setItem(LS, JSON.stringify(ORD)); } catch (e) {}
    clearTimeout(tSalvar); tSalvar = setTimeout(async () => { const s = await sess(); if (!s) return; try { await cli().rpc("gab_ordem_salvar", { p: ORD }); } catch (e) {} }, 600); };
  function css() { if (document.getElementById(CSS_ID)) return; const st = document.createElement("style"); st.id = CSS_ID;
    st.textContent = `.alc{display:inline-grid;place-items:center;width:20px;height:26px;margin:0 4px 0 -4px;color:#7E848A;cursor:grab;touch-action:none;border-radius:6px;-webkit-user-select:none;user-select:none;vertical-align:middle;flex:none;font-size:13px;line-height:1;opacity:.55;transition:opacity .15s}
      .alc:hover{opacity:1;background:rgba(127,127,127,.14)} .org-arr{opacity:.85;outline:1px dashed rgba(127,127,127,.6);outline-offset:2px} body.org-arr-on{cursor:grabbing;-webkit-user-select:none;user-select:none}
      @media print{.alc{display:none!important}}`;
    document.head.appendChild(st); }
  const itens = (g) => [...g.cont.children].filter((x) => x.matches(g.sel));
  // reordena os itens que estão na ordem salva, dentro das posições que eles ocupam; os demais ficam onde estão
  function aplicar(g) { if (!g.cont.isConnected) return; const L = ORD[g.chave]; if (!Array.isArray(L) || !L.length) return;
    const I = itens(g), conh = I.filter((x) => L.includes(g.key(x))); if (conh.length < 2) return;
    const alvo = [...conh].sort((a, b) => L.indexOf(g.key(a)) - L.indexOf(g.key(b)));
    if (alvo.every((x, i) => x === conh[i])) return;
    const marc = conh.map((x) => { const m = document.createComment("o"); x.before(m); return m; });
    marc.forEach((m, i) => { m.replaceWith(alvo[i]); }); }
  function ligar(cont, chave, sel, key, cab) { if (!cont) return; css();
    let g = REG.find((x) => x.cont === cont && x.chave === chave); if (!g) { g = { cont, chave, sel, key, cab }; REG.push(g); for (let i = REG.length - 1; i >= 0; i--) if (!REG[i].cont.isConnected) REG.splice(i, 1); }
    itens(g).forEach((el) => { const h = cab(el); if (!h || h.querySelector(":scope > .alc")) return;
      const a = document.createElement("span"); a.className = "alc"; a.title = "Arrastar para mudar a posição"; a.textContent = "⋮⋮"; a.setAttribute("aria-hidden", "true"); h.prepend(a); });
    aplicar(g); }
  // arrastar: pointerdown na alça, move entre irmãos do mesmo contêiner, solta e grava
  let DR = null;
  document.addEventListener("pointerdown", (ev) => { const h = ev.target.closest && ev.target.closest(".alc"); if (!h) return;
    const g = REG.find((x) => x.cont.isConnected && itens(x).some((el) => el.contains(h))); if (!g) return;
    const el = itens(g).find((x) => x.contains(h)); ev.preventDefault(); ev.stopPropagation();
    DR = { g, el, mov: false }; try { h.setPointerCapture(ev.pointerId); } catch (e) {} el.classList.add("org-arr"); document.body.classList.add("org-arr-on"); }, true);
  document.addEventListener("pointermove", (ev) => { if (!DR) return; ev.preventDefault();
    const sibs = itens(DR.g).filter((x) => x !== DR.el);
    for (const s of sibs) { const r = s.getBoundingClientRect(); if (ev.clientY < r.top || ev.clientY > r.bottom) continue;
      const depois = ev.clientY > r.top + r.height / 2; if (depois ? s.nextElementSibling === DR.el : s.previousElementSibling === DR.el) break;
      const V = sibs.concat(DR.el), A = new Map(V.map((x) => [x, x.getBoundingClientRect().top]));
      depois ? s.after(DR.el) : s.before(DR.el); DR.mov = true;
      V.forEach((x) => { const dy = A.get(x) - x.getBoundingClientRect().top; if (dy && x.animate) x.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" }); });
      break; }
    if (ev.clientY < 70) scrollBy(0, -14); else if (ev.clientY > innerHeight - 70) scrollBy(0, 14); }, true);
  const fim = () => { if (!DR) return; const d = DR; DR = null; d.el.classList.remove("org-arr"); document.body.classList.remove("org-arr-on"); if (!d.mov) return;
    ORD[d.g.chave] = itens(d.g).map(d.g.key).filter(Boolean); salvar(); };
  document.addEventListener("pointerup", fim, true); document.addEventListener("pointercancel", fim, true);
  // a alça não abre nem fecha o título
  document.addEventListener("click", (ev) => { if (ev.target.closest && ev.target.closest(".alc")) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  window.slOrg = { ligar };
})();
