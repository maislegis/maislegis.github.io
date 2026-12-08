#!/usr/bin/env python3
"""Gera os relatórios de derrubada de veto (painel/veto-*.html) a partir de um arquivo de conteúdo por veto.

Modelo pedido pelo usuário em 08/12/2026, a partir do relatório do IPVA:
  1. Resumo executivo (o projeto, o veto, por que derrubar, números)
  2. O projeto (ementa, texto aprovado, base legal, tramitação)
  3. Razões do veto, uma por tópico, cada uma com a tabela de contraponto
  4. Argumentos de mérito
  5. Discurso para a derrubada (consolida os argumentos e o apelo de mérito)
  6. Anexos e fontes

Uso:  python3 ferramentas/vetos/gerar.py ipva            (gera painel/veto-ipva-bom-condutor.html)
      python3 ferramentas/vetos/gerar.py ipva --pdf      (também o PDF em relatorios/)
O conteúdo de cada veto fica em ferramentas/vetos/<nome>.py (dicionário VETO). Textos podem ter HTML simples
(<b>, <i>, <br>). Mesmo padrão visual dos documentos impressos do +LEGIS: etiquetas neutras, verde para o que é
favorável, texto justificado, sem botões na impressão.

Se o VETO tiver a chave "plenario", gera também a Instrução de plenário (painel/veto-*-plenario.html, 2 páginas):
o que o Governo alega × por que derrubar, todas as razões com a resposta curta, 4 argumentos de mérito, fala de
1 minuto para a tribuna e o que fazer antes da votação. Pedido do usuário em 08/12/2026: o relatório completo é
conteúdo demais para instruir o Plenário.
"""
import base64, html, importlib.util, os, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
AQUI = os.path.dirname(os.path.abspath(__file__))
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

