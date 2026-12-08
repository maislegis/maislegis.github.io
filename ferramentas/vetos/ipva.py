# Conteúdo do relatório de derrubada do veto MSV 1658/2026 (PL 8/2025, desconto de 5% no IPVA ao bom condutor).
# Gerar: python3 ferramentas/vetos/gerar.py ipva --pdf
# Fontes: MSV 1658/2026 e anexos no e-Legis (KX1l8); PL 8/2025 original com justificação e anexo (N0kpD/N0oDP).

VETO = {
    "pagina": "veto-ipva-bom-condutor.html",
    "pdf": "Veto Napoleao - derrubada MSV 1658-2026 IPVA bom condutor - relatorio 08-12-2026.pdf",
    "aba": "Derrubada do veto · MSV 1658/2026 (IPVA, bom condutor)",
    "autor": "Dep. Napoleão Bernardes · PSD",
    "data": "08/12/2026",
    "sobre": "Relatório de veto · MSV 1658/2026",
    "titulo": "Desconto no IPVA ao bom condutor: por que derrubar o veto",
    "subtitulo": "Veto total ao PL 8/2025, que concede 5% de desconto no IPVA a quem está no Registro Nacional Positivo de Condutores. Resumo executivo, razões do veto uma a uma com o contraponto, argumentos de mérito e o discurso para a sessão.",
    "etiquetas": '<span class="eto"><b>MSV</b><span>1658/2026</span></span><span>Veto total · lido em 06/03/2026</span>'
                 '<span class="eto cv"><b>PL</b><span>8/2025</span></span><span>Autor: Dep. Napoleão Bernardes</span>'
                 '<span class="com ja">CCJ</span><span class="com ja">CFT</span><span class="com ja">Transportes</span><span class="com ja">Plenário</span>',
    "links": [("Mensagem de veto no e-Legis", "https://portalelegis.alesc.sc.gov.br/proposicoes/KX1l8/documentos"),
              ("Projeto no e-Legis", "https://portalelegis.alesc.sc.gov.br/proposicoes/N0kpD/documentos")],

    "kpis": [
        ("5%", "Desconto", "no IPVA de um único veículo do condutor", False),
        ("1,9%", "Nova alíquota", "do carro do bom condutor (hoje 2%)", False),
        ("10,54", "Pontos de ganho real", "por ano na receita do IPVA, média 2020–2024", True),
        ("3 de 3", "Comissões a favor", "CCJ, Finanças e Transportes, unanimidade", True),
        ("21", "Votos para derrubar", "maioria absoluta dos 40 deputados", False),
    ],
    "resumo": {
        "nota": "leitura de 2 minutos",
        "projeto": "<p>Concede <b>5% de desconto no IPVA</b> ao proprietário que está no <b>Registro Nacional Positivo de Condutores (RNPC)</b>, o cadastro federal de quem não comete infração com pontuação há 12 meses. Vale para <b>um único veículo</b> por condutor e só a partir do <b>exercício fiscal seguinte</b> à publicação.</p>",
        "veto": "<p>O Governo alega <b>falta de estimativa de impacto</b> (ADCT, art. 113) e de cumprimento da <b>Lei de Responsabilidade Fiscal</b> (arts. 14 e 14-A). A Fazenda fala em renúncia de até <b>R$ 240 milhões</b> por ano, diz que o crescimento da receita não compensa a perda, que a política de poucas exceções mantém a alíquota baixa e que o indicador de poupança corrente está em 87%.</p>",
        "derrubar": "<ul>"
                    "<li><b>A lei federal autoriza.</b> O Código de Trânsito (art. 268-A, § 6º) permite que os Estados usem o RNPC para dar benefícios fiscais, e o aplicativo da CNH promete isso a quem adere.</li>"
                    "<li><b>O impacto foi estimado e tem teto.</b> A justificação mostrou que, mesmo com adesão total, o desconto fica abaixo da metade do ganho real anual da receita do IPVA.</li>"
                    "<li><b>O art. 14-A da LRF não se aplica.</b> Ele trata só de benefício a pessoa jurídica, e aqui o beneficiário é o condutor.</li>"
                    "<li><b>Os R$ 240 milhões são um teto teórico.</b> Supõem todos os veículos com desconto e incluem a metade dos municípios. A parcela própria do Estado, nesse cenário impossível, seria de cerca de R$ 96 milhões.</li>"
                    "<li><b>Dá tempo de ajustar o orçamento.</b> A lei só vale no ano seguinte, o que permite cumprir a LRF pela previsão de receita do orçamento (art. 14, I).</li>"
                    "</ul>",
    },

    "projeto": {
        "ementa": "Altera a Lei nº 7.543, de 1988, para conceder desconto no Imposto sobre a Propriedade de Veículos Automotores (IPVA) aos contribuintes cadastrados no Registro Nacional Positivo de Condutores.",
        "ementa_fonte": "Ementa do PL 8/2025 · vetado pela Mensagem nº 1658/2026",
        "texto": "<p>O autógrafo acrescenta o art. 6º-A à Lei do IPVA (Lei 7.543/1988):</p><ul>"
                 "<li><b>Quem tem direito:</b> o condutor cadastrado no RNPC, criado pelo art. 268-A do Código de Trânsito Brasileiro.</li>"
                 "<li><b>Quais veículos:</b> os dos incisos I (passeio, utilitários e motor-casa, alíquota de 2%) e III (duas ou três rodas, carga e coletivos, alíquota de 1%) do art. 5º.</li>"
                 "<li><b>Quanto:</b> 5% de desconto no imposto, para <b>um único veículo</b> de propriedade do condutor (parágrafo único).</li>"
                 "<li><b>Quando:</b> a lei entra em vigor no exercício fiscal seguinte ao da publicação (art. 2º).</li></ul>",
        "base": "<p>O benefício está previsto expressamente na legislação federal de trânsito, e o próprio parecer da PGE transcreve o dispositivo:</p>"
                "<div class=\"cit\">“A União, os Estados, o Distrito Federal e os Municípios poderão utilizar o RNPC para conceder benefícios fiscais ou tarifários aos condutores cadastrados, na forma da legislação específica de cada ente da Federação.”<span>Código de Trânsito Brasileiro, art. 268-A, § 6º (incluído pela Lei 14.071/2020)</span></div>"
                "<p>O cadastro é voluntário e depende de autorização expressa do condutor (§ 2º). A exclusão é automática quando ele recebe pontos por infração, tem o direito de dirigir suspenso, a CNH cassada ou vencida há mais de 30 dias (§ 4º). A consulta é pública (§ 5º). O termo de adesão no aplicativo da CNH, anexado à justificação, informa ao cidadão que o RNPC poderá ser usado para conceder benefícios fiscais.</p>",
        "figura": {"arquivo": "termo-rnpc.jpg", "alt": "Termo de autorização do Cadastro Positivo no aplicativo da CNH",
                   "legenda": "Termo de autorização do Cadastro Positivo no aplicativo da CNH (Resolução Contran nº 975/2022), anexado à justificação do PL 8/2025."},
        "tramitacao": [
            ("15/01/2025", "Protocolo do projeto"),
            ("03/12/2025", "CCJ: parecer favorável aprovado por unanimidade"),
            ("09/12/2025", "Comissão de Finanças e Tributação: parecer favorável por unanimidade"),
            ("10/12/2025", "Comissão de Transportes e Desenvolvimento Urbano: parecer favorável por unanimidade"),
            ("05/02/2026", "Aprovado em Plenário, turno único e redação final"),
            ("06/03/2026", "Veto total, pela Mensagem nº 1658, de 05/03/2026"),
            ("hoje", "Veto na CCJ, relator Dep. Fabiano da Luz"),
        ],
    },

    "razoes_nota": "7 razões do Governo e 1 objeção levantada na Casa",
    "razoes_intro": "O veto se apoia no Parecer nº 90/2026 da Consultoria Jurídica da PGE e no Ofício nº 125/2026 da Secretaria da Fazenda, com a Informação da Gerência de Tributação (DIAT) e a manifestação da Diretoria do Tesouro (DITE). Cada razão aparece abaixo com o que o Governo diz e, na tabela, o contraponto e o fundamento.",
    "razoes": [
        {
            "titulo": "Falta de estimativa de impacto orçamentário e financeiro",
            "fonte": "PGE, Parecer nº 90/2026 · ADCT, art. 113 · STF, ADI 5.816",
            "diz": "O projeto cria renúncia de receita sem vir acompanhado da estimativa de impacto exigida pelo art. 113 do ADCT, regra que vale para todos os entes desde a EC 95/2016. Isso seria inconstitucionalidade formal.",
            "linhas": [
                ("Não houve estimativa de impacto.",
                 "Houve. A justificação trouxe a série oficial da receita líquida do IPVA de 2019 a 2024, a inflação do período e o <b>cenário-limite</b>: mesmo com todos os proprietários no RNPC, a redução ficaria em 5% da receita, menos da metade do ganho real médio anual. É uma estimativa com teto, feita com dados oficiais. O art. 113 exige estimativa, mas não fixa formato nem exige que ela venha da Secretaria da Fazenda.",
                 "Justificação do PL 8/2025 (anexo 1 deste relatório) · ADCT, art. 113"),
                ("O STF exige a estimativa no processo legislativo (ADI 5.816 e ADI 7.633).",
                 "A finalidade da exigência é que o Legislativo decida <b>sabendo o efeito fiscal</b> da medida. O processo legislativo ainda não terminou: a deliberação sobre o veto faz parte dele, e hoje os autos têm a estimativa do autor e a da própria Fazenda (até R$ 240 milhões no cenário máximo). A Assembleia votará conhecendo o impacto.",
                 "STF, ADI 6.303 (voto do Min. Barroso: o objetivo é a deliberação informada); ADI 7.633, de 30/04/2026, conforme citada pela PGE em outro veto"),
                ("Leis estaduais de benefício de IPVA já foram derrubadas pelo STF.",
                 "O precedente mais próximo, a ADI 6.303 (lei de Roraima que isentou de IPVA motos de até 160 cc), derrubou a lei porque <b>não havia estimativa alguma</b>. Aqui há estimativa, há teto e o benefício é limitado: 5%, um veículo por condutor, só para quem está no RNPC.",
                 "STF, ADI 6.303"),
            ],
            "conclusao": "A exigência foi cumprida na substância. Para afastar qualquer dúvida, o gabinete pode juntar ao processo do veto, antes da votação, uma nota técnica com o impacto de 2027, 2028 e 2029 por cenário de adesão.",
        },
        {
            "titulo": "Descumprimento do art. 14 da Lei de Responsabilidade Fiscal",
            "fonte": "PGE · SEF/DIAT · SEF/DITE · LC 101/2000, art. 14",
            "diz": "A renúncia precisaria de estimativa para o ano de vigência e os dois seguintes, de compatibilidade com a LDO e de uma de duas condições: previsão na receita do orçamento sem afetar as metas (inciso I) ou compensação por aumento de tributo (inciso II). Nada disso teria sido demonstrado.",
            "linhas": [
                ("Faltou a estimativa para três exercícios.",
                 "A lei só produz efeito no exercício seguinte ao da publicação. A série histórica da justificação e o teto de 5% permitem projetar os três anos, e os cenários do anexo 2 fazem isso. A nota técnica sugerida acima completa o requisito formal.",
                 "LC 101/2000, art. 14, caput"),
                ("Não há medida de compensação.",
                 "A compensação (inciso II) é só um dos caminhos. O art. 14 oferece outro, alternativo: demonstrar que a renúncia foi considerada na estimativa de receita do orçamento e não afeta as metas fiscais (inciso I). Como a vigência é diferida, o Executivo pode incluir o desconto na previsão de receita do orçamento seguinte. <b>Não há efeito no orçamento em execução.</b>",
                 "LC 101/2000, art. 14, I e II; PL 8/2025, art. 2º"),
            ],
            "conclusao": "A vigência no ano seguinte foi pensada exatamente para permitir o cumprimento da LRF pelo inciso I, sem aumento de tributo.",
        },
        {
            "titulo": "Exigências do novo art. 14-A da Lei de Responsabilidade Fiscal",
            "fonte": "PGE · LC 101/2000, art. 14-A, incluído pela LC 224/2025",
            "diz": "Quando a redação final foi aprovada, já valia o art. 14-A, que exige número estimado de beneficiários, prazo máximo de cinco anos, metas de desempenho e mecanismos de avaliação.",
            "linhas": [
                ("O projeto não traz número de beneficiários, prazo de cinco anos nem metas.",
                 "O art. 14-A, <b>no próprio texto transcrito pela PGE</b>, só se aplica a benefício tributário “cujo beneficiário seja <b>pessoa jurídica</b>”. O desconto do PL 8/2025 é dado ao condutor, pessoa física, para um veículo dele. Os requisitos do art. 14-A não são exigíveis.",
                 "LC 101/2000, art. 14-A, caput"),
            ],
            "conclusao": "Esse fundamento do veto deve ser afastado de plano.",
        },
        {
            "titulo": "Tamanho da renúncia: até R$ 240 milhões por ano",
            "fonte": "SEF, Gerência de Tributação (DIAT)",
            "diz": "Sem acesso aos dados da Senatran sobre quantos catarinenses estão no RNPC, a Fazenda estima que, com arrecadação de cerca de R$ 4,8 bilhões em 2026, a renúncia poderia chegar a R$ 240 milhões por ano.",
            "linhas": [
                ("A renúncia pode chegar a R$ 240 milhões por ano.",
                 "Esse número é 5% de <b>toda</b> a arrecadação, como se todos os veículos do Estado recebessem o desconto. Na prática fica muito abaixo, porque:<br>• a adesão ao RNPC é voluntária e exige autorização no aplicativo;<br>• fica de fora quem teve infração com pontos nos últimos 12 meses (só em 2024 foram 3.126.764 multas em SC);<br>• vale para um único veículo por condutor;<br>• não alcança frotas de empresas, locadoras e transportadoras, porque o beneficiário é pessoa física.",
                 "CTB, art. 268-A, §§ 2º e 4º; DETRAN-SC, estatística de infrações 2024; cenários no anexo 2"),
                ("O valor é todo do Estado.",
                 "Metade do IPVA é dos municípios e há a dedução do FUNDEB. A parcela própria do Estado é de cerca de 40% do total: no cenário impossível de adesão total, <b>cerca de R$ 96 milhões</b>, e não R$ 240 milhões.",
                 "CF, arts. 158, III, e 212-A; cálculo do gabinete"),
                ("O Estado não tem como saber quem está no cadastro.",
                 "O RNPC é público por lei: a consulta é garantida a qualquer cidadão (§ 5º do art. 268-A). O DETRAN-SC pode conferir o cadastro no fato gerador do imposto. Dificuldade operacional se resolve no regulamento ou em convênio com a Senatran, e a vigência no ano seguinte dá o tempo necessário.",
                 "CTB, art. 268-A, § 5º"),
            ],
            "conclusao": "O impacto real é uma fração do teto citado pela Fazenda e depende da adesão, que é voluntária e exige bom comportamento contínuo no trânsito.",
        },
        {
            "titulo": "O crescimento da arrecadação não compensa a renúncia",
            "fonte": "SEF, Gerência de Tributação (DIAT) · LRF, art. 14, § 1º e inciso II",
            "diz": "O aumento histórico da arrecadação, usado na justificação, não descaracteriza a renúncia e não é medida de compensação, que só pode vir de aumento de alíquota, base de cálculo ou tributo.",
            "linhas": [
                ("O crescimento da receita não descaracteriza a renúncia.",
                 "O projeto não nega que o desconto seja um benefício. A série histórica serve para <b>dimensionar</b> o efeito: a receita líquida do IPVA cresceu em média 16,50% ao ano entre 2020 e 2024, contra 5,96% de inflação, um ganho real de 10,54 pontos ao ano. O desconto de 5% é menos da metade disso.",
                 "Justificação do PL 8/2025; transparencia.sc.gov.br/receita"),
                ("Crescimento de receita não é compensação.",
                 "Concordamos, e por isso o argumento não é de compensação (inciso II). É a demonstração de que a renúncia cabe na previsão de receita <b>sem afetar as metas fiscais</b>, que é o caminho do inciso I. Foi esse dimensionamento que orientou a escolha de 5%, um índice moderado.",
                 "LC 101/2000, art. 14, I"),
            ],
            "conclusao": "O índice de 5% foi escolhido para caber com folga no crescimento real da receita, mesmo no pior cenário.",
        },
        {
            "titulo": "Política de poucas exceções e alíquota baixa",
            "fonte": "SEF, Gerência de Tributação (DIAT)",
            "diz": "SC tem poucas isenções de IPVA, o que permite uma das menores alíquotas do país (2% para carros, 1% para motos). Abrir exceções levaria a aumentar a alíquota geral.",
            "linhas": [
                ("Abrir exceções exigiria aumentar a alíquota geral.",
                 "Um desconto de 5% sobre 2% resulta em 1,9% para o bom condutor. Pela própria tabela da Fazenda, a alíquota catarinense continua a menor entre os estados comparados (MG 4%, SP 4%, PR 3,5%, RJ 3% a 4%, RS 3%). Como o efeito cabe no crescimento real da receita, não há por que mexer na alíquota geral.",
                 "Tabela comparativa da SEF anexa ao veto"),
                ("O projeto quebra a política de poucas exceções.",
                 "Não é isenção setorial nem benefício a grupo econômico. É uma regra única, objetiva e aberta a qualquer condutor que mantenha bom comportamento no trânsito, prevista na lei federal. A política de poucas exceções continua de pé.",
                 ""),
            ],
            "conclusao": "",
        },
        {
            "titulo": "Indicador de poupança corrente em 87,03%",
            "fonte": "SEF, Diretoria do Tesouro (DITE) · CF, art. 167-A",
            "diz": "O indicador de despesas correntes sobre receitas correntes estava em 87,03% em outubro de 2025. Acima de 85% o ajuste fiscal é facultativo e, acima de 95%, obrigatório. Toda renúncia pesa nesse indicador e deveria ser evitada.",
            "linhas": [
                ("A renúncia piora o indicador do art. 167-A.",
                 "Mesmo no teto teórico, a parcela própria do Estado é uma fração mínima da receita corrente, abaixo de 1%. Com adesão realista, o efeito no indicador é desprezível. A vigência no ano seguinte permite absorvê-lo no planejamento.",
                 "CF, art. 167-A; cenários no anexo 2"),
                ("Com o indicador acima de 85%, a renúncia deve ser evitada.",
                 "Acima de 85% a Constituição <b>faculta</b> medidas de ajuste; não proíbe política tributária. O Estado continua concedendo e renovando benefícios fiscais bem maiores em outros tributos.",
                 "CF, art. 167-A, § 1º"),
            ],
            "conclusao": "",
        },
        {
            "rotulo": "Objeção na Casa",
            "titulo": "O Estado estaria abrindo mão do IPVA dos municípios",
            "fonte": "Argumento levantado na Assembleia, não consta do veto · CF, arts. 155, III, e 158, III",
            "diz": "Como metade do IPVA arrecadado pertence aos municípios, o desconto reduziria receita municipal sem que os municípios tenham sido ouvidos.",
            "linhas": [
                ("O Estado não pode dar desconto em receita que é dos municípios.",
                 "O IPVA é imposto <b>estadual</b>: só o Estado legisla sobre alíquota, base, isenções e descontos (CF, art. 155, III). Os municípios têm direito a 50% do que for <b>efetivamente arrecadado</b> (art. 158, III). O STF reconhece que o ente competente pode conceder benefícios regulares sobre seus tributos, ainda que isso reduza o valor repartido (Tema 653), e que a repartição incide sobre o que de fato ingressa nos cofres (Tema 1.172). Vedado é reter a quota municipal de tributo já arrecadado (Tema 42), o que não é o caso.",
                 "STF: RE 705.423 (Tema 653), RE 1.288.634 (Tema 1.172), RE 572.762 (Tema 42)"),
                ("A conta do autor usou o dinheiro dos municípios.",
                 "Não. A tabela da justificação usa a <b>receita líquida</b> do IPVA publicada no Portal da Transparência (R$ 1,63 bilhão em 2024), que corresponde a cerca de 40% da arrecadação bruta (perto de R$ 4 bilhões naquele ano): é a parte que fica com o Estado depois do repasse de 50% aos municípios e da dedução do FUNDEB. A tese da renúncia moderada foi calculada sobre os recursos próprios do Estado.",
                 "Justificação do PL 8/2025; transparencia.sc.gov.br/receita"),
            ],
            "conclusao": "O efeito sobre cada município existe, mas é proporcional e pequeno, porque depende da adesão ao RNPC. Não convém dizer que os municípios não perdem nada: o argumento é a competência do Estado e o tamanho do efeito.",
        },
    ],

    "merito": [
        ("Premiar, e não só punir", "O sistema de trânsito hoje só conhece a multa. O RNPC foi criado pela União para premiar quem dirige bem, mas só ganha efeito prático quando Estados e municípios concedem benefícios. Santa Catarina passa a dar uso concreto ao cadastro."),
        ("Mais segurança no trânsito", "O desconto estimula a adesão ao cadastro e a direção sem infrações durante todo o ano, com retorno em menos acidentes, menos internações e menos custo para o SUS e para a segurança pública."),
        ("Medida moderada e focada", "5% para um único veículo, só para pessoa física e só enquanto o condutor se mantiver sem infrações. A alíquota do bom condutor vai de 2% para 1,9%, e a de motos e veículos de carga, de 1% para 0,95%."),
        ("Uma promessa já feita ao cidadão", "O termo de adesão no aplicativo da CNH informa que o cadastro poderá ser usado para conceder benefícios fiscais. O catarinense que aderiu fez isso sob essa expectativa, criada pela lei federal."),
        ("Cabe no orçamento", "O efeito é menor que a metade do ganho real anual da receita do IPVA mesmo no pior cenário, começa só no ano seguinte e pode ser incluído na previsão de receita do orçamento."),
        ("Decisão unânime da Assembleia", "O projeto passou por unanimidade na CCJ, na Comissão de Finanças e Tributação, que examina justamente a adequação orçamentária, e na Comissão de Transportes, e foi aprovado em Plenário."),
    ],

    "discurso": {
        "nota": "texto-base para a tribuna",
        "quem": "Dep. Napoleão Bernardes · Plenário",
        "tempo": "cerca de 6 minutos",
        "paragrafos": [
            "Senhor Presidente, senhoras e senhores deputados,",
            "venho a esta tribuna pedir o voto de cada um pela derrubada do veto ao Projeto de Lei nº 8, de 2025, que concede desconto de 5% no IPVA ao bom condutor catarinense. Um projeto que esta Casa aprovou por unanimidade na Comissão de Constituição e Justiça, por unanimidade na Comissão de Finanças e Tributação, por unanimidade na Comissão de Transportes, e depois aqui neste Plenário.",
            "A ideia é simples. Hoje, o sistema de trânsito no Brasil só conhece a punição. Quem erra paga multa, perde pontos, perde a carteira, e é assim que deve ser. Mas quem faz tudo certo, quem passa o ano inteiro sem uma infração, não recebe nada. Não há um único reconhecimento. Este projeto muda isso: o condutor que está no Registro Nacional Positivo de Condutores, o cadastro criado pela própria União para identificar quem dirige bem, passa a ter 5% de desconto no IPVA de um veículo.",
            "E não fomos nós que inventamos esse caminho. Foi a lei federal. O Código de Trânsito Brasileiro, no art. 268-A, § 6º, diz com todas as letras que os Estados poderão usar o cadastro positivo para conceder benefícios fiscais aos condutores cadastrados. E quando o cidadão entra no aplicativo da Carteira Digital para aderir ao cadastro, o termo que ele aceita informa exatamente isso: que o cadastro poderá ser usado para conceder benefícios. O catarinense que aderiu está esperando que o Estado faça a sua parte.",
            "O Governo vetou dizendo que faltou estimar o impacto e cumprir a Lei de Responsabilidade Fiscal. Respeito a preocupação com as contas públicas, que também é nossa. Mas os números estão no projeto desde o primeiro dia. Mostramos que a receita líquida do IPVA cresceu, em média, 16,5% ao ano entre 2020 e 2024, contra uma inflação de 6%. Um ganho real de mais de 10 pontos por ano. E escolhemos um desconto de 5%, menos da metade desse ganho, justamente para que, mesmo no cenário impossível em que todos os proprietários de Santa Catarina estivessem no cadastro, a medida coubesse com folga na receita do Estado. Por isso o índice é moderado. Foi escolhido com responsabilidade.",
            "A Fazenda fala em até 240 milhões de reais. Mas esse número supõe que todos os veículos do Estado teriam o desconto, o que não vai acontecer: a adesão é voluntária, quem levou multa com pontos nos últimos doze meses fica de fora, e só em 2024 foram mais de três milhões de multas em Santa Catarina. O desconto vale para um único veículo e não alcança frotas de empresas. E metade desse valor nem é do caixa do Estado. A parte que cabe ao Estado, no pior cenário possível, fica perto de 96 milhões, numa receita que cresce muito acima disso todos os anos.",
            "O veto também cita o art. 14-A da Lei de Responsabilidade Fiscal. Mas basta ler o artigo: ele trata de benefícios dados a pessoas jurídicas. Aqui o beneficiário é o cidadão, o motorista, a pessoa física. Esse fundamento simplesmente não se aplica.",
            "E há mais: a lei só entra em vigor no ano seguinte ao da sua publicação. O Governo terá tempo para incluir o desconto na previsão de receita do orçamento, exatamente como a Lei de Responsabilidade Fiscal permite. Não há nenhum efeito sobre o orçamento em execução.",
            "Quero dizer também que este projeto não quebra a política de poucas exceções do IPVA catarinense, da qual temos orgulho. A alíquota do carro do bom condutor vai de 2% para 1,9%. Santa Catarina continua com o IPVA mais baixo entre os grandes estados. Não é um benefício para um setor ou para um grupo econômico: é uma regra única, objetiva, aberta a qualquer catarinense que dirija com responsabilidade.",
            "Senhoras e senhores deputados, cada real deste desconto vai para quem respeita a faixa de pedestre, o limite de velocidade, o sinal vermelho. Vai para quem ajuda a reduzir acidentes, mortes e internações, que custam muito mais ao Estado do que qualquer desconto. Premiar o bom condutor é investir em segurança no trânsito.",
            "Esta Casa já disse sim a esse projeto, por unanimidade, em todas as comissões e neste Plenário. Peço que mantenhamos a nossa palavra. Peço o voto pela derrubada do veto. Muito obrigado.",
        ],
    },

    "anexos": """
<h3>Anexo 1 · Arrecadação do IPVA em SC (tabela da justificação)</h3>
<table class="t"><thead><tr><th>Ano</th><th class="n">Receita líquida do IPVA</th><th class="n">Crescimento</th><th class="n">IPCA</th><th class="n">Ganho real</th></tr></thead><tbody>
<tr><td>2019</td><td class="n">R$ 774.510.685,20</td><td class="n">–</td><td class="n">–</td><td class="n">–</td></tr>
<tr><td>2020</td><td class="n">R$ 848.672.858,03</td><td class="n">9,58%</td><td class="n">4,52%</td><td class="n">5,06%</td></tr>
<tr><td>2021</td><td class="n">R$ 920.344.977,56</td><td class="n">8,45%</td><td class="n">10,06%</td><td class="n">−1,61%</td></tr>
<tr><td>2022</td><td class="n">R$ 1.235.766.677,44</td><td class="n">34,27%</td><td class="n">5,79%</td><td class="n">28,48%</td></tr>
<tr><td>2023</td><td class="n">R$ 1.513.904.836,04</td><td class="n">22,51%</td><td class="n">4,62%</td><td class="n">17,89%</td></tr>
<tr><td>2024</td><td class="n">R$ 1.630.449.194,47</td><td class="n">7,70%</td><td class="n">4,83%</td><td class="n">2,87%</td></tr>
<tr><td><b>Média</b></td><td></td><td class="n"><b>16,50%</b></td><td class="n"><b>5,96%</b></td><td class="n"><b>10,54%</b></td></tr>
</tbody></table>
<p class="nota">Fonte: justificação do PL 8/2025, com dados de transparencia.sc.gov.br/receita (receita líquida, parcela do Estado).</p>
<h3>Anexo 2 · Cenários de adesão</h3>
<table class="t"><thead><tr><th>Cenário de adesão (simulação)</th><th class="n">Desconto total no IPVA</th><th class="n">Parcela própria do Estado (≈ 40%)</th></tr></thead><tbody>
<tr><td>100% dos veículos (hipótese da Fazenda)</td><td class="n">R$ 240 mi</td><td class="n">≈ R$ 96 mi</td></tr>
<tr><td>50% dos veículos</td><td class="n">R$ 120 mi</td><td class="n">≈ R$ 48 mi</td></tr>
<tr><td>25% dos veículos</td><td class="n">R$ 60 mi</td><td class="n">≈ R$ 24 mi</td></tr>
<tr><td>10% dos veículos</td><td class="n">R$ 24 mi</td><td class="n">≈ R$ 9,6 mi</td></tr>
</tbody></table>
<p class="nota">Simulação do gabinete sobre a arrecadação de R$ 4,8 bilhões prevista pela SEF para 2026. Não é dado oficial de adesão; serve para mostrar a escala.</p>
""",
    "atencao": "O STF tem aplicado o art. 113 do ADCT com rigor, e a ADI 7.633 (30/04/2026) reforçou essa linha para benefícios tributários. Se a lei for questionada, a defesa dependerá de convencer que a estimativa da justificação, somada aos números da Fazenda nos autos, cumpre a exigência. Por isso, antes da votação, convém juntar ao processo do veto uma nota técnica com o impacto de 2027 a 2029 por cenário de adesão e pela parcela própria do Estado. Isso tira o principal argumento formal do veto.",
    "fontes": "Mensagem nº 1658/2026 e anexos (Parecer PGE nº 90/2026, Ofício SEF/GABS nº 125/2026, Informação da Gerência de Tributação, manifestação da Diretoria do Tesouro); autógrafo, justificação e anexo do PL 8/2025 e tramitação (portal e-Legis da ALESC); Código de Trânsito Brasileiro (Lei 9.503/1997, art. 268-A); LRF (LC 101/2000, arts. 14 e 14-A, este incluído pela LC 224/2025); Constituição Federal (arts. 155, 158, 167-A e 212-A; ADCT, art. 113); STF: ADI 5.816, ADI 6.303, ADI 7.633, RE 705.423 (Tema 653), RE 1.288.634 (Tema 1.172), RE 572.762 (Tema 42); DETRAN-SC, estatísticas de infrações. Cenários de adesão e parcela própria: cálculo do gabinete.",
}

