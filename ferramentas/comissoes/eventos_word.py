# Lê as listas de audiências públicas, eventos e atividades de frentes/fóruns dos Relatórios Anuais da Coordenadoria
# das Comissões (Word .doc convertido em HTML com: textutil -convert html arquivo.doc). Usado por eventos.py (04/12/2026).
import re, json, sys, html
def blocos(path):
    s = open(path, encoding='utf-8', errors='replace').read()
    s = s[s.find('<body'):]
    out = []
    for m in re.finditer(r'<p[^>]*>(.*?)</p>', s, re.S):
        inner = m.group(1)
        partes = []
        for mm in re.finditer(r'<span class="s2">(.*?)</span>|([^<]+)|<[^>]+>', inner, re.S):
            if mm.group(1) is not None: partes.append(('S', html.unescape(re.sub(r'<[^>]+>', '', mm.group(1)))))
            elif mm.group(2) is not None: partes.append(('T', html.unescape(mm.group(2))))
        partes = [(k, re.sub(r'\s+', ' ', v).strip()) for k, v in partes]
        partes = [(k, v) for k, v in partes if v]
        txt = ' '.join(v for _, v in partes)
        out.append((txt, partes, m.start()))
    return out
DATA = re.compile(r'^\d{1,2}(\s*(e|a|à)\s*\d{1,2})?\s*/\s*(\d{1,2}|[a-z]{3})(\s*/\s*\d{2,4})?(\s*(e|a)\s*\d{1,2}/\d{1,2}/\d{2,4})?\.?$', re.I)
def registros(path):
    B = blocos(path); sec = None; R = []; pend = []
    for i, (txt, partes, pos) in enumerate(B):
        n = txt.lower()
        if re.search(r'foram realizad[ao]s \d+ audi', n): sec = 'aud'; pend = []; continue
        if re.search(r'foram realizad[ao]s \d+ eventos', n): sec = 'eve'; pend = []; continue
        if re.search(r'fóruns e frentes parlamentares|frentes parlamentares em 20|atividades realizadas pelas frentes|fóruns parlamentares em atividade', n) and len(txt) < 120: sec = 'fre'; pend = []; continue
        if re.search(r'grupos de trabalho|quadro 0\d', n) and len(txt) < 140:
            if 'grupos de trabalho' in n: sec = None
            pend = []; continue
        if not sec or not txt: continue
        if txt.upper() in ('COMISSÃO', 'ASSUNTO', 'LOCAL', 'DATA', 'DEPUTADO REQUERENTE', 'REQUERENTE', 'FÓRUMLOCAL', 'FÓRUM', 'ATIVIDADE', 'FRENTE'): continue
        if DATA.match(txt.replace(' ', '')) or DATA.match(txt):
            R.append({'sec': sec, 'antes': pend, 'data': txt, 'req': None}); pend = []; continue
        if R and R[-1]['req'] is None and not pend and R[-1]['sec'] == sec and (re.match(r'^(deputad[oa]|dep\.)', txt, re.I) or len(txt) < 60):
            R[-1]['req'] = txt; continue
        pend.append(partes)
    return R
if __name__ == '__main__':
    R = registros(sys.argv[1]); import collections
    print(collections.Counter(r['sec'] for r in R))
    for r in R[:3] + R[70:73] + [x for x in R if x['sec']=='fre'][:4]: print(json.dumps(r, ensure_ascii=False)[:400])
