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
    ids = list(dict.fromkeys(re.findall(r'href="/comissoes-permanentes/presenca/reuniao/(\w+)"', t)))
    itens = re.findall(r"(\d+)ª Reunião de (Comissão \w+|[^0-9]*?) (Comiss.*?) (\d\d)/(\d\d)/(\d{4}) · (\d\d:\d\d) Presença", x)
    if len(itens) != len(ids): print("aviso: página", pg, len(itens), "reuniões e", len(ids), "links", file=sys.stderr)
    for i, (n, tipo, com, d, mth, a, h) in enumerate(itens):
        if i < len(ids): R.append({"id": ids[i], "n": int(n), "tipo": tipo.replace("Comissão ", "").lower(), "com": com, "d": f"{a}-{mth}-{d}", "h": h})
    pg += 1; time.sleep(0.5)
novos = 0
for r in R:
    if r["id"] in ant and ant[r["id"]].get("m"): r["m"] = ant[r["id"]]["m"]; continue
    r["m"] = membros(get(B + "presenca/reuniao/" + r["id"])); novos += 1; time.sleep(0.4)
json.dump({"fonte": B + "presenca", "gerado": datetime.datetime.now().isoformat(timespec="seconds"), "reunioes": R}, open(SAI, "w"), ensure_ascii=False)
print(f"ok: {len(R)} reuniões ({novos} detalhes novos) → {SAI}")
