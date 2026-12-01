import type { NextConfig } from 'next'

// /api/analyze e /api/educacao-unidades leem data/*.json por nome de arquivo
// vindo de variável (loadJsonCache() em query-catalog.ts, readJson() em
// educacao-unidades/route.ts) — o tracer da Vercel não consegue provar quais
// arquivos são usados a partir de um `path.join(dir, variavel)`, então por
// segurança ele empacota a pasta data/ INTEIRA (90MB) em cada uma dessas duas
// functions, mesmo cada rota só lendo um punhado de arquivos específicos
// (achado real 2026-09-21: 95MB por function em deploy, ~179MB juntando as
// duas, virando ~8MB só listando aqui os arquivos que cada uma de fato usa).
// /api/cache-status lia TODOS os caches inteiros só pra pegar o campo
// generatedAt de cada um (94MB, o pior da lista, incluindo o .gz de ~50MB
// da Assistência) — agora lê só data/cache-manifest.json, gerado por
// scripts/build-cache-manifest.js com esse campo já extraído de cada cache.
// Cabeçalhos de segurança. O app logado não pode ser embutido em iframe de outro site
// (clickjacking); os dois painéis públicos (hosts em src/lib/publicHosts.ts) ficam fora dessa
// trava de propósito, pra poderem ser embutidos em outros sites. CSP completo ficou de fora:
// o app usa estilos inline e Google Fonts, precisa de teste próprio antes.
/* CSP em modo SOMENTE RELATÓRIO (2026-10-07): o navegador não bloqueia nada, só registra no console (F12 → Console)
   o que uma política de verdade bloquearia. Origens que o app usa hoje: Google Fonts (CSS no @import do globals.css e
   no app-client; arquivos em gstatic), Supabase (login/sessão, HTTP e websocket), iframes de relatório (srcDoc e blob:)
   e imagens/PDF em data:/blob:. 'unsafe-inline' em script é exigência do Next sem nonce; 'unsafe-eval' só no dev.
   Para ATIVAR: troque o nome do cabeçalho para Content-Security-Policy depois de uma semana sem violações novas. */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
  "frame-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ")
const HOSTS_PUBLICOS = ['ppaic-dados.vercel.app', 'ppi-educacao.vercel.app']
const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: 'security',
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Content-Security-Policy-Report-Only', value: CSP },
        ],
      },
      {
        source: '/:path*',
        missing: HOSTS_PUBLICOS.map(value => ({ type: 'host' as const, value })),
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
        ],
      },
    ]
  },
  serverExternalPackages: ['postgres', '@sparticuz/chromium-min', 'puppeteer-core'],
  outputFileTracingExcludes: {
    '/api/analyze/**': ['./data/**'],
    '/api/educacao-unidades/**': ['./data/**'],
    '/api/cache-status/**': ['./data/**'],
  },
  outputFileTracingIncludes: {
    '/api/cache-status/**': ['./data/cache-manifest.json'],
    '/api/analyze/**': [
      // Lista tem que bater 1:1 com todo loadJsonCache()/path fixo em
      // src/lib/query-catalog.ts — cada catálogo novo que lê data/*.json
      // precisa entrar aqui, senão quebra em produção (ENOENT) mesmo
      // funcionando local (achado real 2026-09-23: 11 arquivos de catálogos
      // adicionados depois de 2026-09-21 faltavam aqui — mortalidade
      // infantil/materna, assistência social, implantação, ppaic-formação,
      // sondagem, formativa e evolução mensal ficaram sem função em prod).
      './data/dashboard-criancas-cache.json',
      './data/saude-gestantes-cache.json',
      './data/nutricao-metrics-cache.json',
      './data/parentalidade-metrics-cache.json',
      './data/assistencia-linha-base-cache.json', // zona rural e média de membros do Perfil Demográfico (parentalidade-metrics)
      './data/educacao-metrics-cache.json',
      './data/seguranca-metrics-cache.json',
      './data/mortalidade-infantil-cache.json',
      './data/mortalidade-materna-cache.json',
      './data/cobertura-vacinal-cache.json',
      './data/nascidos-vivos-cache.json',
      './data/cidades-ibge.json',
      './data/avaliacoes-bncc-cache.json',
      './data/ppaic-leitura-cache.json',
      './data/assistencia-panorama-cache.json',
      './data/assistencia-cobertura-cache.json',
      './data/assistencia-profissionais-cache.json',
      './data/assistencia-gestantes-cache.json',
      './data/avaliacao-formativa-cache.json',
      './data/sondagem-ppaic-cache.json',
      './data/ppaic-formacao-cache.json',
      './data/implantacao-metrics-cache.json',
      './data/implantacao-saude-cache.json',
      './data/evolucao-mensal-cache.json',
      './data/educacao-frequencia-cache.json',
      './data/filtros-cache.json',
      // consultas de src/lib/query-catalog-caches.ts
      './data/ppaic-ica-cache.json',
      './data/ppaic-fluencia-cache.json',
      './data/ppaic-saepi-cache.json',
      './data/pepi-educacao-municipal-cache.json',
      './data/educacao-idade-serie-cache.json',
      './data/intersetorial-analises-cache.json',
      './data/integracoes-educacao-cache.json',
      './data/populacao-cache.json',
      './data/assistencia-ranking-cache.json',
    ],
    '/api/educacao-unidades/**': [
      './data/educacao-frequencia-cache.json',
      './data/avaliacoes-bncc-cache.json',
      './data/avaliacao-formativa-cache.json',
      './data/ppaic-leitura-cache.json',
      './data/sondagem-ppaic-cache.json',
    ],
  },
}

export default nextConfig
