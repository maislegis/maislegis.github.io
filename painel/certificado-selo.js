/* Selo de cera do certificado de emenda (padrão em DESIGN-CERTIFICADO.md, 01/12/2026). */
/* SELO DE CERA: "Napo" + arco do logo em relevo, borda irregular, texto circular */
function seloCera(tam, opts) {
  opts = opts || {};
  const id = 'w' + Math.random().toString(36).slice(2, 7);
  const cor = Object.assign({ claro: '#D3343A', base: '#A51C23', escuro: '#6E0D12', relevo: '#8E151B', mono: [.50, .06, .09], luz: '#ffd2c8', sombra: '#2b0205', reflexo: '#f2a29b' }, opts.cor || {});
  const m = cor.mono;
  const logo = opts.logo || 'certificado/logo.svg';
  const txt = 'DEPUTADO ESTADUAL \u2022 NAPOLE\u00C3O BERNARDES \u2022 ';
  return '<svg viewBox="0 0 300 300" width="' + tam + '" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" style="display:block;overflow:visible">' +
  '<defs>' +
    '<radialGradient id="cg' + id + '" cx=".38" cy=".34" r=".78"><stop offset="0" stop-color="' + cor.claro + '"/><stop offset=".55" stop-color="' + cor.base + '"/><stop offset="1" stop-color="' + cor.escuro + '"/></radialGradient>' +
    /* borda irregular de cera derramada */
    '<filter id="bo' + id + '" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="7" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter>' +
    /* volume e brilho da cera */
    '<filter id="vo' + id + '" x="-20%" y="-20%" width="140%" height="140%">' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b"/>' +
      '<feSpecularLighting in="b" surfaceScale="9" specularConstant=".75" specularExponent="24" lighting-color="' + cor.luz + '" result="s"><feDistantLight azimuth="235" elevation="48"/></feSpecularLighting>' +
      '<feComposite in="s" in2="SourceAlpha" operator="in" result="si"/>' +
      '<feOffset in="SourceAlpha" dx="3" dy="5" result="o"/><feGaussianBlur in="o" stdDeviation="5" result="ob"/>' +
      '<feFlood flood-color="' + cor.sombra + '" flood-opacity=".45"/><feComposite in2="ob" operator="in" result="sh"/>' +
      '<feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="si"/></feMerge></filter>' +
    /* relevo das gravações (texto, aros, monograma) */
    '<filter id="re' + id + '" x="-10%" y="-10%" width="120%" height="120%">' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="1.1" result="b"/>' +
      '<feSpecularLighting in="b" surfaceScale="2.6" specularConstant=".6" specularExponent="26" lighting-color="' + cor.luz + '" result="s"><feDistantLight azimuth="235" elevation="42"/></feSpecularLighting>' +
      '<feComposite in="s" in2="SourceAlpha" operator="in" result="si"/>' +
      '<feOffset in="SourceAlpha" dx="1.1" dy="1.5" result="o"/><feGaussianBlur in="o" stdDeviation=".9" result="ob"/>' +
      '<feFlood flood-color="' + cor.sombra + '" flood-opacity=".6"/><feComposite in2="ob" operator="in" result="sh"/>' +
      '<feMerge><feMergeNode in="sh"/><feMergeNode in="SourceGraphic"/><feMergeNode in="si"/></feMerge></filter>' +
    /* recolore o logo na cor da cera */
    '<filter id="rc' + id + '" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">' +
      '<feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 ' + m[0] + '  0 0 0 0 ' + m[1] + '  0 0 0 0 ' + m[2] + '  0 0 0 1 0" result="cor"/>' +
      '<feOffset in="SourceAlpha" dx="-9" dy="-12" result="o1"/><feGaussianBlur in="o1" stdDeviation="5" result="b1"/>' +
      '<feComposite in="SourceAlpha" in2="b1" operator="out" result="borda"/>' +
      '<feFlood flood-color="' + cor.sombra + '" flood-opacity=".85"/><feComposite in2="borda" operator="in" result="somb"/>' +
      '<feOffset in="SourceAlpha" dx="10" dy="13" result="o2"/><feGaussianBlur in="o2" stdDeviation="5" result="b2"/>' +
      '<feComposite in="b2" in2="SourceAlpha" operator="out" result="fora"/>' +
      '<feFlood flood-color="' + cor.reflexo + '" flood-opacity=".55"/><feComposite in2="fora" operator="in" result="luz"/>' +
      '<feMerge><feMergeNode in="luz"/><feMergeNode in="cor"/><feMergeNode in="somb"/></feMerge></filter>' +
    /* recortes: "Napo" e o arco */
    '<clipPath id="cn' + id + '"><rect x="0" y="40" width="215" height="275"/><rect x="215" y="85" width="561" height="230"/></clipPath>' +
    '<clipPath id="ca' + id + '"><rect x="140" y="300" width="705" height="215"/></clipPath>' +
    '<path id="tp' + id + '" d="M150 150 m-89 0 a89 89 0 1 1 178 0 a89 89 0 1 1 -178 0"/>' +
  '</defs>' +
  /* corpo de cera */
  '<g filter="url(#vo' + id + ')"><circle cx="150" cy="150" r="128" fill="url(#cg' + id + ')" filter="url(#bo' + id + ')"/></g>' +
  /* disco prensado */
  '<circle cx="150" cy="150" r="108" fill="' + cor.base + '" opacity=".55"/>' +
  '<g filter="url(#re' + id + ')" fill="' + cor.relevo + '">' +
    '<circle cx="150" cy="150" r="108" fill="none" stroke="' + cor.relevo + '" stroke-width="2.4"/>' +
    '<circle cx="150" cy="150" r="80" fill="none" stroke="' + cor.relevo + '" stroke-width="2.2"/>' +
    '<circle cx="150" cy="150" r="76" fill="none" stroke="' + cor.relevo + '" stroke-width=".9"/>' +
    Array.from({length: 48}, (_, k) => { const a = k * Math.PI / 24; return '<circle cx="' + (150 + 113.5 * Math.cos(a)).toFixed(1) + '" cy="' + (150 + 113.5 * Math.sin(a)).toFixed(1) + '" r="1.9"/>'; }).join('') +
    '<text font-family="Cinzel, serif" font-size="14.5" font-weight="700"><textPath href="#tp' + id + '" textLength="556" lengthAdjust="spacing">' + txt + '</textPath></text>' +
    /* monograma: Napo + arco, recolorido e centralizado */
  '</g>' +
    '<g transform="translate(150 152) scale(.178) translate(-421 -277)" filter="url(#rc' + id + ')">' +
      '<image href="' + logo + '" xlink:href="' + logo + '" x="0" y="0" width="1381" height="518" clip-path="url(#cn' + id + ')"/>' +
      '<image href="' + logo + '" xlink:href="' + logo + '" x="0" y="0" width="1381" height="518" clip-path="url(#ca' + id + ')"/>' +
    '</g>' +
  '</svg>';
}

const CERA_AZUL = { claro: '#3A6DB4', base: '#15407E', escuro: '#081F46', relevo: '#0F336A', mono: [.05, .17, .36], luz: '#d6e4ff', sombra: '#020b1e', reflexo: '#9fbcf0' };
