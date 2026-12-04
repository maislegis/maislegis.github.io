# Certificado de Emenda — padrão visual e de comunicação

Base aprovada em 30/11/2026. O protótipo está em `prototipos/certificado/modelo.html`, fora do git. Ele gera
qualquer emenda pelo endereço, por exemplo `modelo.html#{"o":"h","cidade":"Timbó",...}`. O PDF sai pelo Chrome em
modo headless.

## 1. Como funciona

- **Fundo:** é uma arte estática gerada no ChatGPT, sem nenhum texto. Fica em `prototipos/certificado/fundos/`:
  `fundo-2-horizontal.png` e `fundo-2-vertical.png`, com os originais em `.webp`. A arte tem papel marfim, moldura
  dourada com cantos ornamentados e marca-d'água em gravura no lado direito.
- **Por cima do fundo:** o sistema escreve tudo o mais (logo, textos fixos, dados da emenda, assinatura). O ChatGPT
  nunca escreve texto na arte, porque erra acentos e o texto sairia pixelado na impressão.
- **Marca:** logo em `Logo/napoleao-logo.svg` (vetor) e assinatura em `Logo/napoleao-assinatura.png`.
- **Atenção:** a marca-d'água lembra o brasão de SC. Confirmar com o jurídico do gabinete antes de imprimir.

## 2. Composição

- **Alinhamento:** à esquerda, numa coluna de 150 mm no lado limpo do papel. O texto não invade a marca-d'água.
- **Horizontal (297 × 210 mm):** coluna a 27 mm da esquerda, de 20 mm a 19 mm das bordas de cima e de baixo.
- **Vertical (210 × 297 mm):** coluna a 24 mm da esquerda, de 24 mm a 24 mm das bordas de cima e de baixo.
- **Ordem, de cima para baixo:**
  1. logo;
  2. kicker;
  3. título;
  4. filete;
  5. bloco central (centralizado na altura que sobra);
  6. rodapé com assinatura e local/data.

## 3. Hierarquia (o que tem destaque proposital)

| Ordem | Elemento | Fonte | Cor |
|---|---|---|---|
| 1 | **Cidade** (ou entidade, quando não há município) | Cormorant Garamond 700, caixa alta, espaçada, 38–40 pt | azul-noite #0B2D5B |
| 2 | **Valor** | Montserrat 800, 32–36 pt; "R$" e centavos menores | azul #0065B2 |
| 3 | **Parlamentar** | Montserrat 700, caixa alta, 13,5–15 pt | azul #0065B2 |
| 4 | **Objeto** | Cormorant Garamond itálico 600, 14–16 pt | azul-noite |
| 5 | **Lei · Emenda · Área** | rótulo Montserrat 700, 6,3 pt, dourado; valor Montserrat 600, 8,6 pt | azul-noite |

**Demais textos:**
- **Título:** "CERTIFICADO" em Cormorant Garamond 700, caixa alta, espaçado, 25–30 pt, azul-noite. Abaixo,
  "de Destinação de Recursos" em itálico.
- **Kicker:** Montserrat 700, 7,2 pt, caixa alta, bem espaçado, dourado #A8832F.
- **Frases de ligação:** Cormorant Garamond 11,5–12,5 pt, cinza-tinta #3E4652.
- **Assinatura:** imagem sobre um traço de 62 mm, com o nome (Montserrat 700) e o cargo (dourado, caixa alta) abaixo.
- **Local e data:** itálico, à direita da assinatura.

## 4. Texto padrão (comunicação)

O texto segue sempre a mesma frase. Só a linha de destino muda conforme o tipo da emenda (`benef_tipo` em `gab_itens`).

| Tipo | Linha de destino | Linha abaixo da cidade |
|---|---|---|
| Município (`mun`) | "destinou ao município de **CIDADE**" | — |
| Entidade (`ent`) | "destinou ao município de **CIDADE**" | "em benefício de *Nome da entidade*" |
| Entidade sem município (ex.: CIMVI) | "destinou ao **ENTIDADE**" | — |
| Execução pelo Estado (`est`) | "destinou ao município de **CIDADE**" | "por meio da *Órgão*" (ex.: Polícia Militar de SC · 10º BPM) |

Frase completa: **Certificamos que o Deputado Estadual** NAPOLEÃO BERNARDES **[linha de destino]** CIDADE
**o valor de** R$ VALOR **para** *objeto*.

**Campos fixos:**
- **Kicker:** "EMENDA PARLAMENTAR IMPOSITIVA · LOA 2027".
- **Lei:** "LOA 2027 · PL nº 0633/2026". Trocar pelo número da lei depois da sanção.
- **Local e data:** "Florianópolis, dezembro de 2026".

