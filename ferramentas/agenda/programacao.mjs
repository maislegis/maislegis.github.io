// Programação semanal legislativa (07/12/2026) — Gabinete › Administrativo › Agenda › "Agenda <parlamentar>".
// Congela, no sábado, o texto da semana seguinte (segunda a sexta) para cada deputado titular de alguma comissão,
// a partir de dados/painel/agenda-alesc.json, e grava dados/painel/programacao-semanal.json (arquivo público no GitHub
// Pages; nada vai para o Supabase). As regras do texto ficam em painel/gabinete-programacao.js (as mesmas da tela).
// Quem chama: ferramentas/agenda/agenda.mjs, no fim da tarefa diária "alesc-diario-servidores" (22h30, neste Mac),
// só no sábado — ou em outro dia se o arquivo estiver com a semana errada (ex.: o Mac ficou fechado no sábado).
// Uso: node ferramentas/agenda/programacao.mjs [--sem-publicar] [--hoje AAAA-MM-DD]
// Tamanho (REGRA DE OURO): ~10–20 KB; 1 commit por semana; nenhum acesso à internet além do push; Supabase não é tocado.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { createRequire } from "node:module";

const DIR = path.dirname(new URL(import.meta.url).pathname), RAIZ = path.resolve(DIR, "../.."), SAIDA = "dados/painel/programacao-semanal.json";
const CACHE = path.join(RAIZ, "ferramentas/diario/_cache"), LOG = path.join(CACHE, "rotina.log");
const log = (s) => { const l = `[${new Date().toLocaleString("pt-BR")}] programação: ${s}`; console.log(l); try { fs.appendFileSync(LOG, l + "\n"); } catch (e) {} };
const P = createRequire(import.meta.url)(path.join(RAIZ, "painel/gabinete-programacao.js"));

const ai = process.argv.indexOf("--hoje"), d0 = new Date(), hoje = ai > 0 ? process.argv[ai + 1] : `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, "0")}-${String(d0.getDate()).padStart(2, "0")}`;
const alesc = JSON.parse(fs.readFileSync(path.join(RAIZ, "dados/painel/agenda-alesc.json"), "utf8"));
const nomes = new Set(); Object.values(alesc.comissoes || {}).forEach((c) => [c.presidente, c.vice, ...(c.membros || [])].filter(Boolean).forEach((n) => nomes.add(n)));
const par = {}; [...nomes].sort((a, b) => a.localeCompare(b, "pt-BR")).forEach((n) => { const p = P.pgProgramacao(alesc, n, hoje); par[n] = p.texto; });
const semana = P.pgSemana(hoje), arq = path.join(RAIZ, SAIDA);
let antes = null; try { antes = JSON.parse(fs.readFileSync(arq, "utf8")); } catch (e) {}
const novo = { fonte: "dados/painel/agenda-alesc.json (e-Legis e agenda da ALESC)", gerado: new Date().toISOString(), agenda_lida: alesc.gerado, semana, parlamentares: par };
const igual = antes && antes.semana === semana && JSON.stringify(antes.parlamentares) === JSON.stringify(par);
if (!igual) fs.writeFileSync(arq, JSON.stringify(novo, null, 1));
log(`semana de ${semana.split("-").reverse().join("/")}: ${nomes.size} deputados${igual ? " (sem mudança)" : ""}`);
if (!igual && !process.argv.includes("--sem-publicar")) {
  const g = (a) => execFileSync("git", a, { cwd: RAIZ, encoding: "utf8", env: { ...process.env, GIT_SSH_COMMAND: `ssh -o ConnectTimeout=20 -o ServerAliveInterval=10 -o ServerAliveCountMax=3 -o Hostname=ssh.github.com -p 443 -o UserKnownHostsFile=${path.join(CACHE, "known_hosts_github")} -o StrictHostKeyChecking=yes` } });
  g(["add", SAIDA]); g(["commit", "-m", `Programação semanal legislativa: semana de ${semana.split("-").reverse().join("/")} (rotina de sábado)`, "--", SAIDA]);
  try { g(["push", "-q", "origin", "HEAD:main"]); log("publicada"); } catch (e) { log("commit feito, push falhou (" + String(e.message).slice(0, 120) + ")"); }
}