CSS = r"""
@page{size:A4;margin:16mm 14mm 16mm}
*{box-sizing:border-box;-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
html{background:#E9ECEE}
body{font-family:Inter,system-ui,sans-serif;color:#15191C;margin:0;padding:28px 14px 48px;font-size:14px;line-height:1.7}
.doc{background:#fff;max-width:940px;margin:0 auto;padding:44px 56px 40px;box-shadow:0 10px 40px rgba(0,0,0,.12);position:relative;overflow:hidden}
.agua{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:0}.agua span{font-size:150px;font-weight:800;color:rgba(0,0,0,.025);transform:rotate(-24deg)}
.doc>*:not(.agua){position:relative;z-index:1}
/* cabeçalho */
.cab{display:flex;align-items:flex-end;justify-content:space-between;gap:10px}.wm{font-size:19px;font-weight:800;line-height:1}.wm span{color:#1FA83A}.wm svg,.wm img{height:24px;width:auto}
.wms{font-size:8.5px;font-weight:800;letter-spacing:.2em;color:#6B7178;text-transform:uppercase;margin-top:5px}
.meta{text-align:right;font-size:11px;color:#3F454B;line-height:1.5}.meta b{color:#111}
.regra{margin:14px 0 26px;height:2px;background:#A9AEB3;position:relative}.regra:after{content:"";position:absolute;left:0;right:0;top:4px;height:1px;background:#D3D6D8}
.sobre{font-size:10px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#1FA83A;margin:0 0 8px}
h1{font-size:30px;line-height:1.18;font-weight:800;letter-spacing:-.02em;margin:0 0 10px}
.sub{font-size:15px;color:#4A5157;line-height:1.6;margin:0 0 18px;max-width:760px}
.idt{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:12px;color:#3F454B;margin:0 0 18px}
.eto{display:inline-grid;grid-template-columns:auto auto;border-radius:4px;overflow:hidden;font-size:10px;font-weight:700;letter-spacing:.03em;line-height:1;vertical-align:middle}
.eto b,.eto span{display:flex;align-items:center;justify-content:center;padding:5px 7px}.eto b{background:#3F454B;color:#fff}.eto span{background:#E4E7E9;color:#3F454B}.eto.cv b{background:#8A9096}
.com{display:inline-flex;align-items:center;font-size:10.5px;font-weight:700;border-radius:999px;padding:3px 10px;border:1px solid #C9CDD1;color:#3F454B}.com.ja{background:#1FA83A;border-color:#1FA83A;color:#fff}.com.no{background:#fff;border-color:#A9AEB3;color:#6B7178}
.ferr{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 26px}.ferr button,.ferr a{font:600 12.5px Inter,system-ui,sans-serif;border:1px solid #DCDFE2;background:#fff;border-radius:999px;padding:8px 14px;cursor:pointer;color:#111;text-decoration:none}.ferr button:hover,.ferr a:hover{background:#F3F5F6}
/* sumário */
.sum{display:grid;grid-template-columns:repeat(3,1fr);gap:0;border:1px solid #DCDFE2;border-radius:12px;overflow:hidden;margin:0 0 8px}
.sum a{display:flex;gap:10px;align-items:baseline;padding:11px 14px;color:#15191C;text-decoration:none;font-size:12.5px;font-weight:600;border-right:1px solid #E6E8EA;border-bottom:1px solid #E6E8EA}
.sum a:hover{background:#F5F7F8}.sum a i{font-style:normal;font-weight:800;color:#1FA83A;font-variant-numeric:tabular-nums}
/* seções */
.sec{display:flex;align-items:baseline;gap:14px;margin:54px 0 18px;padding-bottom:10px;border-bottom:2px solid #15191C;break-after:avoid}
.sec i{font-style:normal;font-size:30px;font-weight:800;color:#1FA83A;line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.sec h2{margin:0;font-size:21px;font-weight:800;letter-spacing:-.01em;line-height:1.2}
.sec small{margin-left:auto;font-size:11.5px;color:#8A9096;font-weight:600;text-align:right}
h3{font-size:15.5px;font-weight:800;margin:30px 0 10px;letter-spacing:-.005em;break-after:avoid}
p,li{font-size:14px;line-height:1.72;color:#262B2F}p{margin:0 0 12px}ul,ol{margin:6px 0 14px;padding-left:22px}li{margin:4px 0}
b{color:#111}
p,li,.cx,.cit,.ex p,.ex li,.rz .diz,.ct td+td,.mer p,.disc p{text-align:justify;text-align-last:left;hyphens:auto;-webkit-hyphens:auto}
/* resumo executivo */
.kpi{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin:0 0 18px}
.kpi div{border:1px solid #DCDFE2;border-radius:12px;padding:13px 14px;background:#F5F7F8}
.kpi b{display:block;font-size:21px;font-weight:800;letter-spacing:-.01em;line-height:1.1;font-variant-numeric:tabular-nums}
.kpi span{display:block;font-size:9px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#6B7178;margin-top:6px}
.kpi small{display:block;font-size:11px;color:#6B7178;margin-top:3px;line-height:1.4}.kpi .ok b{color:#1FA83A}
.ex{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.ex>div{border:1px solid #DCDFE2;border-radius:14px;padding:18px 20px;background:#fff;break-inside:avoid}
.ex>div.lar{grid-column:1/-1;background:#F2FAF4;border-color:#BFE3C7}
.ex h4{margin:0 0 8px;font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#6B7178}
.ex .lar h4{color:#157A2B}
.ex p,.ex li{font-size:13.5px;line-height:1.65}.ex ul{margin:0;padding-left:18px}.ex p:last-child{margin:0}
/* projeto */
.cit{border-left:3px solid #1FA83A;background:#F5F7F8;border-radius:0 12px 12px 0;padding:14px 18px;margin:8px 0 16px;font-size:14.5px;line-height:1.65;color:#262B2F;font-style:italic;break-inside:avoid}
.cit span{display:block;font-style:normal;font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#6B7178;margin-top:8px}
.tl{display:grid;grid-template-columns:104px 1fr;gap:7px 16px;font-size:13px;margin:8px 0 6px}.tl b{font-variant-numeric:tabular-nums;color:#111}.tl span{color:#3F454B;line-height:1.55}
.fig{margin:14px auto 6px;max-width:360px;break-inside:avoid;text-align:center}.fig img{width:100%;border:1px solid #DCDFE2;border-radius:12px}.fig figcaption{font-size:11px;color:#6B7178;margin-top:6px;line-height:1.45}
/* razões e contrapontos */
.rz{border:1px solid #DCDFE2;border-radius:16px;margin:0 0 22px;overflow:hidden}
.rzh{display:flex;align-items:flex-start;gap:14px;padding:16px 20px 14px;background:#F5F7F8;border-bottom:1px solid #E3E6E8;break-after:avoid;break-inside:avoid}
.rzn{flex:none;font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#fff;background:#3F454B;border-radius:6px;padding:6px 9px;margin-top:2px}
.rzh h3{margin:0;font-size:16.5px;line-height:1.35}.rzh small{display:block;font-size:11.5px;color:#6B7178;margin-top:3px;font-weight:600}
.rzc{padding:16px 20px 18px}
.diz{font-size:13.5px;color:#3F454B;margin:0 0 14px;padding:0 0 0 12px;border-left:3px solid #A9AEB3;break-inside:avoid}.diz b{color:#3F454B}
table.ct{width:100%;border-collapse:separate;border-spacing:0;font-size:13px;margin:0}
.ct thead th{font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;text-align:left;padding:8px 12px;color:#fff}
.ct thead th:first-child{background:#6B7178;border-radius:8px 0 0 0}.ct thead th:last-child{background:#1FA83A;border-radius:0 8px 0 0}
.ct td{padding:11px 12px;vertical-align:top;line-height:1.6;border-bottom:1px solid #E6E8EA}
.ct td:first-child{text-align:left;hyphens:manual;width:34%;background:#F7F8F9;color:#3F454B;font-weight:600;font-size:12.5px}
.ct td:last-child{background:#FBFEFB;color:#1F2427}
.ct td small{display:block;font-size:11px;color:#7A8086;margin-top:6px;font-weight:500;line-height:1.45}
.ct tr{break-inside:avoid}.ct thead{display:table-header-group}
.cnc{margin:14px 0 0;padding:11px 14px;border-radius:10px;background:#E8F6EB;color:#10511F;font-size:13px;font-weight:600;line-height:1.55;break-inside:avoid}
.cnc:before{content:"Conclusão · ";font-weight:800;letter-spacing:.02em}
/* mérito */
.mer{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.mer>div{border:1px solid #DCDFE2;border-top:3px solid #1FA83A;border-radius:12px;padding:15px 18px;break-inside:avoid}
.mer h4{margin:0 0 6px;font-size:14.5px;font-weight:800;line-height:1.35}.mer p{font-size:13.5px;margin:0;line-height:1.65}
/* discurso */
.disc{border:1px solid #DCDFE2;border-radius:16px;padding:30px 40px 26px;background:#FCFCFB}
.disc .dtop{display:flex;justify-content:space-between;gap:10px;font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#6B7178;margin:0 0 18px;padding-bottom:12px;border-bottom:1px solid #E3E6E8}
.disc p{font-family:Georgia,"Times New Roman",serif;font-size:16px;line-height:1.85;color:#1D2226;margin:0 0 16px}
.disc p.voc{font-style:italic}.disc p.fim{font-weight:700}
/* anexos */
table.t{width:100%;border-collapse:collapse;margin:8px 0 8px;font-size:12.5px}
.t thead th{font-size:9px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#6B7178;text-align:left;padding:8px;border-bottom:1.5px solid #A9AEB3}
.t td{padding:8px;border-bottom:.5px solid #DCDFE2;vertical-align:top}.t .n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.t tr{break-inside:avoid}
.nota{font-size:11.5px;color:#6B7178;margin:4px 0 14px;line-height:1.5}
.cx{border:1px solid #E5D9B8;border-radius:12px;padding:14px 18px;margin:14px 0;background:#FBF8EF;font-size:13px;line-height:1.6;color:#3F454B;break-inside:avoid}.cx b{color:#111}
.fontes{font-size:11px;color:#6B7178;line-height:1.6;margin-top:22px;padding-top:12px;border-top:1px solid #E3E6E8}
@media screen and (max-width:720px){.doc{padding:28px 20px}.kpi{grid-template-columns:repeat(2,1fr)}.ex,.mer{grid-template-columns:1fr}.sum{grid-template-columns:1fr 1fr}.disc{padding:22px 18px}.ct td:first-child{width:40%}}
@media print{.ferr,.sum{display:none!important}html,body{background:#fff;padding:0;font-size:13px}.doc{box-shadow:none;padding:0;max-width:none}.sec{margin-top:36px}
 .rz{break-inside:auto}.disc{break-before:page}}
"""

