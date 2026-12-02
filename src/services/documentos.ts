import pb from '@/lib/pocketbase/client'
import type { Documento } from '@/types'

/** Resultado da leitura inteligente do GED (hook documentos_leitura_ged.js) */
export interface LeituraGedResultado {
  success: boolean
  nome_arquivo: string
  lido: boolean
  metodo_leitura: 'toMarkdown' | 'bytes' | 'nome_arquivo' | 'nenhum'
  aviso_ocr: string
  cnpjs_conteudo: string[]
  cnpjs_nome_arquivo: string[]
  empresa_sugerida: {
    id: string
    nome: string
    cnpj: string
    fonte: 'conteudo' | 'nome_arquivo'
  } | null
  confianca: 'alta' | 'media' | 'baixa'
  tipo_sugerido: string
  competencia_sugerida: string
}

export const documentosService = {
  async list(tenantId: string, filter?: string, sort = '-created') {
    let finalFilter = `tenant_id = "${tenantId}"`
    if (filter) finalFilter += ` && (${filter})`

    return pb.collection('documentos').getFullList<Documento>({
      filter: finalFilter,
      sort,
      expand: 'empresa_id,usuario_upload_id,empresa_sugerida',
    })
  },

  async listByEmpresa(empresaId: string, sort = '-created') {
    return pb.collection('documentos').getFullList<Documento>({
      filter: `empresa_id = "${empresaId}"`,
      sort,
      expand: 'empresa_id,usuario_upload_id,empresa_sugerida',
    })
  },

  async create(formData: FormData) {
    return pb.collection('documentos').create<Documento>(formData)
  },

  /**
   * Leitura inteligente do GED: envia o arquivo ANTES de criar o registro.
   * O backend extrai texto (PDF/Office via toMarkdown), detecta CNPJs,
   * classifica o tipo, extrai competência e sugere a empresa vinculada.
   * Nunca grava vínculo em silêncio — só sugere.
   */
  async leituraGed(file: File): Promise<LeituraGedResultado> {
    const fd = new FormData()
    fd.append('arquivo', file, file.name)

    const res = await fetch(
      `${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/documentos/leitura`,
      {
        method: 'POST',
        headers: {
          Authorization: pb.authStore.token,
        },
        body: fd,
      },
    )

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(
        err.mensagem || err.error || `Erro HTTP ${res.status} na leitura do documento`,
      )
    }

    return res.json()
  },

  async update(id: string, data: Partial<Documento>, _tenantId?: string) {
    return pb.collection('documentos').update<Documento>(id, data)
  },

  async delete(id: string, _tenantId?: string) {
    return pb.collection('documentos').delete(id)
  },

  getFileUrl(record: Documento, filename: string) {
    return pb.files.getURL(record, filename)
  },
}
