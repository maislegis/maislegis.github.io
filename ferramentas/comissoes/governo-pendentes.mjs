// Matérias do GOVERNADOR que o Claude precisa resumir (08/12/2026, pedido do usuário: "o Claude assume essa função a partir
// de agora"). O Gemma (resumos-local.mjs) não escreve mais as do Governador; quem escreve é o Claude nas rotinas de pautas
// (alesc-pautas-previstas, -segunda, -terca), seguindo RESUMOS.md, e grava "ia":"claude" / "w_ia":"claude".
// Lista três grupos, nesta ordem de prioridade:
//   RESUMO  — em pauta (de hoje em diante) e sem resumo do Claude (sem arquivo ou escrito pelo Gemma): resumo completo
//   MINI    — em pauta, resumo do Claude, mas o mini resumo "w" não é do Claude: só o "w"
//   NOVA    — em comissão, sem resumo nenhum (ainda fora de pauta): resumo completo
// Os resumos antigos do Gemma que não estão em pauta ficam como estão e são refeitos quando a matéria entrar numa pauta.
// Uso: node ferramentas/comissoes/governo-pendentes.mjs [--max N]   (padrão: 12 por execução, para não pesar no limite)
// Saída: uma linha por matéria — GRUPO  id  número  autor  ementa — e no fim "governo: N pendentes".
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, "../.."), RS = join(AQUI, "resumos"), TX = join(AQUI, "_cache/textos");
const ler = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch (e) { return null; } };
const i = process.argv.indexOf("--max"), MAX = i > 0 ? +process.argv[i + 1] || 12 : 12;
const D = ler(join(RAIZ, "dados/painel/alesc-comissoes-tram.json")) || { L: [] }, M = new Map(D.L.concat(D.F || []).map((x) => [x.id, x]));
const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }), emPauta = new Set();
((ler(join(RAIZ, "dados/painel/pautas-previstas.json")) || {}).R || []).filter((r) => r.d >= hoje).forEach((r) => (r.itens || []).forEach((x) => x.id && emPauta.add(x.id)));
((ler(join(RAIZ, "dados/painel/ordem-do-dia.json")) || {}).S || []).filter((s) => s.d >= hoje).forEach((s) => (s.itens || []).forEach((x) => x.id && emPauta.add(x.id)));
const gov = (x) => x && /governador/i.test(x.autor || "") && existsSync(join(TX, x.id + ".json"));
const doClaude = (z) => z && !/gemma/i.test(z.ia || "");                       // os 541 primeiros (sem "ia") são do Claude
const L = [];
for (const id of emPauta) { const x = M.get(id); if (!gov(x)) continue; const z = ler(join(RS, id + ".json"));
  if (!doClaude(z)) L.push(["RESUMO", x]); else if (!z.w || z.w_ia !== "claude") L.push(["MINI", x]); }
for (const x of D.L) if (gov(x) && !emPauta.has(x.id) && !existsSync(join(RS, x.id + ".json"))) L.push(["NOVA", x]);
L.slice(0, MAX).forEach(([g, x]) => console.log([g, x.id, `${x.tipo} ${x.num}/${x.ano}`, x.autor, (x.ementa || "").replace(/\s+/g, " ")].join("\t")));
console.log(`governo: ${L.length} pendentes${L.length > MAX ? ` (mostrando ${MAX})` : ""}`);