def e(s):
    return html.escape(s, quote=True)

def carregar(nome):
    spec = importlib.util.spec_from_file_location("veto_" + nome, os.path.join(AQUI, nome + ".py"))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m.VETO

def montar(V):
    out = []
    a = out.append
    a(f'''<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(V["aba"])} · +LEGIS</title>
<meta name="robots" content="noindex">
<link rel="icon" type="image/svg+xml" href="../favicon.svg">
<!-- Gerado por ferramentas/vetos/gerar.py a partir de ferramentas/vetos/{V["arquivo"]}.py. Não editar à mão: mude o conteúdo e gere de novo. -->
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{CSS}</style>
<script src="../marca/logo.js?cb=2"></script>
</head><body>
<div class="doc" id="doc"><div class="agua"><span>+LEGIS</span></div>
<div class="cab"><div><div class="wm" id="wm">+<span>LEGIS</span></div><div class="wms">Processo legislativo · Relatório de veto</div></div>
  <div class="meta"><b>{e(V["autor"])}</b><br>elaborado em {e(V["data"])}</div></div>
<div class="regra"></div>
<div class="sobre">{e(V["sobre"])}</div>
<h1>{V["titulo"]}</h1>
<p class="sub">{V["subtitulo"]}</p>
<div class="idt">{V["etiquetas"]}</div>
<div class="ferr"><button onclick="print()">Imprimir ou salvar PDF</button><button id="bLink">Copiar link</button>{"".join(f'<a href="{e(u)}" target="_blank" rel="noopener">{e(t)} ↗</a>' for t, u in V["links"])}</div>
''')
    secs = [("resumo", "Resumo executivo"), ("projeto", "O projeto"), ("razoes", "Razões do veto e contrapontos"),
            ("merito", "Argumentos de mérito"), ("discurso", "Discurso para a derrubada"), ("anexos", "Anexos e fontes")]
    a('<nav class="sum" aria-label="Sumário">' + "".join(f'<a href="#{i}"><i>{n:02d}</i>{t}</a>' for n, (i, t) in enumerate(secs, 1)) + '</nav>')
    def sec(n, i, t, small=""):
        a(f'<div class="sec" id="{i}"><i>{n:02d}</i><h2>{t}</h2>{f"<small>{small}</small>" if small else ""}</div>')
    # 1. resumo executivo
    sec(1, "resumo", "Resumo executivo", V["resumo"].get("nota", ""))
    a('<div class="kpi">' + "".join(f'<div class="{"ok" if ok else ""}"><b>{v}</b><span>{r}</span><small>{d}</small></div>' for v, r, d, ok in V["kpis"]) + '</div>')
    R = V["resumo"]
    a('<div class="ex">')
    a(f'<div><h4>O que o projeto faz</h4>{R["projeto"]}</div>')
    a(f'<div><h4>Por que foi vetado</h4>{R["veto"]}</div>')
    a(f'<div class="lar"><h4>Por que derrubar o veto</h4>{R["derrubar"]}</div>')
    a('</div>')
    # 2. projeto
    P = V["projeto"]
    sec(2, "projeto", "O projeto", P.get("nota", ""))
    a(f'<div class="cit">“{P["ementa"]}”<span>{P["ementa_fonte"]}</span></div>')
    a('<h3>Texto aprovado</h3>' + P["texto"])
    if P.get("base"):
        a('<h3>Base legal</h3>' + P["base"])
    if P.get("figura"):
        f = P["figura"]
        b64 = base64.b64encode(open(os.path.join(AQUI, f["arquivo"]), "rb").read()).decode()
        a(f'<figure class="fig"><img src="data:image/jpeg;base64,{b64}" alt="{e(f["alt"])}"><figcaption>{f["legenda"]}</figcaption></figure>')
    a('<h3>Tramitação</h3><div class="tl">' + "".join(f"<b>{d}</b><span>{t}</span>" for d, t in P["tramitacao"]) + '</div>')
    # 3. razões
    sec(3, "razoes", "Razões do veto e contrapontos", V.get("razoes_nota", ""))
    if V.get("razoes_intro"):
        a(f'<p>{V["razoes_intro"]}</p>')
    for n, r in enumerate(V["razoes"], 1):
        rot = r.get("rotulo", f"Razão {n}")
        a(f'<div class="rz"><div class="rzh"><span class="rzn">{rot}</span><div><h3>{r["titulo"]}</h3><small>{r["fonte"]}</small></div></div><div class="rzc">')
        a(f'<p class="diz"><b>O que diz o veto.</b> {r["diz"]}</p>')
        a('<table class="ct"><thead><tr><th>Argumento do veto</th><th>Contraponto</th></tr></thead><tbody>')
        for lin in r["linhas"]:
            arg, cp = lin[0], lin[1]
            base = f"<small>{lin[2]}</small>" if len(lin) > 2 and lin[2] else ""
            a(f"<tr><td>{arg}</td><td>{cp}{base}</td></tr>")
        a('</tbody></table>')
        if r.get("conclusao"):
            a(f'<div class="cnc">{r["conclusao"]}</div>')
        a('</div></div>')
    # 4. mérito
    sec(4, "merito", "Argumentos de mérito")
    a('<div class="mer">' + "".join(f'<div><h4>{t}</h4><p>{x}</p></div>' for t, x in V["merito"]) + '</div>')
    # 5. discurso
    D = V["discurso"]
    sec(5, "discurso", "Discurso para a derrubada", D.get("nota", ""))
    a(f'<div class="disc"><div class="dtop"><span>{D["quem"]}</span><span>{D["tempo"]}</span></div>')
    for p in D["paragrafos"]:
        cl = ' class="voc"' if p.startswith("Senhor Presidente") else ""
        a(f"<p{cl}>{p}</p>")
    a('</div>')
    # 6. anexos
    sec(6, "anexos", "Anexos e fontes")
    a(V["anexos"])
    if V.get("atencao"):
        a(f'<div class="cx"><b>Pontos de atenção.</b> {V["atencao"]}</div>')
    a(f'<p class="fontes"><b>Fontes:</b> {V["fontes"]}</p>')
    a('''</div>
<script>if (typeof LOGO_ML !== "undefined") document.getElementById("wm").innerHTML = LOGO_ML;
document.getElementById("bLink").onclick = async (ev) => { try { await navigator.clipboard.writeText(location.href.split("#")[0]); ev.target.textContent = "Link copiado ✓"; } catch (x) { prompt("Copie o link:", location.href); } };</script>
</body></html>''')
    return "\n".join(out)

