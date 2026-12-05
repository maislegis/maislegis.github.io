"""Gera dados/painel/sc-saneamento.json (mapa do saneamento em SC, relatório PLC 30/2026).
Fontes: SINISA 2023 (Ministério das Cidades) — bases municipais de Água e Esgoto e Gestão Municipal;
PLC 30/2026 (Anexo Único: unidades de gestão regionais; art. 6º: 750 votos, 40% Estado);
dados/painel/sc-base.json (associações de municípios). Entrada: JSONs extraídos das planilhas (ver README no topo).
Uso: python3 ferramentas/saneamento/gerar_sc_saneamento.py <pasta_com_sinisa_sc.json,esg_sc.json,gm_sc.json,anexo.json>"""
import json, re, sys, unicodedata, math, os
P = sys.argv[1]
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def nk(s): s = unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().upper(); return re.sub(r"[^A-Z]", "", s)
def at(r, i): return r[i] if r and len(r) > i else None
def num(x):
    try: return float(x)
    except (TypeError, ValueError): return None
base = json.load(open(f'{RAIZ}/dados/painel/sc-base.json'))['mun']
ag = json.load(open(f'{P}/sinisa_sc.json')); es = json.load(open(f'{P}/esg_sc.json')); gm = json.load(open(f'{P}/gm_sc.json')); anexo = json.load(open(f'{P}/anexo.json'))
pega = lambda d, w: [v for k, v in d.items() if w in k][0]['rows']
AA = {nk(r[2]): r for r in pega(ag, 'Administrativo')}; AI = {nk(r[2]): r for r in pega(ag, 'Indicadores')}
EA = {nk(r[2]): r for r in pega(es, 'Administrativo')}; EI = {nk(r[2]): r for r in pega(es, 'Indicadores')}
RG = {nk(r[2]): r for r in gm['GM- Regulação de Serviços AG']['rows']}; CP = {nk(r[2]): r for r in gm['GM - Consórcio Público']['rows']}
PL = {nk(r[2]): r for r in gm['GM - Política e Planos']['rows']}
def classe(nat, sig):
    nat = nat or ''
    if 'CASAN' in (sig or '').upper() or 'economia mista' in nat: return 'casan'
    if ';' in nat: return 'misto'
    if 'Autarquia' in nat: return 'autarquia'
    if nat == 'Município': return 'direta'
    if 'Empresa privada' in nat: return 'privada'
    if 'Empresa pública' in nat: return 'empmun'
    if 'Associação' in nat: return 'assoc'
    return 'sd'
M = []
for m in base:
    k = nk(m['n']); a = AA.get(k); ai = AI.get(k); e = EA.get(k); ei = EI.get(k); rg = RG.get(k); cp = CP.get(k); pl = PL.get(k)
    o = {'n': m['n'], 'assoc': m['assoc'], 'meso': m['meso'], 'ug': anexo.get(k)}
    if a:
        o.update(op=classe(a[6], a[8]), prest=(a[7] or '').strip(), sig=(a[8] or '').strip(), nat=a[6], pop=num(a[9]), popu=num(a[10]),
                 inst=a[16] or '', ini=a[18] or '', fim=a[19] or '', recA=num(at(a, 24)), invA=(num(at(a, 81)) or 0) + (num(at(a, 93)) or 0))
    else: o.update(op='sd')
    if ai: o['atA'] = num(at(ai, 9))
    if e:
        o.update(prestE=(at(e, 8) or '').strip(), sigE=(at(e, 9) or '').strip(), natE=at(e, 6), recE=num(at(e, 25)), invE=(num(at(e, 52)) or 0) + (num(at(e, 64)) or 0))
        if not o.get('pop'): o['pop'] = num(at(e, 10))
    if ei: o['atE'] = num(at(ei, 10)); o['trE'] = num(at(ei, 16))
    if at(rg, 5) == 'Sim': o['reg'] = (at(rg, 8) or at(rg, 7) or '').strip()
    if at(cp, 7) == 'Sim': o['cons'] = (at(cp, 10) or '').strip()
    if at(pl, 11): o['plano'] = at(pl, 11) == 'Sim'
    # câmara operacional do PLC 30 (art. 10): CASAN -> CAMOC; só privado -> CAMOP; o resto -> CAMUI
    privE = 'privada' in (o.get('natE') or '').lower()
    if o['op'] == 'casan' or 'CASAN' in (o.get('sigE') or ''): o['cam'] = 'CAMOC'
    elif o['op'] == 'privada' and (not o.get('natE') or privE): o['cam'] = 'CAMOP'
    elif o['op'] == 'sd': o['cam'] = None
    else: o['cam'] = 'CAMUI'
    M.append(o)
# 3 municípios sem dado nas bases de água/esgoto: Frei Rogério e Vargem vêm do SINISA Gestão Municipal 2023 (aba Informações Gerais);
# Papanduva não respondeu ao SINISA 2023 -> estimada pela razão estadual população/eleitorado (marcada como estimada)
GMPOP = {'Frei Rogério': 2435, 'Vargem': 2654}
for o in M:
    if not o.get('pop') and o['n'] in GMPOP: o['pop'] = GMPOP[o['n']]
el = {m['n']: m['el'] for m in base}; com = [o for o in M if o.get('pop')]
raz = sum(o['pop'] for o in com) / sum(el[o['n']] for o in com)
for o in M:
    if not o.get('pop'): o['pop'] = round(el[o['n']] * raz); o['popEst'] = True
# votos (art. 6º): 750; Estado 300; municípios 450 — 1 voto garantido + 155 por quociente populacional inteiro e maiores restos
falta = [o['n'] for o in M if not o.get('pop')]
tot = sum(o.get('pop') or 0 for o in M); R = 450 - len(M)
q = [(o, R * (o.get('pop') or 0) / tot) for o in M]
for o, x in q: o['votos'] = 1 + int(x)
sobra = 450 - sum(o['votos'] for o in M)
for o, x in sorted(q, key=lambda t: -(t[1] - int(t[1])))[:sobra]: o['votos'] += 1
D = {'fonte': 'SINISA 2023 (Ministério das Cidades): bases municipais de Água, Esgoto e Gestão Municipal; PLC 30/2026 (Anexo Único e art. 6º); FECAM (associações, via sc-base.json)',
     'gerado': '2026-12-05', 'aviso': 'Votos simulados com a população do SINISA 2023 (estimativa IBGE); a lei manda usar o último censo. Receitas e investimentos em R$/ano, informados pelos prestadores.',
     'sem_pop': falta, 'mun': M}
json.dump(D, open(f'{RAIZ}/dados/painel/sc-saneamento.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(M), 'municípios; sem pop:', falta)
