# Eventos das comissões e frentes parlamentares (04/12/2026): lê a planilha do Cerimonial/Eventos
# (Google Sheets 19Yg2hnFK7ow0UJs0MzMOnQPbSg1tg9D3u4jznkX33qQ, abas "Calendário" = 2026 e "Calendário - 2025"),
# baixada pelo conector do Google Sheets em dois JSON ({range, values}), e grava dados/painel/alesc-eventos.json.
# Só leva o que o painel usa (data, tipo, assunto, local, cidade, comissão/frente, requerente, público, situação);
# SEI, RCC, serviços, observações e mailing ficam de fora.
# 2023 e 2024 (não estão na planilha) vêm dos Relatórios Anuais da Coordenadoria das Comissões (Word), convertidos com
# textutil -convert html "Relatório Anual 2023.doc" e lidos por eventos_word.py.
# Cada evento ganha a cidade (município de SC) e a distância de ida e volta a partir da ALESC, em Florianópolis
# (linha reta × 1,3, aproximação da distância por estrada), para o destaque de quilômetros rodados.
# O público informado na planilha ficou de fora (04/12/2026): registro incompleto, o usuário pediu para não usar.
# Uso: python3 ferramentas/comissoes/eventos.py <aba-2026.json> <aba-2025.json> [2023=relatorio-2023.html 2024=relatorio-2024.html]
import json, re, sys, unicodedata, datetime, math, os
sys.path.insert(0, os.path.dirname(__file__)); import eventos_word

def norm(s):
    s = unicodedata.normalize("NFD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", s)).strip()

CHAVES = [("agricultura", r"agricultura"), ("municipais", r"assuntos municipais"), ("ccj", r"constituicao e justica"), ("defesacivil", r"defesa civil|desastres"),
  ("crianca", r"crianca"), ("deficiencia", r"deficiencia"), ("dh", r"direitos humanos"), ("economia", r"economia|tecnologia ciencia|ciencia tecnologia"), ("educacao", r"educacao"),
  ("esportes", r"esporte"), ("financas", r"financas"), ("pesca", r"pesca"), ("drogas", r"drogas"), ("relacoes", r"relacionamento institucional|mercosul"), ("saude", r"saude"),
  ("seguranca", r"seguranca"), ("trabalho", r"trabalho"), ("transportes", r"transporte"), ("turismo", r"turismo"), ("idoso", r"idos"), ("consumidor", r"consumidor|legislacao participativa"),
  ("etica", r"etica e decoro"), ("ambiente", r"meio ambiente"), ("animal", r"animal")]
def chave(org):
    n = norm(org)
    if "frente" in n: return "frente"
    if "forum" in n: return "forum"
    for k, rx in CHAVES:
        if re.search(rx, n): return k
    return None

HOJE = datetime.date.today().isoformat()
REQ = {"Mario Motta": "Mário Motta", "Napoleão Bernades": "Napoleão", "Mauro de Nadal": "Mauro De Nadal", "José Milton": "José Milton Scheffer"}
FORA = re.compile(r"feriado|ponto facultativo|recesso|carnaval", re.I)
def tipo(evento, assunto):
    a, e = norm(assunto), norm(evento)
    for t, rx in (("Audiência pública", r"^audiencia publica"), ("Seminário", r"^seminario"), ("Simpósio", r"^simposio"), ("Fórum", r"^forum"), ("Congresso", r"^congresso"),
                  ("Lançamento de frente parlamentar", r"^lancamento da frente|^lancamento de frente"), ("Reunião de frente parlamentar", r"^reuniao (da|de) frente|^frente parlamentar"), ("Palestra", r"^palestra")):
        if re.search(rx, a): return t
    if "audiencia" in e: return "Audiência pública"
    if "lancamento" in e: return "Lançamento de frente parlamentar"
    if "frente" in e: return "Reunião de frente parlamentar"
    for t in ("Seminário", "Simpósio", "Fórum", "Congresso", "Palestra", "Sessão"):
        if norm(t) in e: return t if t != "Sessão" else "Sessão itinerante"
    return "Outros eventos"

def datas(txt, ano):
    # O ano vem da aba (a planilha tem anos digitados errados, ex.: "11/04/2026" na aba de 2025).
    # Se a célula traz duas datas com anos diferentes ("28/11/2025 / 23/02/2026"), foi remarcado: vale a última.
    achou = re.findall(r"(\d{1,2})/(\d{1,2})(?:/(\d{2,4}))?", txt or "")
    if len({y for _, _, y in achou if y}) > 1: achou = achou[-1:]
    out = []
    for d, m, _ in achou:
        try: out.append(datetime.date(ano, int(m), int(d)).isoformat())
        except ValueError: pass
    return out

