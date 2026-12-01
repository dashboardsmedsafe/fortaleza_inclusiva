/**
 * Tema claro "Piauí Primeira Infância" (variante `pi`) dos relatórios em PDF.
 *
 * Reskin de capa/topbar/seção/rodapé sobre o mesmo HTML da variante Pactos:
 * as regras abaixo só valem quando o <body> tem a classe `theme-pi`, então a
 * variante Pactos segue intacta. Espelha docs/modelos/capa-clara-ppi-preview.html
 * (capa v2 — marca d'água do mapa em grafo).
 *
 * Fica centralizado aqui porque mais de um gerador usa (reportTemplate.ts e
 * reportEducacaoTemplate.ts): duplicar o CSS faria os relatórios divergirem
 * com o tempo. Ao mexer, rode a verificação de geometria em media print — o
 * PDF é gerado com `page.pdf()`, que aplica `@media print`, e não a mídia de
 * tela.
 */
export const THEME_PI_CSS = `
  /* Tokens do próprio tema: não dependem do :root de cada template. Sem isso,
     um template que não declare a variável invalida a declaração inteira que a
     usa (ex.: o gradiente do chip da capa vira \`none\` — texto branco no branco). */
  body.theme-pi { --purple2:#7c3a8f; }
  .isection-num, .isection-pill, .isection-star { display:none; }

  /* ─── capa: linha (texto | ícone-herói), usada pela variante PPI ─── */
  .capa-mid-row { display:flex; align-items:center; gap:60px; }
  .capa-mid-text { flex:1; min-width:0; }
  .capa-icon-hero { flex-shrink:0; width:170px; display:flex; align-items:center; justify-content:center; }
  .capa-icon-hero img { width:100%; height:auto; display:block; }
  .capa-watermark-map { position:absolute; z-index:0; top:50%; left:55%; transform:translate(-50%,-50%); width:1080px; height:auto; pointer-events:none; }
  .capa-stamp { position:absolute; z-index:1; bottom:90px; left:30px; width:130px; height:130px; border-radius:50%;
    border:5px dashed var(--green); display:flex; align-items:center; justify-content:center; text-align:center;
    transform:rotate(-13deg); opacity:.75; pointer-events:none; }
  .capa-stamp span { font-family:'Bricolage Grotesque',sans-serif; font-size:8.5px; font-weight:800; letter-spacing:.6px;
    color:var(--green); line-height:1.5; text-transform:uppercase; padding:0 14px; }

  /* ─── TEMA CLARO (variante PPI) — reskin de capa/topbar/seção/rodapé sobre docs/modelos/capa-clara-ppi-preview.html, v2 ─── */
  body.theme-pi .capa {
    color:var(--ink);
    padding:56px 60px 0; justify-content:flex-start;
    background:
      radial-gradient(560px 560px at 96% -8%, rgba(240,169,46,.10), transparent 60%),
      radial-gradient(420px 420px at 104% 112%, rgba(237,77,163,.08), transparent 60%),
      radial-gradient(380px 380px at -10% 96%, rgba(16,149,109,.07), transparent 60%),
      #fff;
  }
  body.theme-pi .capa-grain, body.theme-pi .capa-rings, body.theme-pi .capa-grid { display:none; }
  /* decorações de fundo escuro exclusivas do relatório de Educação */
  body.theme-pi .capa-constelacao, body.theme-pi .capa-arco,
  body.theme-pi .capa-meta::before, body.theme-pi .capa + .brand-strip::after { display:none; }
  body.theme-pi .capa-meta-item + .capa-meta-item::after { background:var(--line); }
  body.theme-pi .capa-mid { flex:1; display:flex; flex-direction:column; justify-content:center; }
  body.theme-pi .capa-bottom { padding:26px 0 34px; }
  body.theme-pi .capa-icon-hero img { filter:drop-shadow(0 18px 30px rgba(20,35,60,.14)); }
  body.theme-pi .capa-id { gap:16px; }
  body.theme-pi .capa-id .capa-logo-svg { width:30px; opacity:1; }
  body.theme-pi .capa-id .div { width:1px; height:36px; background:var(--line); }
  body.theme-pi .capa-id strong { color:var(--navy); }
  body.theme-pi .capa-id span { color:var(--muted); }
  body.theme-pi .capa-seal { border-color:var(--line); background:#fbfbfc; }
  body.theme-pi .capa-seal b { color:var(--navy); }
  body.theme-pi .capa-seal span { color:var(--muted); }
  body.theme-pi .capa-eyebrow span { color:var(--orange); }
  body.theme-pi .capa h1 .pre { color:var(--muted); }
  body.theme-pi .capa h1 .name { font-size:72px; letter-spacing:-1.6px;
    background:linear-gradient(100deg,var(--navy) 25%,var(--purple) 60%,var(--pink) 90%);
    -webkit-background-clip:text; background-clip:text; color:transparent; text-shadow:none; }
  body.theme-pi .capa-lead { color:var(--muted); margin:20px 0 0; }
  body.theme-pi .capa-meta { border-color:var(--line); background:#fff; box-shadow:none; backdrop-filter:none;
    max-width:none; margin-top:32px; }
  body.theme-pi .capa-meta-item { border-right-color:var(--line); }
  body.theme-pi .capa-meta-item::before { opacity:1; width:3px; height:14px; top:16px; background:var(--green); }
  body.theme-pi .capa-meta-item:nth-child(2)::before { background:var(--purple); }
  body.theme-pi .capa-meta-item:nth-child(3)::before { background:var(--orange); }
  body.theme-pi .capa-meta-item label { color:var(--muted); }
  body.theme-pi .capa-meta-item span { color:var(--navy); }
  body.theme-pi .capa-wordmark { color:var(--navy); }
  body.theme-pi .capa-chip { display:inline-flex; align-items:center; gap:7px; line-height:1;
    background:linear-gradient(135deg,var(--purple),var(--purple2)); box-shadow:none; }
  body.theme-pi .capa-chip .label { font-size:10px; font-weight:600; color:#fff; }
  body.theme-pi .capa-chip .date { font-size:13.5px; font-weight:800; }
  body.theme-pi .capa-url { color:var(--muted); }

  body.theme-pi .page { background:#fff; }
  body.theme-pi .brand-strip { height:10px; }
  /* a faixa acima do rodapé é substituída pela que vem depois dele (padrão da referência) */
  body.theme-pi .brand-strip:has(+ .page-footer) { display:none; }
  body.theme-pi .brand-strip + .page-footer { margin-top:auto; }
  body.theme-pi .page-topbar { background:linear-gradient(90deg, color-mix(in srgb, var(--navy) 5%, #fff), color-mix(in srgb, var(--purple) 5%, #fff));
    border-bottom:1px solid var(--line); padding:14px 56px; }
  body.theme-pi .page-topbar .l { color:var(--navy); font-family:'Bricolage Grotesque',sans-serif; font-weight:800; font-size:10.5px; letter-spacing:.6px; }
  body.theme-pi .page-topbar .l::before { display:none; }
  body.theme-pi .page-topbar .l .topbar-icon { width:16px; height:auto; display:block; }
  body.theme-pi .page-topbar .r { color:var(--muted); }
  body.theme-pi .page-footer { background:#fff; border-top:1px solid var(--line); align-items:flex-end; padding:14px 56px 15px; }
  body.theme-pi .page-footer span { color:var(--muted); }
  body.theme-pi .page-footer .wordmark { align-self:center; font-family:'Bricolage Grotesque',sans-serif; font-size:15px; font-weight:800; color:var(--navy); }
  body.theme-pi .page-footer .right { display:flex; flex-direction:column; align-items:flex-end; }
  body.theme-pi .page-footer .url { color:var(--muted); font-size:10px; }
  body.theme-pi .progress-row { display:flex; align-items:center; justify-content:flex-end; gap:9px; margin-bottom:6px; }
  body.theme-pi .progress-dots { display:flex; align-items:center; gap:6px; }
  body.theme-pi .progress-dots span { width:6px; height:6px; border-radius:50%; background:var(--line); }
  body.theme-pi .progress-dots span.active { width:8px; height:8px; background:var(--green);
    box-shadow:0 0 0 3px color-mix(in srgb, var(--green) 18%, transparent); }
  body.theme-pi .progress-row .plabel { font-family:'Bricolage Grotesque',sans-serif; font-size:10.5px; font-weight:700; color:var(--muted); }
  /* rodapé sem paginação preenchida (outros relatórios) não mostra a linha vazia */
  .progress-row:empty { display:none; }

  body.theme-pi .sec { background:color-mix(in srgb, var(--ac) 4%, #fff); border-top:none; border-bottom:1px solid var(--line); overflow:visible; gap:16px; }
  body.theme-pi .sec::after { display:none; }
  body.theme-pi .sec-num { display:none; }
  body.theme-pi .isection-num { display:block; position:absolute; z-index:0; left:14px; top:50%; transform:translateY(-50%);
    font-family:'Bricolage Grotesque',sans-serif; font-weight:800; font-size:84px; line-height:1;
    font-variant-numeric:tabular-nums;
    color:transparent; -webkit-text-stroke:1.5px color-mix(in srgb, var(--ac) 35%, var(--line));
    pointer-events:none; user-select:none; }
  body.theme-pi .isection-star { display:block; position:absolute; z-index:0; right:22px; top:50%; transform:translateY(-50%);
    font-size:78px; line-height:1; color:transparent; -webkit-text-stroke:1.5px color-mix(in srgb, var(--ac) 35%, var(--line));
    pointer-events:none; user-select:none; }
  body.theme-pi .isection-pill { display:flex; align-items:center; justify-content:center; position:relative; z-index:1; flex-shrink:0; margin-left:70px;
    width:36px; height:36px; border-radius:50%; background:var(--ac); box-shadow:0 6px 14px rgba(20,35,60,.18); }
  /* texto para antes da estrela: ela ocupa de 22px a 100px da borda e o .sec já tem 56px de padding, faltam 42px (o texto termina a 98px da borda; a ponta visível da estrela fica a ~83-90px, 34px deixou encostar e 56px ficou longe); subtítulo reserva 2 linhas pra todas as seções terem a mesma altura */
  body.theme-pi .sec-tx { z-index:1; padding-right:42px; }
  body.theme-pi .sec p { line-height:1.4; min-height:2.8em; }
  body.theme-pi .sec-kicker { display:none; }
  body.theme-pi .sec h2 { color:var(--navy); }
  body.theme-pi .sec p { color:var(--muted); }

  /* Margem lateral única (--mx, padrão do Panorama 2025-2026) em todos os relatórios A4 em retrato: classe m22 no <body>. O cabeçalho da seção tem número fantasma (left:14px) e estrela (right:22px)
     absolutos, e a pílula/texto foram medidos para 56px de padding: por isso a margem da pílula (126px da borda) e a folga do texto antes da estrela (98px da borda)
     são recalculadas a partir de --mx — mudar só --mx mantém o título alinhado. */
  body.m22 { --mx:22px; }
  body.m22 .sec, body.m22 .section-body, body.m22 .page-topbar, body.m22 .page-footer,
  body.theme-pi.m22 .page-topbar, body.theme-pi.m22 .page-footer { padding-left:var(--mx); padding-right:var(--mx); }
  body.theme-pi.m22 .isection-pill { margin-left:calc(126px - var(--mx)); }
  body.theme-pi.m22 .sec-tx { padding-right:calc(98px - var(--mx)); }
`

