// Resumos das proposições nas comissões escritos por um modelo rodando NO PRÓPRIO MAC (Ollama + Gemma 4 12B, sem custo e sem
// usar o limite de nenhuma assinatura). Escolhido pelo usuário em 19/11/2026 depois de comparar 10 proposições com o Claude e
// o ChatGPT (prototipos/comissoes-tramitacao/comparacao-resumos.html). Regras e formato: RESUMOS.md (o mesmo texto vai no pedido).
// Para cada proposição em comissão sem resumo: lê o texto do projeto (_cache/textos/{id}.json, de textos.mjs), pede o resumo,
// confere o formato (campos, temas da lista fechada) e grava ferramentas/comissoes/resumos/{id}.json com "ia":"gemma4:12b".
// Se o Ollama não estiver rodando, abre o servidor e fecha no fim. Uma proposição por vez, com pausa entre elas.
// --mini ID,ID (07/12/2026): para proposições que JÁ têm resumo e vão a pauta, escreve só o mini resumo "w" (regra em RESUMOS.md),
// a partir do resumo e do texto do projeto. Chamado por ferramentas/pautas/previstas.mjs com as matérias das pautas a partir de hoje.
// Uso: node ferramentas/comissoes/resumos-local.mjs [--max N] [--mini ID,ID] [--ate HH:MM] [--publicar-a-cada N] [--pausa S]
import { readFileSync, writeFileSync, existsSync, readdirSync, appendFileSync } from "node:fs";
import { spawn, execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, "../.."), RS = join(AQUI, "resumos"), TX = join(AQUI, "_cache/textos"), LOG = join(RAIZ, "ferramentas/diario/_cache/rotina.log");
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const MAX = +arg("--max", 0) || Infinity, ATE = arg("--ate", ""), PUB = +arg("--publicar-a-cada", 0), PAUSA = +arg("--pausa", 20) * 1000, MODELO = arg("--modelo", "gemma4:12b"), CTX = +arg("--ctx", 8192);
// 20/11/2026: mais leve para o Mac de 16 GB, com a MESMA qualidade. Antes todo projeto usava num_ctx 24576 e o modelo
// ocupava 16 GB (o Mac inteiro). Agora o espaço é do tamanho de cada projeto: 8192 para os curtos (8 em cada 10, ~7,7 GB)
// e só o necessário (até 16384) para os longos — o texto continua indo inteiro até 30 mil caracteres, como antes.
// A pausa entre proposições subiu de 5 para 20 s e o modelo sai da memória 1 min depois de terminar.
const OL = "http://localhost:11434", BIN = "/Applications/Ollama.app/Contents/Resources/ollama";
const log = (s) => { const l = `[${new Date().toLocaleString("pt-BR")}] resumos: ${s}`; console.log(l); try { appendFileSync(LOG, l + "\n"); } catch (e) {} };
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const TOP = ["Tributação e finanças", "Saúde", "Educação", "Segurança pública", "Servidores públicos", "Meio ambiente", "Direitos e cidadania", "Economia e desenvolvimento", "Infraestrutura e transporte", "Agricultura e pesca", "Cultura, esporte e turismo", "Administração pública", "Homenagens e datas", "Utilidade pública", "Assistência social e família"];
const no = () => { if (!ATE) return false; const [a, b] = ATE.split(":").map(Number), d = new Date(); return d.getHours() < 12 && d.getHours() * 60 + d.getMinutes() >= a * 60 + b; }; // limite de manhã (ex.: 06:30)

// servidor do Ollama
let proc = null;
const vivo = async () => { try { return (await fetch(OL + "/api/version")).ok; } catch (e) { return false; } };
if (!(await vivo())) { if (!existsSync(BIN)) { log("Ollama não instalado (/Applications/Ollama.app)"); process.exit(1); }
  proc = spawn(BIN, ["serve"], { env: { ...process.env, OLLAMA_NO_CLOUD: "1" }, stdio: "ignore", detached: false });
  for (let i = 0; i < 30 && !(await vivo()); i++) await espera(1000); if (!(await vivo())) { log("não consegui abrir o Ollama"); process.exit(1); } }
const fim = (c) => { if (proc) try { proc.kill(); } catch (e) {} process.exit(c); };

