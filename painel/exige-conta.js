// Exige conta para usar o sistema (05/11/2026, decisão do usuário: "nada fica aberto para quem não entrou").
// Carregado no <head> de todas as páginas do painel, antes de qualquer outro script: sem sessão salva neste
// navegador, guarda o endereço (sl_volta, a tela de entrar volta para ele depois do login) e manda para a tela de
// entrar ou se cadastrar. A sessão é a do supabase-js (chave sb-…-auth-token no localStorage); se ela estiver
// vencida, o próprio supabase-js renova com o refresh token ao abrir a página. Em localhost não trava (testes).
// Também marca a primeira página aberta nesta aba (window._primeiraEntrada): a página Parlamentares usa isso para
// levar quem tem gabinete liberado direto ao Gabinete quando ele abre o site por um favorito ou pelo endereço.
try { window._primeiraEntrada = !sessionStorage.getItem("sl_entrou"); sessionStorage.setItem("sl_entrou", "1"); } catch (e) { window._primeiraEntrada = false; }
(function () {
  try {
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
    // 11/11/2026 → 10/12/2026: Eleições 2026 (novos.html) deixou de ser aberta ao visitante (simulador inativo).
    var ok = false;
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^sb-.*-auth-token$/.test(k)) { var s = JSON.parse(localStorage.getItem(k) || "null"); if (s && (s.refresh_token || (s.currentSession && s.currentSession.refresh_token))) { ok = true; var tok = s.access_token || (s.currentSession && s.currentSession.access_token); break; } } }
    if (ok) { travaEquipe(tok); return; }
    try { localStorage.setItem("sl_volta", location.href); sessionStorage.removeItem("sl_entrou"); } catch (e) {}   // a volta do login ainda conta como 1ª entrada
    document.documentElement.style.visibility = "hidden";
    location.replace(location.pathname.replace(/\/painel\/.*$/, "/") + "?entrar=1");
  } catch (e) { /* sem localStorage: a página segue e cada tela faz a própria checagem */ }
})();

// Só a equipe (10/12/2026, simulador inativo): Eleições 2026, Ranking e Mesa exigem administrador ou membro ativo de
// equipe de gabinete — ter conta não basta. Confere com gab_inicio (migração 139, < 1 KB por abertura; guardado na
// aba depois da 1ª resposta boa). Quem não é da equipe volta para o endereço do site, que mostra "Acesso restrito".
// Falha de rede ou token vencido não trava (a página segue e o supabase-js renova a sessão).
function travaEquipe(tok) {
  try {
    // 15/12/2026: conta das pautas (user_metadata.origem = "pautas", gravado no 1º login feito a partir das pautas) só usa
    // as pautas — no Gabinete também confere e, se não for da equipe, vai para o painel das pautas
    var pt = false; try { var pl = JSON.parse(decodeURIComponent(escape(atob(tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))))); pt = !!(pl.user_metadata && pl.user_metadata.origem === "pautas"); } catch (e) {}
    if (!tok || !(pt ? /\/painel\/(novos|index|mesa|gabinete)\.html$|\/painel\/$/ : /\/painel\/(novos|index|mesa)\.html$|\/painel\/$/).test(location.pathname)) return;
    if (sessionStorage.getItem("sl_eq") === "1") return;
    var h = document.documentElement; h.style.visibility = "hidden";
    var mostra = function () { h.style.visibility = ""; }, t = setTimeout(mostra, 5000);
    fetch("https://uxqxhvzeptuedyggwguh.supabase.co/rest/v1/rpc/gab_inicio", { method: "POST", body: "{}",
      headers: { apikey: "sb_publishable_51xruPXb33u2lkXFuw1jjQ_fK4N-wph", Authorization: "Bearer " + tok, "Content-Type": "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (i) {
        clearTimeout(t);
        if (i && (i.adm || i.ativo)) { try { sessionStorage.setItem("sl_eq", "1"); } catch (e) {} mostra(); }
        else if (i) location.replace(pt ? location.pathname.replace(/\/painel\/.*$/, "/painel/pautas-semana.html") : location.pathname.replace(/\/painel\/.*$/, "/"));
        else mostra();
      }, function () { clearTimeout(t); mostra(); });
  } catch (e) {}
}
