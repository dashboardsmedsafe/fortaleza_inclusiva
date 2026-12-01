import { NextResponse } from 'next/server'
import { logAccess } from '@/lib/accessLog'
import { requirePageAccess } from '@/lib/page-access'
import { publicPageForRequest, PAGINAS_POR_CIDADE } from '@/lib/publicHosts'
import { cidadeFromCookie } from '@/lib/cidadeSession'
import { ALL_PAGE_IDS } from '@/lib/nav-items'
import { existsSync } from 'fs'
import puppeteer, { type LaunchOptions } from 'puppeteer-core'
import { slimPdf } from '@/lib/pdfSlim'

// Renderiza o HTML do relatório/revista em PDF A4. Local (dev): usa o Chrome
// instalado no SO. Vercel (produção): não existe Chrome no servidor —
// @sparticuz/chromium fornece um binário de Chromium empacotado pra rodar em
// função serverless (achado real: funcionava só na máquina de quem tinha
// Chrome instalado localmente, falhava em produção com "Chrome não
// encontrado" pra qualquer outro usuário).
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Resolve o executável do Chrome LOCAL: env explícita → caminhos comuns por SO.
function resolveLocalChrome(): string | undefined {
  const envPath = process.env.PUPPETEER_EXECUTABLE_PATH || process.env.CHROME_PATH
  if (envPath && existsSync(envPath)) return envPath
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ]
  return candidates.find(p => existsSync(p))
}