# ---------- Instrução de plenário (versão de 2 páginas, chave "plenario" do VETO) ----------
CSS_PL = """
@page{size:A4;margin:12mm 13mm}
*{box-sizing:border-box}
body{font-family:Inter,system-ui,sans-serif;color:#15191C;margin:0;background:#EEF0F2;padding:28px 14px}
.doc{max-width:820px;margin:0 auto;background:#fff;border-radius:18px;padding:34px 40px 30px}
.cab{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;padding-bottom:12px;border-bottom:2px solid #15191C}
.wm{font-size:19px;font-weight:800;line-height:1}.wm span{color:#1FA83A}.wm svg,.wm img{height:22px;width:auto}.wms{font-size:8.5px;font-weight:800;letter-spacing:.2em;color:#6B7178;text-transform:uppercase;margin-top:5px}
.meta{text-align:right;font-size:11px;color:#3F454B;line-height:1.5}.meta b{color:#111}
.ferr{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0 0}.ferr button,.ferr a{font:600 12.5px Inter,system-ui,sans-serif;border:1px solid #DCDFE2;background:#fff;border-radius:999px;padding:8px 14px;cursor:pointer;color:#111;text-decoration:none}.ferr button:hover,.ferr a:hover{background:#F3F5F6}
.sobre{font-size:10px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#1FA83A;margin:20px 0 6px}
h1{font-size:24px;line-height:1.2;font-weight:800;letter-spacing:-.015em;margin:0 0 16px}
.sub{font-size:14px;color:#4A5157;line-height:1.6;margin:-8px 0 14px}
.idt{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;font-size:11.5px;color:#3F454B;margin:0 0 20px}
.pl{display:inline-flex;align-items:center;font-size:10.5px;font-weight:700;border-radius:999px;padding:3px 10px;border:1px solid #C9CDD1;color:#3F454B}.pl.ja{background:#1FA83A;border-color:#1FA83A;color:#fff}.pl.no{background:#fff;border-color:#A9AEB3;color:#6B7178}.pl.or{border-color:#1FA83A;color:#10511F;background:#E8F6EB}
h2{font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#6B7178;margin:0 0 8px}
.pv{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 22px}
.pv div{border:1px solid #DCDFE2;border-radius:14px;padding:14px 16px}.pv div.ok{border-color:#BFE5C7;background:#FBFEFB}
.pv p{font-size:13.5px;line-height:1.6;margin:0;color:#262B2F}
p,.pv p,td:last-child,.fala p{text-align:justify;text-align-last:left;hyphens:auto;-webkit-hyphens:auto}
table{width:100%;border-collapse:separate;border-spacing:0;font-size:13px;margin:0 0 20px}
th{font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;text-align:left;padding:8px 12px;color:#fff}
th:first-child{background:#6B7178;border-radius:8px 0 0 0;width:36%}th:last-child{background:#1FA83A;border-radius:0 8px 0 0}
td{padding:10px 12px;vertical-align:top;line-height:1.5;border-bottom:1px solid #E6E8EA}
td:first-child{background:#F7F8F9;color:#3F454B;font-weight:600;font-size:12.5px}td:last-child{color:#1F2427}
td i{font-style:normal;font-weight:800;color:#1FA83A;margin-right:6px;font-variant-numeric:tabular-nums}
td small{display:block;font-size:10.5px;color:#7A8086;margin-top:4px;font-weight:500;text-align:left}
tr{break-inside:avoid}thead{display:table-header-group}
.mer{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 20px}
.mer div{background:#F5F7F8;border-radius:12px;padding:11px 14px;font-size:12.5px;line-height:1.5;color:#3F454B;break-inside:avoid}.mer b{display:block;color:#15191C;font-size:13px;margin-bottom:2px}
.duas{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;break-inside:avoid}
.fala{border:1px solid #DCDFE2;border-radius:14px;padding:14px 18px}
.fala p{font-family:Georgia,serif;font-size:14px;line-height:1.6;color:#262B2F;margin:0}
.cx{border:1px solid #E5D9B8;border-radius:14px;padding:14px 18px;background:#FBF8EF;font-size:13px;line-height:1.55;color:#3F454B}.cx h2{color:#8A6A12}.cx p{margin:0 0 10px}.cx p:last-child{margin:0}
.rod{display:flex;justify-content:space-between;gap:10px;margin-top:18px;padding-top:10px;border-top:1px solid #E6E8EA;font-size:10.5px;color:#8A9096}.rod a{color:#8A9096}
@media screen and (max-width:720px){.doc{padding:24px 18px}.pv,.mer,.duas{grid-template-columns:1fr}th:first-child{width:40%}}
@media print{body{background:#fff;padding:0}.doc{border-radius:0;padding:0;max-width:none}.ferr{display:none}}
"""

