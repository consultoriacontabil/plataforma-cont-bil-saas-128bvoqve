/**
 * Manual Operacional da Plataforma — POP POC-001.
 * Página interna com visualização web do POP e geração de PDF via
 * window.print + folha de estilos dedicada (@media print), sem dependências
 * novas. O PDF contém, para cada rotina, o fluxo visual das etapas (setas) e,
 * para cada etapa: tela correspondente (nome + rota real), quem executa e
 * evidências esperadas. Não contém capturas de tela — apenas representações.
 */

import { useMemo, useState } from 'react'
import {
  BookOpen,
  Bot,
  CheckCircle2,
  Download,
  FileText,
  Printer,
  ShieldCheck,
  User,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { POP_CODIGO, ROTINAS_POP, type EtapaPop, type Executor } from '@/lib/manualOperacionalPop'

const ROTULO_EXECUTOR: Record<Executor, string> = {
  Gestor: 'Gestor',
  Operador: 'Operador',
  'Robô ELLIZA': 'Robô ELLIZA',
  'Gestor + Robô ELLIZA': 'Gestor + Robô ELLIZA',
  'Operador + Robô ELLIZA': 'Operador + Robô ELLIZA',
}

function iconeExecutor(executor: Executor) {
  if (executor === 'Robô ELLIZA') return Bot
  if (executor === 'Gestor') return ShieldCheck
  if (executor === 'Operador') return User
  return Bot
}

function classeExecutor(executor: Executor) {
  if (executor.includes('Robô ELLIZA')) return 'bg-violet-100 text-violet-800 border-violet-200'
  if (executor.includes('Gestor')) return 'bg-teal-50 text-teal-800 border-teal-200'
  return 'bg-sky-50 text-sky-800 border-sky-200'
}

/** Fluxo visual: linha de etapas ligadas por setas (imprime como diagrama). */
function FluxoEtapas({ etapas }: { etapas: EtapaPop[] }) {
  return (
    <ol className="pop-fluxo flex flex-wrap items-stretch gap-y-2" aria-label="Fluxo da rotina">
      {etapas.map((etapa, i) => (
        <li key={etapa.ordem} className="pop-fluxo-item flex items-center">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F7F9FC] px-2.5 py-1.5 text-center">
            <span className="block text-[10px] font-bold text-[#0FA3A3]">
              {etapa.ordem}. {etapa.titulo}
            </span>
            <span className="block text-[9px] text-slate-500">
              {ROTULO_EXECUTOR[etapa.executor]}
            </span>
          </div>
          {i < etapas.length - 1 && (
            <span aria-hidden="true" className="pop-seta mx-1 text-[#0FA3A3]">
              →
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}

function EtapaDetalhe({ etapa }: { etapa: EtapaPop }) {
  const Icone = iconeExecutor(etapa.executor)
  return (
    <div className="pop-etapa rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-2xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm font-bold text-[#1A2333]">
          <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0FA3A3] text-[10px] font-bold text-white">
            {etapa.ordem}
          </span>
          {etapa.titulo}
        </p>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${classeExecutor(etapa.executor)}`}
        >
          <Icone className="h-3 w-3" /> {ROTULO_EXECUTOR[etapa.executor]}
        </span>
      </div>
      <p className="mt-1.5 text-xs text-[#64748B]">
        <span className="font-semibold text-slate-600">Tela:</span> {etapa.tela}{' '}
        <span className="font-mono text-[11px] text-[#0FA3A3]">({etapa.rota})</span>
      </p>
      <ul className="mt-1.5 space-y-0.5">
        {etapa.evidencias.map((ev) => (
          <li key={ev} className="flex items-start gap-1 text-[11px] text-slate-600">
            <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[#0FA3A3]" />
            <span>{ev}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function RotinaSection({ rotina }: { rotina: (typeof ROTINAS_POP)[number] }) {
  return (
    <section id={rotina.id} className="pop-rotina scroll-mt-20 space-y-3">
      <div className="flex flex-col gap-1 border-b border-[#E2E8F0] pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold text-[#1A2333]">{rotina.titulo}</h2>
          <Badge className="bg-[#0FA3A3] text-white">{rotina.periodicidade}</Badge>
        </div>
        <p className="text-xs text-[#64748B]">{rotina.descricao}</p>
      </div>

      <Card className="border-[#E2E8F0] shadow-2xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs font-bold uppercase tracking-wide text-[#0FA3A3]">
            Fluxo visual das etapas
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <FluxoEtapas etapas={rotina.etapas} />
        </CardContent>
      </Card>

      <div className="space-y-3">
        {rotina.etapas.map((etapa) => (
          <EtapaDetalhe key={`${rotina.id}-${etapa.ordem}`} etapa={etapa} />
        ))}
      </div>
    </section>
  )
}

export default function ManualOperacionalPage() {
  const [gerando, setGerando] = useState(false)

  const totalEtapas = useMemo(() => ROTINAS_POP.reduce((acc, r) => acc + r.etapas.length, 0), [])

  const baixarPdf = () => {
    setGerando(true)
    // Deixa o React aplicar o estado (e o CSS de impressão) antes de abrir o
    // diálogo de impressão; o usuário escolhe "Salvar como PDF".
    setTimeout(() => {
      window.print()
      setGerando(false)
    }, 100)
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho (imprime como capa) */}
      <header className="pop-capa rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#0FA3A3]/10 text-[#0FA3A3]">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-[#1A2333]">
                  Manual Operacional da Plataforma
                </h1>
                <Badge className="bg-[#0FA3A3] text-white text-[10px] font-bold uppercase tracking-wide">
                  {POP_CODIGO}
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Procedimento Operacional Padrão — ciclo mensal completo, rotinas diárias, semanais e
                regras transversais. {ROTINAS_POP.length} rotinas · {totalEtapas} etapas, com tela
                (nome + rota), executor e evidências.
              </p>
            </div>
          </div>
          <div className="pop-nao-imprimir flex flex-wrap gap-2">
            <Button onClick={baixarPdf} disabled={gerando} className="gap-2">
              <Download className="h-4 w-4" />
              {gerando ? 'Preparando…' : 'Baixar PDF'}
            </Button>
            <Button variant="outline" onClick={() => window.print()} className="gap-2">
              <Printer className="h-4 w-4" />
              Imprimir
            </Button>
          </div>
        </div>
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900">
          Nota: o PDF traz a representação de cada tela (nome + rota real do app + descrição das
          evidências) — não inclui capturas de tela do sistema.
        </p>
      </header>

      {/* Resumo (somente web) */}
      <nav
        aria-label="Resumo das rotinas"
        className="pop-nao-imprimir grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {ROTINAS_POP.map((rotina) => (
          <a
            key={rotina.id}
            href={`#${rotina.id}`}
            className="rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-2xs transition-colors hover:border-[#0FA3A3]/50 focus-visible:outline-2 focus-visible:outline-[#0FA3A3]"
          >
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#1A2333]">
              <FileText className="h-3.5 w-3.5 text-[#0FA3A3]" /> {rotina.titulo}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {rotina.periodicidade} · {rotina.etapas.length} etapas
            </p>
          </a>
        ))}
      </nav>

      {/* Conteúdo do POP — também é o corpo do PDF */}
      <main className="space-y-8">
        {ROTINAS_POP.map((rotina) => (
          <RotinaSection key={rotina.id} rotina={rotina} />
        ))}
      </main>

      <footer className="pop-rodape rounded-xl border border-[#E2E8F0] bg-white p-4 text-[11px] text-slate-500">
        Manual Operacional {POP_CODIGO} · Plataforma Contábil Rumo · gerado a partir do POP
        validado. Rotas verificadas no roteador do app na data da geração.
      </footer>
    </div>
  )
}
