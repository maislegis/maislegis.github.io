// Projeto de lei de autoria em maior destaque, por deputado (10/12/2026, pedido do usuário: entra na tela
// "Causas que abraçou" da homenagem de cada deputado, no Painel das comissões › Destaques).
// Fonte: dados/painel/alesc-comissoes-tram.json (proposições NÃO arquivadas do e-Legis; as que já viraram lei
// ficam de fora). Só PL, PLC e PEC; sem utilidade pública, denominação nem datas comemorativas.
// Regra do "maior destaque": o projeto que foi mais longe na tramitação. Primeiro o já transformado em lei; depois o que chegou ao Plenário
// (votação em turno único, redação final); depois o que tem mais pareceres de comissão concluídos; no empate,
// o mais recente. Vetados ficam de fora. O administrador pode trocar o projeto pela caixa de ajuste da homenagem.
// Uso: chamado pelo consolidar.mjs; sozinho, `node ferramentas/comissoes/projeto-destaque.mjs` regrava só esse
// campo no alesc-comissoes-anual.json.
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const FORA_TEMA = new Set(["Utilidade pública", "Patrimônio e datas"]), FORA_VERBO = /^(Utilidade pública|Patrimônio cultural|Denominação)$/;
const PLENARIO = /Reda[çc][ãa]o Final|Turno [ÚU]nico|Discuss[ãa]o e Vota|Ordem do Dia|Aprovad/i;

export function projetosDestaque(L) {
  const P = {};
  for (const x of L || []) {
    if (!["PL", "PLC", "PEC"].includes(x.tipo) || !x.autor || /^Comiss|^Governador|^Mesa|^Tribunal|^Minist|^Defensoria/.test(x.autor)) continue;
    if (FORA_TEMA.has(x.tema) || FORA_VERBO.test(x.verbo || "") || /^Veto/.test(x.sit || "")) continue;
    const ok = (x.fluxo || []).filter((f) => f.st === "ok").length, pts = (/Transformad|Sancionad/i.test(x.sit || "") ? 200 : PLENARIO.test(x.sit || "") ? 100 : 0) + ok * 10;
    const o = P[x.autor] = P[x.autor] || { n: 0, top: null }; o.n++;
    const item = { id: x.id, cod: `${x.tipo} ${x.num}/${x.ano}`, resumo: x.resumo || x.ementa, tema: x.tema, sit: x.sit, comissoes_ok: ok, pts, prot: x.prot };
    if (!o.top || pts > o.top.pts || (pts === o.top.pts && (x.prot || "") > (o.top.prot || ""))) o.top = item;
  }
  return Object.fromEntries(Object.entries(P).map(([d, o]) => [d, { ...o.top, total_autoria: o.n, pts: undefined }]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "../.."), fA = join(RAIZ, "dados/painel/alesc-comissoes-anual.json");
  const CT = JSON.parse(readFileSync(join(RAIZ, "dados/painel/alesc-comissoes-tram.json"), "utf8")), A = JSON.parse(readFileSync(fA, "utf8"));
  A.projetos_destaque = projetosDestaque(CT.L); writeFileSync(fA, JSON.stringify(A));
  console.log(Object.keys(A.projetos_destaque).length + " deputados com projeto em destaque");
}
