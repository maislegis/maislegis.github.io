# Minutas de emenda ao PLC 30/2026 e requerimento de diligência (06/12/2026).
# Gera: um .docx por documento (via textutil) na pasta de saída + emendas.json (resumos para o relatório).
import json, os, subprocess, sys, html
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
P = "Projeto de Lei Complementar nº 0030/2026"

E = [
 # ---------- REGULAÇÃO ----------
 dict(n=1, tema="Regulação", tipo="Modificativa e aditiva", disp="art. 10, § 1º, I; §§ 3º e 4º do art. 10; art. 7º, VII; art. 10, § 2º",
  tit="Preserva as agências reguladoras escolhidas pelos municípios",
  res="As câmaras deixam de escolher ou trocar o regulador: passam a coordenar e uniformizar a regulação entre as agências já designadas (ARIS, ARESC, AGIR, CISAM-Sul e outras), com as normas da ANA. Delegações e procedimentos em curso, inclusive sobre bens reversíveis, ficam preservados.",
  base="Minuta da ARIS; LC 237/2021 do Paraná (art. 23, par. único); PLC 40/2023 (art. 7º, VII, “a”)",
  texto=[
   ("O inciso I do § 1º do art. 10 do " + P + " passa a vigorar com a seguinte redação:", [
    "“Art. 10. ...........................................................",
    "§ 1º ...........................................................",
    "I – promover, no âmbito da respectiva unidade de gestão operacional, a coordenação e a uniformização da regulação e da fiscalização dos serviços públicos que integram as funções públicas de interesse comum de que trata o art. 3º desta Lei Complementar entre as entidades reguladoras estaduais, municipais e intermunicipais regularmente designadas pelos respectivos titulares, mediante compatibilização de procedimentos, indicadores e instrumentos de cooperação e observância das Normas de Referência da Agência Nacional de Águas e Saneamento Básico (ANA), admitida a atuação de mais de uma entidade reguladora na mesma unidade operacional;",
    "...........................................................” (NR)"]),
   ("Acrescentem-se os §§ 3º e 4º ao art. 10 do " + P + ", com a seguinte redação:", [
    "“Art. 10. ...........................................................",
    "§ 3º A instituição da MIRAE-SC e das unidades de gestão operacional não acarretará alteração ou extinção automática das designações de entidades reguladoras e fiscalizadoras regularmente constituídas por legislação municipal, ratificação de protocolo de intenções e contrato de consórcio público, convênio de cooperação ou outro instrumento jurídico válido, preservadas as competências e a continuidade dos procedimentos regulatórios e fiscalizatórios em andamento, inclusive os relativos a investimentos e bens reversíveis, observado o regime legal aplicável.",
    "§ 4º A atuação simultânea de distintas entidades reguladoras no âmbito de uma mesma unidade de gestão operacional não afasta o dever de cooperação técnica e de harmonização de normas, indicadores, procedimentos de fiscalização e critérios regulatórios, especialmente para atendimento das Normas de Referência da ANA e das diretrizes de planejamento regional, respeitadas as competências dos titulares e a governança interfederativa nos serviços caracterizados como funções públicas de interesse comum.” (NR)"]),
   ("O inciso VII do caput do art. 7º do " + P + " passa a vigorar com a seguinte redação:", [
    "“Art. 7º ...........................................................",
    "VII – julgar, em grau de recurso, as decisões proferidas pelas unidades de gestão de que tratam os arts. 9º e 10 desta Lei Complementar no exercício das competências de que tratam os incisos I, II, III e IV do § 1º do art. 9º e os incisos II, III, IV e V do § 1º do art. 10 desta Lei Complementar, bem como avocar ou rever as referidas competências nas hipóteses previstas nesta Lei Complementar;",
    "...........................................................” (NR)"]),
   ("O § 2º do art. 10 do " + P + " passa a vigorar com a seguinte redação:", [
    "“Art. 10. ...........................................................",
    "§ 2º Das decisões proferidas pelas unidades de gestão operacional nas matérias de que tratam os incisos II, III, IV e V do § 1º deste artigo caberá recurso ao Colegiado Microrregional, nos termos do inciso VII do caput do art. 7º e dos §§ 1º, 2º e 3º do art. 8º desta Lei Complementar, exigindo-se quórum qualificado de 3/5 (três quintos) para a reforma em grau recursal nas hipóteses dos incisos III, IV e V do § 1º deste artigo.” (NR)"])],
  just=["O art. 10, § 1º, I, do projeto atribui às unidades de gestão operacional a definição da entidade reguladora. Como o Estado detém 40% dos votos em cada câmara (art. 8º, § 4º), basta pouco mais de 16,67% do bloco municipal para acompanhar a posição estadual, enquanto uma posição contrária exige mais de 83,33% desse bloco. Na Câmara dos Municípios Operados pela CASAN, o Estado é, ao mesmo tempo, acionista controlador do prestador e detentor de 40% do voto sobre quem o regula.",
   "A própria CASAN já é regulada por quatro entidades (ARIS em 152 municípios, ARESC em 28, AGIR em 10 e CISAM-Sul em 3), escolhidas pelos titulares por lei municipal, consórcio ou convênio, e essa coexistência não impediu a prestação. O PLC 40/2023 admitia expressamente mais de uma entidade reguladora, e a Lei Complementar paranaense nº 237/2021 (art. 23, parágrafo único) veda a designação de novo regulador em prejuízo das designações existentes.",
   "A emenda preserva a regionalização e a governança compartilhada, mas troca a escolha coletiva do regulador pela coordenação regulatória entre as agências existentes, com observância das Normas de Referência da ANA. Também resguarda os procedimentos em curso sobre investimentos e bens reversíveis, acompanhados pelo TCE/SC e objeto da Reclamação nº 97.757/SC no STF. Os ajustes nos arts. 7º, VII, e 10, § 2º, apenas harmonizam as remissões recursais. A emenda não cria despesa nem órgão."]),
 dict(n=0, tema="Regulação", tipo="Aditiva", disp="art. 22-A",
  tit="Regra de transição da regulação",
  res="Deixa claro quem regula até as câmaras decidirem: continuam as agências designadas hoje pelos municípios, com os contratos e convênios em vigor. A própria Consultoria Jurídica do Governo recomendou essa regra, e ela não entrou no texto. Vale com a emenda 1 ou com a 3.",
  base="Parecer 192/2026/SCC/COJUR, item 8 “d”; leis do Pará e de Sergipe; arts. 8º, § 5º, e 23 da Lei 11.445/2007",
  texto=[("Acrescente-se o art. 22-A ao " + P + ", com a seguinte redação:", [
    "“Art. 22-A. Até que a unidade de gestão operacional competente delibere expressamente sobre a matéria de que trata o inciso I do § 1º do art. 10 desta Lei Complementar, permanecem responsáveis pela regulação e pela fiscalização dos serviços públicos de abastecimento de água, de esgotamento sanitário e de manejo de águas pluviais urbanas as entidades reguladoras designadas pelos titulares na data de publicação desta Lei Complementar, mantidos os instrumentos de delegação vigentes e os procedimentos regulatórios em curso.” (NR)"])],
  just=["O projeto transfere às unidades de gestão operacional a definição da entidade reguladora (art. 10, § 1º, I), mas não diz quem regula e fiscaliza os serviços entre a publicação da lei e a deliberação das câmaras, que dependem de regimento, instalação e quórum. A Consultoria Jurídica da Casa Civil, no Parecer nº 192/2026, recomendou expressamente a inclusão de regra de transição da regulação, e a recomendação não foi incorporada ao texto enviado à Assembleia.",
   "A lacuna gera insegurança para Municípios, prestadores e usuários, pode interromper fiscalizações, reajustes e procedimentos sobre bens reversíveis em andamento e contraria a exigência de regulação contínua da Lei federal nº 11.445/2007 (arts. 8º, § 5º, e 23). A emenda mantém as designações atuais até deliberação expressa, como fizeram as leis do Pará e de Sergipe que serviram de modelo ao projeto. Complementa tanto a emenda que preserva as agências atuais quanto a alternativa que reserva aos Municípios a escolha do regulador. A emenda não cria despesa."]),
 dict(n=2, tema="Regulação", tipo="Aditiva (alternativa à emenda 1)", disp="§ 8º do art. 8º",
  tit="Escolha do regulador só com o voto dos municípios",
  res="Se for mantida a escolha do regulador pelas câmaras, essa decisão passa a ser só dos municípios da câmara, sem o voto do Estado, inclusive no recurso ao Colegiado. Usar no lugar da emenda 1, se ela não prosperar.",
  base="Alternativa subsidiária da ARIS; art. 8º, § 5º, do próprio PLC",
  texto=[("Acrescente-se o § 8º ao art. 8º do " + P + ", com a seguinte redação:", [
    "“Art. 8º ...........................................................",
    "§ 8º Nas deliberações sobre a matéria de que trata o inciso I do § 1º do art. 10 desta Lei Complementar, inclusive em grau de recurso, a totalidade dos votos da respectiva unidade de gestão operacional será atribuída aos Municípios que a integram, aplicando-se, entre eles, o critério de ponderação previsto no inciso II do caput do art. 6º desta Lei Complementar.” (NR)"])],
  just=["A escolha da entidade reguladora é decisão dos titulares do serviço e envolve diretamente o prestador. Na Câmara dos Municípios Operados pela CASAN, o Estado é acionista controlador da companhia regulada e detém 40% dos votos, o que cria conflito de interesse estrutural na definição de quem fiscaliza a própria empresa estatal.",
   "O próprio projeto já admite unidade de gestão em que a totalidade dos votos é atribuída aos Municípios (art. 8º, § 5º). A emenda aplica essa solução a uma única matéria, a escolha do regulador, sem alterar a participação do Estado nas demais deliberações e sem afetar a proporção de 40% validada pelo STF para as funções de interesse comum em geral. A emenda não cria despesa."]),
 # ---------- GOVERNANÇA ----------
 dict(n=3, tema="Governança e conflito de interesse", tipo="Aditiva", disp="§ 9º do art. 8º",
  tit="Dupla maioria quando a decisão envolve prestador do Estado",
  res="Nas decisões das câmaras sobre regulador, prestação isolada, delegação, intervenção ou extinção de contrato que envolvam a CASAN (ou outro prestador controlado pelo Estado), a aprovação passa a exigir também a maioria dos votos dos municípios. O Estado continua com seus 40%.",
  base="Assimetria de votos apontada pela ARIS e pela crítica pública ao projeto; art. 8º, § 4º",
  texto=[("Acrescente-se o § 9º ao art. 8º do " + P + ", com a seguinte redação:", [
    "“Art. 8º ...........................................................",
    "§ 9º Nas deliberações das unidades de gestão operacional e do Colegiado Microrregional sobre as matérias de que tratam os incisos I, III, IV e V do § 1º do art. 10 desta Lei Complementar que envolvam prestador controlado, direta ou indiretamente, pelo Estado, a aprovação dependerá, além do quórum exigido, do voto favorável da maioria dos votos atribuídos aos Municípios integrantes da respectiva unidade de gestão.” (NR)"])],
  just=["O projeto repete, em cada unidade de gestão, a atribuição de 40% dos votos ao Estado (art. 8º, § 4º). Nas câmaras operacionais, essas unidades decidem sobre o regulador, a autorização para o Município prestar isoladamente, a delegação da prestação e a intervenção ou extinção antecipada de contratos. Quando o prestador é a CASAN, o Estado vota sobre os próprios contratos e sobre a saída de municípios do modelo, e a reforma em recurso depende de 3/5, quórum que não se alcança sem o Estado, salvo unanimidade dos Municípios.",
   "A emenda não retira votos do Estado: acrescenta, apenas para as matérias em que o próprio Estado é parte interessada como controlador do prestador, a exigência de maioria também no bloco municipal. É mecanismo usual de proteção contra conflito de interesse e preserva o equilíbrio federativo validado pelo STF (ADIs 7.705 e 7.899). A emenda não cria despesa."]),
 dict(n=4, tema="Governança e conflito de interesse", tipo="Modificativa", disp="art. 8º, § 4º",
  tit="Peso de cada município nas unidades definido em lei",
  res="A divisão dos 60% dos votos entre os municípios de cada unidade passa a seguir a mesma regra do Colegiado (população do último censo, 1 voto garantido e maiores restos), em vez de ficar para o regimento provisório editado por decreto do Governador.",
  base="Art. 6º, II, e art. 19 do PLC",
  texto=[("O § 4º do art. 8º do " + P + " passa a vigorar com a seguinte redação:", [
    "“Art. 8º ...........................................................",
    "§ 4º Nas deliberações das unidades de gestão deverão ser observados os mesmos critérios das deliberações do Colegiado Microrregional, inclusive a atribuição proporcional do número de votos, assegurando-se ao Estado 40% (quarenta por cento) do total dos votos da respectiva unidade e aos Municípios integrantes da unidade os 60% (sessenta por cento) restantes, ponderados entre eles na forma do inciso II do caput do art. 6º desta Lei Complementar.” (NR)"])],
  just=["O projeto fixa em lei a regra de votos do Colegiado Microrregional (art. 6º), mas deixa ao Regimento Interno a ponderação dos votos municipais nas oito unidades regionais e nas três câmaras operacionais (art. 8º, § 4º). Como o regimento provisório será editado por decreto do Governador (art. 19), a regra que define o peso de cada Município nas instâncias que efetivamente planejam e decidem ficaria a cargo de uma das partes.",
   "A emenda aplica às unidades de gestão o mesmo critério populacional, com voto mínimo garantido e maiores restos, já adotado para o Colegiado, dando previsibilidade e segurança jurídica aos Municípios. A emenda não cria despesa."]),
 dict(n=5, tema="Governança e conflito de interesse", tipo="Modificativa", disp="art. 19",
  tit="Regimento provisório com prazo e ouvida da FECAM",
  res="O regimento provisório continua por decreto, mas ouvida a FECAM, vale só até o Colegiado aprovar o primeiro regimento (em até 180 dias da instalação) e não pode criar quóruns qualificados além dos previstos na lei.",
  base="Art. 6º, § 3º, e art. 19 do PLC; crítica ao regimento por decreto",
  texto=[("O art. 19 do " + P + " passa a vigorar com a seguinte redação:", [
    "“Art. 19. O Governador do Estado, por meio de decreto, ouvida previamente a Federação de Consórcios, Associações de Municípios e Municípios de Santa Catarina (FECAM), editará o Regimento Interno provisório da MIRAE-SC, que vigorará até a aprovação do 1º (primeiro) Regimento Interno pelo Colegiado Microrregional.",
    "§ 1º O Regimento Interno provisório da MIRAE-SC deverá dispor sobre a convocação, a instalação e o funcionamento do Colegiado Microrregional, inclusive sobre os procedimentos para a elaboração de seu 1º (primeiro) Regimento Interno, que deverá ser aprovado no prazo de até 180 (cento e oitenta) dias, contado da instalação do Colegiado.",
    "§ 2º O Regimento Interno provisório não poderá prever hipóteses de quórum qualificado ou de efeito suspensivo de recursos além das previstas nesta Lei Complementar.” (NR)"])],
  just=["Pelo projeto, o Regimento Interno provisório é editado por decreto do Governador (art. 19), sem prazo de vigência, e o Regimento pode prever outras hipóteses de quórum qualificado (art. 6º, § 3º) e de efeito suspensivo (art. 8º, § 3º). Na prática, as regras iniciais de funcionamento de uma autarquia intergovernamental integrada pelos 295 Municípios seriam fixadas unilateralmente pelo Estado, que também preside o Colegiado.",
   "A emenda mantém a competência do Governador para o regimento provisório, mas exige a oitiva prévia da FECAM, fixa prazo para que o Colegiado aprove o regimento definitivo e impede que o texto provisório amplie quóruns ou efeitos suspensivos. A emenda não cria despesa."]),
 dict(n=6, tema="Governança e conflito de interesse", tipo="Aditiva", disp="§ 2º do art. 17 (renumera o parágrafo único)",
  tit="Vedação a empregados da estatal prestadora em funções de controle",
  res="Proíbe que empregados de empresa estatal prestadora de saneamento sejam designados para planejamento, regulação ou fiscalização na MIRAE-SC. A sugestão foi da Secretaria de Estado da Administração e não entrou no texto.",
  base="Manifestação da SEA nos autos do PLC 30/2026; art. 17",
  texto=[("Renumere-se o parágrafo único do art. 17 do " + P + " para § 1º e acrescente-se o § 2º, com a seguinte redação:", [
    "“Art. 17. ...........................................................",
    "§ 1º ...........................................................",
    "§ 2º É vedada a designação de empregados de empresa estatal prestadora de serviços públicos de abastecimento de água, de esgotamento sanitário ou de manejo de águas pluviais urbanas para o exercício de funções de planejamento, regulação ou fiscalização no âmbito da MIRAE-SC.” (NR)"])],
  just=["O art. 17 permite que a MIRAE-SC seja local de lotação e exercício de servidores estaduais, inclusive de entidades da Administração Indireta, o que alcança empregados da CASAN. Na fase do anteprojeto, a Secretaria de Estado da Administração sugeriu vedar a designação de empregados de estatais prestadoras para funções de planejamento, regulação e fiscalização, e a sugestão não foi incorporada.",
   "A emenda separa quem presta o serviço de quem o planeja e fiscaliza, princípio da Lei federal nº 11.445/2007 (art. 21, independência decisória da regulação), e evita que a estrutura de apoio da autarquia seja ocupada pelo principal prestador regulado. A emenda não cria despesa."]),
 dict(n=7, tema="Governança e conflito de interesse", tipo="Modificativa", disp="art. 22",
  tit="Corrige a instalação do Secretário-Geral",
  res="O projeto manda o Secretário-Geral acumular as funções do Comitê Técnico enquanto o Comitê não existe, mas o Secretário-Geral é eleito entre os membros desse Comitê. A emenda resolve: até a instalação, o Presidente da FECAM responde interinamente, como o próprio art. 15, § 3º, já prevê para a vacância.",
  base="Arts. 15, §§ 2º e 3º, e 22 do PLC",
  texto=[("O art. 22 do " + P + " passa a vigorar com a seguinte redação:", [
    "“Art. 22. Enquanto não for instalado o Comitê Técnico e eleito o Secretário-Geral, as funções deste serão exercidas interinamente pelo Presidente da FECAM, na forma do § 3º do art. 15 desta Lei Complementar, e, até que seja constituído o Conselho Participativo, o Comitê Técnico acumulará as suas funções.” (NR)"])],
  just=["O art. 15, § 2º, determina que o Secretário-Geral seja eleito pelo Colegiado dentre os membros do Comitê Técnico. O art. 22, porém, prevê que, enquanto não instalado o Comitê Técnico, o Secretário-Geral acumulará as suas funções, situação em que ainda não haveria Secretário-Geral eleito. A emenda resolve a contradição aplicando a solução que o próprio projeto já adota para a vacância do cargo (art. 15, § 3º). A emenda não cria despesa."]),
 # ---------- PLANEJAMENTO E METAS ----------
 dict(n=8, tema="Planejamento, metas e transparência", tipo="Aditiva", disp="§§ 6º e 7º do art. 9º",
  tit="Prazo para os planos regionais, metas por município e relatório anual",
  res="Os planos regionais passam a ter prazo de até 24 meses e conteúdo mínimo: metas anuais por município (cobertura, qualidade, eficiência), prioridades, fontes de financiamento, responsáveis e acompanhamento. A MIRAE-SC publica todo ano os resultados por serviço, unidade e município.",
  base="FACISC (Ofício 418/2026); arts. 11-B e 19 da Lei 11.445/2007",
  texto=[("Acrescentem-se os §§ 6º e 7º ao art. 9º do " + P + ", com a seguinte redação:", [
    "“Art. 9º ...........................................................",
    "§ 6º Os planos regionais de saneamento básico de que trata o inciso I do § 1º deste artigo serão aprovados no prazo de até 24 (vinte e quatro) meses, contado da instalação da respectiva unidade de gestão regional, e conterão, no mínimo:",
    "I – metas anuais, quantitativas e mensuráveis, de cobertura, qualidade e eficiência dos serviços, por Município, compatíveis com o art. 11-B da Lei federal nº 11.445, de 2007;",
    "II – as prioridades de investimento;",
    "III – as fontes de financiamento;",
    "IV – os responsáveis pela execução das ações; e",
    "V – os mecanismos e a periodicidade de acompanhamento e avaliação.",
    "§ 7º A MIRAE-SC publicará, anualmente, em sítio eletrônico de acesso público, relatório de resultados da prestação dos serviços, discriminado por serviço, por unidade de gestão e por Município, com a comparação entre as metas previstas e as alcançadas.” (NR)"])],
  just=["O projeto atribui às unidades regionais a elaboração dos planos de saneamento (art. 9º, § 1º, I), mas não fixa prazo nem conteúdo mínimo, e não prevê metas por Município. A universalização exigida pela Lei federal nº 11.445/2007 (art. 11-B: 99% de água e 90% de esgoto até 2033) depende de metas verificáveis em cada território.",
   "A Federação das Associações Empresariais de Santa Catarina (FACISC) propôs que o projeto fixe prazo para os planos regionais e determine que eles identifiquem prioridades, fontes, responsáveis e formas de acompanhamento, com metas mensuráveis e divulgação periódica por serviço e território. A emenda acolhe essa proposta e dá à sociedade e aos Municípios instrumento objetivo para cobrar resultados. A emenda não cria despesa."]),
 dict(n=9, tema="Articulação com o CONESAN", tipo="Aditiva", disp="art. 12-A",
  tit="Articulação com o Conselho Estadual de Saneamento",
  res="A MIRAE-SC passa a submeter ao CONESAN, para manifestação em 30 dias, as normas gerais e os planos regionais antes da homologação, e a compartilhar todo ano os resultados da prestação, para compatibilizar com o Plano Estadual de Saneamento.",
  base="FACISC (Ofício 418/2026); Lei estadual 13.517/2005, arts. 15 e 16",
  texto=[("Acrescente-se o art. 12-A ao " + P + ", com a seguinte redação:", [
    "“Art. 12-A. A MIRAE-SC articular-se-á com o Conselho Estadual de Saneamento (CONESAN), de que trata a Lei nº 13.517, de 4 de outubro de 2005, com vistas à compatibilização do planejamento microrregional com a Política e o Plano Estadual de Saneamento, cabendo-lhe:",
    "I – submeter ao CONESAN, para manifestação no prazo de 30 (trinta) dias, as normas gerais de que trata o inciso I do caput do art. 7º desta Lei Complementar e os planos regionais, previamente à sua homologação pelo Colegiado Microrregional; e",
    "II – encaminhar ao CONESAN, anualmente, o relatório de resultados da prestação dos serviços.",
    "Parágrafo único. Decorrido o prazo de que trata o inciso I do caput deste artigo sem manifestação, a MIRAE-SC poderá prosseguir com a deliberação.” (NR)"])],
  just=["O Conselho Estadual de Saneamento (CONESAN) é órgão permanente do Sistema Estadual de Saneamento e, nos termos dos arts. 15 e 16 da Lei nº 13.517/2005, compete-lhe aprovar a proposta do Plano Estadual de Saneamento e exercer funções normativas e deliberativas sobre a política estadual. O projeto institui nova estrutura de governança sem prever a participação do Conselho.",
   "A FACISC propôs que o projeto estabeleça mecanismos de articulação entre a MIRAE-SC e o Conselho, a fim de assegurar a compatibilização do planejamento e o compartilhamento dos resultados da prestação dos serviços. A emenda acolhe a proposta com prazo curto e presunção de concordância, para não travar as decisões. A emenda não cria despesa."]),
 # ---------- DRENAGEM ----------
 dict(n=10, tema="Drenagem urbana", tipo="Modificativa e aditiva", disp="art. 3º (§ 2º) e parágrafo único do art. 23",
  tit="Delimita a drenagem de interesse regional e disciplina a transição",
  res="Só a gestão de bacias compartilhadas e a macrodrenagem com impacto em mais de um município passam a ser de interesse comum; redes e estruturas locais, inclusive a manutenção, continuam com o município. As atribuições de drenagem já exercidas pelas regiões metropolitanas seguem até o plano regional disciplinar a transição.",
  base="FACISC (revisão dos arts. 3º e 23); o estudo técnico não modela a drenagem",
  texto=[("Renumere-se o parágrafo único do art. 3º do " + P + " para § 1º e acrescente-se o § 2º, com a seguinte redação:", [
    "“Art. 3º ...........................................................",
    "§ 1º ...........................................................",
    "§ 2º O manejo de águas pluviais urbanas integra as funções públicas de interesse comum da MIRAE-SC apenas quanto à gestão de bacias hidrográficas compartilhadas e às estruturas de macrodrenagem com impacto em mais de um Município, permanecendo com cada Município a responsabilidade pelo planejamento, pela execução e pela manutenção das redes e estruturas de alcance estritamente local.” (NR)"]),
   ("Acrescente-se parágrafo único ao art. 23 do " + P + ", com a seguinte redação:", [
    "“Art. 23. ...........................................................",
    "Parágrafo único. As atribuições relativas ao manejo de águas pluviais urbanas exercidas pelas regiões metropolitanas, aglomerações urbanas e microrregiões de que trata o caput deste artigo na data de publicação desta Lei Complementar continuarão a ser exercidas até a homologação do plano regional que discipline a sua transição.” (NR)"])],
  just=["O projeto inclui o manejo de águas pluviais urbanas entre as funções públicas de interesse comum (art. 3º) e retira esses serviços das regiões metropolitanas e microrregiões existentes (art. 23), sem delimitar o que tem efetivo interesse intermunicipal e sem regra de transição. O estudo técnico que acompanha o projeto trata apenas de água e esgoto.",
   "A FACISC observou que a gestão de bacias compartilhadas e de estruturas de macrodrenagem com impacto em mais de um Município pode justificar a atuação regional, mas que a responsabilidade pela manutenção de redes e estruturas de alcance estritamente local deve ser expressamente preservada, e propôs a revisão dos arts. 3º e 23. A emenda acolhe esses critérios e evita lacuna na prestação durante a transição. A emenda não cria despesa."]),
 # ---------- SUSTENTABILIDADE ----------
 dict(n=11, tema="Sustentabilidade e subsídio", tipo="Aditiva", disp="inciso X do art. 7º",
  tit="Mecanismo de subsídio cruzado e financiamento das áreas deficitárias",
  res="O Colegiado fica obrigado a aprovar, em até 12 meses, as regras do subsídio cruzado: de onde vem o dinheiro, para onde vai, quem pode receber e como se presta contas, valendo para todas as formas de prestação preservadas pelo projeto.",
  base="FACISC; estudo técnico (a microrregião única depende do subsídio cruzado)",
  texto=[("Acrescente-se o inciso X ao caput do art. 7º do " + P + ", com a seguinte redação:", [
    "“Art. 7º ...........................................................",
    "X – aprovar, no prazo de até 12 (doze) meses, contado de sua instalação, o mecanismo de subsídios cruzados e de financiamento das áreas e dos Municípios deficitários, com as regras de origem e de destinação dos recursos, os critérios de elegibilidade e a forma de prestação de contas pública, aplicável às diferentes formas de prestação dos serviços.” (NR)"])],
  just=["O estudo técnico que fundamenta o projeto indica que a microrregião única só é o arranjo de melhor desempenho por causa dos subsídios cruzados. O projeto, porém, preserva diferentes arranjos de prestação, organiza as câmaras por operador e não diz como as áreas deficitárias serão financiadas nem como os recursos serão distribuídos.",
   "A FACISC apontou ser fundamental demonstrar como serão financiadas as áreas deficitárias e quais serão os efeitos sobre tarifas e investimentos, sobretudo para os Municípios de menor porte e as comunidades rurais. A emenda obriga a MIRAE-SC a definir esse mecanismo com prazo e transparência, sem criar fundo, órgão ou despesa."]),
 # ---------- CONCORRÊNCIA ----------
 dict(n=12, tema="Concorrência e investimento (ideias do PL 231/2025)", tipo="Modificativa", disp="art. 7º, § 2º",
  tit="Licitação obrigatória na delegação e apoio do Estado à modelagem",
  res="A delegação da prestação passa a ser feita por licitação (hoje o texto diz que “poderá”), e o Estado pode apoiar os estudos de modelagem das concessões regionalizadas, com ressarcimento pelo vencedor. É o núcleo do PL 231/2025, sem a rescisão compulsória de contratos.",
  base="PL 231/2025 (arts. 5º a 8º); art. 175 da CF; art. 10 da Lei 11.445/2007",
  texto=[("O § 2º do art. 7º do " + P + " passa a vigorar com a seguinte redação:", [
    "“Art. 7º ...........................................................",
    "§ 2º A delegação de que trata o inciso IV do § 1º do art. 10 desta Lei Complementar será realizada mediante procedimento licitatório promovido pela estrutura administrativa definida na resolução de que trata o inciso II do caput deste artigo, podendo o Estado apoiar a elaboração dos estudos de modelagem técnica, econômico-financeira e jurídica, com ressarcimento dos custos pelo vencedor da licitação, na forma do edital.” (NR)"])],
  just=["O art. 7º, § 2º, do projeto diz que a delegação da prestação “poderá” ser realizada mediante licitação. A Lei federal nº 11.445/2007 (art. 10), com a redação do Marco Legal, exige contrato de concessão precedido de licitação para a prestação por entidade que não integre a administração do titular, e a competição é o principal instrumento do Marco para atrair investimento e reduzir tarifas.",
   "O PL 231/2025 propôs que o Estado apoiasse a modelagem e a licitação de concessões regionalizadas, com ressarcimento dos estudos pelo vencedor. A emenda leva essa ideia ao PLC 30/2026 de forma facultativa para o Estado, dentro do modelo validado pelo STF, e sem a rescisão compulsória de contratos que motivou críticas ao PL 231. A emenda não cria despesa obrigatória."]),
 # ---------- INDENIZAÇÕES ----------
 dict(n=13, tema="Indenizações e bens reversíveis", tipo="Aditiva", disp="§ 5º do art. 10",
  tit="Indenização só depois de apuração pelo regulador, contrato a contrato",
  res="Intervenção ou extinção antecipada de contrato passa a depender de apuração prévia, pela agência reguladora, dos investimentos ainda não amortizados, contrato a contrato, conforme a lei federal e a norma da ANA. Evita indenizar de novo o que o usuário já pagou na tarifa.",
  base="Art. 42, § 5º, da Lei 11.445/2007; NR 3/2023 da ANA; Rcl 97.757/SC (STF); PLC 40/2023",
  texto=[("Acrescente-se o § 5º ao art. 10 do " + P + ", com a seguinte redação:", [
    "“Art. 10. ...........................................................",
    "§ 5º A autorização de que trata o inciso V do § 1º deste artigo e a extinção de contratos de prestação dos serviços serão precedidas de apuração, pela entidade reguladora competente, do valor dos investimentos vinculados a bens reversíveis ainda não amortizados ou depreciados, realizada contrato a contrato, nos termos do § 5º do art. 42 da Lei federal nº 11.445, de 2007, e das Normas de Referência da ANA.” (NR)"])],
  just=["O estudo técnico estima os bens a reverter em R$ 6.822 milhões, lançados como saída de caixa no primeiro ano do fluxo projetado, a partir de dados agregados. A Lei federal nº 11.445/2007 (art. 42, § 5º) e a Norma de Referência nº 3/2023 da ANA exigem apuração dos investimentos não amortizados pela entidade reguladora, e o STF, na Reclamação nº 97.757/SC (09/11/2026), restabeleceu decisão sobre a apuração prévia dessa indenização.",
   "A emenda garante que nenhuma intervenção ou extinção de contrato ocorra sem essa apuração individualizada, protegendo os Municípios e os usuários contra o pagamento de investimentos já remunerados pela tarifa, como previa o PLC 40/2023. A emenda não cria despesa."]),
]