def pagina_plenario(V):
    return V["pagina"].replace(".html", "-plenario.html")

def montar_plenario(V):
    P = V["plenario"]; rel = V["pagina"]
    com = "".join(f'<span class="pl {"ja" if ok else "no"}">{e(n)}</span>' for n, ok in P["comissoes"])
    linhas = "".join(f'<tr><td><i>{e(n)}</i>{arg}</td><td>{resp}{f"<small>{fund}</small>" if fund else ""}</td></tr>' for n, arg, resp, fund in P["linhas"])
    mer = "".join(f'<div><b>{t}</b>{x}</div>' for t, x in P["merito"])
    antes = "".join(f"<p>{x}</p>" for x in P["antes"])
    return f'''<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Instrução de plenário · {e(V["sobre"].split("·")[-1].strip())} · +LEGIS</title>
<meta name="robots" content="noindex">
<link rel="icon" type="image/svg+xml" href="../favicon.svg">
<!-- Gerado por ferramentas/vetos/gerar.py (chave "plenario" de ferramentas/vetos/{V["arquivo"]}.py). Não editar à mão. -->
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>{CSS_PL}</style>
<script src="../marca/logo.js?cb=2"></script>
</head><body>
<div class="doc">
<div class="cab"><div><div class="wm" id="wm">+<span>LEGIS</span></div><div class="wms">Instrução de plenário</div></div>
<div class="meta"><b>{e(V["autor"])}</b><br>{e(V["data"])}</div></div>
<div class="ferr"><button onclick="print()">Imprimir ou salvar PDF</button><button id="bLink">Copiar link</button><a href="{e(rel)}">Relatório completo</a></div>
<div class="sobre">{P["sobre"]}</div>
<h1>{P["titulo"]}</h1>
<p class="sub">{P["linha"]}</p>
<div class="idt"><span class="pl or">Orientação: rejeitar o veto</span><span>Situação: {P["situacao"]}</span>{com}</div>
<div class="pv">
<div><h2>O que o Governo alega</h2><p>{P["alega"]}</p></div>
<div class="ok"><h2>Por que derrubar</h2><p>{P["derrubar"]}</p></div>
</div>
<h2>O veto diz · a resposta</h2>
<table><thead><tr><th>Argumento do veto</th><th>Resposta</th></tr></thead><tbody>{linhas}</tbody></table>
<h2>Argumentos de mérito</h2>
<div class="mer">{mer}</div>
<div class="duas">
<div class="fala"><h2>Para a tribuna · {e(P.get("tempo", "1 minuto"))}</h2><p>{P["tribuna"]}</p></div>
<div class="cx"><h2>Antes da votação</h2>{antes}</div>
</div>
<div class="rod"><span>Relatório completo: maislegis.github.io/painel/{e(rel)}</span><span>+LEGIS</span></div>
</div>
<script>if (typeof LOGO_ML !== "undefined") document.getElementById("wm").innerHTML = LOGO_ML;
document.getElementById("bLink").onclick = async (ev) => {{ try {{ await navigator.clipboard.writeText(location.href.split("#")[0]); ev.target.textContent = "Link copiado ✓"; }} catch (x) {{ prompt("Copie o link:", location.href); }} }};</script>
</body></html>'''

def pdf_chrome(dst, pdf):
    subprocess.run([CHROME, "--headless=new", "--no-pdf-header-footer", "--virtual-time-budget=6000",
                    "--print-to-pdf=" + pdf, "file://" + dst], stderr=subprocess.DEVNULL, check=False)
    print("pdf:", pdf)

def main():
    nome = sys.argv[1]
    V = carregar(nome); V["arquivo"] = nome
    dst = os.path.join(RAIZ, "painel", V["pagina"])
    open(dst, "w").write(montar(V))
    print("gerado:", dst)
    dpl = None
    if V.get("plenario"):
        dpl = os.path.join(RAIZ, "painel", pagina_plenario(V))
        open(dpl, "w").write(montar_plenario(V))
        print("gerado:", dpl)
    if "--pdf" in sys.argv:
        pdf_chrome(dst, os.path.join(RAIZ, "relatorios", V["pdf"]))
        if dpl:
            pdf_chrome(dpl, os.path.join(RAIZ, "relatorios", V["pdf"].replace("Veto Napoleao - derrubada", "Instrucao de plenario - veto").replace(" - relatorio ", " - ")))

if __name__ == "__main__":
    main()
