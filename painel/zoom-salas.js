// Convites do Zoom das salas de reunião das comissões da ALESC (01/12/2026, passados pelo usuário; são os links que a
// Coordenadoria das Comissões divulga a quem participa). Para trocar um link, edite só aqui.
// Usado pelo botão da televisãozinha nas Pautas e Relatórios (Gabinete) e na página da pauta (painel/pauta.html).
const ZOOM_SALAS = {
  plenario: { nome: "Plenário", id: "283 345 0652", senha: "132435", link: "https://us02web.zoom.us/j/2833450652?pwd=PaWJzo4ETn2X9H8rGDxqUqjC6b7TPW.1" },
  sala1: { nome: "Sala 1", id: "552 909 9090", senha: "102938", link: "https://us02web.zoom.us/j/5529099090?pwd=SlPaxIG4SXyzXTqBy8uznl9C5EkXlg.1" },
  sala2: { nome: "Sala 2", id: "281 774 9700", senha: "102938", link: "https://us02web.zoom.us/j/2817749700?pwd=HmdGLhS8yBLzx7uW84Lvr7gJ91IbST.1" } };
const ZOOM_LOCAL = { plenario: "Plenário Deputado Osni Régis", sala1: "Coordenadoria das Comissões - sala nº 01", sala2: "Coordenadoria das Comissões - sala nº 02" };
const ZOOM_ORIENT = `Orientações para participação on-line:

* Acesse a reunião com antecedência testes de áudio e vídeo.
* Identifique-se no Zoom com nome completo e órgão/instituição que representa (Ex.: Maria Machado – Prefeitura de Blumenau). Usuário não identificado será excluído da reunião.
* Mantenha o microfone desligado enquanto não estiver com a palavra.
* Sempre que possível, mantenha a câmera ligada durante sua participação.
* Evite acessar a reunião por ambientes com excesso de ruído ou conexão instável.
* Eventuais problemas de acesso deverão ser comunicados pelo chat ou no contato da assessoria.`;
const zoomSem = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
// sala a partir do local da agenda: "Plenário Deputado Osni Régis" · "… sala nº 01" · "… sala nº 02"
function zoomSala(local) { const s = zoomSem(local); if (/plenario/.test(s)) return "plenario"; if (/sala\D{0,6}0?1\b/.test(s)) return "sala1"; if (/sala\D{0,6}0?2\b/.test(s)) return "sala2"; return null; }
const zoomHora = (h) => { const m = String(h || "").match(/^(\d{1,2}):(\d{2})/); return m ? `${m[1].padStart(2, "0")}h${m[2] === "00" ? "" : m[2]}` : ""; };
const zoomData = (d) => { const m = String(d || "").match(/^\d{4}-(\d\d)-(\d\d)/); return m ? `${m[2]}/${m[1]}` : ""; };
// convite completo, no formato da Coordenadoria das Comissões. R = { t: nome formal, local, d: "AAAA-MM-DD", h: "HH:MM" }
function zoomTexto(R, sala) { const z = ZOOM_SALAS[sala]; if (!z) return "";
  // formato novo (02/12/2026): "Reunião Ordinária Presencial/Virtual da Comissão…", linha em branco e tópicos com "*"
  const t = String(R.t || "").replace(/^(Reuni[ãa]o (?:Ordin[áa]ria|Extraordin[áa]ria|Conjunta))(?!\s+Presencial)/i, "$1 Presencial/Virtual");
  return [t, "", `📍 Local: ${R.local || ZOOM_LOCAL[sala]}`, `🕔 Horário: ${zoomHora(R.h)}`, `🗓️ Data: ${zoomData(R.d)}`, "", `ID da reunião: ${z.id}`, `Senha: ${z.senha}`, "", "Link de acesso:", z.link, "", ZOOM_ORIENT].join("\n"); }
// texto de "Copiar link": o nome formal da reunião e o link embaixo
// mensagem de "Copiar link": nome formal da reunião, data · hora · local e o link (com a indicação de qual versão é)
const zoomCopiaLink = (R, titulo, url, nota) => [(R && R.t) || titulo || "", R && (R.d || R.h) ? `🗓️ ${zoomData(R.d)}${R.h ? " · 🕔 " + zoomHora(R.h) : ""}${R.local ? " · 📍 " + R.local : ""}` : "", (nota ? nota + ": " : "") + url].filter(Boolean).join("\n");
// botão do Zoom: a palavra "Zoom" no mesmo formato redondo (02/12/2026, pedido do usuário) · botão do YouTube: canal oficial da ALESC
const ZOOM_IC = '<span class="zic" style="font:800 10.5px Inter,system-ui,sans-serif;letter-spacing:.01em;line-height:1">Zoom</span>';
const YT_ALESC = "https://www.youtube.com/assembleiasc";
const YT_IC = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="1.5" y="5" width="21" height="14" rx="4" fill="#FF0000"/><path d="M10 9v6l5.2-3z" fill="#fff"/></svg>';
// reunião sem sala conhecida: menu pequeno para escolher Plenário, Sala 1 ou Sala 2
function zoomEscolher(anchor, cb) { document.getElementById("zoomMenu")?.remove(); const r = anchor.getBoundingClientRect(), m = document.createElement("div"); m.id = "zoomMenu";
  m.style.cssText = `position:fixed;z-index:200;left:${Math.max(8, Math.min(innerWidth - 190, r.left - 60))}px;top:${r.bottom + 6}px;background:#1D2226;color:#fff;border-radius:12px;padding:6px;box-shadow:0 12px 36px rgba(0,0,0,.35);font:600 12.5px Inter,system-ui,sans-serif;display:grid;gap:2px;min-width:170px`;
  m.innerHTML = `<div style="font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#A9AEB3;padding:5px 8px">Em qual sala?</div>` + Object.entries(ZOOM_SALAS).map(([k, z]) => `<button data-zs="${k}" style="all:unset;cursor:pointer;padding:8px 10px;border-radius:8px">${z.nome}</button>`).join("");
  document.body.appendChild(m); const fora = (e) => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener("mousedown", fora, true); } };
  m.addEventListener("click", (e) => { const b = e.target.closest("[data-zs]"); if (!b) return; m.remove(); document.removeEventListener("mousedown", fora, true); cb(b.dataset.zs); });
  setTimeout(() => document.addEventListener("mousedown", fora, true), 0); }
// R a partir do horário gravado da pauta, quando não há os dados formais da reunião
function zoomReuniao(reuniao, titulo, dataIso) { if (reuniao && reuniao.t) return reuniao; const x = dataIso ? new Date(dataIso) : null;
  return { t: titulo || "", local: (reuniao && reuniao.local) || "", d: x ? x.toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }) : "", h: x ? x.toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }) : "" }; }
// copia o convite (escolhendo a sala, se preciso)
function zoomCopiar(anchor, R, aviso) { const fazer = (sala) => { const t = zoomTexto(R, sala); navigator.clipboard.writeText(t).then(() => aviso && aviso("Convite do Zoom (" + ZOOM_SALAS[sala].nome + ") copiado"), () => prompt("Copie o convite:", t)); };
  const s = zoomSala(R.local); if (s) fazer(s); else zoomEscolher(anchor, (k) => { if (!R.local) R.local = ZOOM_LOCAL[k]; fazer(k); }); }
