# Conteúdo do relatório de derrubada do veto MSV 1416/2025 (PL 123/2024, remessa postal de documentos físicos).
# Gerar: python3 ferramentas/vetos/gerar.py remessa --pdf
# Fontes: MSV 1416/2025 e anexos no e-Legis (K9o6a); PL 123/2024 (57vEk).

VETO = {
    "pagina": "veto-remessa-postal.html",
    "pdf": "Veto Napoleao - derrubada MSV 1416-2025 remessa postal - relatorio 08-12-2026.pdf",
    "aba": "Derrubada do veto · MSV 1416/2025 (remessa postal)",
    "autor": "Dep. Napoleão Bernardes · PSD",
    "data": "08/12/2026",
    "sobre": "Relatório de veto · MSV 1416/2025",
    "titulo": "Remessa postal de documentos: por que derrubar o veto",
    "subtitulo": "Veto total ao PL 123/2024, que obriga os órgãos do Estado a oferecer ao cidadão a opção de receber pelo correio, pagando o envio, os documentos emitidos em papel. Resumo executivo, razões do veto uma a uma com o contraponto, argumentos de mérito e o discurso para a sessão.",
    "etiquetas": '<span class="eto"><b>MSV</b><span>1416/2025</span></span><span>Veto total · lido em 24/11/2025</span>'
                 '<span class="eto cv"><b>PL</b><span>123/2024</span></span><span>Autor: Dep. Napoleão Bernardes</span>'
                 '<span class="com ja">CCJ</span><span class="com ja">CFT</span><span class="com ja">Trabalho e Administração</span><span class="com ja">Plenário</span>',
    "links": [("Mensagem de veto no e-Legis", "https://portalelegis.alesc.sc.gov.br/proposicoes/K9o6a/documentos"),
              ("Projeto no e-Legis", "https://portalelegis.alesc.sc.gov.br/proposicoes/57vEk/documentos")],

    "kpis": [
        ("Opcional", "Para o cidadão", "ninguém é obrigado a usar o envio", False),
        ("R$ 0", "Custo do envio ao Tesouro", "o envio é pago por quem pede", True),
        ("Tema 917", "STF", "lei parlamentar que não mexe na estrutura dos órgãos é válida", True),
        ("3 de 3", "Comissões a favor", "CCJ, Finanças e Trabalho, unanimidade", True),
        ("21", "Votos para derrubar", "maioria absoluta dos 40 deputados", False),
    ],
    "resumo": {
        "nota": "leitura de 2 minutos",
        "projeto": "<p>Obriga os órgãos e entidades do Estado a <b>oferecer</b> ao titular a opção de receber pelo correio os documentos emitidos em papel, como a carteira de identidade. O envio é rastreado, com comprovação de entrega e termo de ciência, e <b>o custo é de quem pede</b>. O órgão fica só <i>autorizado</i> a custear o envio para pessoas com deficiência.</p>",
        "veto": "<p>O Governo alega <b>vício de iniciativa</b>: a lei trataria da organização da administração. Fala também em <b>custo de estrutura</b> para os órgãos, em texto <b>genérico demais</b> (sem ressalvar documentos sigilosos e a LGPD), em conflito com o <b>Governo sem Papel</b> e o SC Fácil, e no volume de papel da Polícia Científica, com 12 milhões de prontuários.</p>",
        "derrubar": "<ul>"
                    "<li><b>O STF valida esse tipo de lei.</b> Pelo Tema 917, lei de iniciativa parlamentar que não mexe na estrutura nem nas atribuições dos órgãos é constitucional. O projeto só acrescenta uma forma de entrega.</li>"
                    "<li><b>Sem custo de envio para o Tesouro.</b> Quem pede paga o envio; o custeio para pessoas com deficiência é só uma autorização.</li>"
                    "<li><b>É direito do usuário do serviço público.</b> Aplica as Leis federais 13.460/2017 e 13.726/2018, que valem para os Estados.</li>"
                    "<li><b>Sigilo e LGPD continuam valendo.</b> O documento é entregue ao próprio titular, e o regulamento define as exceções.</li>"
                    "<li><b>Complementa o digital.</b> Vale só para documentos que já são emitidos em papel e ataca o acúmulo nos postos, que o próprio Governo reconhece.</li>"
                    "</ul>",
    },

    "projeto": {
        "ementa": "Institui a simplificação do acesso ao documento físico emitido pelos órgãos da administração pública estadual por meio da remessa postal.",
        "ementa_fonte": "Ementa do PL 123/2024 · vetado pela Mensagem nº 1416/2025",
        "texto": "<ul>"
                 "<li><b>Art. 1º:</b> os órgãos e entidades do Estado devem oferecer a opção de remessa postal dos documentos emitidos em papel ao respectivo titular.</li>"
                 "<li><b>§ 1º:</b> no pedido do documento, o cidadão é informado da possibilidade.</li>"
                 "<li><b>§ 2º:</b> o envio é precedido de termo de ciência do titular sobre as condições e responsabilidades.</li>"
                 "<li><b>§ 3º:</b> o envio é rastreável, com comprovação de entrega, identificação de quem recebeu e validade jurídica.</li>"
                 "<li><b>§ 4º:</b> a opção pelos Correios é sempre oferecida, sem excluir outras empresas.</li>"
                 "<li><b>Art. 2º:</b> o custo do envio é de responsabilidade exclusiva do solicitante. O órgão fica <i>autorizado</i>, a seu critério, a custear o envio para pessoas com deficiência (Lei 17.292/2017, art. 5º).</li></ul>",
        "base": "<p>A justificação parte de um problema concreto: carteiras de identidade empilhadas nos postos da Polícia Científica à espera de retirada, por dificuldade de deslocamento, desistência e outros motivos. Ela se apoia no modelo de gestão da administração estadual definido pelo próprio Executivo:</p>"
                "<div class=\"cit\">“O modelo de gestão da Administração Pública Estadual será implementado por meio de indicadores de desempenho e resultados, em um governo pautado na transparência, no controle administrativo, na integridade, na governança e na inovação, objetivando a redução de despesas, o amplo acesso pela sociedade, a melhoria da qualidade dos serviços públicos e a formação prioritária de parcerias entre o Estado e a sociedade.”<span>Lei Complementar estadual 741/2019, art. 1º, § 2º</span></div>",
        "tramitacao": [
            ("02/04/2024", "Protocolo do projeto"),
            ("04/12/2024", "CCJ: relatório do Dep. Sérgio Guimarães, favorável, aprovado por unanimidade"),
            ("09/04/2025", "Comissão de Finanças e Tributação: relatório do Dep. Mário Motta, aprovado por unanimidade"),
            ("16/07/2025", "Comissão de Trabalho, Administração e Serviço Público: relatório do Dep. Mário Motta, aprovado por unanimidade"),
            ("28/10/2025", "Aprovado em Plenário, turno único e redação final"),
            ("24/11/2025", "Veto total, pela Mensagem nº 1416, de 18/11/2025"),
            ("hoje", "Veto na CCJ, relator Dep. Fabiano da Luz"),
        ],
    },

    "razoes_nota": "5 razões do Governo",
    "razoes_intro": "O veto se apoia no Parecer nº 439/2025 da Consultoria Jurídica da PGE, com aditamento do Procurador-Geral em exercício, e na Informação nº 19/2025 da Diretoria do Arquivo Público da Secretaria da Administração (SEA). Cada razão aparece abaixo com o que o Governo diz e, na tabela, o contraponto e o fundamento.",
    "razoes": [
        {
            "titulo": "Vício de iniciativa: a lei trataria da organização da administração",
            "fonte": "PGE, Parecer nº 439/2025 e aditamento · CF, arts. 2º, 61, § 1º, II, “e”, e 84, VI, “a” · CE, arts. 32, 50, § 2º, VI, e 71, IV, “a”",
            "diz": "Ao impor a todos os órgãos um modo específico de entregar documentos, a lei mudaria procedimentos de guarda e fluxo documental de cada entidade, invadindo a competência do Governador para dispor sobre a organização e o funcionamento da administração. O aditamento invoca os Temas 686 e 917 do STF.",
            "linhas": [
                ("A lei impõe um modo de operação a todos os órgãos.",
                 "A lei não cria nem extingue órgão, não muda competências nem trata de servidores. Os órgãos continuam emitindo os mesmos documentos, para as mesmas pessoas. O projeto só acrescenta <b>uma forma de entrega</b>, que o cidadão escolhe e paga.",
                 "PL 123/2024, arts. 1º e 2º"),
                ("Os Temas 686 e 917 do STF confirmariam o vício.",
                 "O Tema 917 diz o contrário: “não usurpa competência privativa do Chefe do Poder Executivo lei que, embora crie despesa para a Administração, não trata da sua estrutura ou da atribuição de seus órgãos nem do regime jurídico de servidores públicos”. A reserva de iniciativa é exceção e, como o STF repete nesse precedente, deve ser lida de forma restrita.",
                 "STF, ARE 878.911 (Tema 917)"),
                ("A lei fere a separação dos Poderes.",
                 "Legislar sobre <b>direitos do usuário do serviço público</b> é matéria aberta à iniciativa parlamentar. O Executivo continua dirigindo a administração e regulamenta como a opção será oferecida.",
                 "Lei 13.460/2017; CE, art. 71"),
            ],
            "conclusao": "O projeto está dentro do que o Tema 917 admite: cria um direito para o cidadão sem redesenhar a máquina administrativa.",
        },
        {
            "titulo": "“Custo de compliance” e despesa não prevista",
            "fonte": "PGE, Parecer nº 439/2025",
            "diz": "Mesmo com o envio pago pelo cidadão, o Estado teria de estruturar a oferta, registrar a opção, treinar pessoal, adaptar sistemas e garantir rastreio e validade jurídica, com despesa que não foi estimada.",
            "linhas": [
                ("O Estado terá despesa para oferecer o serviço.",
                 "O art. 2º põe o custo do envio <b>exclusivamente</b> a cargo do solicitante. A única hipótese de custeio público, para pessoas com deficiência, é uma <i>autorização</i> a critério do órgão, e não uma obrigação.",
                 "PL 123/2024, art. 2º e parágrafo único"),
                ("Será preciso treinar pessoal e adaptar sistemas.",
                 "Informar a opção, colher um termo e despachar com rastreio é rotina administrativa de baixo custo, do tipo que o Tema 917 admite em lei de iniciativa parlamentar. Os Correios já oferecem postagem rastreada com aviso de recebimento a qualquer órgão.",
                 "STF, Tema 917"),
            ],
            "conclusao": "Não há despesa obrigatória nova para o Tesouro: o serviço é pago por quem o usa.",
        },
        {
            "titulo": "Texto genérico, documentos sigilosos e LGPD",
            "fonte": "PGE, Parecer nº 439/2025 · SEA, Informação nº 19/2025",
            "diz": "A lei vale para qualquer documento físico, sem ressalvar documentos sigilosos, originais de alto valor probatório ou dados protegidos pela LGPD.",
            "linhas": [
                ("A lei alcançaria documentos sigilosos e estratégicos.",
                 "O projeto trata de documentos entregues “ao respectivo titular”: é o documento <b>do próprio cidadão</b>, entregue a ele. A lei não revoga a LGPD, a Lei de Acesso à Informação nem as regras de sigilo, que continuam valendo. O regulamento pode listar os tipos excluídos.",
                 "PL 123/2024, art. 1º; Lei 13.709/2018; Lei 12.527/2011; CE, art. 71 (poder regulamentar)"),
                ("O envio pelo correio traz risco de extravio.",
                 "O projeto já previu isso: termo de ciência do titular (§ 2º) e envio rastreado, com comprovação de entrega, identificação do recebedor e validade jurídica (§ 3º).",
                 "PL 123/2024, art. 1º, §§ 2º e 3º"),
                ("Por ser genérica, a lei deve ser vetada inteira.",
                 "A generalidade é própria de uma lei que fixa um direito. Detalhes se resolvem no regulamento, não com o veto total.",
                 ""),
            ],
            "conclusao": "",
        },
        {
            "titulo": "Conflito com o Governo sem Papel e o SC Fácil",
            "fonte": "SEA, Informação nº 19/2025 · Decreto estadual 39/2019",
            "diz": "O programa Governo sem Papel busca eliminar o papel na administração, e o SC Fácil já entrega documentos digitais com segurança. A lei estimularia a produção e a circulação de papel.",
            "linhas": [
                ("A lei estimula a produção de papel.",
                 "A lei só se aplica a documentos que <b>já são emitidos em papel</b>. Não cria nenhum documento físico novo nem impede a entrega digital.",
                 "PL 123/2024, art. 1º"),
                ("A entrega digital é mais eficiente.",
                 "Concordamos onde ela existe. Mas a carteira de identidade, por exemplo, continua sendo um documento físico para boa parte da população, e nem todo cidadão tem acesso ou familiaridade com o digital, como idosos e moradores do interior e da zona rural. Para eles, o correio é a forma de acesso possível.",
                 ""),
            ],
            "conclusao": "O envio postal complementa a política digital do Estado, não compete com ela.",
        },
        {
            "titulo": "Volume de papel e gestão documental",
            "fonte": "SEA, Informação nº 19/2025",
            "diz": "A Polícia Científica já acumula mais de 12 milhões de prontuários físicos (cerca de 18 milhões de folhas). O envio sem critérios sobrecarregaria a gestão documental e a preservação dos registros.",
            "linhas": [
                ("São 12 milhões de prontuários físicos.",
                 "Os prontuários são o arquivo do órgão e não são entregues a ninguém. O projeto trata do <b>documento pronto do cidadão</b>, como a carteira de identidade, que hoje fica parado no posto esperando retirada.",
                 "SEA, Informação nº 19/2025"),
                ("O envio sobrecarregaria a gestão documental.",
                 "O envio <b>reduz</b> o estoque: cada documento enviado é um documento a menos parado no balcão. A própria informação da SEA confirma o represamento que motivou o projeto.",
                 "Justificação do PL 123/2024"),
            ],
            "conclusao": "O problema descrito pelo Governo é justamente o que o projeto ajuda a resolver.",
        },
    ],

    "merito": [
        ("O problema é real", "Carteiras de identidade se acumulam nos postos da Polícia Científica à espera de retirada. A remessa postal é um caminho direto para esvaziar esses estoques e fazer o documento chegar a quem precisa dele."),
        ("Acesso para quem tem mais dificuldade", "Idosos, pessoas com deficiência e moradores do interior e da zona rural são os que mais sofrem para voltar ao posto só para retirar um documento pronto."),
        ("Opção, não obrigação", "Nenhum cidadão é obrigado a usar o envio. Quem preferir continua retirando no balcão."),
        ("Sem custo de envio para o Tesouro", "O envio é pago por quem pede. O Estado só custeia, se quiser, o envio para pessoas com deficiência."),
        ("Desburocratização prevista em lei federal", "A Lei 13.460/2017 manda eliminar exigências cujo custo econômico ou social seja maior que o risco envolvido, e a Lei 13.726/2018 manda suprimir formalidades desnecessárias. Exigir a ida ao posto para retirar um documento pronto é esse tipo de formalidade."),
        ("Decisão unânime da Assembleia", "O projeto passou por unanimidade na CCJ, na Comissão de Finanças e Tributação e na Comissão de Trabalho, Administração e Serviço Público, e foi aprovado em Plenário."),
    ],

    "discurso": {
        "nota": "texto-base para a tribuna",
        "quem": "Dep. Napoleão Bernardes · Plenário",
        "tempo": "cerca de 5 minutos",
        "paragrafos": [
            "Senhor Presidente, senhoras e senhores deputados,",
            "venho pedir o voto pela derrubada do veto ao Projeto de Lei nº 123, de 2024, que dá ao cidadão catarinense o direito de receber em casa, pelo correio, o documento que o Estado emitiu para ele. Um projeto aprovado por unanimidade na Comissão de Constituição e Justiça, na Comissão de Finanças e Tributação, na Comissão de Trabalho, Administração e Serviço Público, e aqui neste Plenário.",
            "Quem já passou por um posto de identificação viu a cena: pilhas de carteiras de identidade prontas, esperando que alguém volte para buscar. Pessoas que moram longe, que não conseguem faltar ao trabalho, idosos, pessoas com deficiência. O documento está pronto, o Estado já fez a sua parte, mas ele não chega a quem precisa. O próprio Governo, na mensagem de veto, reconhece o volume de papel acumulado.",
            "O que o projeto propõe é simples: no momento do pedido, o cidadão é informado de que pode receber o documento pelo correio. Se quiser, assina um termo de ciência, paga o envio e recebe em casa, com rastreio, comprovação de entrega e identificação de quem recebeu. Se não quiser, continua retirando no balcão. É uma opção, não uma obrigação.",
            "O Governo vetou dizendo que o projeto invadiria a competência do Governador para organizar a administração. Mas o Supremo Tribunal Federal já resolveu essa questão no Tema 917: não usurpa a competência do Executivo a lei que não trata da estrutura dos órgãos, nem de suas atribuições, nem do regime dos servidores. Este projeto não cria órgão, não muda atribuição, não mexe com servidor. O órgão continua emitindo o mesmo documento, para a mesma pessoa. Muda apenas a forma de entrega, escolhida e paga pelo cidadão.",
            "Falou-se em custo. Mas o art. 2º é claro: o custo do envio é exclusivamente de quem pede. O Estado não paga o envio. Para as pessoas com deficiência, o órgão fica apenas autorizado, se quiser, a custear. Informar uma opção e despachar uma correspondência rastreada é rotina de qualquer repartição.",
            "Falou-se em documentos sigilosos e na proteção de dados. O projeto trata do documento do próprio cidadão, entregue a ele mesmo. A Lei Geral de Proteção de Dados, a Lei de Acesso à Informação e as regras de sigilo continuam valendo, e o Governo pode, no regulamento, definir os documentos que ficam de fora. Isso não justifica vetar a lei inteira.",
            "Falou-se ainda no Governo sem Papel. Apoiamos a digitalização. Mas este projeto não cria um único papel novo: vale só para documentos que já são emitidos em papel. Ele complementa o digital e atende quem ainda depende do documento físico.",
            "Senhoras e senhores deputados, a legislação federal manda eliminar exigências cujo custo para o cidadão seja maior que o risco envolvido. Obrigar alguém a viajar até um posto só para buscar um documento que já está pronto é exatamente esse tipo de exigência. Esta Casa já disse sim a esse projeto, por unanimidade. Peço que mantenhamos a nossa palavra e votemos pela derrubada do veto. Muito obrigado.",
        ],
    },

    "anexos": """
<h3>Anexo · Leis federais de direito do usuário invocadas</h3>
<table class="t"><thead><tr><th>Lei</th><th>O que diz</th><th>Como se aplica</th></tr></thead><tbody>
<tr><td><b>Lei 13.460/2017</b><br>Código de Defesa do Usuário do Serviço Público</td><td>Aplica-se à administração dos Estados. Entre as diretrizes do art. 5º estão a adequação entre meios e fins e a eliminação de formalidades e exigências cujo custo econômico ou social seja superior ao risco envolvido.</td><td>Exigir a ida ao posto para retirar um documento pronto é formalidade de custo alto para o cidadão e risco baixo.</td></tr>
<tr><td><b>Lei 13.726/2018</b><br>Lei da Desburocratização</td><td>Dirigida a União, Estados, Distrito Federal e Municípios: racionaliza atos e procedimentos e suprime exigências desnecessárias ao cidadão.</td><td>A remessa postal opcional é uma forma de racionalizar a entrega.</td></tr>
<tr><td><b>LC estadual 741/2019</b></td><td>O modelo de gestão do Estado busca a redução de despesas, o amplo acesso pela sociedade e a melhoria da qualidade dos serviços (art. 1º, § 2º).</td><td>O projeto vai nessa direção, sem custo de envio para o Tesouro.</td></tr>
</tbody></table>
""",
    "atencao": "O aditamento da PGE cita também o Tema 686 do STF, sem desenvolver o argumento. Na sessão, convém ter à mão a tese do Tema 917 e o art. 2º do autógrafo (custo do solicitante), que respondem às duas linhas principais do veto.",
    "fontes": "Mensagem nº 1416/2025 e anexos (Parecer PGE nº 439/2025 e aditamento, Informação SEA/DIAP nº 19/2025); autógrafo e justificação do PL 123/2024 e tramitação (portal e-Legis da ALESC); Leis federais 12.527/2011, 13.460/2017, 13.709/2018 e 13.726/2018; LC estadual 741/2019; Lei estadual 17.292/2017; Decreto estadual 39/2019; STF, ARE 878.911 (Tema 917).",
}