# Instrução de plenário (2 páginas): painel/veto-ipva-bom-condutor-plenario.html
VETO["plenario"] = {
    "sobre": "MSV 1658/2026 · PL 8/2025 · Veto total",
    "titulo": "Desconto de 5% no IPVA ao bom condutor",
    "linha": "Desconto no IPVA de um veículo para quem está no Registro Nacional Positivo de Condutores (RNPC), a partir do ano seguinte à publicação.",
    "situacao": "na CCJ, relator Dep. Fabiano da Luz",
    "comissoes": [("CCJ", True), ("Finanças", True), ("Transportes", True), ("Plenário", True)],
    "alega": "Falta de estimativa de impacto (ADCT, art. 113), descumprimento dos arts. 14 e 14-A da LRF e renúncia de até R$ 240 milhões por ano, num Estado com poucas exceções no IPVA e poupança corrente em 87%.",
    "derrubar": "O Código de Trânsito autoriza o benefício (art. 268-A, § 6º). O impacto foi estimado e fica abaixo da metade do ganho real anual do IPVA. A lei só vale no ano seguinte, o que permite cumprir a LRF pela previsão de receita do orçamento.",
    "linhas": [
        ("1", "Não há estimativa de impacto", "Há. A justificação trouxe a receita oficial de 2019 a 2024 e o cenário-limite: mesmo com adesão total, o desconto fica abaixo da metade do ganho real anual. O STF derrubou lei de Roraima porque não havia estimativa alguma.", "ADCT, art. 113 · STF, ADI 6.303"),
        ("2", "Descumpre o art. 14 da LRF", "A compensação é só um dos caminhos. O outro é prever a renúncia na receita do orçamento sem afetar as metas, o que a vigência no ano seguinte permite.", "LC 101/2000, art. 14, I"),
        ("3", "Descumpre o art. 14-A da LRF", "O 14-A vale só para benefício a pessoa jurídica. Aqui o beneficiário é o condutor, pessoa física.", "LC 101/2000, art. 14-A, caput"),
        ("4", "Renúncia de até R$ 240 milhões", "É 5% de toda a arrecadação, como se todos os veículos tivessem desconto. A adesão é voluntária, exclui quem teve infração e vale para um veículo. A parte do Estado, nesse teto, seria cerca de R$ 96 milhões.", "CTB, art. 268-A · CF, arts. 158, III, e 212-A"),
        ("5", "Crescimento da receita não compensa", "Não é compensação: é a prova de que a renúncia cabe na previsão de receita. O IPVA teve ganho real de 10,54 pontos ao ano entre 2020 e 2024.", "transparencia.sc.gov.br/receita"),
        ("6", "SC tem poucas exceções e alíquota baixa", "A alíquota do bom condutor vai de 2% para 1,9% e continua a menor entre os estados comparados pela própria Fazenda. É regra única, aberta a qualquer condutor.", "Tabela da SEF anexa ao veto"),
        ("7", "Poupança corrente em 87,03%", "Mesmo no teto teórico, o efeito é inferior a 1% da receita corrente. Acima de 85% a Constituição faculta ajustes, não proíbe política tributária.", "CF, art. 167-A"),
        ("+", "Objeção na Casa: o IPVA dos municípios", "O IPVA é estadual e o Estado pode dar desconto, mesmo reduzindo o valor repartido. O efeito em cada município é proporcional e pequeno.", "CF, arts. 155, III, e 158, III · STF, Tema 653"),
    ],
    "merito": [
        ("Premiar, e não só punir", "O RNPC foi criado pela União para premiar quem dirige bem; só tem efeito quando o Estado concede o benefício."),
        ("Mais segurança no trânsito", "Estimula a direção sem infrações o ano todo: menos acidentes e menos custo para o SUS."),
        ("Medida moderada", "5%, um veículo, só pessoa física e só enquanto o condutor se mantiver sem infrações."),
        ("Promessa já feita", "O termo de adesão no aplicativo da CNH informa que o cadastro pode render benefícios fiscais."),
    ],
    "tribuna": "Senhor Presidente, este projeto premia quem respeita o trânsito. A lei federal criou o Cadastro Positivo de Condutores e autorizou os Estados a dar benefícios a quem está nele. O Governo vetou dizendo que faltou estimativa de impacto, mas ela está na justificação: mesmo se todos aderissem, o desconto ficaria abaixo da metade do ganho real anual do IPVA. Os R$ 240 milhões citados supõem todos os veículos do Estado com desconto. E a lei só vale no ano seguinte, com tempo para o orçamento. Três comissões aprovaram por unanimidade, inclusive a de Finanças. Peço a derrubada do veto.",
    "antes": [
        "Juntar ao processo do veto uma nota técnica com o impacto de 2027 a 2029 por cenário de adesão e pela parcela própria do Estado. Isso tira o principal argumento formal do veto.",
        "Não dizer que os municípios não perdem nada: o argumento é a competência do Estado e o tamanho do efeito.",
    ],
}
