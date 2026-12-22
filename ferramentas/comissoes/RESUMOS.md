# Resumos das proposições nas comissões (painel Processo Legislativo › Comissões)

Formato aprovado pelo usuário em 18/11/2026 (protótipo `prototipos/comissoes-tramitacao/detalhe-v3.html`).
Cada proposição tem um arquivo `ferramentas/comissoes/resumos/{id}.json`, escrito a partir do **texto do projeto**
(ementa + artigos + justificativa), que fica em `ferramentas/comissoes/_cache/textos/{id}.json` (campo `texto`, gerado por
`textos.mjs`). Os dados de tramitação (autor, comissão, relator, datas) vêm de `dados/painel/alesc-comissoes-tram.json`
e NÃO entram no resumo (o painel já os mostra). Depois de escrever, rodar `node ferramentas/comissoes/juntar-resumos.mjs`.

**Quem escreve (desde 19/11/2026):** `resumos-local.mjs`, com o Gemma 4 12B rodando no próprio Mac (Ollama), usando este
arquivo inteiro como instrução — mudar uma regra aqui muda os próximos resumos. Os 522 primeiros foram escritos pelo Claude;
os do Gemma levam `"ia": "gemma4:12b"`. Escolha feita pelo usuário depois da comparação de 10 proposições (Claude × ChatGPT ×
Gemma) em `prototipos/comissoes-tramitacao/comparacao-resumos.html`.

## Regras de escrita

- Português simples, para quem não é da área. Nada de "dispõe sobre", "no âmbito do Estado", "dá outras providências".
- Só o que está no texto. Não inventar números, valores, leis ou efeitos. Se o texto do PDF veio vazio ou ilegível
  (PDF de imagem), escrever a partir da ementa e marcar `"base": "ementa"`; omitir `muda`, `pq`, `fund`, `disp`, `fis`.
- Nunca opinar sobre mérito, constitucionalidade ou chance de aprovação.

## Campos

```json
{
  "m": "Manchete: o que a proposição faz, verbo no presente, até ~80 caracteres",
  "w": "Resumo da pauta (WhatsApp/pauta): 2 a 4 frases, de 250 a 600 caracteres, suficientes para entender a proposição (ver regras abaixo)",
  "f": "Uma ou duas frases com o efeito prático (até ~280 caracteres)",
  "t": [["Tema de 1º nível", "2º nível", "3º nível opcional"], ["outro tema, se houver"]],
  "muda": [["+", "o que muda (curto)", "detalhe opcional"]],
  "pq": "Por quê: a razão dada na justificativa, em 1 ou 2 frases",
  "fund": ["normas ou precedentes citados na justificativa, curtos: CF art. 225", "SP · Lei 18.184/2025"],
  "disp": { "art": 3, "txt": "3 artigos · cria o art. 2º-A, com 2 parágrafos", "b": ["Art. 1º", ["→"], ["2º-A", "nv"], ["§1", "pa"], "Art. 2º", "Art. 3º"] },
  "fis": ["Nenhum", "não cria despesa"],
  "lei": ["Lei 12.854/2003", "Código Estadual de Proteção aos Animais", "Lei alterada"],
  "alerta": "só se houver algo fora do normal no texto: pedido de urgência, tramitação conjunta citada…",
  "rel": [["PL 422/2024", "tramita junto"], ["Precedente", "São Paulo · Lei 18.184/2025"]]
}
```

- `t`: 1 ou 2 temas. O **1º nível é obrigatoriamente um destes** (é o filtro do painel):
  Tributação e finanças · Saúde · Educação · Segurança pública · Servidores públicos · Meio ambiente ·
  Direitos e cidadania · Economia e desenvolvimento · Infraestrutura e transporte · Agricultura e pesca ·
  Cultura, esporte e turismo · Administração pública · Homenagens e datas · Utilidade pública · Assistência social e família.
  Exemplos de 2º/3º nível: "ICMS › Isenção", "Bem-estar animal › Cães e gatos", "Polícia Penal", "Doenças raras".
  Animais entram em Meio ambiente › Bem-estar animal. Declaração de utilidade pública: Utilidade pública › (área da entidade).
  Denominação de prédio/rodovia e datas comemorativas: Homenagens e datas. Vetos: o tema do projeto vetado.