for i, e in enumerate(E): e["n"] = i + 1

REQ = dict(tit="Requerimento de diligência ao PLC 30/2026",
  pedidos=["encaminhamento do Projeto de Lei Complementar e do respectivo estudo técnico ao Conselho Estadual de Saneamento (CONESAN), para manifestação formal sobre a sua compatibilidade com a Política e o Plano Estadual de Saneamento, nos termos dos arts. 15 e 16 da Lei nº 13.517, de 4 de outubro de 2005;",
   "solicitação ao Poder Executivo, por intermédio da Secretaria de Estado da Casa Civil, da apresentação dos mecanismos de subsídios cruzados e de financiamento das áreas deficitárias, considerando as diferentes formas de prestação preservadas pelo projeto e seus impactos sobre os investimentos, as tarifas e a universalização dos serviços, inclusive por Município; e",
   "realização de audiência pública sobre a versão protocolada do projeto, com divulgação prévia do estudo técnico e oportunidade de manifestação aos 295 Municípios catarinenses, aos prestadores de serviços, às entidades reguladoras e aos representantes dos usuários."],
  just=["O Projeto de Lei Complementar nº 0030/2026 institui a Microrregião de Águas e Esgoto de Santa Catarina (MIRAE-SC), integrada compulsoriamente pelo Estado e pelos 295 Municípios, e redesenha a governança do saneamento básico catarinense. Não houve audiência pública sobre a versão protocolada: as audiências de 2023 e 2024 trataram do PLC 40/2023, arquivado, e a própria Consultoria Jurídica da Casa Civil (Parecer nº 192/2026) recomendou a oitiva dos Municípios antes da aprovação.",
   "O projeto também não contempla a participação do Conselho Estadual de Saneamento (CONESAN), órgão permanente do Sistema Estadual de Saneamento, a quem compete aprovar a proposta do Plano Estadual de Saneamento e exercer funções normativas e deliberativas sobre a política estadual (Lei nº 13.517/2005, arts. 15 e 16). A Federação das Associações Empresariais de Santa Catarina (FACISC), no Ofício nº 418/2026, requereu que a versão protocolada do PLC e o respectivo estudo técnico sejam submetidos ao CONESAN para manifestação formal antes da deliberação legislativa.",
   "Quanto às justificativas relacionadas ao acesso a recursos federais, a mesma manifestação registra que o Decreto Federal nº 12.805/2025 afastou a aplicação das condicionantes dos incisos VII, VIII e IX do art. 50 da Lei nº 11.445/2007 às alocações e aos financiamentos realizados até 31 de dezembro de 2027. Essa regra permite instruir e debater a proposta sem partir da premissa de perda imediata de recursos em razão da ausência de regionalização, observadas as demais condições federais aplicáveis.",
   "Por fim, o estudo técnico indica que a microrregião única depende de subsídios cruzados, mas o projeto não define como serão financiadas as áreas deficitárias. Esses elementos são indispensáveis para que esta Comissão e o Plenário avaliem se o modelo atende às diferentes realidades dos Municípios catarinenses e se os resultados esperados justificam a estrutura instituída. A diligência não impede a tramitação responsável da matéria dentro do prazo federal."])

