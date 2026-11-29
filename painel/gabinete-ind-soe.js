// Gabinete · Exportar SOE (29/11/2026). Gera a planilha no padrão do "Testador de Emendas" (SGI), que o SOE importa em
// LOA › Emendas › Impositivas › "Importar do Testador (SGI)", com as duas colunas a mais que usamos desde 28/11 (CNPJ e Razão
// social). O modelo é painel/modelos/testador-soe.xlsx (o arquivo do Testador, já com as colunas e com marcadores %%…%%);
// aqui só se troca o texto do XML (JSZip), para o arquivo ficar idêntico ao que o SOE já aceitou.
// Regras combinadas com o gabinete (29/11/2026):
// · uma linha por emenda ativa da lista (desativada não entra), na ordem do número fixo;
// · emenda que não está "Pronto" vai com "❌PENDÊNCIA " antes do objeto;
// · órgão concedente pela área (Saúde SES, Educação SED, Agricultura SAPE, Infraestrutura SIE, Segurança SSP); FUNDAM pelo
//   órgão do Portfólio quando o objeto bate com ele, senão FUNDO SOCIAL. Saúde nunca entra por FUNDAM;
// · o SOE escolhe a subação deduzida pelo órgão; a cota da Saúde (50%) e a das demais (as outras 50%, saldo único) são
//   conferidas aqui, e o que passar fica avisado para ajuste à mão no SOE. Nada é transmitido: o arquivo só é baixado.
const SOE_ORG = { "Saúde": "SES", "Educação": "SED", "Educação Especial": "SED", "Agricultura": "SAPE", "Infraestrutura e Mobilidade": "SIE", "Segurança Pública": "SSP" };
const SOE_SUB = { SES: "Saúde (014240)", SED: "Educação (014227)", SAPE: "Agricultura (015097)", SIE: "Infraestrutura e Mobili. (015098)", SSP: "Seg. Pública (015100)", "FUNDO SOCIAL": "Fundo Social (015382)" };
const SOE_RECUSA = new Set(["SES", "FUNDAM", "SICOS", "SETUR"]); // FUNDAM, SICOS e SETUR o SOE não reconheceu na importação de 28/11
const SOE_QR = { mun: "Município (Transferência Especial)", ent: "Entidade (Convênio)", est: "Órgão do Estado (Execução Direta)" };
const SOE_TG = { Capital: "obra ou compra (Investimento)", Custeio: "gasto do dia a dia (Custeio)" };
const SOE_PEND = "❌PENDÊNCIA ";
const soeR = (v) => "R$ " + (+v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function soeZip() { if (!window.JSZip) await new Promise((ok, er) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"; s.onload = ok; s.onerror = er; document.head.appendChild(s); }); }
const soeX = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const soeN = (s) => String(s || "").normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
function soeSerial(iso) { // data do Excel no horário de Brasília
  const d = new Date(iso || Date.now()), b = new Date(d.getTime() - 3 * 3600e3);
  return (Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate(), b.getUTCHours(), b.getUTCMinutes(), b.getUTCSeconds()) - Date.UTC(1899, 11, 30)) / 864e5; }

// monta as linhas e a conferência (sem gerar arquivo)
async function soeLinhas(T) {
  const P = await lerPortfolio(), porObj = new Map(P.map((o) => [soeN(o.obj), o])), c = T.cota || {}, disp = +c.disp || 0, qS = disp * (c.saude || .5), qD = disp - qS;
  const it = AD.itens.filter((x) => x.lista_id === T.L.id && cheia(x)).sort((a, b) => (a.num || 1e9) - (b.num || 1e9));
  let aS = 0, aD = 0; const av = { obj: [], org: [], saude: [], demais: [], falta: [] }, porSub = {};
  const R = it.map((x, i) => {
    const n = x.num || i + 1, t = tipoDe(x), ob0 = String(x.objeto || "").trim(), pronto = /pronto/i.test(x.marca || ""), ob = (pronto ? "" : SOE_PEND) + ob0, v = +x.valor || 0;
    const hit = porObj.get(soeN(ob0)), sg = hit ? String(hit.org || "").split(" · ")[0] : "";
    let org = SOE_ORG[x.area] || "";
    if (x.area === "FUNDAM" || !org) org = sg && !SOE_RECUSA.has(sg) ? sg : "FUNDO SOCIAL";
    const sub = SOE_SUB[org] || `${org} (saldo comum das demais)`;
    if (org === "SES") { aS += v; if (aS > qS + .005) av.saude.push(n); } else { aD += v; if (aD > qD + .005) av.demais.push(n); }
    porSub[sub] = (porSub[sub] || 0) + v;
    if (ob.length > 140) av.obj.push(n);
    if (!SOE_SUB[org]) av.org.push(`${n} (${org})`);
    const f = [!x.municipio && t === "mun" ? "município" : "", !v ? "valor" : "", t === "mun" && !x.natureza ? "capital/custeio" : "", !ob0 ? "objeto" : "", !String(x.justificativa || "").trim() ? "justificativa" : "", t === "ent" && String(x.cnpj || "").replace(/\D/g, "").length !== 14 ? "CNPJ" : ""].filter(Boolean);
    if (f.length) av.falta.push(`${n}: ${f.join(", ")}`);
    return { n, mun: x.municipio || "Santa Catarina", qr: SOE_QR[t] || "", org, tg: SOE_TG[x.natureza] || "", v, ob, cmp: t === "mun" ? (hit ? "Consta no Portfólio" : "Diverge: fora do Portfólio") : "Sem Portfólio nesta modalidade",
      j: String(x.justificativa || ""), dt: soeSerial(x.criado_em), cnpj: t === "ent" ? x.cnpj || "" : "", rs: t === "ent" ? x.razao_social || x.beneficiario || "" : "", pend: !pronto };
  });
  return { R, av, porSub, aS, aD, qS, qD, disp };
}

async function soeArquivo(T, R, disp) {
  await soeZip();
  const zip = await JSZip.loadAsync(await (await fetch("modelos/testador-soe.xlsx?v=1")).arrayBuffer());
  const dep = (typeof PARL !== "undefined" && PARL && (PARL.u || PARL.n)) || "", ag = new Date(), dd = (k) => String(k).padStart(2, "0");
  const t = (ref, st, v) => `<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${soeX(v)}</t></is></c>`, nv = (ref, st, v) => `<c r="${ref}" s="${st}"><v>${v}</v></c>`;
  const linhas = R.map((r, k) => { const i = k + 5;
    return `<row r="${i}">${nv("A" + i, 8, r.n)}${t("B" + i, 9, dep)}${t("C" + i, 9, r.mun)}${t("D" + i, 10, r.qr)}${t("E" + i, 10, r.org)}${t("F" + i, 9, r.tg)}${nv("G" + i, 11, r.v)}${t("H" + i, 12, r.ob)}${t("I" + i, 9, r.cmp)}${t("J" + i, 12, r.j)}<c r="K${i}" s="9"/>${nv("L" + i, 13, r.dt)}${t("M" + i, 9, r.cnpj)}${t("N" + i, 12, r.rs)}<c r="O${i}" s="12"/><c r="P${i}" s="15"/></row>`; }).join("");
  const last = 4 + Math.max(1, R.length), sub = `Emendas lançadas por ${dep} · gerado em ${dd(ag.getDate())}/${dd(ag.getMonth() + 1)}/${ag.getFullYear()} às ${dd(ag.getHours())}:${dd(ag.getMinutes())} · SimulaLEGIS · ${R.length} ${R.length === 1 ? "emenda lançada" : "emendas lançadas"}`;
  const troca = async (p, f) => zip.file(p, f(await zip.file(p).async("string")));
  await troca("xl/worksheets/sheet1.xml", (s) => s.replace("%%SUB%%", soeX(sub)).replace("%%ROWS%%", linhas).replace("%%LAST%%", last));
  await troca("xl/tables/table1.xml", (s) => s.split("%%LAST%%").join(last));
  const og = {}; R.forEach((r) => { og[r.org] = (og[r.org] || 0) + r.v; }); const top = Object.entries(og).sort((a, b) => b[1] - a[1]).slice(0, 8);
  await troca("xl/worksheets/sheet3.xml", (s) => { for (let k = 0; k < 8; k++) s = s.replace(`%%O${k}%%`, soeX(top[k] ? top[k][0] : "")); return s.replace("%%LIM%%", disp || 0); });
  return zip.generateAsync({ type: "blob", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

function exportarSOE(T) {
  if (!T || !T.L) return;
  avisoPlan(`<b>Exportar SOE</b><div class="icft" data-soe><p class="mut">Conferindo as emendas…</p></div><div><button class="lk0" data-x>Fechar</button><button class="btnp ibtv" data-soebx disabled>Baixar planilha SOE</button></div><span class="mut" data-msg style="font-size:12px"></span>`, async (w) => {
    const caixa = w.querySelector("[data-soe]"), bx = w.querySelector("[data-soebx]"), msg = w.querySelector("[data-msg]");
    let D; try { D = await soeLinhas(T); } catch (er) { caixa.innerHTML = `<p>Não foi possível conferir: ${esc(er.message || er)}</p>`; return; }
    const { R, av, porSub, aS, aD, qS, qD } = D, pend = R.filter((r) => r.pend).length, ns = (a) => a.map((n) => "nº " + n).join(", ");
    const ali = [
      av.saude.length ? `<li><b>Saúde passa da cota</b> (${soeR(aS)} de ${soeR(qS)}) a partir de ${ns(av.saude)}. O SOE deduz Saúde pelo órgão SES; essas precisam ir para outra subação à mão.</li>` : "",
      av.demais.length ? `<li><b>As demais pastas passam da cota</b> (${soeR(aD)} de ${soeR(qD)}, saldo único) a partir de ${ns(av.demais)}.</li>` : "",
      av.obj.length ? `<li><b>+140 caracteres no objeto</b>, não cabe no SOE: ${ns(av.obj)}.</li>` : "",
      av.org.length ? `<li><b>Órgão do Portfólio, fora das 6 pastas do SOE</b> (FUNDAM): ${av.org.map((s) => "nº " + s).join(", ")}. Confira no "Conferir planilha" do SOE antes de importar.</li>` : "",
      av.falta.length ? `<li><b>Falta preencher</b>: ${av.falta.map((s) => "nº " + s).join("; ")}.</li>` : ""].filter(Boolean).join("");
    caixa.innerHTML = `<p><b>${R.length}</b> emendas, ${soeR(R.reduce((s, r) => s + r.v, 0))}${pend ? ` · <b>${pend}</b> com "❌PENDÊNCIA" no objeto (não estão "Pronto")` : ""}.</p>
      <table class="soet"><tr><th>Subação deduzida</th><th class="r">Total</th></tr>${Object.entries(porSub).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r">${soeR(v)}</td></tr>`).join("")}
      <tr><td><b>Saúde</b> · cota ${soeR(qS)}</td><td class="r">${soeR(aS)}</td></tr><tr><td><b>Demais pastas</b> · cota ${soeR(qD)}</td><td class="r">${soeR(aD)}</td></tr></table>
      ${ali ? `<ul class="soeav">${ali}</ul>` : `<p>Sem pendências de cota, órgão ou objeto.</p>`}
      <p class="mut" style="font-size:12px">No SOE: LOA › Emendas › Impositivas › <b>Importar do Testador (SGI)</b> › Conferir planilha › Importar. O arquivo só cria as emendas; a transmissão continua manual.</p>`;
    bx.disabled = !R.length;
    bx.onclick = async () => { msg.textContent = "Gerando…"; bx.disabled = true;
      try { const b = await soeArquivo(T, R, D.disp), a = document.createElement("a"), hj = new Date();
        a.href = URL.createObjectURL(b); a.download = `SOE-Testador-${String(T.L.apelido || T.L.origem || "lista").replace(/[^\w-]+/g, "_")}-${hj.getFullYear()}-${String(hj.getMonth() + 1).padStart(2, "0")}-${String(hj.getDate()).padStart(2, "0")}.xlsx`;
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); msg.textContent = "Baixado."; }
      catch (er) { msg.textContent = "Não foi possível gerar: " + (er.message || er); }
      bx.disabled = false; };
  });
}