- `muda`: 1 a 5 itens; o 1º caractere diz o ícone: `+` cria/inclui · `-` revoga/retira · `x` proíbe · `ok` permite ·
  `~` altera/regra de vigência · `$` dinheiro, tributo, despesa · `t` prazo/duração · `p` pena/sanção.
- `disp`: conte os artigos do projeto (não os da lei alterada). `b` é o desenho em blocos: strings simples para artigos;
  `["→"]` e `["2º-A","nv"]` para dispositivo novo criado numa lei; `["§1","pa"]` para parágrafos. Em projetos longos
  (mais de 8 artigos), `b` mostra só os grupos: `["Arts. 1º a 5º", "Arts. 6º a 12"]`.
- `fis`: o que o texto diz sobre custo. "Nenhum" (não cria despesa), "R$ 0 estimado", "Cria despesa" (com o valor se houver),
  "Renúncia de receita", "Não informado". Segundo item: de onde veio (ex.: "exposição de motivos da Fazenda").
- `lei`: a norma principal alterada ou usada como base, com o nome popular e o rótulo ("Lei alterada", "Base", "Constituição").
  Omitir se não houver.
- Vetos (MSV): `m` = "Veto total/parcial a …(o que o projeto fazia)", `pq` = razões do veto.
- Omitir campos vazios.

## Resumo da pauta `w` (desde 07/12/2026; ampliado em 21/12/2026)

**21/12/2026 (pedido do usuário):** "o resumo não pode mais ser de uma linha, ele precisa ser suficiente para o usuário
entender a informação". O `w` deixa de ser uma frase só: são **2 a 4 frases curtas, de 250 a 600 caracteres**, nesta ordem,
cada uma só se o texto trouxer a informação:
1. **Para que serve**: o objetivo ou o problema que resolve (a intenção, nunca o dispositivo).
2. **Como é hoje e o que muda**: a regra atual e a nova, ou o que passa a existir.
3. **Quem é atingido e quanto**: pessoas, municípios, entidades, valores, prazos, área, custo (ou "o texto não informa o valor").
4. **Detalhe que o leitor vai perguntar**: condição, exceção, vigência, vantagem concreta (convênio, consórcio, doação).
Quem lê deve conseguir explicar a proposição a outra pessoa sem abrir o projeto. Frases curtas, sem repetir a manchete.
As regras abaixo continuam valendo.

### Resumo por natureza da proposição (21/12/2026, pedido do usuário)

"Os resultados devem ser relacionados com a natureza da proposta, origem e outros. Ex.: doação de imóvel padrão, não é
necessário um resumo complexo, a ideia é entender qual o imóvel, o valor da avaliação e a finalidade." Antes dos 4 passos,
identifique a natureza e diga SÓ o que ela pede. Naturezas marcadas com *curto*: **1 ou 2 frases, no máximo 250
caracteres** (o mínimo de 250 não vale). As demais: **no máximo 600 caracteres** — se passar, corte a frase menos importante:

