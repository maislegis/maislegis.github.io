#!/usr/bin/env python3
"""Fotos das comissões no acervo da Agência Alesc (06/12/2026, aba Destaques e relatórios).

Para cada comissão permanente, busca álbuns em alesc.sc.gov.br/fotos/albuns pelo nome da comissão, guarda até 6
(título, data, capa, link do álbum e crédito do fotógrafo) em dados/painel/alesc-fotos.json. As imagens NÃO são
copiadas: a página usa o endereço da própria Alesc. Regras de uso do acervo: sem fins comerciais ou publicitários
e crédito obrigatório "Nome do fotógrafo / Agência Alesc" (Lei 9.610/98) — o crédito vai junto de cada foto.
~24 buscas + ~140 páginas de álbum, uma por vez, com pausa; rodar de vez em quando (não é rotina)."""
import json, re, html, time, urllib.request, urllib.parse, unicodedata
from pathlib import Path
RAIZ = Path(__file__).resolve().parents[2]
UA = {"User-Agent": "Mozilla/5.0 (+LEGIS; consulta ao acervo publico de fotos)"}
def get(u):
    time.sleep(0.6)
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read().decode("utf-8", "replace")
def norm(s): return re.sub(r"[^a-z ]", " ", unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().lower())
def busca(txt):
    s = get("https://www.alesc.sc.gov.br/fotos/albuns/?pesquisa=1&texto=" + urllib.parse.quote(txt) + "&categoria=&tipo=album&periodo=")
    out = []
    for m in re.finditer(r'src="([^"]+\.jpg)"[^>]*alt="([^"]*)"[^>]*class="lab-cover"', s):
        antes = s[max(0, m.start() - 3000):m.start()]; hs = re.findall(r'href="(https://www\.alesc\.sc\.gov\.br/fotos/album/[^"]+)"', antes)
        if not hs: continue
        depois = s[m.end():m.end() + 1500]; d = re.search(r"(\d\d)/(\d\d)/(\d{4})", depois)
        dd = ""
        if d:   # o site mistura dd/mm e mm/dd: se o 1º número passa de 12 é dia; se o 2º passa de 12, é mm/dd
            a, b, y = d.groups(); dd = f"{y}-{b}-{a}" if int(a) > 12 else f"{y}-{a}-{b}" if int(b) > 12 else f"{y}-{b}-{a}"
        out.append({"t": html.unescape(m.group(2)).strip(), "d": dd, "img": m.group(1), "url": hs[-1]})
    return out
def credito(url):
    try: s = get(url)
    except Exception: return ""
    m = re.search(r"Foto:\s*([^<]{3,80}?)\s*/\s*Ag[êe]ncia Alesc", s)
    return (m.group(1).strip() + " / Agência Alesc") if m else "Agência Alesc"
D = json.loads((RAIZ / "dados/painel/alesc-comissoes-anual.json").read_text())
R = {"gerado": time.strftime("%Y-%m-%d"), "fonte": "Agência Alesc — alesc.sc.gov.br/fotos (uso não comercial, crédito obrigatório)", "com": {}}
for c in D["comissoes"]:
    nome = c["nome"]; curto = re.sub(r"^Comissão (de |da |do |dos |das )", "", nome)
    chave_n = norm(curto).split()[:2]
    vistos, L = set(), []
    for q in [nome, "Comissão de " + curto.split(",")[0].split(" e ")[0]]:
        try: res = busca(q)
        except Exception as e: print("falhou", q, e); continue
        for a in res:
            if a["url"] in vistos: continue
            if not all(w in norm(a["t"]) for w in chave_n if len(w) > 3): continue   # o título do álbum precisa citar a comissão
            if re.search(r"conjunta|itinerante|mista", norm(a["t"])): continue    # só a comissão, sozinha
            vistos.add(a["url"]); L.append(a)
        if len(L) >= 6: break
    L = sorted(L, key=lambda a: a["d"], reverse=True)[:6]
    for a in L: a["cred"] = credito(a["url"])
    R["com"][c["chave"]] = L
    print(f'{c["chave"]}: {len(L)} álbuns')
(RAIZ / "dados/painel/alesc-fotos.json").write_text(json.dumps(R, ensure_ascii=False))
print("ok:", sum(len(v) for v in R["com"].values()), "fotos")
