// Regras base do sistema de pautas (PAUTAS-REGRAS.md, 29/12/2026). Uso: node testes/pautas.test.js
// Sem dependências e sem internet. Se falhar, NÃO ajustar o teste para passar: a regra é combinada com o usuário.
const fs = require("fs"), path = require("path"), R = path.join(__dirname, ".."), le = (f) => fs.readFileSync(path.join(R, f), "utf8"), js = (f) => JSON.parse(le(f));
let falhas = 0; const ok = (n, c, d) => { console.log(`${c ? "✓" : "✗"} ${n}${c || !d ? "" : " — " + d}`); if (!c) falhas++; };
const S = le("painel/pautas-semana.html"), P = le("painel/pauta.html");
// 1. uma tela só
const cartao = S.slice(S.indexOf("function cartao(r)"), S.indexOf("function gaveta()"));
ok("o cartão só abre a pauta completa (data-tk)", /data-tk=/.test(cartao) && !/data-um|data-od/.test(cartao));
ok("link antigo ?um= leva à pauta completa", /function vaiParaCompleta\(\)/.test(S) && (S.match(/vaiParaCompleta\(\)\) return/g) || []).length === 2);
// 2. sem login, só o resultado é travado
const lista = (P.match(/const SO_PERFIL = "([^"]*)"/) || [])[1] || "", livres = ["npb", "np", "fav", "vco", "cnovo", "edt", "eds", "edc", "edo", "xadd", "xdel", "mov", "gmov", "ordem", "imp", "vsem", "acao"];
ok("funções básicas livres sem login (inclusive imprimir e voltar)", lista && !livres.some((k) => new RegExp(`\\[data-${k}[\\]=]`).test(lista)), lista);
ok("a trava do resultado fica em rpc()", /const SO_RESULTADO = new Set\(\["pauta_encaminhar", "pauta_detalhe"\]\)/.test(P) && /if \(!SBC && SO_RESULTADO\.has\(f\)\)/.test(P));
// 3. resultado público por cima da cópia do aparelho
ok("o resultado do e-Legis entra por cima da cópia local", /comResultado\(\); completarResumos\(\);/.test(P));
// 4. todo link passa por buscaLinks
ok("janela e histórico passam por buscaLinks", /await buscaLinks\(R\)/.test(S) && /await buscaLinks\(velhas\)/.test(S));
// 5. leitura sem banco
ok("a pauta abre pela cópia do site se o banco não responder", /pautas-copia\/\$\{encodeURIComponent\(TOKEN\)\}\.json/.test(P));
const I = js("dados/painel/pautas-copia/indice.json").L, dir = path.join(R, "dados/painel/pautas-copia"), falta = Object.values(I).filter((t) => !fs.existsSync(path.join(dir, t + ".json")));
ok(`cada pauta do índice tem a sua cópia (${Object.keys(I).length})`, !falta.length, `${falta.length} sem cópia`);
let priv = 0, vazias = 0; for (const t of Object.values(I)) { if (!fs.existsSync(path.join(dir, t + ".json"))) continue; const p = js(`dados/painel/pautas-copia/${t}.json`);
  if (p.notas || p.ordem || p.extras || p.pode_editar || Object.values(p.encaminhamentos || {}).some((v) => v.np || v.fav || v.vq || (v.obs && v.por !== "e-Legis"))) priv++; if (!(p.cartoes || []).length) vazias++; }
ok("a cópia não leva anotação da equipe", !priv, `${priv} com dado interno`); ok("nenhuma cópia sem matérias", !vazias, `${vazias} vazias`);
// 6. histórico completo
const H = fs.readdirSync(path.join(R, "dados/painel")).filter((f) => /^pautas-historico-\d{4}\.json$/.test(f)).flatMap((f) => js("dados/painel/" + f).R);
const sem = H.filter((r) => r.pauta && !r.canc && (r.itens || []).length && !I[r.pauta.u]);
ok(`toda reunião passada com pauta lida tem pauta completa (${H.length} no histórico)`, !sem.length, sem.slice(0, 5).map((r) => `${r.d} ${r.t}`).join("; "));
ok("o histórico de 2026 não encolheu (211 em 29/12/2026)", H.filter((r) => r.d.startsWith("2026")).length >= 211);
ok("o vigia do banco existe", fs.existsSync(path.join(R, ".github/workflows/vigia-pautas.yml")));
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo."); process.exit(falhas ? 1 : 0);
