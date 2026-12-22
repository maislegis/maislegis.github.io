// Encaminhamentos das pautas já realizadas (21/12/2026, pedido do usuário: "a pauta com o resultado é montada por você, com
// os elementos de votação que já existem na pauta, como se fosse o usuário"). Para cada pauta de comissão montada no banco
// (gab_pautas) cuja reunião já passou, marca em cada item o encaminhamento da própria pauta (Aprovado, Diligência, Vista,
// Retirado) a partir do resultado do histórico (dados/painel/pautas-historico-<ano>.json, ferramentas/pautas/historico.mjs:
// registro do e-Legis na data da reunião). Item sem registro fica sem marcação. NUNCA sobrescreve o que a equipe marcou:
// a marcação existente vence (o SQL gerado faz novo || existente).
// Saída: um arquivo SQL por lote em --saida (padrão: o scratchpad informado), para aplicar no banco.
// Uso: node ferramentas/pautas/encaminhar.mjs <saida-dir> <chaves.json>
//   chaves.json = [{ "f": fonte, "k": ["id ou n do item", ...] }] lido do banco (as chaves dos cartões de cada pauta)
import fs from "node:fs"; import path from "node:path";
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const [SAI, CHV] = process.argv.slice(2); if (!SAI || !CHV) { console.error("uso: node encaminhar.mjs <saida-dir> <chaves.json>"); process.exit(1); }
const H = fs.readdirSync(path.join(RAIZ, "dados/painel")).filter((f) => /^pautas-historico-\d{4}\.json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(path.join(RAIZ, "dados/painel", f), "utf8")).R || []);
const porFonte = new Map(H.filter((r) => r.pauta && r.pauta.u).map((r) => [r.pauta.u, r]));
const num = (n) => { const m = String(n || "").match(/^(\S+)\s+0*(\d+)\/(\d{4})/); return m ? `${m[1].toUpperCase()}|${+m[2]}|${m[3]}` : String(n || ""); };
// resultado do histórico → encaminhamento da pauta (os mesmos botões da tela: aprovado, diligencia, vista, retirado)
const MAP = { aprovado: (x) => ({ s: "aprovado", ...(/requerimento/i.test(x[1]) ? { obs: "Requerimento aprovado" } : {}) }),
  contrario: () => ({ s: "aprovado", obs: "Parecer contrário aprovado" }), veto_mantido: () => ({ s: "aprovado", obs: "Parecer pela manutenção do veto" }),
  veto_derrubado: () => ({ s: "aprovado", obs: "Parecer pela derrubada do veto" }), diligencia: () => ({ s: "diligencia" }), vista: () => ({ s: "vista" }), retirado: () => ({ s: "retirado" }) };
const C = JSON.parse(fs.readFileSync(CHV, "utf8")), lotes = [[]]; let nP = 0, nI = 0;
for (const { f, k } of C) { const r = porFonte.get(f); if (!r) continue; const pi = new Map((r.itens || []).map((i) => [i.id || "", i]).concat((r.itens || []).map((i) => [num(i.n), i])));
  const enc = {}; for (const kk of k || []) { const i = pi.get(kk) || pi.get(num(kk)); if (!i || !i.res || !MAP[i.res[0]]) continue; enc[kk] = { ...MAP[i.res[0]](i.res), em: r.d + "T21:00:00Z", por: "e-Legis" }; }
  if (!Object.keys(enc).length) continue; nP++; nI += Object.keys(enc).length;
  const sql = `update gab_pautas set encaminhamentos = '${JSON.stringify(enc).replace(/'/g, "''")}'::jsonb || coalesce(encaminhamentos, '{}'::jsonb), atualizado_em = now() where fonte = '${f.replace(/'/g, "''")}';`;
  if (lotes.at(-1).join("\n").length + sql.length > 400000) lotes.push([]); lotes.at(-1).push(sql); }
fs.mkdirSync(SAI, { recursive: true }); lotes.forEach((L, i) => fs.writeFileSync(path.join(SAI, `enc-${i + 1}.sql`), L.join("\n")));
console.log(`encaminhamentos: ${nI} itens marcados em ${nP} pautas, ${lotes.length} lote(s) em ${SAI}`);