# Instrução de plenário (2 páginas): painel/veto-remessa-postal-plenario.html
VETO["plenario"] = {
    "sobre": "MSV 1416/2025 · PL 123/2024 · Veto total",
    "titulo": "Remessa postal de documentos ao cidadão",
    "linha": "Os órgãos do Estado passam a oferecer ao titular a opção de receber pelo correio, pagando o envio, os documentos emitidos em papel, como a carteira de identidade.",
    "situacao": "na CCJ, relator Dep. Fabiano da Luz",
    "comissoes": [("CCJ", True), ("Finanças", True), ("Trabalho e Administração", True), ("Plenário", True)],
    "alega": "Vício de iniciativa (a lei trataria da organização da administração), custo de estrutura para os órgãos, texto genérico sem ressalvar sigilo e LGPD, conflito com o Governo sem Papel e o volume de papel da Polícia Científica.",
    "derrubar": "Pelo Tema 917 do STF, lei parlamentar que não mexe na estrutura dos órgãos é constitucional. O envio é pago por quem pede e é opcional. Aplica as Leis federais 13.460/2017 e 13.726/2018 e ajuda a esvaziar os documentos parados nos postos.",
    "linhas": [
        ("1", "Vício de iniciativa", "A lei não cria órgão, não muda competências nem trata de servidores. Só acrescenta uma forma de entrega, que o cidadão escolhe e paga. O Tema 917 afasta o vício.", "STF, ARE 878.911 (Tema 917) · CE, art. 71"),
        ("2", "“Custo de compliance” para os órgãos", "O custo do envio é exclusivamente de quem pede. O custeio para pessoas com deficiência é só uma autorização. Informar a opção e despachar com rastreio é rotina de baixo custo.", "PL 123/2024, art. 2º"),
        ("3", "Texto genérico, sigilo e LGPD", "O documento é do próprio cidadão e é entregue a ele. LGPD, LAI e regras de sigilo continuam valendo; o regulamento lista as exceções. O envio é rastreado, com termo de ciência.", "PL 123/2024, art. 1º, §§ 2º e 3º · Lei 13.709/2018"),
        ("4", "Conflito com o Governo sem Papel e o SC Fácil", "A lei só alcança documentos que já são emitidos em papel. Não cria papel novo e complementa o digital para quem não tem acesso a ele, como idosos e moradores do interior.", "PL 123/2024, art. 1º"),
        ("5", "12 milhões de prontuários na Polícia Científica", "Prontuários são arquivo do órgão e não são entregues a ninguém. O projeto trata do documento pronto que fica parado no posto: cada envio é um a menos no balcão.", "SEA, Informação nº 19/2025"),
    ],
    "merito": [
        ("O problema é real", "Carteiras de identidade se acumulam nos postos à espera de retirada; o envio faz o documento chegar a quem precisa."),
        ("Acesso para quem tem mais dificuldade", "Idosos, pessoas com deficiência e moradores do interior deixam de voltar ao posto só para retirar um documento."),
        ("Opção, não obrigação", "Ninguém é obrigado a usar o envio; quem preferir continua retirando no balcão."),
        ("Desburocratização da lei federal", "As Leis 13.460/2017 e 13.726/2018 mandam eliminar exigências cujo custo é maior que o risco."),
    ],
    "tribuna": "Senhor Presidente, quantas carteiras de identidade estão hoje paradas nos postos, esperando que o cidadão volte para buscar? Este projeto dá uma opção simples: receber o documento pelo correio, pagando o envio, com rastreio e comprovação de entrega. O Governo vetou dizendo que a Assembleia não poderia legislar sobre isso, mas o Supremo, no Tema 917, já decidiu que pode, quando a lei não mexe na estrutura dos órgãos. E não há custo para o Tesouro: paga quem pede. Para o idoso, para a pessoa com deficiência, para quem mora longe, é a diferença entre ter ou não o documento na mão. Três comissões aprovaram por unanimidade. Peço a derrubada do veto.",
    "antes": [
        "O aditamento da PGE cita o Tema 686 do STF sem desenvolver o argumento. Ter à mão a tese do Tema 917 e o art. 2º do autógrafo (custo do solicitante), que respondem às duas linhas principais do veto.",
        "Se possível, levar o número de documentos parados nos postos da Polícia Científica: é o dado que mais pesa no mérito.",
    ],
}
