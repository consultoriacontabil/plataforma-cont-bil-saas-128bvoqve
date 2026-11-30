import { useMemo } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/hooks/use-toast'
import contratoMd from '../../docs/contrato-integracao-elliza.md?raw'

/**
 * Contrato de Integração ELLIZA ↔ Rumo.
 * Renderiza o conteúdo textual do documento (docs/contrato-integracao-elliza.md,
 * importado como texto bruto via Vite ?raw) — sem HTML de fonte externa.
 */
export default function ContratoIntegracaoEllizaPage() {
  const { toast } = useToast()

  const linhas = useMemo(() => contratoMd.split('\n'), [])

  const baixar = () => {
    const blob = new Blob([contratoMd], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'contrato-integracao-elliza.md'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    toast({ title: 'Download iniciado', description: 'contrato-integracao-elliza.md' })
  }

  const renderLinha = (linha: string, i: number) => {
    const chave = `linha-${i}`
    if (linha.startsWith('# ')) {
      return (
        <h1 key={chave} className="mt-2 mb-4 text-2xl font-bold tracking-tight">
          {linha.slice(2)}
        </h1>
      )
    }
    if (linha.startsWith('## ')) {
      return (
        <h2 key={chave} className="mt-8 mb-3 text-xl font-semibold border-b pb-2">
          {linha.slice(3)}
        </h2>
      )
    }
    if (linha.startsWith('### ')) {
      return (
        <h3 key={chave} className="mt-6 mb-2 text-base font-semibold">
          {linha.slice(4)}
        </h3>
      )
    }
    if (linha.trim() === '---') return <Separator key={chave} className="my-4" />
    if (linha.startsWith('> ')) {
      return (
        <blockquote
          key={chave}
          className="my-3 border-l-4 border-muted-foreground/30 pl-4 text-sm text-muted-foreground"
        >
          {linha.slice(2)}
        </blockquote>
      )
    }
    if (linha.startsWith('```')) return null
    if (/^\s{0,3}\|/.test(linha)) {
      // Linha de tabela Markdown: células de cabeçalho em negrito, demais como texto
      const celulas = linha
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim())
      const isSeparador = celulas.every((c) => /^:?-{2,}:?$/.test(c))
      if (isSeparador) return null
      return (
        <div
          key={chave}
          className="flex flex-wrap gap-x-4 gap-y-0.5 border-b border-border/60 py-1.5 text-sm"
        >
          {celulas.map((c, j) => (
            <span key={j} className={j === 0 ? 'font-medium min-w-40' : 'text-muted-foreground'}>
              {c}
            </span>
          ))}
        </div>
      )
    }
    if (/^\s*\d+\.\s/.test(linha) || /^[-*]\s/.test(linha.trim())) {
      const texto = linha.replace(/^\s*\d+\.\s/, '').replace(/^[-*]\s/, '')
      return (
        <div key={chave} className="flex gap-2 py-0.5 text-sm">
          <span aria-hidden className="text-muted-foreground">
            •
          </span>
          <span>{renderInline(texto)}</span>
        </div>
      )
    }
    if (linha.trim() === '') return <div key={chave} className="h-2" />
    return (
      <p key={chave} className="py-0.5 text-sm leading-relaxed">
        {renderInline(linha)}
      </p>
    )
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Contrato de Integração ELLIZA ↔ Rumo
            </h1>
            <Badge variant="secondary">v1.0</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Campo a campo — 5 camadas, catálogo de workflows e regras transversais. Documento de
            entrega para o programador da ELLIZA desktop.
          </p>
        </div>
        <Button onClick={baixar} aria-label="Baixar contrato em Markdown (.md)">
          Baixar .md
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Documento</CardTitle>
          <CardDescription>
            Fonte: <code className="text-xs">docs/contrato-integracao-elliza.md</code> (repositório)
            — mesmo conteúdo renderizado abaixo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <article aria-label="Conteúdo do contrato de integração" className="max-w-none">
            {linhas.map(renderLinha)}
          </article>
        </CardContent>
      </Card>
    </div>
  )
}

/** Negrito **…** e código `…` inline, renderizados como texto estilizado (sem HTML). */
function renderInline(texto: string) {
  const partes = texto.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean)
  return partes.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold">
          {p.slice(2, -2)}
        </strong>
      )
    }
    if (p.startsWith('`') && p.endsWith('`')) {
      return (
        <code key={i} className="rounded bg-muted px-1 py-0.5 text-xs font-mono">
          {p.slice(1, -1)}
        </code>
      )
    }
    return <span key={i}>{p}</span>
  })
}
