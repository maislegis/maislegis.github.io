# Eventos das comissões e frentes parlamentares (04/12/2026): lê a planilha do Cerimonial/Eventos
# (Google Sheets 19Yg2hnFK7ow0UJs0MzMOnQPbSg1tg9D3u4jznkX33qQ, abas "Calendário" = 2026 e "Calendário - 2025"),
# baixada pelo conector do Google Sheets em dois JSON ({range, values}), e grava dados/painel/alesc-eventos.json.
# Só leva o que o painel usa (data, tipo, assunto, local, cidade, comissão/frente, requerente, público, situação);
# SEI, RCC, serviços, observações e mailing ficam de fora.
# Uso: python3 ferramentas/comissoes/eventos.py <aba-2026.json> <aba-2025.json>
import json, re, sys, unicodedata, datetime

def norm(s):
    s = unicodedata.normalize("NFD", str(s or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", s)).strip()

CHAVES = [("agricultura", r"agricultura"), ("municipais", r"assuntos municipais"), ("ccj", r"constituicao e justica"), ("defesacivil", r"defesa civil|desastres"),
  ("crianca", r"crianca"), ("deficiencia", r"deficiencia"), ("dh", r"direitos humanos"), ("economia", r"economia|tecnologia ciencia|ciencia tecnologia"), ("educacao", r"educacao"),
  ("esportes", r"esporte"), ("financas", r"financas"), ("pesca", r"pesca"), ("drogas", r"drogas"), ("relacoes", r"relacionamento institucional|mercosul"), ("saude", r"saude"),
  ("seguranca", r"seguranca"), ("trabalho", r"trabalho"), ("transportes", r"transportes"), ("turismo", r"turismo"), ("idoso", r"idos"), ("consumidor", r"consumidor|legislacao participativa"),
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

def ler(arq, ano):
    v = json.load(open(arq))["values"]; R = []
    for r in v[1:]:
        r = (r + [""] * 14)[:14]
        st, _, _, data, ant, hora, evento, assunto, local, _, cidade, org, req, pub = [str(x).strip() for x in r]
        if not assunto or FORA.search(evento + " " + assunto + " " + org + " " + st): continue
        ds = datas(data, ano); alt = re.search(r"alterad[ao] para (.+)", ant, re.I)
        if alt and datas(alt.group(1), ano): ds = datas(alt.group(1), ano)
        if not ds: continue
        try: p = int(re.sub(r"\D", "", pub)) if re.sub(r"\D", "", pub) else None
        except ValueError: p = None
        R.append({"d": ds[0], "ate": ds[-1] if len(ds) > 1 and ds[-1] > ds[0] else None,
                  "h": hora if hora not in ("N/A", "") else None, "tipo": tipo(evento, assunto), "assunto": re.sub(r"\s+", " ", assunto),
                  "local": None if local in ("N/A", "") else re.sub(r"\s+", " ", local), "cidade": None if cidade in ("N/A", "") else cidade,
                  "org": org or None, "chave": chave(org), "req": REQ.get(req.strip(), req.strip()) or None, "pub": p,
                  "st": "cancelado" if re.search(r"cancel", st, re.I) else ("realizado" if re.search(r"conclu", st, re.I) or ds[0] <= HOJE else "previsto")})
    return R

if __name__ == "__main__":
    a26, a25 = sys.argv[1], sys.argv[2]
    E = sorted(ler(a25, 2025) + ler(a26, 2026), key=lambda x: (x["d"], x["h"] or ""))
    json.dump({"fonte": "Planilha de eventos das comissões e frentes parlamentares (abas Calendário 2025 e 2026)", "gerado": datetime.datetime.now().isoformat(timespec="seconds"), "eventos": E},
              open("dados/painel/alesc-eventos.json", "w"), ensure_ascii=False, separators=(",", ":"))
    print(len(E), "eventos")