CSS = "body{font-family:'Times New Roman';font-size:12pt;line-height:1.5} h1{font-size:13pt;text-align:center;font-weight:bold;margin:0 0 4pt} .sub{text-align:center;font-size:11pt;margin:0 0 18pt} p{text-align:justify;margin:0 0 8pt} .lei{margin-left:36pt} .ass{text-align:center;margin-top:30pt} h2{font-size:12pt;text-align:center;font-weight:bold;margin:22pt 0 8pt}"
def docx(nome, corpo):
    h = os.path.join(OUT, nome + ".html")
    open(h, "w").write(f"<html><head><meta charset='utf-8'><style>{CSS}</style></head><body>{corpo}</body></html>")
    subprocess.run(["textutil", "-convert", "docx", "-output", os.path.join(OUT, nome + ".docx"), h], check=True); os.remove(h)
esc = html.escape
ASS = "<p class='ass'>Sala das Sessões,<br><br><br>Deputado NAPOLEÃO BERNARDES</p>"
for e in E:
    corpo = f"<h1>EMENDA {e['tipo'].upper().replace(' (ALTERNATIVA À EMENDA 1)','')} AO PROJETO DE LEI COMPLEMENTAR Nº 0030/2026</h1><p class='sub'>{esc(e['tit'])}</p>"
    for k, (cab, linhas) in enumerate(e["texto"]):
        pre = f"{k+1}. " if len(e["texto"]) > 1 else ""
        corpo += f"<p>{pre}{esc(cab)}</p>" + "".join(f"<p class='lei'>{esc(l)}</p>" for l in linhas)
    corpo += ASS + "<h2>JUSTIFICATIVA</h2>" + "".join(f"<p>{esc(j)}</p>" for j in e["just"]) + ASS
    w=[];
    for x in e['tit'].split():
        if len(' '.join(w+[x]))>48: break
        w.append(x)
    while w and w[-1] in ('do','dos','da','das','de','e','em','por','nas','no','na','ao','com','só'): w.pop()
    docx(f"Emenda {e['n']:02d} - {e['tema'].split(' (')[0]} - {' '.join(w).rstrip(',')}", corpo)
