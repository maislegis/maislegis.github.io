// Proposições de autoria de cada deputado que passaram pelas comissões (12/12/2026, pedido do usuário: tela "Suas
// proposições" da retrospectiva — "xx proposições suas tramitaram em xx comissões · destaque para…"). Lê as listas por
// comissão (dados/painel/comissoes-props/*.json, geradas pelo consolidar.mjs) e grava um arquivo pequeno,
// dados/painel/comissoes-autoria.json, com uma linha por proposição: [código, siglas das comissões por onde passou,
// tema, situação]. Tema pelo mesmo classificador da retrospectiva (TEMASJ, painel/comissoes-relatorio.html — manter
// os dois iguais); utilidade pública, datas, calendário e patrimônio ficam sem tema (decisão do usuário).
// Uso: node ferramentas/comissoes/autoria.mjs  (o consolidar.mjs chama sozinho depois de gravar as listas)
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TEMASJ = [["Saúde", /sa[úu]de|hospital|m[ée]dic|doen[çc]a|c[âa]ncer|vacina|\bsus\b|autis|mental/i],
  ["Educação", /educa|escola|ensino|estudant|aluno|professor|universi/i], ["Segurança", /seguran[çc]a|pol[íi]cia|crime|viol[êe]ncia|penal|bombeir/i], ["Animais", /anima(l|is)|c[ãa]es|gatos|fauna|pet/i],
  ["Tributos e finanças", /tribut|imposto|icms|ipva|fiscal|or[çc]ament|cr[ée]dito|combust/i], ["Servidores", /servidor|carreira|remunera/i], ["Meio ambiente", /ambient|clim|res[íi]duo|[áa]gua|florest|recicl|sustent|el ni/i],
  ["Pessoas com deficiência", /defici[êe]ncia|autis|\btea\b|inclus/i], ["Mulheres e família", /mulher|fam[íi]lia|g[êe]nero|gestant|m[ãa]es?\b|feminin/i], ["Trânsito e transporte", /tr[âa]nsito|rodovi|transporte|ve[íi]culo|ferrovi|porto|aeroporto/i],
  ["Agricultura", /agr[íi]col|agro|rural|campo|leite|agricult|cooperativ/i], ["Esporte", /esport|futebol|atleta/i], ["Turismo", /turis/i], ["Juventude", /jovens?|juventude|crian[çc]a|adolescent/i]];
const FORA = /utilidade p[úu]blica|calend[áa]rio|patrim[ôo]nio|denomina|\b(dia|semana|m[êe]s) (estadual|catarinense)|institui o dia|data comemorativa/i;

export function gerarAutoria(raiz) {
  const dir = join(raiz, "dados/painel/comissoes-props"), V = {};
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    for (const p of JSON.parse(readFileSync(join(dir, f), "utf8")).L || []) {
      const m = String(p.a || "").match(/^Deputad[oa]\s+(.+)$/i); if (!m || V[p.id]) continue;
      const txt = `${p.e || ""} ${p.w || ""}`, tema = FORA.test(txt) ? null : (TEMASJ.find(([, re]) => re.test(txt)) || [null])[0];
      const sit = p.lei ? "lei" : /Reda[çc][ãa]o Final/i.test(p.sit || "") ? "rf" : p.arq ? "arq" : "";
      V[p.id] = [m[1].trim(), p.cod, (p.cam || []).filter(([, st]) => st !== "falta").map(([sg]) => sg), tema, sit];
    }
  }
  const D = {};
  for (const [aut, ...r] of Object.values(V)) (D[aut] = D[aut] || []).push(r);
  writeFileSync(join(raiz, "dados/painel/comissoes-autoria.json"), JSON.stringify({ gerado: new Date().toISOString(), D }));
  return Object.keys(D).length;
}

if (import.meta.url === `file://${process.argv[1]}`) console.log("autoria: " + gerarAutoria(join(dirname(fileURLToPath(import.meta.url)), "../..")) + " deputados");