# Situação (08/12/2026, pedido do usuário: cancelado ou não realizado não conta nos relatórios):
# só "Concluído" na planilha é realizado; "Cancelado" é cancelado; data já passada sem "Concluído" (Tramitando, em branco,
# adiado, suspenso) é "nao_realizado" e fica fora das contas; data por vir é "previsto".
def situacao(st, d):
    if re.search(r"cancel", st, re.I): return "cancelado"
    if re.search(r"conclu", st, re.I): return "realizado"
    return "nao_realizado" if d < HOJE else "previsto"

def ler(arq, ano):
    v = json.load(open(arq))["values"]; R = []
    for r in v[1:]:
        r = (r + [""] * 14)[:14]
        st, _, _, data, ant, hora, evento, assunto, local, _, cid, org, req, _pub = [str(x).strip() for x in r]
        if not assunto or FORA.search(evento + " " + assunto + " " + org + " " + st): continue
        ds = datas(data, ano); alt = re.search(r"alterad[ao] para (.+)", ant, re.I)
        if alt and datas(alt.group(1), ano): ds = datas(alt.group(1), ano)
        if not ds: continue
        cidade_ = cidade(None if local in ("N/A", "") else local, assunto, None if cid in ("N/A", "") else cid)
        R.append({"d": ds[0], "ate": ds[-1] if len(ds) > 1 and ds[-1] > ds[0] else None,
                  "h": hora if hora not in ("N/A", "") else None, "tipo": tipo(evento, assunto), "assunto": re.sub(r"\s+", " ", assunto),
                  "local": None if local in ("N/A", "") else re.sub(r"\s+", " ", local), "cidade": cidade_, "km": km(cidade_), "sede": bool(local and SEDE.search(local)),
                  "org": org or None, "chave": chave(org), "req": dep(req),
                  "st": situacao(st, ds[0])})
    return R

# municípios de SC (dados/painel/sc-base.json) para achar a cidade e a distância
MUN = {norm(m["n"]): m for m in json.load(open("dados/painel/sc-base.json"))["mun"]}
MUNS = sorted(MUN, key=len, reverse=True)
ALESC = (-27.5954, -48.5480)
CASA = re.compile(r"gabinete|gab\. dep|sala de imprensa|cost[aã]o do santinho|tribunal de contas|plen[aá]rio|plenarinho|audit[oó]rio deputad|sala de reuni|sala \d|sala das comiss|alesc|assembleia legislativa|antonieta|osni r[eé]gis|stuart wright", re.I)
APELIDO = {"chapecco": "Chapecó", "chapeco": "Chapecó", "sera": "Seara", "externo santo amaro": "Santo Amaro da Imperatriz", "santo amaro": "Santo Amaro da Imperatriz"}
SEDE = re.compile(r"plen[aá]rio|plenarinho|stuart wright|osni r[eé]gis|antonieta|salas? (de reuni|das comiss|\d)|sala \d+ das comiss", re.I)
def cidade(local, assunto, cid=None):
    # ordem (05/12/2026): sede da ALESC → cidade escrita no local → coluna Cidade da planilha → cidade citada no assunto
    # (a coluna Cidade às vezes repete "Florianópolis" para evento em Joinville, Rio do Sul etc.)
    if local and norm(local) in APELIDO: return APELIDO[norm(local)]
    if local and re.search(r"meia praia", local, re.I): return "Itapema"
    for rx, c in ((r"unesc|est[eê]ner soratto", "Criciúma"), (r"dimas schlickmann", "São Ludgero"), (r"univinte|fucap", "Capivari de Baixo"), (r"sociesc.*get[uú]lio vargas", "Joinville")):
        if local and re.search(rx, local, re.I): return c
    if local and (SEDE.search(local) or CASA.search(local)): return "Florianópolis"
    if local:
        n = " " + norm(re.sub(r"^externo\s*-?\s*", "", local, flags=re.I)) + " "
        for k in MUNS:
            if len(k) > 4 and " " + k + " " in n: return MUN[k]["n"]
    cn = norm(re.sub(r" - (SC|Sul)$", "", cid or ""))
    if cn in MUN and cn != "florianopolis": return MUN[cn]["n"]
    if assunto:
        n = " " + norm(assunto) + " "
        for k in MUNS:
            if len(k) > 4 and " " + k + " " in n: return MUN[k]["n"]
    return MUN[cn]["n"] if cn in MUN else None