| Natureza | O resumo diz |
|---|---|
| Utilidade pública (*curto*) | entidade, cidade e área de atuação |
| Doação, cessão, permuta, concessão de uso de imóvel (*curto*) | qual imóvel (município, local, área), **valor da avaliação** (está no processo; se não estiver no texto, "o texto não informa a avaliação"), para quem, finalidade, prazo e cláusula de reversão |
| Denominação, data comemorativa, patrimônio cultural, título (*curto*) | o que recebe o nome/título/data e por quê, em uma ou duas frases |
| Tributo (ICMS, IPVA, taxa, isenção) | quem paga ou deixa de pagar, quanto, desde quando; renúncia de receita (ver regra fiscal) |
| Servidores e carreira | quais cargos, quantas pessoas, o que muda na remuneração ou na carreira (ver regra fiscal) |
| Consórcio, convênio, empréstimo, operação de crédito | com quem, valor, para quê, vantagem concreta |
| Orçamento, crédito adicional, LDO, LOA | valor, de onde sai o dinheiro, para onde vai |
| Veto | o que o projeto fazia, por que foi vetado, o que acontece se o veto for mantido ou derrubado |
| Política, programa, proibição, obrigação, alteração de lei | os 4 passos acima |

**Origem.** Proposição de deputado: a intenção e o problema que o projeto resolve. Do Governador, do TJ, do MP, do TCE ou
da Mesa: a finalidade declarada na mensagem ou na justificativa. (O valor só é obrigatório na doação de imóvel, que tem a
avaliação no processo.)

**Regra fiscal — LDO e Lei de Responsabilidade Fiscal (qualquer origem, qualquer natureza).** Toda proposição que cria ou
aumenta despesa (ou concede benefício tributário com renúncia de receita) tem uma frase sobre o enquadramento fiscal, só com
o que o texto e a justificativa trazem: se há estimativa do impacto orçamentário-financeiro no exercício e nos dois seguintes
(LRF arts. 16 e 17; renúncia, art. 14), declaração de adequação ao orçamento e compatibilidade com a LDO, fonte de custeio ou
compensação. Quando o texto não traz, dizer: "o texto não traz a estimativa de impacto exigida pela LRF". Nunca concluir que
o projeto é ilegal ou inconstitucional; só registrar o que está ou não está no texto. Proposição sem despesa não ganha essa
frase.

É o texto que vai no **Mini resumo (WhatsApp)** da pauta, depois de `• *PL 752/2026* (GOV)`. Quem lê é deputado ou
assessor no celular, sem tempo de abrir o projeto: precisa entender **para que serve** e o que muda. Críticas do usuário
que deram origem à regra (pauta de 08/12/2026): "nunca podemos entregar apenas resumo dispositivo, ele precisa revelar a
intenção"; "como é hoje?"; "qual o valor, impacto financeiro, quantos servidores?"; "qual a vantagem?"; "qual era a anterior?".

- **Intenção, não dispositivo.** Nunca "Altera o art. 3º da Lei X", "Altera a alínea c…", "Muda a regra de…". Diga o
  problema que resolve ou o objetivo, com o verbo do efeito: "Dá mais prazo a Xanxerê para…", "Permite que…".
- **Como é hoje → o que muda**, quando o texto disser: "Hoje só engenheiros e arquitetos efetivos recebem…; passa a valer
  para…". Em troca de finalidade de doação, diga a anterior e a nova; se a anterior não estiver no texto, diga só a nova.
- **Números do texto**: valor, quantas pessoas, área, prazo, quantos municípios. Se o leitor vai perguntar "quanto?" e o
  texto não diz, escreva "o texto não informa o valor" (ou o número). Nunca inventar.
- **Explique programas e siglas** em poucas palavras: "Sinal Bom (programa de antenas de celular em áreas sem sinal)".
- **Ratificação, consórcio, convênio**: diga a vantagem concreta (mais consultas, recursos federais, escala).
- **Doação, cessão, concessão de imóvel**: para quem, para quê (a finalidade), tamanho e prazo/reversão.
- **Mensagem/ofício que pede autorização**: diga exatamente o que é pedido e a quem cabe decidir.
- **PEC e lei geral**: o objetivo em linguagem comum e, se houver, o volume (percentual, quanto representa).
- Sem número do projeto, sem autor (a linha já mostra), sem aspas, sem "Projeto que…". Termina com ponto.
