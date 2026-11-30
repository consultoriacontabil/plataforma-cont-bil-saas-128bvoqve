import pb from '@/lib/pocketbase/client'

/**
 * Painel de saúde da ponte ELLIZA → Rumo (contrato docs/contrato-integracao-elliza.md).
 * Fontes: elliza_agente_externo_chaves (status da chave, último acesso),
 * elliza_comandos (pendências por status), elliza_perfil, elliza_diretivas,
 * sops (checklist de automações semeadas) e mapeamento_contabil.
 */

export interface ChaveAgenteRecord {
  id: string
  nome: string
  identificador_agente: string
  tipo_integracao: string
  status: string
  permite_execucao: boolean
  permite_evidencia: boolean
  limitar_areas_json: string[]
  total_tarefas_executadas: number
  ultimo_acesso_em: string
  ultima_busca_em: string
  ip_origem_recente: string
  api_key_prefixo: string
}

export interface ComandoEllizaRecord {
  id: string
  tipo: string
  status: string
  empresa_id: string
  nonce: string
  created: string
}

export interface SopPonteRecord {
  id: string
  codigo: string
  nome: string
  area: string
  versao: string
  agente_nome: string
  nivel_autonomia: string
  requer_aprovacao: boolean
  etapas_template_json: unknown[]
}

export interface DiretivaPonteRecord {
  id: string
  atividade: string
  nivel_autonomia: string
  ativo: boolean
  limite_diario: number
}

export interface PerfilPonteRecord {
  id: string
  nome_exibicao: string
  slug: string
  versao_motor: string
  status: string
  tipo_agente: string
  modo_operacao_padrao: string
}

export interface MapeamentoContabilRecord {
  id: string
  chave: string
  descricao: string
  conta_debito: string
  conta_credito: string
  observacao: string
}

export interface SaudePonte {
  chave: ChaveAgenteRecord | null
  comandos: ComandoEllizaRecord[]
  perfil: PerfilPonteRecord | null
  diretivas: DiretivaPonteRecord[]
  sops: SopPonteRecord[]
  mapeamentos: MapeamentoContabilRecord[]
}

const safeList = async <T>(
  collection: string,
  filter: string,
  sort = '-created',
  limit = 200,
): Promise<T[]> => {
  try {
    return await pb.collection(collection).getFullList<T>({ filter, sort, limit })
  } catch (err) {
    console.error(`[pontesElliza.${collection}]`, err)
    return []
  }
}

export const ponteEllizaService = {
  async carregarSaude(tenantId: string): Promise<SaudePonte> {
    if (!tenantId) {
      return {
        chave: null,
        comandos: [],
        perfil: null,
        diretivas: [],
        sops: [],
        mapeamentos: [],
      }
    }

    const tenantFilter = `tenant_id = "${tenantId}"`
    const [chaves, comandos, perfis, diretivas, sops, mapeamentos] = await Promise.all([
      safeList<ChaveAgenteRecord>('elliza_agente_externo_chaves', tenantFilter, '-created', 20),
      safeList<ComandoEllizaRecord>('elliza_comandos', tenantFilter, '-created', 50),
      safeList<PerfilPonteRecord>('elliza_perfil', tenantFilter, '-created', 1),
      safeList<DiretivaPonteRecord>('elliza_diretivas', tenantFilter, 'atividade', 100),
      safeList<SopPonteRecord>('sops', `${tenantFilter} && codigo ~ "SOP-ELZ"`, 'codigo', 100),
      safeList<MapeamentoContabilRecord>('mapeamento_contabil', tenantFilter, 'chave', 200),
    ])

    return {
      chave:
        chaves.find((c) => c.identificador_agente === 'elliza-rpa-desktop') || chaves[0] || null,
      comandos,
      perfil: perfis[0] || null,
      diretivas,
      sops,
      mapeamentos,
    }
  },

  /** Endpoint validado pelo robô: POST /backend/v1/elliza-agente/auth/validar */
  validarChaveEndpoint: () =>
    `${import.meta.env.VITE_POCKETBASE_URL}/backend/v1/elliza-agente/auth/validar`,
}