def km(c):
    if not c or c == "Florianópolis": return 0
    m = MUN[norm(c)]; la1, lo1, la2, lo2 = map(math.radians, (ALESC[0], ALESC[1], m["lat"], m["lon"]))
    d = 2 * 6371 * math.asin(math.sqrt(math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2))
    return round(2 * 1.3 * d)
DEP = {"marcos jose de abreu": "Marquito", "marquito": "Marquito", "pe pedro": "Padre Pedro", "padre pedro": "Padre Pedro", "napoleao": "Napoleão", "jose milton": "José Milton Scheffer",
       "fernando kreling": "Fernando Krelling", "sergio motta": "Sergio Motta", "marcos do rosa": "Marcos da Rosa", "mario motta": "Mário Motta", "mauro de nadal": "Mauro De Nadal",
       "vicente caropreso": "Dr. Vicente Caropreso", "pedrao": "Pedrão Silvestre", "carminatti": "Luciane Carminatti", "emerson stein": "Emerson Stein"}
def dep(t):
    t = re.split(r"\s+e\s+deputad|\s*/\s*|\s*,\s*|\s+e\s+(?=[A-Z])", re.sub(r"^\s*(deputad[oa]s?|dep\.)\s*", "", t or "", flags=re.I).strip())[0].strip(" .-")
    t = re.sub(r"\s+(s/ ?rqs?|-.*)$", "", t, flags=re.I).strip()
    n = norm(t)
    for k, v in DEP.items():
        if k in n: return v
    return t or None
MES = {m: i + 1 for i, m in enumerate(["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"])}
def lerWord(arq, ano):
    R = []
    for r in eventos_word.registros(arq):
        partes = [v for bloco in r["antes"] for _, v in bloco if norm(v) not in ("forum", "local", "atividade", "comissaoassuntolocaldata deputado requerente")]
        partes = [re.sub(r"^ComissãoAssuntoLocalData Deputado Requerente\s*", "", v) for v in partes]
        partes = [v for v in partes if v]
        if not partes: continue
        dt = re.sub(r"/\s*([a-z]{3})", lambda m: "/%02d" % MES.get(m.group(1).lower(), 0), r["data"])
        ds = datas(dt, ano)
        if not ds: continue
        if r["sec"] == "fre":
            org, ass, loc = ("Frente Parlamentar" if "frente" in norm(partes[0]) else "Fórum Parlamentar"), partes[0], (partes[-1] if len(partes) > 1 else None)
            t = "Lançamento de frente parlamentar" if re.search(r"lan[cç]amento", partes[0], re.I) else "Reunião de frente parlamentar"
        else:
            org = partes[0]; loc = partes[-1] if len(partes) > 2 else None; ass = " ".join(partes[1:-1]) if len(partes) > 2 else partes[-1]
            t = "Audiência pública" if r["sec"] == "aud" else tipo("", ass)
        c = cidade(loc, ass)
        R.append({"d": ds[0], "ate": ds[-1] if len(ds) > 1 and ds[-1] > ds[0] else None, "h": None, "tipo": t, "assunto": ass, "local": loc, "cidade": c, "km": km(c), "sede": bool(loc and SEDE.search(loc)),
                  "org": org, "chave": chave(org), "req": dep(r["req"]), "st": "realizado", "fonte": "relatorio"})
    return R

if __name__ == "__main__":
    a26, a25 = sys.argv[1], sys.argv[2]
    W = [x for a in sys.argv[3:] for x in lerWord(a.split("=", 1)[1], int(a.split("=", 1)[0]))]
    # sem os Word de 2023/2024, mantém as linhas deles que já estão no arquivo publicado
    if not W: W = [x for x in json.load(open("dados/painel/alesc-eventos.json"))["eventos"] if x.get("fonte") == "relatorio"]
    E = sorted(W + ler(a25, 2025) + ler(a26, 2026), key=lambda x: (x["d"], x["h"] or ""))
    json.dump({"fonte": "2023-2024: Relatórios Anuais da Coordenadoria das Comissões; 2025-2026: planilha de eventos das comissões e frentes parlamentares (abas Calendário 2025 e 2026)", "gerado": datetime.datetime.now().isoformat(timespec="seconds"), "eventos": E},
              open("dados/painel/alesc-eventos.json", "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(E), "eventos")
