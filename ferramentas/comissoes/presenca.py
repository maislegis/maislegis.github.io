# Reuniões das comissões permanentes pela lista de PRESENÇA do e-Legis (06/12/2026, pedido do usuário: consolidar o
# relatório das comissões com a Presença, que é o registro da reunião que aconteceu; a agenda trazia reunião marcada e
# não realizada e contava a antiga "Turismo e Meio Ambiente" duas vezes).
# Fonte: https://portalelegis.alesc.sc.gov.br/comissoes-permanentes/presenca (HTML público, 10 por página) e, de cada
# reunião, /comissoes-permanentes/presenca/reuniao/<id> (membro × Presente / Ausente / Ausência Justificada).
# Incremental: só busca o detalhe das reuniões novas. Saída: _cache/presenca.json (fora do git; lido pelo consolidar.mjs).
# Custo: ~141 páginas da lista + 1 página por reunião nova, com pausa; nada no Supabase.
# Uso: python3 ferramentas/comissoes/presenca.py [AAAA-MM-DD fim]
import re, sys, json, time, html, os, urllib.request, datetime
AQUI = os.path.dirname(os.path.abspath(__file__)); SAI = os.path.join(AQUI, "_cache", "presenca.json")
B = "https://portalelegis.alesc.sc.gov.br/comissoes-permanentes/"
FIM = sys.argv[1] if len(sys.argv) > 1 else datetime.date.today().isoformat()
def get(u):
    for k in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (Macintosh) SimulaLEGIS-pesquisa (painel de comissões; poucas consultas)"}), timeout=40).read().decode()
        except Exception: time.sleep(5 * (k + 1))
    raise SystemExit("falha em " + u)
def plain(t):
    t = re.sub(r"<script.*?</script>|<style.*?</style>", "", t, flags=re.S); return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t)))
def membros(t):
    x = plain(t); j = x.find("Frequência Justificativa"); k = x.find("e-Legis Processo Legislativo Eletrônico", j)
    x = x[j + len("Frequência Justificativa"):k] if j >= 0 else ""
    return [[m[1].strip(), {"Presente": "P", "Ausente": "A"}.get(m[2], "J")] for m in re.finditer(r"\s*(.+?) (Presente|Ausente|Ausência Justificada) (?:-|Justificativa)", x)]
ant = {r["id"]: r for r in json.load(open(SAI))["reunioes"]} if os.path.exists(SAI) else {}
R = []; pg = 1; tot = 1
while pg <= tot:
    t = get(B + f"presenca?inicio=2023-01-01&fim={FIM}&page={pg}"); x = plain(re.sub(r"<script.*?</script>|<style.*?</style>", "", t, flags=re.S))
    m = re.search(r"Exibindo \d+ - \d+ de ([\d.]+)", x)
    if m: tot = -(-int(m[1].replace(".", "")) // 10)
    # 14/12/2026: as reuniões mais antigas vêm com o link "/presenca/<id>" (sem "reuniao/"); antes elas eram ignoradas
    ids = list(dict.fromkeys(re.findall(r'href="/comissoes-permanentes/presenca/((?:reuniao/)?\w{5,})"', t)))
    itens = re.findall(r"(\d+)ª Reunião de (Comissão \w+|[^0-9]*?) (Comiss.*?) (\d\d)/(\d\d)/(\d{4}) · (\d\d:\d\d) Presença", x)
    if len(itens) != len(ids): print("aviso: página", pg, len(itens), "reuniões e", len(ids), "links", file=sys.stderr)
    for i, (n, tipo, com, d, mth, a, h) in enumerate(itens):
        if i < len(ids): R.append({"id": ids[i].replace("reuniao/", ""), "n": int(n), "tipo": tipo.replace("Comissão ", "").lower(), "com": com, "d": f"{a}-{mth}-{d}", "h": h})
    pg += 1; time.sleep(0.5)
novos = 0
for r in R:
    # 14/12/2026 (conferência com o e-Legis): a Coordenadoria lança/corrige presença DEPOIS da reunião (Pessoa Idosa 2025 estava
    # "todos ausentes" e hoje está preenchida; faltas viram justificadas). Por isso a presença é baixada de novo quando a lista
    # ainda não tem nenhum presente ou a reunião é dos últimos 60 dias; as demais vêm do cache
    rec = r["d"] >= (datetime.date.fromisoformat(FIM) - datetime.timedelta(days=60)).isoformat()
    if r["id"] in ant and ant[r["id"]].get("m") and not rec and any(s == "P" for _, s in ant[r["id"]]["m"]): r["m"] = ant[r["id"]]["m"]; continue
    r["m"] = membros(get(B + "presenca/" + (r["id"] if r["id"].startswith("reuniao/") else ("reuniao/" if len(r["id"]) < 12 else "") + r["id"]))); novos += 1; time.sleep(0.4)
json.dump({"fonte": B + "presenca", "gerado": datetime.datetime.now().isoformat(timespec="seconds"), "reunioes": R}, open(SAI, "w"), ensure_ascii=False)
print(f"ok: {len(R)} reuniões ({novos} detalhes novos) → {SAI}")