const D = JSON.parse(readFileSync(join(RAIZ, "dados/painel/alesc-comissoes-tram.json"), "utf8"));
const feitos = new Set(readdirSync(RS).map((f) => f.replace(/\.json$/, "")));
// --externos (26/11/2026): só as de autoria de fora da Assembleia (Governador, tribunais, entidades, iniciativa popular...)
const EXT = /governador|tribunal|entidade|iniciativa|minist[ée]rio|defensoria|procurador|universidade/i, SO_EXT = process.argv.includes("--externos");
// 08/12/2026 (pedido do usuário): as matérias do GOVERNADOR passam a ser resumidas pelo Claude, não pelo Gemma — os projetos
// do Executivo são longos (metade passa de 30 mil caracteres, o limite do Gemma) e o valor/impacto fica no fim do texto.
// O Claude escreve nas rotinas de pautas (ferramentas/comissoes/governo-pendentes.mjs lista o que falta). Aqui elas ficam de fora.
const GOV = /governador/i, ehGov = (x) => GOV.test((x && x.autor) || "");
const fila = D.L.filter((x) => !feitos.has(x.id) && !ehGov(x) && existsSync(join(TX, x.id + ".json")) && (!SO_EXT || EXT.test(x.autor || ""))).sort((a, b) => (b.casa || 0) - (a.casa || 0) || (a.prot < b.prot ? -1 : 1)).slice(0, MAX);
const regras = readFileSync(join(AQUI, "RESUMOS.md"), "utf8"), ex = ["NxJky", "NmQ6w"].map((i) => readFileSync(join(RS, i + ".json"), "utf8")).join("\n\n");
const SYS = `Você escreve o resumo de UMA proposição legislativa da ALESC (Santa Catarina) para um painel de gabinete. Siga EXATAMENTE as regras e o formato abaixo. Responda SÓ com o objeto JSON do resumo, sem texto antes ou depois e sem cercas de código.\n\n=== REGRAS (RESUMOS.md) ===\n${regras}\n\n=== DOIS EXEMPLOS APROVADOS ===\n${ex}`;
const limpa = (t) => t.replace(/Documento assinado[\s\S]{0,400}?\d{2}:\d{2}[.:]?\d*\.?/g, "").replace(/Pág\. \d+ de \d+ - Documento assinado digitalmente[^\n]*\n?/g, "").replace(/Assinaturas do documento[\s\S]*?realizar a conferência\./g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");
const confere = (z) => { const e = []; if (!z || typeof z !== "object") return ["não é objeto"]; if (!z.m || !z.f) e.push("sem manchete/frase");
  if (!Array.isArray(z.t) || !z.t.length) e.push("sem tema"); else { z.t = z.t.filter((q) => Array.isArray(q) && TOP.includes(q[0])); if (!z.t.length) e.push("tema fora da lista"); }
  if (z.muda && !Array.isArray(z.muda)) delete z.muda; if (z.w && z.w.length > 600) z.w = cortaFrase(z.w); if (z.m && z.m.length > 120) z.m = z.m.slice(0, 118).replace(/\s+\S*$/, "") + "…"; return e; };
async function resumir(x) { const t = JSON.parse(readFileSync(join(TX, x.id + ".json"), "utf8")), txt = limpa(t.texto || "").trim();
  const user = `${x.tipo} ${x.num}/${x.ano} · autor: ${x.autor}\nEmenta: ${x.ementa}\n\n${txt.length > 200 ? "Texto do projeto (PDF):\n" + txt.slice(0, 30000) : "O texto do PDF veio vazio: escreva só a partir da ementa e marque \"base\": \"ementa\"."}`;
  const ctx = Math.min(Math.max(CTX, Math.ceil(((SYS.length + user.length) / 2.8 + 2800) / 2048) * 2048), 16384);   // tokens ≈ caracteres ÷ 2,8 + resposta
  for (let k = 1; k <= 2; k++) { const r = await fetch(OL + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(10 * 60e3),
      body: JSON.stringify({ model: MODELO, stream: false, format: "json", think: false, keep_alive: "1m", options: { num_ctx: ctx, temperature: 0.2, num_predict: 2500 }, messages: [{ role: "system", content: SYS }, { role: "user", content: user }] }) });
    const j = await r.json(); if (!r.ok) throw new Error(r.status + " " + JSON.stringify(j).slice(0, 160));
    let z; try { z = JSON.parse(String(j.message.content).trim().replace(/^```(json)?\s*|\s*```$/g, "")); } catch (e) { z = null; }
    const e = confere(z); if (!e.length) { if (txt.length <= 200) z.base = "ementa"; return { ...z, ia: MODELO }; }
    if (k === 2) throw new Error("formato: " + e.join(", ")); }
}
const publicar = () => { try { execFileSync("node", [join(AQUI, "juntar-resumos.mjs"), "--publicar"], { cwd: RAIZ, stdio: "inherit" }); } catch (e) { log("publicação falhou: " + String(e.message).slice(0, 100)); } };
// mini resumo das matérias de pauta que já têm resumo (antes da fila: é o que a equipe usa no dia seguinte)
// passou de 600 caracteres: fica até a última frase inteira que cabe (22/12/2026: antes cortava no meio com "…")
function cortaFrase(s) { const c = s.slice(0, 600), i = c.lastIndexOf(". "); return i > 200 ? c.slice(0, i + 1) : c.replace(/\s+\S*$/, "") + "…"; }
// --refazer (21/12/2026): com --mini, reescreve o "w" antigo (de uma frase) no padrão novo de 2 a 4 frases
const REFAZ = process.argv.includes("--refazer");
const MINI = (arg("--mini", "") || "").split(",").filter((i) => i && existsSync(join(RS, i + ".json")) && existsSync(join(TX, i + ".json")));
async function miniW(x) { const z = JSON.parse(readFileSync(join(RS, x.id + ".json"), "utf8")); if (z.w && !(REFAZ && !z.w21)) return null;
  const txt = limpa(JSON.parse(readFileSync(join(TX, x.id + ".json"), "utf8")).texto || "").trim().slice(0, 20000);
  const user = `Escreva SÓ o campo "w" (resumo da pauta, seção "Resumo da pauta w" das regras: 2 a 4 frases, NUNCA mais de 600 caracteres; nas naturezas marcadas como curto — utilidade pública, imóvel, denominação, data, patrimônio, título — 1 ou 2 frases, até 250 caracteres) desta proposição. Siga a natureza da proposição (tabela "Resumo por natureza") e a regra fiscal (LDO e LRF) quando houver despesa ou renúncia de receita. Responda {"w": "..."}.\n\n${x.tipo} ${x.num}/${x.ano} · autor: ${x.autor}\nEmenta: ${x.ementa}\nResumo já feito: ${JSON.stringify({ m: z.m, f: z.f, pq: z.pq, fis: z.fis, muda: z.muda })}\n\nTexto do projeto (PDF):\n${txt}`;
  const ctx = Math.min(Math.max(CTX, Math.ceil(((SYS.length + user.length) / 2.8 + 800) / 2048) * 2048), 16384);
  for (let k = 1; k <= 2; k++) { const r = await fetch(OL + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(5 * 60e3),
      body: JSON.stringify({ model: MODELO, stream: false, format: "json", think: false, keep_alive: "1m", options: { num_ctx: ctx, temperature: 0.2, num_predict: 400 }, messages: [{ role: "system", content: SYS }, { role: "user", content: user }] }) });
    const j = await r.json(); if (!r.ok) throw new Error(r.status + " " + JSON.stringify(j).slice(0, 160));
    let w = ""; try { w = String(JSON.parse(String(j.message.content).trim().replace(/^```(json)?\s*|\s*```$/g, "")).w || "").trim(); } catch (e) {}
    if (w.length >= 80 && !/^(altera|modifica|d[áa] nova reda)/i.test(w)) { if (w.length > 600) w = cortaFrase(w);
      const { m, w: _antigo, w21: _x, ...resto } = z; writeFileSync(join(RS, x.id + ".json"), JSON.stringify({ m, w, w21: 1, ...resto, w_ia: MODELO })); return w; } }
  throw new Error("mini resumo fora do padrão"); }
