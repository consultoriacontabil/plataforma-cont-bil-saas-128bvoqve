import React, { useMemo } from 'react'
import {
  X,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Building2,
  Loader2,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import type { AgendaTributaria, Empresa } from '@/types'
import { cn } from '@/lib/utils'

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

export interface TarefaPainelItem {
  agendaId: string
  obrigacao: string
  departamento: string
  perfil: string
  dataVenc: Date
  status: 'entregue' | 'vencida' | 'a_vencer'
  obrigacaoId?: string
  empresaNome?: string
}

interface DashboardTarefasDeptoProps {
  depto: { chave: string; nome: string; cor: string; bg: string } | null
  agenda: AgendaTributaria[]
  obrigacoes: {
    id: string
    status: string
    vencimento: string
    competencia: string
    tipo: string
    empresa_id?: string
    expand?: { empresa_id?: { nome_fantasia?: string; razao_social?: string } }
  }[]
  empresas: Empresa[]
  competencia: string
  perfisAtivos: string[]
  onMarcarEntregue: (obrigacaoId: string) => void
  marcandoId: string | null
  onClose: () => void
}

export const DashboardTarefasDepto: React.FC<DashboardTarefasDeptoProps> = ({
  depto,
  agenda,
  obrigacoes,
  empresas,
  competencia,
  perfisAtivos,
  onMarcarEntregue,
  marcandoId,
  onClose,
}) => {
  // Grade do departamento selecionado — mesma lógica da grade geral, recortada por departamento
  const tarefas = useMemo<TarefaPainelItem[]>(() => {
    if (!depto) return []
    const [ano, mes] = competencia.split('-').map(Number)
    const ultimoDia = new Date(ano, mes, 0).getDate()
    const dataCompetenciaStr = `${competencia}-${String(ultimoDia).padStart(2, '0')}`
    const now = new Date()

    const agendaFiltrada = agenda.filter(
      (a) =>
        a.departamento === depto.chave && (a.perfil === 'todas' || perfisAtivos.includes(a.perfil)),
    )

    return agendaFiltrada
      .map((a) => {
        const mesVenc = mes === 12 ? 1 : mes + 1
        const anoVenc = mes === 12 ? ano + 1 : ano
        const diaVenc = Math.min(a.vencimento_dia ?? 10, 28)
        const dataVenc = new Date(Date.UTC(anoVenc, mesVenc - 1, diaVenc))
        const ob = obrigacoes.find(
          (o) => o.tipo === a.obrigacao && o.competencia === dataCompetenciaStr,
        )
        const status: TarefaPainelItem['status'] =
          ob?.status === 'entregue' ? 'entregue' : dataVenc < now ? 'vencida' : 'a_vencer'
        const empresa = ob?.empresa_id ? empresas.find((e) => e.id === ob.empresa_id) : undefined
        return {
          agendaId: a.id,
          obrigacao: a.obrigacao,
          departamento: a.departamento,
          perfil: a.perfil,
          dataVenc,
          status,
          obrigacaoId: ob?.id,
          empresaNome: empresa?.nome_fantasia || empresa?.razao_social,
        }
      })
      .sort((x, y) => x.dataVenc.getTime() - y.dataVenc.getTime())
  }, [depto, agenda, obrigacoes, empresas, competencia, perfisAtivos])

  if (!depto) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Tarefas do departamento ${depto.nome}`}
    >
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
      <div className="relative h-full w-full max-w-md bg-white shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
        <div
          className={cn(
            'px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-2',
            depto.bg,
          )}
        >
          <div>
            <h3 className={cn('text-base font-bold', depto.cor)}>Tarefas — {depto.nome}</h3>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Competência {competencia} • {tarefas.length} tarefa{tarefas.length === 1 ? '' : 's'}{' '}
              na agenda
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Fechar painel de tarefas"
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {tarefas.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              <Clock className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="font-bold text-sm text-slate-800">
                Nenhuma tarefa na agenda deste departamento
              </p>
              <p className="mt-1">
                A agenda tributária é semeada por perfil de empresa; cadastre empresas para
                populá-la.
              </p>
            </div>
          ) : (
            tarefas.map((t) => (
              <div
                key={t.agendaId}
                className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{t.obrigacao}</p>
                    <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                      <Building2 className="h-3 w-3 shrink-0" />
                      <span className="truncate">{t.empresaNome || '—'}</span>
                    </div>
                  </div>
                  {t.status === 'entregue' ? (
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] font-bold shrink-0">
                      <CheckCircle2 className="h-3 w-3 mr-0.5" /> Entregue
                    </Badge>
                  ) : t.status === 'vencida' ? (
                    <Badge className="bg-red-50 text-red-700 border-red-200 text-[10px] font-bold shrink-0">
                      <AlertTriangle className="h-3 w-3 mr-0.5" /> Vencida
                    </Badge>
                  ) : (
                    <Badge className="bg-amber-50 text-amber-800 border-amber-200 text-[10px] font-bold shrink-0">
                      <Clock className="h-3 w-3 mr-0.5" /> A vencer
                    </Badge>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-slate-500">
                    Vence em{' '}
                    <strong className="text-slate-700">
                      {t.dataVenc.toLocaleDateString('pt-BR')}
                    </strong>{' '}
                    ({MESES[t.dataVenc.getUTCMonth()]} / dia {t.dataVenc.getUTCDate()})
                  </span>
                  <div className="flex items-center gap-1.5">
                    {t.status !== 'entregue' && t.obrigacaoId && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-[11px] gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                        disabled={marcandoId === t.obrigacaoId}
                        onClick={() => onMarcarEntregue(t.obrigacaoId!)}
                      >
                        {marcandoId === t.obrigacaoId ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        <span>Marcar entregue</span>
                      </Button>
                    )}
                    <a
                      href={t.obrigacaoId ? '/obrigacoes' : '/agenda-tributaria'}
                      className="text-[11px] font-semibold text-[#0FA3A3] hover:underline flex items-center gap-0.5"
                    >
                      <ExternalLink className="h-3 w-3" /> aba completa
                    </a>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default DashboardTarefasDepto
