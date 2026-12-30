# Regras base do sistema de pautas

Combinadas com o usuário em 29/12/2026 ("termos sempre o sistema de pautas fixo, padrão e confiável"). Quem mexer em
`painel/pautas-semana.html`, `painel/pauta.html` ou `ferramentas/pautas/` lê isto antes e roda
`node testes/pautas.test.js` antes de publicar.

## O que não muda sem o usuário decidir

1. **Uma tela só.** Toda pauta abre em `pauta.html`, completa (resumos, blocos por relator, camadas, busca). O cartão da
   semana abre a pauta completa ou não abre nada. A tabela simples da Pauta da semana é só o documento de várias reuniões
   ("Gerar a pauta"), nunca a pauta de uma reunião.
2. **Sem login funciona tudo, menos uma coisa.** Abrir, buscar, organizar, mover, favoritar, anotar, editar no aparelho,
   imprimir, modo votação, borracha, reset e voltar não pedem login. Só **marcar o resultado** de um item pede perfil. A
   trava fica em um lugar: `rpc()` em `pauta.html` (`SO_RESULTADO`).
3. **Resultado do e-Legis aparece para todos**, por cima de cópias guardadas no aparelho. Marcação da equipe só a equipe vê
   (no Plenário, todos). Marcação automática nunca apaga a da equipe.
4. **Todo link passa por `buscaLinks`.** Qualquer reunião nova na tela (janela, histórico, leitura ao vivo).
5. **A leitura não depende do banco.** Ordem: banco → cópia do site (`dados/painel/pautas-copia/`). Pauta nova entra na cópia
   na mesma noite.
6. **O histórico nunca apaga** (`pautas-historico-<ano>.json`), e toda reunião com pauta lida tem pauta montada.
7. **Pausar rotina exige olhar o que ela sustenta.** Em 21/12/2026 a pausa do recesso ajudou a deixar o banco sem uso, e ele
   foi desligado. O vigia e a cópia não são pausados em recesso.

## O que mantém isso de pé

| Peça | Onde | Quando |
|---|---|---|
| Vigia: consulta o banco e confere as telas; avisa por e-mail | `.github/workflows/vigia-pautas.yml` | 07h17, 13h17, 20h17 |
| Cópia das pautas no site | `ferramentas/pautas/copia.mjs` | rotina das 22h30 e rotina das pautas |
| Teste das regras | `testes/pautas.test.js` | antes de publicar |

## Antes de dizer que está pronto

Abrir **sem login**, no site publicado: uma pauta da semana, uma de meses atrás e uma do Plenário, clicando no cartão.
Conferir resumo, blocos por relator, favoritar, mover, imprimir, voltar, e o aviso ao tentar marcar um resultado.

## Riscos conhecidos (levantados em 29/12/2026)

| Risco | Situação |
|---|---|
| Banco pausado por falta de uso | Resolvido: vigia + cópia no site. Só o plano pago garante que nunca pausa |
| Banco sem cópia de segurança recente | Gabinete e pautas copiados em 29/12/2026 (`nuvem/backup/gabinete-20261229/`, só no Mac). **Aberto**: não é automática; o restante do banco só tem a cópia de 18/10/2026 |
| Rotinas dependem do Mac ligado e do aplicativo aberto | **Aberto**: sem ele, as pautas já montadas abrem, mas as novas não são montadas |
| Volta das rotinas em 25/01/2027, 7h | Agendada; pode pedir confirmação do usuário na hora |
| ALESC publica pauta em Word, não em PDF | Resolvido nas rotinas (`pdftexto.swift` lê os dois). O botão "Atualizar" da tela ainda só lê PDF: a pauta em Word aparece na rotina seguinte |
| ALESC publica pauta escaneada (imagem) | **Aberto**: CCJ de 15/04/2026 sem leitura; usar o PDF original no e-Legis |
| e-Legis muda o formato das páginas | A rotina mantém o arquivo anterior se a agenda vier vazia |
| Biblioteca de planilhas antiga (xlsx 0.18.5) | Resolvido em 29/12/2026: versão 0.20.3 oficial, guardada no próprio site (`painel/lib/`) |
| Chave de carga dos servidores | Vence em 04/11/2027 |