if (MINI.length) { const L = new Map(D.L.map((x) => [x.id, x])); let mo = 0;
  for (const id of MINI) { const x = L.get(id); if (!x || ehGov(x)) continue; try { if (await miniW(x)) { mo++; console.log(`${id} mini resumo ok`); } } catch (e) { console.log(`${id} mini ERRO ${String(e.message).slice(0, 120)}`); } await espera(Math.min(PAUSA, 5000)); }
  log(`${mo} mini resumos de matérias de pauta`); }
log(`${fila.length} proposições na fila (${MODELO}${ATE ? ", até " + ATE : ""})`);
let ok = 0, er = 0;
for (const x of fila) { if (no()) { log("horário limite atingido"); break; }
  const t0 = Date.now();
  try { const z = await resumir(x); if (z.w) z.w21 = 1; writeFileSync(join(RS, x.id + ".json"), JSON.stringify(z)); ok++; console.log(`${x.id} ${x.tipo} ${x.num}/${x.ano} ok (${Math.round((Date.now() - t0) / 1000)} s)`); }
  catch (e) { er++; console.log(`${x.id} ERRO ${String(e.message).slice(0, 160)}`); }
  if (PUB && ok && ok % PUB === 0) publicar();
  await espera(PAUSA); }
log(`${ok} resumos novos, ${er} com erro`);
if (PUB && ok) publicar();
fim(0);
