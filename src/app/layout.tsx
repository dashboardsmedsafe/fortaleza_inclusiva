import type { Metadata } from 'next'
import AutoZoom from '@/components/AutoZoom'
import TabelaDestaque from '@/components/TabelaDestaque'
import ColunasRealce from '@/components/ColunasRealce'
import TabelaLinhasInteiras from '@/components/TabelaLinhasInteiras'
import './globals.css'

export const metadata: Metadata = {
  title: 'Fortaleza Inclusiva - Primeira Infância',
  description: 'Painel Fortaleza Inclusiva — Primeira Infância',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="h-screen overflow-hidden">
        <AutoZoom>{children}<TabelaDestaque /><ColunasRealce /><TabelaLinhasInteiras /></AutoZoom>
      </body>
    </html>
  )
}