corpo = f"<h1>REQUERIMENTO DE DILIGÊNCIA</h1><p class='sub'>Projeto de Lei Complementar nº 0030/2026 — Institui a Microrregião de Águas e Esgoto de Santa Catarina (MIRAE-SC)</p><p>Senhor Presidente da Comissão de Constituição e Justiça,</p><p>O Deputado que este subscreve, com fundamento no Regimento Interno da Assembleia Legislativa do Estado de Santa Catarina, requer a conversão da análise do Projeto de Lei Complementar nº 0030/2026 em diligência, para que, antes da deliberação da matéria, sejam adotadas as seguintes providências:</p>"
corpo += "".join(f"<p class='lei'>{i+1}. {esc(p)}</p>" for i, p in enumerate(REQ["pedidos"])) + ASS + "<h2>JUSTIFICATIVA</h2>" + "".join(f"<p>{esc(j)}</p>" for j in REQ["just"]) + ASS
docx("Requerimento de diligencia - CONESAN, subsidio e audiencia publica", corpo)
json.dump({"emendas": [{k: e[k] for k in ("n", "tema", "tipo", "disp", "tit", "res", "base")} for e in E], "req": REQ}, open(os.path.join(OUT, "_emendas.json"), "w"), ensure_ascii=False, indent=1)
print(len(E), "emendas +1 requerimento")
