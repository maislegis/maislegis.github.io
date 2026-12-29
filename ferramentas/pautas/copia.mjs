// Cópia das pautas no próprio site (29/12/2026, pedido do usuário: "termos sempre o sistema de pautas fixo, padrão e
// confiável"). Em 29/12 o banco gratuito foi pausado e nenhuma pauta abria. Esta cópia faz a LEITURA das pautas não depender
// dele: painel/pauta.html abre dados/painel/pautas-copia/<token>.json quando o banco não responde, e a Pauta da semana usa
// pautas-copia/indice.json ({ L: { endereço da pauta no e-Legis: token } }) para o link de cada reunião.
// Só entra o que qualquer pessoa já vê pelo link, sem login (pauta_abrir como anônimo): nada de notas, ordem ou itens
// incluídos pela equipe; da marcação, só a situação e a data (a observação só quando veio do e-Legis). Pauta guardada para o
// administrador (aguardando) não é copiada, e a que deixou de existir sai da cópia.
// Tamanho (REGRA DE OURO): ~4 MB na 1ª vez; depois só as pautas das últimas 3 semanas (até ~500 KB/noite de tráfego do banco,
// ~0,3% dos 5 GB/mês). Essas consultas também contam como uso do banco, junto com o vigia do GitHub.
// Uso: node ferramentas/pautas/copia.mjs [--tudo] [--publicar]
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), DIR = path.join(RAIZ, "dados/painel/pautas-copia");
const SB = "https://uxqxhvzeptuedyggwguh.supabase.co", KEY = "sb_publishable_51xruPXb33u2lkXFuw1jjQ_fK4N-wph", TUDO = process.argv.includes("--tudo") || new Date().getDay() === 0;   // aos domingos relê todas (~3 MB): pega mudança em pauta antiga
const ler = (f) => { try { return JSON.parse(fs.readFileSync(path.join(RAIZ, f), "utf8")); } catch (e) { return null; } };
const rpc = async (f, a) => { for (let t = 1; ; t++) { try { const r = await fetch(`${SB}/rest/v1/rpc/${f}`, { method: "POST", signal: AbortSignal.timeout(20000), headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, body: JSON.stringify(a) }); if (!r.ok) throw new Error(`${f}: ${r.status}`); return await r.json(); } catch (e) { if (t === 3) throw e; await new Promise((ok) => setTimeout(ok, 2000 * t)); } } };
fs.mkdirSync(DIR, { recursive: true });
// todas as reuniões com pauta que o sistema conhece: janela da rotina, histórico e Plenário
const D = new Map(), poe = (u, d) => { if (u && d) D.set(u, d); };
for (const r of (ler("dados/painel/pautas-previstas.json") || {}).R || []) if (r.pauta) poe(r.pauta.u, r.d);
for (const f of fs.readdirSync(path.join(RAIZ, "dados/painel"))) if (/^pautas-historico-\d{4}\.json$/.test(f)) for (const r of ler("dados/painel/" + f).R || []) if (r.pauta) poe(r.pauta.u, r.d);
for (const s of (ler("dados/painel/ordem-do-dia.json") || {}).S || []) poe(s.fonte, s.d);
const U = [...D.keys()], L = {}; for (let i = 0; i < U.length; i += 200) Object.assign(L, (await rpc("pautas_links", { p_fontes: U.slice(i, i + 200) })) || {});
// trava: resposta vazia ou muito menor que a cópia atual é falha, não pauta apagada — mantém tudo como está
const ant = (ler("dados/painel/pautas-copia/indice.json") || {}).L || {}, nA = Object.keys(ant).length, nN = Object.keys(L).length;
if (!nN || nN < nA * 0.8) { console.error(`cópia: o banco devolveu ${nN} links (a cópia tem ${nA}); nada foi alterado`); process.exit(1); }
const corte = new Date(Date.now() - 21 * 864e5).toISOString().slice(0, 10); let novas = 0, iguais = 0, bytes = 0;
const uma = async ([u, tk]) => { if (!/^[\w-]{10,80}$/.test(tk)) { delete L[u]; return; } const arq = path.join(DIR, tk + ".json");
  if (!TUDO && D.get(u) < corte && fs.existsSync(arq)) return;
  const p = await rpc("pauta_abrir", { p_token: tk }); if (!p || p.aguardando) { delete L[u]; return; }
  const enc = {}; for (const [k, v] of Object.entries(p.encaminhamentos || {})) if (v && v.s) enc[k] = { s: v.s, ...(v.em ? { em: v.em } : {}), ...(v.por === "e-Legis" ? { por: v.por, ...(v.obs ? { obs: v.obs } : {}) } : {}) };
  const s = JSON.stringify({ ...p, encaminhamentos: enc, notas: null, ordem: null, extras: null, pode_editar: false, copia: 1 });
  bytes += s.length; if (fs.existsSync(arq) && fs.readFileSync(arq, "utf8") === s) iguais++; else { fs.writeFileSync(arq, s); novas++; } };
const fila = Object.entries(L); await Promise.all([0, 1, 2, 3].map(async () => { while (fila.length) await uma(fila.shift()); }));   // 4 por vez
const vivos = new Set(Object.values(L).map((t) => t + ".json")); let sai = 0;
for (const f of fs.readdirSync(DIR)) if (f !== "indice.json" && f.endsWith(".json") && !vivos.has(f)) { fs.rmSync(path.join(DIR, f)); sai++; }
const ord = Object.fromEntries(Object.entries(L).sort(([a], [b]) => (a < b ? -1 : 1))), mudouI = JSON.stringify(ord) !== JSON.stringify(ant);
if (mudouI) fs.writeFileSync(path.join(DIR, "indice.json"), JSON.stringify({ gerado: new Date().toISOString(), L: ord }));
console.log(`cópia: ${Object.keys(L).length} pautas no índice; ${novas} gravadas, ${iguais} sem mudança, ${sai} retiradas (${Math.round(bytes / 1024)} KB lidos)`);
if (process.argv.includes("--publicar") && (novas || sai || mudouI)) { const g = (...a) => execFileSync("git", a, { cwd: RAIZ, encoding: "utf8" }), P = "dados/painel/pautas-copia";
  g("add", "--", P); g("commit", "-q", "-m", `Cópia das pautas no site: ${novas} atualizadas (rotina)`, "--", P); g("pull", "--rebase", "--autostash", "-q", "origin", "main"); g("push", "-q", "origin", "HEAD:main"); console.log("cópia: publicada"); }
