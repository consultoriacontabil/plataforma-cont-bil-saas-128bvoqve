import React, { useMemo } from 'react'
import {
  Bot,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  FileQuestion,
  Loader2,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDatePtBr } from '@/lib/formatters'
import type { Documento, Empresa } from '@/types'
import { cn } from '@/lib/utils'

const LABEL_CONFIA: Record<string, string> = {
  alta: 'Confiança alta (CNPJ no conteúdo)',
  media: 'Confiança média (CNPJ só no nome do arquivo)',
  baixa: 'Confiança baixa (sem CNPJ confiável)',
}

const LABEL_FONTE: Record<string, string> = {
  conteudo: 'conteúdo do arquivo',
  nome_arquivo: 'nome do arquivo',
}

interface FilaSugestoesVinculoProps {
  documentos: Documento[]
  empresas: Empresa[]
  onConfirmar: (doc: Documento) => void
  onRejeitar: (doc: Documento) => void
  processandoId: string | null
}

/**
 * Fila de sugestões pendentes do GED Inteligente: documentos cuja leitura
 * sugeriu uma empresa, mas que aguardam confirmação humana do vínculo
 * (decisão do usuário: nunca gravar vínculo em silêncio).
 */
export const FilaSugestoesVinculo: React.FC<FilaSugestoesVinculoProps> = ({
  documentos,
  empresas,
  onConfirmar,
  onRejeitar,
  processandoId,
}) => {
  const [expandido, setExpandido] = React.useState(true)

  const pendentes = useMemo(
    () =>
      documentos.filter(
        (d) => d.empresa_sugerida && !d.empresa_id && d.leitura_status === 'pendente',
      ),
    [documentos],
  )

  if (pendentes.length === 0) return null

  const nomeEmpresaSugerida = (doc: Documento | null | undefined) => {
    if (!doc) return '—'
    const expandida = doc.expand?.empresa_sugerida
    if (expandida) return expandida.nome_fantasia || expandida.razao_social
    const emp = empresas.find((e) => e.id === doc.empresa_sugerida)
    return emp?.nome_fantasia || emp?.razao_social || 'empresa não localizada'
  }

  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50/60 shadow-xs overflow-hidden">
      <button
        type="button"
        onClick={() => setExpandido((v) => !v)}
        aria-expanded={expandido}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left hover:bg-amber-100/50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
      >
        <div className="flex items-center gap-2 min-w-0">
          <Bot className="h-4 w-4 text-amber-700 shrink-0" />
          <span className="text-xs font-bold text-amber-900">
            Sugestões de vínculo da Elliza ({pendentes.length})
          </span>
          <Badge className="bg-amber-200 text-amber-900 border-amber-300 text-[10px] font-bold">
            aguardando confirmação
          </Badge>
        </div>
        {expandido ? (
          <ChevronUp className="h-4 w-4 text-amber-700 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-amber-700 shrink-0" />
        )}
      </button>

      {expandido && (
        <div className="px-4 pb-4 space-y-2">
          <p className="text-[11px] text-amber-800">
            A leitura inteligente sugeriu a empresa abaixo para cada arquivo — confirme para gravar
            o vínculo definitivo ou rejeite para deixar sem vínculo.
          </p>
          {pendentes.map((doc) => (
            <div
              key={doc.id}
              className="rounded-xl border border-amber-200 bg-white p-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#1A2333] truncate" title={doc.nome_arquivo}>
                  <FileQuestion className="h-3.5 w-3.5 inline mr-1 text-amber-600" />
                  {doc.nome_arquivo}
                </p>
                <p className="text-[11px] text-[#64748B] mt-0.5 flex items-center gap-1 flex-wrap">
                  <Building2 className="h-3 w-3 shrink-0" />
                  <span className="font-semibold text-[#0FA3A3]">{nomeEmpresaSugerida(doc)}</span>
                  <span>
                    — sugerida por {LABEL_FONTE[doc.empresa_sugerida_fonte || 'conteudo']}
                  </span>
                </p>
                {doc.leitura_cnpjs && (
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5 truncate">
                    CNPJ: {doc.leitura_cnpjs}
                  </p>
                )}
                {doc.leitura_aviso && (
                  <p className="text-[10px] text-orange-700 mt-0.5">{doc.leitura_aviso}</p>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[10px] text-slate-400 hidden lg:block">
                  {formatDatePtBr(doc.created)}
                </span>
                <Button
                  size="sm"
                  className="h-7 text-[11px] gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                  disabled={processandoId === doc.id}
                  onClick={() => onConfirmar(doc)}
                >
                  {processandoId === doc.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Check className="h-3 w-3" />
                  )}
                  Confirmar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-[11px] gap-1 border-red-200 text-red-600 hover:bg-red-50"
                  disabled={processandoId === doc.id}
                  onClick={() => onRejeitar(doc)}
                >
                  {processandoId === doc.id ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <X className="h-3 w-3" />
                  )}
                  Rejeitar
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Badge de confiança da leitura — usado na lista do GED */
export const BadgeConfiancaLeitura: React.FC<{ doc: Documento | null | undefined }> = ({ doc }) => {
  if (!doc?.empresa_confianca) return null
  const map = {
    alta: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    media: 'bg-amber-50 text-amber-800 border-amber-200',
    baixa: 'bg-slate-100 text-slate-600 border-slate-200',
  } as const
  return (
    <Badge
      variant="outline"
      className={cn('text-[9px] font-bold py-0 h-4', map[doc.empresa_confianca] || map.baixa)}
      title={LABEL_CONFIA[doc.empresa_confianca]}
    >
      {doc.empresa_confianca === 'alta' ? 'CNPJ lido' : `confiança ${doc.empresa_confianca}`}
    </Badge>
  )
}

export default FilaSugestoesVinculo
