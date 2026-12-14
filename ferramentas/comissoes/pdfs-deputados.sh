#!/bin/bash
# Gera o relatório completo de cada deputado nas comissões em PDF (06/12/2026):
# d/<nome>/relatorio-comissoes-<biênio>.pdf, a partir de painel/comissoes-relatorio.html?doc=<nome>.
# Rodar DEPOIS do consolidar.mjs, só quando for mandar uma rodada nova de convites
# (40 arquivos de ~0,6 MB = ~24 MB por rodada no site; cada rodada nova soma no histórico do git).
cd "$(dirname "$0")/../.." || exit 1
BI=$(node -e 'const D=require("./dados/painel/alesc-comissoes-anual.json");console.log(D.anos.slice(-2).join("-"))')
CH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
python3 -m http.server 8766 --bind 127.0.0.1 >/dev/null 2>&1 &
SRV=$!
sleep 1
# 14/12/2026: conferência lógica antes (painel/comissoes-relatorio.html?conferir=1); com ERRO, os PDFs não saem
CF=$("$CH" --headless=new --virtual-time-budget=40000 --dump-dom "http://127.0.0.1:8766/painel/comissoes-relatorio.html?conferir=1" 2>/dev/null | grep -o 'data-erros="[0-9]*"' | grep -o '[0-9]*')
if [ "$CF" != "0" ]; then kill $SRV; echo "Conferência lógica com erro (${CF:-sem resposta}): abra painel/comissoes-relatorio.html?conferir=1. Nenhum PDF gerado."; exit 1; fi
n=0
for dir in d/*/; do s=$(basename "$dir")
  "$CH" --headless=new --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf="d/$s/relatorio-comissoes-$BI.pdf" "http://127.0.0.1:8766/painel/comissoes-relatorio.html?doc=$s" 2>/dev/null && n=$((n+1))
done
kill $SRV
echo "PDFs gerados: $n (biênio $BI)"