async function resolveLaunchOptions(): Promise<LaunchOptions | undefined> {
  const localChrome = resolveLocalChrome()
  if (localChrome) {
    return { executablePath: localChrome, headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox'] }
  }
  // @sparticuz/chromium-min só extrai as libs de sistema (libnss3.so etc.) e
  // configura LD_LIBRARY_PATH quando detecta AWS_LAMBDA_JS_RUNTIME/
  // AWS_EXECUTION_ENV (ver node_modules/@sparticuz/chromium-min/build/helper.js) —
  // a Vercel não seta essas env vars, então sem isso o binário extraído em /tmp
  // falha com "libnss3.so: cannot open shared object file" (achado real em
  // produção). Setar a env var antes do import (dinâmico, pra rodar antes do
  // código de topo do módulo) ativa o mesmo caminho que o pacote já usa pra
  // suportar Netlify — não é gambiarra, é a extensão prevista pra plataformas
  // não-Lambda.
  //
  // "-min" não empacota o binário (economiza ~64MB por deploy) — baixa o pack
  // da versão correspondente no cold start e cacheia em /tmp pro resto da vida
  // da instância. Validado em preview em 2026-09-21 com o MESMO fluxo desta
  // rota (launch -> newPage -> setContent -> pdf -> close), 8 chamadas
  // sequenciais na mesma instância quente, todas ok (~800ms cada após o cold
  // start de ~5.5s). ATENÇÃO: um teste anterior com launch()+close() SEM
  // newPage() no meio travava e estourava os 60s de timeout — o newPage()
  // antes do close() parece ser necessário pra não travar. Não remover essa
  // etapa achando que é supérflua.
  process.env.AWS_LAMBDA_JS_RUNTIME ??= 'AWS_Lambda_nodejs20.x'
  const chromium = (await import('@sparticuz/chromium-min')).default
  const executablePath = await chromium.executablePath(
    'https://github.com/Sparticuz/chromium/releases/download/v131.0.1/chromium-v131.0.1-pack.tar',
  )
  if (!executablePath) return undefined
  return { executablePath, headless: chromium.headless, args: chromium.args }
}

// Hosts que o HTML pode carregar além da própria origem (fontes dos templates).
// O resto é bloqueado — a rota é chamável sem login pelos painéis públicos, então o
// Chromium não pode ser usado pra buscar endereços internos/metadados da nuvem.
const HOSTS_PERMITIDOS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com'])
const HTML_MAX_BYTES = 8 * 1024 * 1024

// Rate limit por IP SÓ no host sem nenhum login (ppaic-dados): cada chamada sobe um Chromium (até 60 s), então ali
// é vetor de custo/DoS (auditoria 2026-10-30). NÃO vale para usuário logado (a exportação em lote do PainelPPAIC
// manda ~225 PDFs em sequência) nem para os hosts por cidade (já exigem senha). Folgado (30/5 min) porque IP não
// é pessoa: oficina/escola/prefeitura saem pelo mesmo IP. Sem IP identificável não limita (um balde único
// juntaria todo mundo). Em memória, por instância — ponytail: sem limite global entre instâncias serverless;
// trocar por contador compartilhado (Supabase/Redis) se virar problema real.
const JANELA_MS = 5 * 60_000
const MAX_POR_JANELA = 30
const hits = new Map<string, number[]>()
function estouraLimite(req: Request): boolean {
  const host = publicPageForRequest(req)
  if (!host || PAGINAS_POR_CIDADE.includes(host)) return false
  const ip = (req.headers.get('x-forwarded-for')?.split(',')[0] ?? req.headers.get('x-real-ip') ?? '').trim()
  if (!ip) return false
  const agora = Date.now()
  const recentes = (hits.get(ip) ?? []).filter(t => agora - t < JANELA_MS)
  if (recentes.length >= MAX_POR_JANELA) { hits.set(ip, recentes); return true }
  recentes.push(agora)
  hits.set(ip, recentes)
  if (hits.size > 5000) for (const [k, v] of hits) if (v.every(t => agora - t >= JANELA_MS)) hits.delete(k)
  return false
}

export async function POST(req: Request) {
  const guard = await requirePageAccess(req, ALL_PAGE_IDS)
  if (guard instanceof NextResponse) return guard
  if (estouraLimite(req)) {
    return NextResponse.json({ error: 'Muitas exportações em pouco tempo — tente de novo em alguns minutos.' }, { status: 429 })
  }
  // Hosts com login por cidade (ppi-educacao, ppi-cidades): sem o cookie assinado não renderiza PDF.
  // ppaic-dados continua aberto (painel sem login que usa esta rota).
  const hostPublico = publicPageForRequest(req)
  if (hostPublico && PAGINAS_POR_CIDADE.includes(hostPublico) && cidadeFromCookie(req) === null) {
    return NextResponse.json({ error: 'Faça login com a senha da sua cidade' }, { status: 401 })
  }
  logAccess(req, 'exportacao:export-pdf')

  try {
    const { html, filename } = (await req.json()) as { html?: string; filename?: string }
    if (!html) return NextResponse.json({ error: 'HTML ausente' }, { status: 400 })
    if (typeof html !== 'string' || Buffer.byteLength(html) > HTML_MAX_BYTES) {
      return NextResponse.json({ error: 'HTML grande demais' }, { status: 413 })
    }

    const launchOptions = await resolveLaunchOptions()
    if (!launchOptions) {
      return NextResponse.json(
        { error: 'Chrome não encontrado no servidor. Defina PUPPETEER_EXECUTABLE_PATH.' },
        { status: 500 },
      )
    }

    // Base para resolver URLs relativas (ex.: /logo-pacto-colorida.png de /public).
    const origin = new URL(req.url).origin
    const htmlComBase = html.includes('<base ')
      ? html
      : html.replace('<head>', `<head><base href="${origin}/">`)

    const browser = await puppeteer.launch(launchOptions)
    try {
      const page = await browser.newPage()
      // Relatórios são HTML/SVG estático: o único <script> deles é a edição inline, inútil no PDF.
      await page.setJavaScriptEnabled(false)
      await page.setRequestInterception(true)
      page.on('request', r => {
        const u = r.url()
        let ok = u.startsWith('data:') || u === 'about:blank'
        if (!ok) { try { const x = new URL(u); ok = x.origin === origin || HOSTS_PERMITIDOS.has(x.hostname) } catch { ok = false } }
        if (ok) void r.continue()
        else { console.warn('[/api/export-pdf] bloqueado:', u.slice(0, 200)); void r.abort() }
      })
      await page.setContent(htmlComBase, { waitUntil: 'networkidle0' })
      // Garante que webfonts terminem de carregar antes de gerar o PDF.
      await page.evaluateHandle('document.fonts.ready')
      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: '0', right: '0', bottom: '0', left: '0' },
      })
      // Chromium rasteriza sombra/degradê a 300 dpi: reduz a resolução dessas imagens (mesmo desenho, arquivo bem menor).
      return new NextResponse(Buffer.from(await slimPdf(pdf)), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${(filename || 'relatorio').replace(/[^\w.-]/g, '_')}.pdf"`,
          'Cache-Control': 'no-store',
        },
      })
    } finally {
      await browser.close()
    }
  } catch (err) {
    console.error('[/api/export-pdf]', err)
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Erro ao gerar PDF' }, { status: 500 })
  }
}
