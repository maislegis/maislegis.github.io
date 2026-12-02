// Leitor das pautas de comissão da ALESC (01/12/2026, Processo legislativo › Pautas e Relatórios).
// Recebe o TEXTO do PDF da pauta (o que a agenda das comissões publica) e devolve a reunião, os relatores e as matérias:
//   { com, reuniao, data, hora, grupos: ["Mauro de Nadal", …], itens: [{ tipo, num, ano, n, g, dv, autor, ementa }] }
// "DEPUTADO FULANO" abre o bloco do relator; "Devolução de vistas ao PL/…" marca devolução de vista.
// O mesmo arquivo roda no navegador (window.lerPautaTexto) e na rotina da noite (ferramentas/pautas/previstas.mjs).
(function (G) {
  const MES = { janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6, julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12 };
  const sem = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const MIN = new Set(["de", "da", "do", "das", "dos", "e"]);
  // "MAURÍCIO PEIXER" → "Maurício Peixer"; usa a grafia dos membros conhecidos quando bate
  function nomeProprio(s, conhecidos) { const t = String(s || "").replace(/\s+/g, " ").trim(), k = sem(t);
    const ok = (conhecidos || []).find((c) => sem(c) === k); if (ok) return ok;
    return t.toLowerCase().split(" ").map((w, i) => (i && MIN.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(" ").replace(/\bDr\b/, "Dr"); }
  const TIPOS = "PLC|PEC|PRS|PDL|MSV|PL|OF|REQ|RCC|MOC|IND|PIC|RQS";
  const RE_ITEM = new RegExp(`^(Devolu[çc][ãa]o de vistas?\\s+(?:ao|à|a|da|do)\\s+)?(${TIPOS})[.\\/\\s]*\\/?0*(\\d{1,4})\\/(\\d{4})\\b(.*)$`, "i");
  const RE_REL = /^DEPUTAD[OA]S?\s+([A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ.'\s-]{2,60})$/;
  function lerPautaTexto(txt, conhecidos) {
    const L = String(txt || "").replace(/\r/g, "").split("\n").map((l) => l.trim()).filter((l) => l && !/^\d{1,3}$/.test(l));
    const i0 = Math.max(0, L.findIndex((l) => /^A\s+COMISS|REUNI[ÃA]O CONJUNTA/i.test(l))), cab = L.slice(i0, i0 + 10).join(" ").replace(/\s+/g, " ");
    const com = ((cab.match(/A\s+(COMISS[ÃA]O\s+.+?),\s*EM\s+CUMPRIMENTO/i) || cab.match(/(REUNI[ÃA]O CONJUNTA[^,]*?)(?:,|\s+REALIZAR)/i) || [])[1] || "").trim();
    const reuniao = ((cab.match(/(\d+ª\s+REUNI[ÃA]O\s+[A-ZÇÃÁÉÍÓÚÊ]+)/i) || [])[1] || "").trim();
    const md = cab.match(/DIA\s+(\d{1,2})º?\s+DE\s+([A-ZÇ]+)\s+DE\s+(\d{4})/i), mh = cab.match(/(?:ÀS|PARA(?: AS)?)\s+(\d{1,2})\s*(?:HORAS|H)\s*(?:E\s+)?(\d{2})?/i);
    const data = md && MES[sem(md[2])] ? `${md[3]}-${String(MES[sem(md[2])]).padStart(2, "0")}-${md[1].padStart(2, "0")}` : null;
    const hora = mh ? `${mh[1].padStart(2, "0")}:${mh[2] || "00"}` : null;
    const itens = [], grupos = []; let g = "", at = null, no = 0;
    // itens que não são proposições (02/12/2026): ata, correspondências, comunicados… entram como itens próprios no começo da pauta
    const ehCab = (t) => /^discuss[aã]o e vota[çc][aã]o (de|dos?|das) (pareceres|mat[ée]rias|requerimentos?)/i.test(t) || /^ordem do dia\s*:?$/i.test(t) || /^expediente\s*:?$/i.test(t) || /^discuss[aã]o e vota[çc][aã]o\s*:?$/i.test(t);
    const outro = (t) => { no++; at = { tipo: "ITEM", num: String(no), ano: "", n: /\batas?\b/i.test(t) ? "ATA" : "ITEM " + no, g: "", outro: 1, dv: false, txt: t }; itens.push(at); };
    for (const l of L) {
      const r = l.match(RE_REL); if (r && l === l.toUpperCase()) { g = nomeProprio(r[1], conhecidos); if (!grupos.includes(g)) grupos.push(g); at = null; continue; }
      const m = l.match(RE_ITEM);
      if (m) { const tipo = m[2].toUpperCase(); at = { tipo, num: String(+m[3]), ano: m[4], n: `${tipo} ${m[3].padStart(4, "0")}/${m[4]}`, g, dv: !!m[1], txt: m[5] || "" }; itens.push(at); continue; }
      const rm = l.match(/^[IVXl]+\s*[.–-]\s*(.*)$/), lt = l.match(/^[a-z]\)\s+(.*)$/), bl = l.match(/^[-–•]\s+(.*)$/);
      if (rm) { at = null; const t = rm[1].trim(); if (t && !ehCab(t) && /\batas?\b|correspond|comunica|of[ií]cio|leitura|elei[çc][aã]o|aprova[çc][aã]o/i.test(t)) outro(t); continue; }
      if (lt) { at = null; const t = lt[1].trim(); if (t && !ehCab(t) && !grupos.length) outro(t); continue; }
      if (bl && !grupos.length && !itens.some((x) => !x.outro)) { outro(bl[1].trim()); continue; }
      if (at) at.txt += " " + l; }
    for (const x of itens) { const t = x.txt.replace(/\s+/g, " ").trim();
      if (x.outro) { x.autor = ""; x.ementa = t.replace(/[.;:]\s*$/, ""); delete x.txt; continue; }
      const a = t.match(/de autoria d[oa]s?\s+(.+?),\s+que\b/i) || t.match(/^\s*[–-]\s*Autora?:\s*(.+?)\s+-\s+/i);
      x.autor = a ? a[1].replace(/^(Senhora?|Excelent[ií]ssim[oa]) /i, "").replace(/^Deputad[oa] /i, "Dep. ").trim() : "";
      let em = /^\s*[–-]\s*Autora?:/i.test(t) ? t.replace(/^\s*[–-]\s*Autora?:\s*.+?\s+-\s+/i, "") : t.replace(/^.*?,\s+que:?\s+/i, "").replace(/^disp[õo]e sobre\s+/i, "");
      em = em.trim();
      em = em.replace(/^[“"]+/, "").replace(/[”"]\s*\.?\s*$/, "").replace(/[„‟]/g, '"').replace(/\s*\.\s*$/, "").trim();
      x.ementa = em; delete x.txt; }
    return { com, reuniao, data, hora, grupos, itens }; }
  G.lerPautaTexto = lerPautaTexto; G.pautaNomeProprio = nomeProprio;
})(typeof window !== "undefined" ? window : globalThis);
