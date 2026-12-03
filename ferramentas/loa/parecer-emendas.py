# Emendas impositivas do parecer da CFT à LOA (Anexo I), lidas do PDF pela posição de cada palavra (03/12/2026).
# Pedido do usuário: consolidar as emendas da LOA 2027 na aba Transparência SC do Gabinete, com filtros e relatório.
# Uso: swift ferramentas/loa/pdf-palavras.swift PARECER.pdf 0 999 > /tmp/w.json
#      python3 ferramentas/loa/parecer-emendas.py /tmp/w.json 2027 "PL nº 0633/2026 · parecer da CFT (relator dep. Marcos Vieira)"
# Saída: dados/painel/loa-2027-emendas.json (~400 KB). Confere com o total do anexo (3.237 emendas na LOA 2027).
import json, re, sys, unicodedata
from collections import defaultdict
W, ANO, FONTE = sys.argv[1], int(sys.argv[2]), sys.argv[3]
L = json.load(open(W)); P = defaultdict(lambda: defaultdict(list))
for p, x, y, w in L: P[p][y].append((x, w))
COL = [('emenda', 0), ('codep', 44), ('autor', 80), ('mun', 210), ('funcao', 264), ('uo', 349), ('objeto', 525), ('valor', 780)]
def col(x):
  c = 'emenda'
  for n, x0 in COL:
    if x >= x0 - 1: c = n
  return c
def titulo(p): return ' '.join(w for y in sorted(P[p], reverse=True)[:3] for x, w in sorted(P[p][y]))
rows = []; cur = None
for p in sorted(P):
  if 'Demonstrativo Emenda Parlamentar Impositiva' not in titulo(p): continue
  linhas = []
  for y in sorted(P[p], reverse=True):
    ws = sorted(set(P[p][y])); txt = ' '.join(w for x, w in ws)
    if 'Demonstrativo' in txt or txt.startswith('Emenda Cod') or txt.startswith('* Código') or re.fullmatch(r'\d{1,3}', txt): continue
    cells = defaultdict(list); prev = None
    for x, w in ws:
      c = col(x)
      if prev and prev[0] == c and len(w) <= 2 and prev[2].endswith(w) and x - prev[1] < 6 * len(prev[2]) + 4: continue  # eco do fim da palavra
      cells[c].append(w); prev = (c, x, w)
    e = cells.get('emenda'); linhas.append((y, cells, bool(e and re.fullmatch(r'\d{1,5}', e[0]))))
  # células alinhadas no topo: a linha de baixo continua a emenda de cima (inclusive no topo da página seguinte)
  for y, cells, s0 in linhas:
    if s0: cur = {k: [] for k, _ in COL}; cur['pag'] = p + 1; rows.append(cur)
    if cur is None: continue
    for k, v in cells.items(): cur[k] += v
sem = lambda s: unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().upper()
EST = json.load(open('dados/painel/sc-estadual.json'))['c']; BASE = json.load(open('dados/painel/sc-base.json'))['mun']
MUN = {sem(m['n']): m for m in BASE}
def deputado(a):
  a = re.sub(r'^DEP\.?\s+', '', a).strip()
  if a.startswith('PADRE PEDRO'): a = 'PADRE PEDRO BALDISSERA'
  k = sem(a).replace('DR. ', '').replace('.', '')
  for c in EST:
    u = sem(c['u']).replace('DR. ', '').replace('.', '')
    if u == k: return c['u']
  return ' '.join(w if w in ('da', 'de', 'do', 'dos', 'das') else w.capitalize() for w in a.lower().split())
F = {}; U = {}; out = []
def ix(D, v): D.setdefault(v, len(D)); return D[v]
for r in rows:
  g = {k: ' '.join(r[k]) for k, _ in COL}
  g['uo'] = re.sub(r'\s+TOTAL$', '', g['uo']); g['objeto'] = re.sub(r'\s*DE EMENDAS PARLAMENTARES IMPOSITIVAS:\s*\d+$', '', g['objeto'])
  val = re.findall(r'\d{1,3}(?:\.\d{3})*,\d{2}', g['valor'])
  g['mun'] = {'Massarandu ba': 'Massaranduba', 'Herval do Oeste': "Herval d'Oeste", 'Grão Pará': 'Grão-Pará'}.get(g['mun'], g['mun']); m = MUN.get(sem(g['mun']))
  out.append([int(g['emenda'].split()[0]), deputado(g['autor']), m['n'] if m else g['mun'], (m or {}).get('assoc') or '', ix(F, re.sub(r'^\d+\s+', '', g['funcao'])), ix(U, g['uo']),
              g['objeto'].strip(), float(val[0].replace('.', '').replace(',', '.')), r['pag']])
D = {'ano': ANO, 'fonte': FONTE, 'gerado': '2026-12-03', 'campos': ['n', 'dep', 'mun', 'assoc', 'fun', 'uo', 'obj', 'v', 'pag'], 'fun': list(F), 'uo': list(U), 'linhas': out}
json.dump(D, open(f'dados/painel/loa-{ANO}-emendas.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'emendas ·', round(sum(o[7] for o in out), 2), '· sem município conhecido:', sorted({o[2] for o in out if not o[3]})[:20])
