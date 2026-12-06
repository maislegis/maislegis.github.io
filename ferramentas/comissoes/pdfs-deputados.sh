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
n=0
for dir in d/*/; do s=$(basename "$dir")
  "$CH" --headless=new --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf="d/$s/relatorio-comissoes-$BI.pdf" "http://127.0.0.1:8766/painel/comissoes-relatorio.html?doc=$s" 2>/dev/null && n=$((n+1))
done
kill $SRV
echo "PDFs gerados: $n (biênio $BI)"