/** Marcador de paginação, trocado por {@link numerarPaginas} no fim da montagem. */
export const PAGINA_MARK = '<!--PGN-->'

const DOTS = 6

/**
 * Preenche a paginação dos rodapés (dots + "02 / 08"). Roda sobre o HTML já
 * montado porque só aí o total de páginas é conhecido — várias seções são
 * condicionais. A capa não tem rodapé, mas conta como página 01.
 */
export function numerarPaginas(html: string): string {
  const totalRodapes = html.split(PAGINA_MARK).length - 1
  if (!totalRodapes) return html
  const total = totalRodapes + 1
  let i = 0
  return html.replace(new RegExp(PAGINA_MARK, 'g'), () => {
    const pagina = ++i + 1
    // distribui as páginas nos DOTS pontinhos: a primeira acende o 1º, a última o último
    const ativo = total > 1 ? Math.round(((pagina - 1) / (total - 1)) * (DOTS - 1)) : 0
    const dots = Array.from({ length: DOTS }, (_, k) => `<span${k === ativo ? ' class="active"' : ''}></span>`).join('')
    const n = (v: number) => String(v).padStart(2, '0')
    return `<span class="progress-dots">${dots}</span><span class="plabel">${n(pagina)} / ${n(total)}</span>`
  })
}

