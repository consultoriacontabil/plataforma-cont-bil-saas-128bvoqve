import { useEffect, useMemo, useState } from 'react'
import {
  KeyRound,
  Radio,
  ShieldCheck,
  ShieldAlert,
  Bot,
  Clock,
  CircleSlash,
  ListChecks,
  RefreshCw,
  ClipboardList,
  BookOpenCheck,
  Map,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import { ponteEllizaService, type SaudePonte } from '@/services/ponteElliza'
import { formatDateTimePtBr } from '@/lib/formatters'

const NIVEL_STYLES: Record<string, string> = {
  autonomo: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  executar_com_aprovacao: 'bg-amber-50 text-amber-700 border-amber-200',
}

/** Rótulo legível por atividade (contrato ELLIZA→Rumo: 10 diretivas semeadas). */
const ATIVIDADE_LABELS: Record<string, string> = {
  consultar_cnpj: 'Consultar CNPJ',
  cnd_federal: 'CND Federal',
  cnd_estadual: 'CND Estadual',
  cnd_municipal: 'CND Municipal',
  cndt: 'CNDT',
  comprovante_cnpj: 'Comprovante CNPJ',
  extrair_documento: 'Extrair Documento',
  pesquisa_tributaria: 'Pesquisa Tributária',
  whatsapp_envio: 'Envio WhatsApp',
  conciliar_xml: 'Conciliação XML',
  folha_dp: 'Folha & DP',
  fiscal_apuracao: 'Apuração Fiscal',
  contabil_lancamentos: 'Lançamentos Contábeis',
  obrigacoes_transmissao: 'Transmissão de Obrigações',
  cobranca: 'Cobrança',
  atendimento: 'Atendimento 24/7',
}

const fmtHora = (iso?: string) => (iso ? formatDateTimePtBr(iso) : '—')

export default function PainelSaudePonteElliza() {
  const { tenant } = useAuth()
  const [saude, setSaude] = useState<SaudePonte | null>(null)
  const [loading, setLoading] = useState(true)

  const carregar = async () => {
    if (!tenant?.id) return
    setLoading(true)
    try {
      const dados = await ponteEllizaService.carregarSaude(tenant.id)
      setSaude(dados)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenant?.id])

  useRealtime('elliza_agente_externo_chaves', () => {
    carregar()
  })
  useRealtime('elliza_comandos', () => {
    carregar()
  })

  const comandosPorStatus = useMemo(() => {
    const mapa: Record<string, number> = {}
    for (const c of saude?.comandos || []) {
      mapa[c.status] = (mapa[c.status] || 0) + 1
    }
    return mapa
  }, [saude?.comandos])

  const chave = saude?.chave || null
  const chaveOk = !!chave && chave.status === 'ativo' && chave.permite_execucao
  const pendentes = comandosPorStatus['PENDENTE'] || 0
  const bloqueados = comandosPorStatus['BLOQUEADO'] || 0
  const aguardandoAprovacao = comandosPorStatus['AGUARDANDO_APROVACAO'] || 0

  const etapasTotais =
    saude?.sops?.reduce((acc, s) => acc + (s.etapas_template_json?.length || 0), 0) || 0

  return (
    <Card className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Radio className="h-4 w-4 text-[#0FA3A3]" />
            Saúde da Ponte ELLIZA → Rumo
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Integração com o robô desktop (contrato campo a campo) — chave, comandos, diretivas e
            SOPs semeados.
          </CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={carregar}
          disabled={loading}
          className="h-8 gap-1.5 text-xs border-slate-300"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Atualizar</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
        {loading && !saude ? (
          <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {/* ---------- CHAVE DO AGENTE EXTERNO ---------- */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                  Chave do Agente Externo
                </span>
                {chaveOk ? (
                  <Badge className="gap-1 border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700">
                    <ShieldCheck className="h-3 w-3" /> ativa
                  </Badge>
                ) : (
                  <Badge className="gap-1 border-rose-200 bg-rose-50 text-[10px] text-rose-700">
                    <ShieldAlert className="h-3 w-3" /> {chave ? chave.status : 'não criada'}
                  </Badge>
                )}
              </div>

              {chave ? (
                <div className="space-y-1.5 text-[11px] text-slate-600">
                  <p>
                    <strong className="text-slate-800">{chave.nome}</strong>{' '}
                    <span className="text-slate-400">({chave.identificador_agente})</span>
                  </p>
                  <p>
                    Tipo: <strong>{chave.tipo_integracao}</strong> · Prefixo:{' '}
                    <code className="rounded bg-slate-100 px-1 py-0.5 font-mono">
                      {chave.api_key_prefixo}…
                    </code>
                  </p>
                  <p className="flex flex-wrap items-center gap-1">
                    <span>Áreas:</span>
                    {(chave.limitar_areas_json || []).map((a) => (
                      <Badge
                        key={a}
                        variant="outline"
                        className="border-teal-200 bg-teal-50 text-[10px] text-teal-700"
                      >
                        {a}
                      </Badge>
                    ))}
                  </p>
                  <p>
                    Último acesso: <strong>{fmtHora(chave.ultimo_acesso_em)}</strong>
                    {chave.ip_origem_recente ? (
                      <span className="text-slate-400"> · IP {chave.ip_origem_recente}</span>
                    ) : null}
                  </p>
                  <p>
                    Tarefas executadas: <strong>{chave.total_tarefas_executadas ?? 0}</strong> ·
                    Evidência:{' '}
                    <strong>{chave.permite_evidencia ? 'permitida' : 'bloqueada'}</strong>
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Endpoint de validação:{' '}
                    <code className="break-all font-mono">
                      {ponteEllizaService.validarChaveEndpoint()}
                    </code>
                  </p>
                </div>
              ) : (
                <p className="text-[11px] text-slate-500">
                  Nenhuma chave encontrada — rode a semeadura (migration 0166) para criar a chave do
                  robô desktop.
                </p>
              )}
            </div>

            {/* ---------- COMANDOS / FILA ---------- */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2.5">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Bot className="h-3.5 w-3.5 text-slate-500" />
                Comandos & Fila Operacional
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-amber-50 p-2 border border-amber-100">
                  <div className="flex items-center gap-1 text-amber-800 font-bold">
                    <Clock className="h-3 w-3" /> {pendentes}
                  </div>
                  <p className="text-amber-700">pendentes</p>
                </div>
                <div className="rounded-lg bg-sky-50 p-2 border border-sky-100">
                  <div className="flex items-center gap-1 text-sky-800 font-bold">
                    <ShieldCheck className="h-3 w-3" /> {aguardandoAprovacao}
                  </div>
                  <p className="text-sky-700">aguardando aprovação</p>
                </div>
                <div className="rounded-lg bg-violet-50 p-2 border border-violet-100">
                  <div className="flex items-center gap-1 text-violet-800 font-bold">
                    <RefreshCw className="h-3 w-3" /> {comandosPorStatus['EM_EXECUCAO'] || 0}
                  </div>
                  <p className="text-violet-700">em execução</p>
                </div>
                <div className="rounded-lg bg-rose-50 p-2 border border-rose-100">
                  <div className="flex items-center gap-1 text-rose-800 font-bold">
                    <CircleSlash className="h-3 w-3" /> {bloqueados}
                  </div>
                  <p className="text-rose-700">bloqueados</p>
                </div>
              </div>
              <p className="text-[10px] text-slate-400">
                Consulta as coleções elliza_comandos do tenant (contrato: nonce anti-duplicidade,
                evidência obrigatória, bloqueio humano explícito).
              </p>
            </div>

            {/* ---------- DIRETIVAS ---------- */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <ClipboardList className="h-3.5 w-3.5 text-slate-500" />
                Diretivas por Atividade ({saude?.diretivas.length || 0})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(saude?.diretivas || []).map((d) => (
                  <Badge
                    key={d.id}
                    variant="outline"
                    className={`text-[10px] font-semibold ${
                      NIVEL_STYLES[d.nivel_autonomia] ||
                      'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {ATIVIDADE_LABELS[d.atividade] || d.atividade}:{' '}
                    {d.nivel_autonomia === 'autonomo'
                      ? 'autônomo'
                      : d.nivel_autonomia.replace(/_/g, ' ')}
                  </Badge>
                ))}
                {(saude?.diretivas.length || 0) === 0 && (
                  <span className="text-[11px] text-slate-500">Nenhuma diretiva semeada.</span>
                )}
              </div>
            </div>

            {/* ---------- SOPs SEMEADOS ---------- */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <ListChecks className="h-3.5 w-3.5 text-slate-500" />
                SOPs do Checklist ({saude?.sops.length || 0}) · {etapasTotais} etapas
              </span>
              <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                {(saude?.sops || []).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 text-[11px] text-slate-700"
                  >
                    <span className="truncate">
                      <strong className="font-mono text-[10px] text-teal-700">{s.codigo}</strong>{' '}
                      {s.nome}
                    </span>
                    <Badge
                      variant="outline"
                      className={`text-[9px] ${
                        NIVEL_STYLES[s.nivel_autonomia] ||
                        'border-slate-200 bg-slate-50 text-slate-600'
                      }`}
                    >
                      {s.requer_aprovacao ? 'com aprovação' : 'autônomo'}
                    </Badge>
                  </div>
                ))}
                {(saude?.sops.length || 0) === 0 && (
                  <span className="text-[11px] text-slate-500">
                    Nenhum SOP do checklist semead ainda.
                  </span>
                )}
              </div>
            </div>

            {/* ---------- PERFIL ---------- */}
            {saude?.perfil ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5 text-[11px] text-slate-600 md:col-span-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Bot className="h-3.5 w-3.5 text-slate-500" />
                  Perfil do Motor (elliza_perfil)
                </span>
                <p>
                  <strong className="text-slate-800">{saude.perfil.nome_exibicao}</strong> ·{' '}
                  {saude.perfil.versao_motor} · {saude.perfil.tipo_agente} · modo{' '}
                  {saude.perfil.modo_operacao_padrao.replace(/_/g, ' ')}
                </p>
              </div>
            ) : null}

            {/* ---------- MAPEAMENTO CONTÁBIL ---------- */}
            {(saude?.mapeamentos.length || 0) > 0 && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5 text-[11px] text-slate-600 md:col-span-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Map className="h-3.5 w-3.5 text-slate-500" />
                  Mapeamento Contábil — Grupos A/B ({saude!.mapeamentos.length})
                </span>
                <div className="grid gap-1 sm:grid-cols-2">
                  {saude!.mapeamentos.map((m) => (
                    <div key={m.id} className="truncate">
                      <strong className="font-mono text-[10px] text-blue-700">{m.chave}</strong>{' '}
                      {m.conta_debito || '—'} → {m.conta_credito || '—'}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ---------- REGRAS DO CONTRATO ---------- */}
            <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-3 text-[10px] leading-relaxed text-teal-900 md:col-span-2">
              <div className="flex items-center gap-1.5 font-bold">
                <BookOpenCheck className="h-3.5 w-3.5" />
                Regras do contrato (docs/contrato-integracao-elliza.md)
              </div>
              <p>
                Credenciais só por id (nunca no payload) · nonce anti-duplicidade · evidência
                obrigatória ao concluir · bloqueio humano explícito (BLOQUEADO +
                processo_pendencias) · áreas limitadas pela chave.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