**Campos por emenda:**
- cidade;
- entidade ou órgão;
- valor;
- objeto (o do SOE);
- nº da emenda na LOA (o do PDF enviado);
- área.

## 5. Regras de ajuste automático

- **Cidade ou entidade longa:** a fonte reduz até caber numa linha. Se mesmo assim não couber, quebra em duas.
- **Objeto e entidade:** as linhas são equilibradas, para nenhuma palavra ficar sozinha.
- **Nome do parlamentar:** nunca quebra.
- **Pior caso testado:** "AMPE Blumenau – Associação das Microempresas…" com objeto de duas linhas, no horizontal.
  Coube.

## 6. Arquivos gerados

- **Pasta no Drive:** certificados 2027 (`1_NcJ2MMhFlYGGfNLqC5-B274JIp7Odl3`).
- **Nome:** mesmo padrão dos PDFs da LOA, "Nº - Município - objeto curto - valor k".

## 7. Atualização 01/12/2026 (direção C, selo de cera)

A direção C, com o selo de cera, substitui as seções 2 a 4 acima. Modelo: `prototipos/certificado/direcao-c.html` + `comum.js`.

- **Cabeçalho:** "CERTIFICADO", um filete com losango e **NAPOLEÃO BERNARDES** (azul, Montserrat 800, espaçado), lidos juntos como "Certificado Napoleão Bernardes".
- **Miolo, só o essencial:** destino, valor entre filetes dourados, objeto resumido em itálico e uma linha com LOA · emenda · área. Não há frases de ligação nem data.
- **Destino:**
  - **Município:** o nome da cidade, grande.
  - **Entidade:** o nome curto da entidade, grande, e o município logo abaixo entre filetes. Se o nome curto já termina com a cidade, a cidade não se repete embaixo.
- **Nomes curtos aprovados:** AMA São Bento do Sul, APAE, AMPE e RFCC (sigla + cidade).
- **Ajuste do nome da entidade:** prefere 1 linha; se a letra ficar pequena demais, usa até 2 linhas (3 na vertical).
- **Assinatura:** 40,5 mm.
- **Selo de cera:** "Napo" e o arco do logo em relevo, com "DEPUTADO ESTADUAL • NAPOLEÃO BERNARDES" em volta. Fica no canto inferior direito, com cerca de 38 mm.

## 8. Atualização 03/12/2026 (padrão atual: Impressão e Digital)

Substitui o fundo de papel e o selo de cera. Modelo em uso: `painel/certificado.html` (protótipo e exemplos em
`prototipos/certificado/transparente/`).

- **Duas versões** do mesmo certificado, escolhidas na barra do topo (ou `?versao=impressao|digital`):
  - **Impressão:** fundo transparente (PNG), para imprimir em papel próprio ou aplicar sobre outra arte;
  - **Digital:** fundo champanhe bem claro (#F9F2E7, centro um pouco mais claro), sem textura, para envio digital (PDF).
- **Sem textura de papel e sem selo de cera** (o selo vermelho não fica bom na impressão — decisão do usuário).
- **Moldura dourada:** extraída do fundo antigo, sem o papel (`painel/certificado/moldura-horizontal.png` e `-vertical.png`).
- **Brasão de SC:** SVG oficial (`painel/certificado/brasao-sc.svg`) como marca d'água à direita, em tom sépia, opacidade 5,6%
  (20% maior e 20% mais claro que o primeiro teste).
- **Efeito de fundo:** feixe de linhas finas onduladas no terço de baixo (dourado e azul-noite, bem discretas), como em
  papel-moeda. Partículas, halo e guilhoché foram testados e recusados.
- **Geração em lote (LOA 2027):** PNG de impressão em A4 a 300 dpi e PDF digital, um par por emenda, no Drive.

## 9. Atualização 04/12/2026

- **Subtítulo do destino (campo opcional `sub`):** quando a entidade é conhecida por um nome e registrada com outro, o
  nome conhecido fica grande e o nome jurídico entre parênteses logo abaixo, menor (Montserrat 600, 17 pt; 13 pt na
  vertical), antes do município. Primeiro caso: emenda 2955, **HOSPITAL SANTO ANTÔNIO** com *(Fundação Hospitalar de
  Blumenau)*. Se o subtítulo já termina com a cidade, a cidade não se repete embaixo.
- **Arquivos no Drive:** a pasta central dos certificados LOA 2027 tem duas subpastas, **PDF (digital)** e
  **PNG (impressão)**, uma para cada formato.
