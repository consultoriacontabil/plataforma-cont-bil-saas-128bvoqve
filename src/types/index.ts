import type { RecordModel } from 'pocketbase'
import type { ItemCheckPassoAbertura } from '@/lib/passosAberturaConfig'

export type { RecordModel }
export type { ItemCheckPassoAbertura }
export type UserRole =
  | 'administrador'
  | 'contador'
  | 'auxiliar'
  | 'consultor'
  | 'cliente'
  | 'elliza'
export type UserStatus = 'ativo' | 'convite_pendente'

export interface User extends RecordModel {
  name: string
  email: string
  avatar?: string
  email_notificacoes_prazo?: boolean
}

export interface OnboardingChecklistState {
  escritorio_dados?: boolean
  primeira_empresa?: boolean
  plano_contas?: boolean
  primeiro_usuario?: boolean
  convite_portal?: boolean
  ignorado?: boolean
}

export interface Tenant extends RecordModel {
  nome: string
  cnpj?: string
  plano: 'starter' | 'pro' | 'enterprise'
  ativo: boolean
  responsavel_tecnico?: string
  crc_responsavel?: string
  email_contato?: string
  endereco_completo?: string
  onboarding_checklist?: OnboardingChecklistState
}

export interface TenantMember extends RecordModel {
  user_id: string
  tenant_id: string
  perfil: UserRole
  status: UserStatus
  expand?: {
    user_id?: User
    tenant_id?: Tenant
  }
}

export type EmpresaRegime = 'simples_nacional' | 'lucro_presumido' | 'lucro_real' | 'mei'
export type EmpresaPorte = 'mei' | 'me' | 'epp' | 'demais'
export type EmpresaStatus = 'ativo' | 'inativo' | 'pendente' | 'encerrado'

export interface Empresa extends RecordModel {
  tenant_id: string
  razao_social: string
  nome_fantasia?: string
  cnpj: string
  inscricao_estadual?: string
  inscricao_municipal?: string
  regime_tributario?: EmpresaRegime
  porte?: EmpresaPorte
  data_abertura?: string
  cep?: string
  logradouro?: string
  numero?: string
  complemento?: string
  bairro?: string
  cidade?: string
  uf?: string
  pais?: string
  email?: string
  telefone?: string
  site?: string
  observacoes?: string
  status: EmpresaStatus
  excluida_em?: string
  autorizacao_acesso_ecac?: 'ativa' | 'em_analise' | 'vencida' | 'nao_solicitada'
  autorizacao_acesso_atualizada_em?: string
  autorizacao_acesso_observacao?: string
  // Campos Ficha Cadastral Completa
  tag?: string
  codigo_interno?: string
  percentual_contratual?: number
  codigo_externo?: string
  razao_social_2?: string
  razao_social_3?: string
  nire?: string
  cemail?: string
  naf_ecnpj?: string
  area_ocupada_m2?: string
  atuacao?: string
  unidade?: string
  unidade_auxiliar?: string
  atividade_descricao?: string
  segmento?: string
  subsegmento?: string
  natureza_juridica?: string
  capital_social?: number
  cnae_principal?: string
  cnaes_secundarios?: string
  fator_r_optante?: boolean
  fator_r_alteracao_automatica_prolabore?: boolean
  anexo_simples?: string
  tipo_de_nota?: string
  servicos_config_json?: any
  // Fase 1 ELLIZA (migration 0152)
  situacao_cadastral_rfb?: string
  situacao_cadastral_atualizada_em?: string
}

/** Tarefa interna do escritório (coleção tarefas_equipe, migration 0161 — Fatia 1 Makro). */
export type TarefaEquipeStatus = 'pendente' | 'em_andamento' | 'concluida'

export interface TarefaEquipe extends RecordModel {
  tenant_id: string
  titulo: string
  descricao?: string
  responsavel_id?: string
  empresa_id?: string
  vencimento?: string
  status: TarefaEquipeStatus
  prioridade?: 'baixa' | 'media' | 'alta'
  created: string
  updated: string
  expand?: {
    responsavel_id?: RecordModel & { name?: string; email?: string; avatar?: string }
    empresa_id?: RecordModel & { razao_social?: string; nome_fantasia?: string; cnpj?: string }
  }
}

/** Obrigação padrão por perfil de empresa (coleção agenda_tributaria, migration 0161 — Fatia 1 Makro). */
export interface AgendaTributaria extends RecordModel {
  tenant_id: string
  codigo: string
  perfil: EmpresaRegime | 'todas'
  obrigacao: string
  departamento: string
  vencimento_dia?: number
  periodicidade: 'mensal' | 'trimestral' | 'anual'
  mes_referencia?: number
  observacao?: string
  created: string
  updated: string
}

/** Certidão da Fase 1 ELLIZA (coleção elliza_certidoes, migration 0152). */
export interface CertidaoElliza extends RecordModel {
  tenant_id: string
  empresa_id: string
  comando_id?: string
  tipo_certidao: 'cnd_federal' | 'cnd_estadual' | 'cnd_municipal' | 'cndt' | 'comprovante_cnpj'
  situacao: 'negativa' | 'positiva' | 'positiva_com_efeitos'
  data_emissao?: string
  data_validade?: string
  pdf_url?: string
  pdf_sha256?: string
  documento_id?: string
  uf?: string
  deduplicado?: boolean
  protocolo?: string
  created: string
  updated: string
  expand?: {
    documento_id?: RecordModel & { arquivo?: string; metadados_json?: Record<string, unknown> }
  }
}

export type ExclusaoBackupStatus = 'retido' | 'purgado' | 'restaurado'

export interface ExclusaoEmpresaBackupRecord extends RecordModel {
  tenant_id: string
  empresa_id: string
  razao_social: string
  cnpj: string
  dados_json?: Record<string, any[]>
  total_registros?: number
  tamanho_bytes?: number
  criado_por?: string
  criado_em?: string
  purga_em?: string
  status: ExclusaoBackupStatus
  restaurado_em?: string
  restaurado_por?: string
  purgado_em?: string
  expand?: {
    criado_por?: User
    restaurado_por?: User
  }
}

// === Módulo Sistema de Backup Independente ===
export type BackupExecucaoTipo = 'agendado' | 'manual' | 'ged_lote'
export type BackupExecucaoStatus = 'sucesso' | 'parcial' | 'falhou'

export interface BackupExecucaoRecord extends RecordModel {
  tenant_id: string
  data_execucao: string
  tipo: BackupExecucaoTipo
  status: BackupExecucaoStatus
  tamanho_estimado_bytes?: number
  contagem_registros?: Record<string, number>
  colecoes_exportadas?: string[]
  colecoes_com_erro?: string[]
  total_documentos_ged?: number
  executado_por?: string
  mensagem?: string
  erro_detalhe?: string
  retencao_dias?: number
  snapshot_json?: any
  expand?: {
    executado_por?: User
  }
}

export interface DocumentoGedManifestItem {
  id: string
  nome_arquivo: string
  arquivo_storage: string
  tipo: string
  status: string
  created: string
  empresa_id: string
  empresa_razao: string
  empresa_cnpj: string
}

export type DocumentoTipo =
  | 'contrato_social'
  | 'alteracao_contratual'
  | 'fatura'
  | 'nota_fiscal'
  | 'procuracoes'
  | 'relatorios'
  | 'extrato_bancario'
  | 'fatura_cartao'
  | 'maquininha'
  | 'credito'
  | 'outros'
export type DocumentoStatus = 'pendente' | 'processado' | 'rejeitado'

export type OrigemDocumentoGed =
  | 'upload_manual'
  | 'busca_sefaz'
  | 'integracao_rfb'
  | 'sistema'
  | 'link_publico'

export type ConfiancaLeituraGed = 'alta' | 'media' | 'baixa'

export type FonteSugestaoGed = 'conteudo' | 'nome_arquivo'

export type LeituraStatusGed = 'pendente' | 'lido' | 'erro_leitura'

export interface Documento extends RecordModel {
  tenant_id: string
  empresa_id: string
  nome_arquivo: string
  tipo: DocumentoTipo
  status: DocumentoStatus
  observacoes?: string
  arquivo?: string
  origem_documento?: OrigemDocumentoGed
  chave_acesso_nfe?: string
  usuario_upload_id: string
  data_upload: string
  /** Leitura inteligente do GED (migration 0171) */
  empresa_sugerida?: string
  empresa_confianca?: ConfiancaLeituraGed
  empresa_sugerida_fonte?: FonteSugestaoGed
  leitura_status?: LeituraStatusGed
  leitura_metodo?: 'toMarkdown' | 'bytes' | 'nome_arquivo' | 'nenhum'
  leitura_aviso?: string
  leitura_cnpjs?: string
  competencia_sugerida?: string
  expand?: {
    empresa_id?: Empresa
    usuario_upload_id?: User
    empresa_sugerida?: Empresa
  }
}

export type StatusPedidoDocumento = 'pendente' | 'parcialmente_atendido' | 'atendido' | 'cancelado'

export type StatusItemPedidoDocumento = 'solicitado' | 'recebido' | 'nao_enviado'

export interface ItemStatusPedidoDocumento {
  id: string
  tipo: 'extratos' | 'cartoes' | 'maquininhas' | 'credito'
  detalhe: string
  status: StatusItemPedidoDocumento
  documento_ged_id?: string
  recebido_em?: string
  nome_arquivo?: string
  banco_conta_id?: string
  plataforma?: string
}

export interface PedidoDocumentoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  competencia: string // MM/AAAA
  token_publico: string
  status: StatusPedidoDocumento
  tipos_solicitados: string[]
  itens_status: ItemStatusPedidoDocumento[]
  link_expira_em?: string
  ultimo_envio_whatsapp_em?: string
  observacoes?: string
  criado_por?: string
  expand?: {
    empresa?: Empresa
    criado_por?: User
  }
}

export type WorkflowTipo =
  | 'abertura_empresa'
  | 'alteracao_contratual'
  | 'envio_obrigacao'
  | 'revisao_documento'
  | 'outros'
export type WorkflowPrioridade = 'alta' | 'media' | 'baixa'
export type WorkflowStatus = 'pendente' | 'em_andamento' | 'concluido' | 'cancelado'

export interface Workflow extends RecordModel {
  tenant_id: string
  empresa_id?: string
  tipo: WorkflowTipo
  titulo: string
  descricao?: string
  prioridade: WorkflowPrioridade
  status: WorkflowStatus
  prazo?: string
  atribuido_id?: string
  criado_por_id: string
  expand?: {
    empresa_id?: Empresa
    atribuido_id?: User
    criado_por_id?: User
  }
}

export interface WorkflowActivity extends RecordModel {
  tenant_id: string
  workflow_id: string
  usuario_id: string
  acao: string
  comentario?: string
  data_atividade: string
  expand?: {
    usuario_id?: User
  }
}

export type FiscalTipoObrigacao =
  | 'ecf'
  | 'ecd'
  | 'efd_contribuicoes'
  | 'dctf'
  | 'gia'
  | 'pis_cofins'
  | 'icms'
  | 'iss'
export type FiscalStatus = 'pendente' | 'em_andamento' | 'entregue' | 'aprovado' | 'rejeitado'

export interface FiscalRecord extends RecordModel {
  tenant_id: string
  empresa_id: string
  tipo_obrigacao: FiscalTipoObrigacao
  periodo_apuracao: string
  status: FiscalStatus
  data_entrega?: string
  recibo_arquivo?: string
  observacoes?: string
  responsavel_id?: string
  expand?: {
    empresa_id?: Empresa
    responsavel_id?: User
  }
}

export interface AuditLogRecord extends RecordModel {
  tenant_id: string
  usuario_id?: string
  acao: string
  entidade_tipo: string
  entidade_id: string
  detalhes?: string
  data_evento: string
  expand?: {
    usuario_id?: User
  }
}

export interface AgentConversationRecord extends RecordModel {
  tenant_id: string
  user_id: string
  titulo: string
  resumo?: string
}

export interface AgentMessageRecord extends RecordModel {
  tenant_id: string
  conversation_id: string
  user_id: string
  role: 'user' | 'agent'
  conteudo: string
}

export type ObrigacaoTipo =
  | 'DAS'
  | 'SPED'
  | 'GFIP'
  | 'DIRF'
  | 'EFD'
  | 'DARF'
  | 'FGTS'
  | 'INSS'
  | 'DCTF'
  | 'DMED'
  | 'GIA'
  | 'OUTROS'

export type ObrigacaoStatus = 'pendente' | 'em_andamento' | 'entregue' | 'atrasada' | 'cancelada'

export interface ObrigacaoRecord extends RecordModel {
  tenant_id: string
  empresa_id: string
  tipo: ObrigacaoTipo
  competencia: string
  vencimento: string
  status: ObrigacaoStatus
  responsavel_id?: string
  valor?: number
  observacoes?: string
  anexo?: string
  data_entrega?: string
  exige_certificado?: boolean
  expand?: {
    empresa_id?: Empresa
    responsavel_id?: User
  }
}

// === Módulo Certificado Digital ===
export type TipoCertificadoDigital = 'a1' | 'a3'
export type StatusCertificadoDigital = 'ativo' | 'expirado' | 'revogado'

export interface CertificadoDigitalRecord extends RecordModel {
  tenant_id: string
  empresa: string
  tipo: TipoCertificadoDigital
  titular: string
  numero_serie?: string
  emissor: string
  validade: string
  arquivo_pfx?: string
  senha?: string
  status: StatusCertificadoDigital
  observacoes?: string
  expand?: {
    empresa?: Empresa
  }
}

// === Módulo Monitor de Regularidade (Certidões CND/CPEN & E-CAC) ===
export type TipoCertidao =
  | 'receita_pgfn_cnd'
  | 'receita_pgfn_cpen'
  | 'fgts_crf'
  | 'estadual'
  | 'municipal'
  | 'trabalhista_cndt'

export type StatusCertidao = 'valida' | 'pendente_emissao' | 'vencida' | 'positiva_sem_efeito'

export type OrigemCertidao = 'manual' | 'automatica'

export interface CertidaoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  tipo: TipoCertidao
  status: StatusCertidao
  numero_controle?: string
  data_emissao?: string
  data_validade: string
  arquivo_pdf?: string
  origem: OrigemCertidao
  observacoes?: string
  expand?: {
    empresa?: Empresa
  }
}

export type TipoComunicacaoEcac =
  | 'intimacao_fiscal'
  | 'notificacao_lancamento'
  | 'pendencia_cadastral'
  | 'exclusao_simples'
  | 'cobranca_parcelamento'
  | 'aviso_geral'

export type CriticidadeEcac = 'baixa' | 'media' | 'alta'
export type OrigemCapturaEcac = 'manual_supervisionado' | 'automatica_conector'

export interface EcacComunicacaoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  tipo: TipoComunicacaoEcac
  assunto: string
  conteudo?: string
  data_comunicacao: string
  data_limite_resposta?: string
  lida: boolean
  criticidade: CriticidadeEcac
  anexo?: string
  numero_processo?: string
  origem_captura?: OrigemCapturaEcac
  identificador_rfb?: string
  expand?: {
    empresa?: Empresa
  }
}

export type NotificacaoTipo =
  | 'prazo_proximo'
  | 'atrasada'
  | 'workflow_status'
  | 'documento_rejeitado'
  | 'sistema'

export interface NotificacaoRecord extends RecordModel {
  tenant_id: string
  usuario_destino_id?: string
  titulo: string
  mensagem: string
  tipo: NotificacaoTipo
  link?: string
  lida: boolean
}

// === Módulo Contábil (P1) ===
export type ContaTipo = 'ativo' | 'passivo' | 'patrimonio' | 'receita' | 'despesa'

export interface ContaContabil extends RecordModel {
  tenant_id: string
  codigo: string
  nome: string
  tipo: ContaTipo
  nivel: number
  pai?: string
  ativa: boolean
  expand?: {
    pai?: ContaContabil
  }
}

export type LancamentoTipo = 'debito' | 'credito'
export type LancamentoStatus = 'rascunho' | 'confirmado'

export type LancamentoOrigem =
  | 'manual'
  | 'folha'
  | 'fiscal'
  | 'financeiro'
  | 'importacao'
  | 'sistema'

export interface LancamentoContabil extends RecordModel {
  tenant_id: string
  empresa: string
  data: string
  tipo: LancamentoTipo
  conta_contabil: string
  contrapartida?: string
  valor: number
  historico: string
  documento?: string
  competencia: string
  status: LancamentoStatus
  lote_id?: string
  origem?: LancamentoOrigem
  criado_por?: string
  expand?: {
    empresa?: Empresa
    conta_contabil?: ContaContabil
    contrapartida?: ContaContabil
    documento?: Documento
    criado_por?: User
  }
}

export interface BalanceteItem {
  id: string
  codigo: string
  nome: string
  tipo: ContaTipo
  nivel: number
  pai?: string
  isSintetica: boolean
  saldoAnterior: number
  debitos: number
  creditos: number
  saldoAtual: number
}

// === Módulo Departamento Pessoal (DP - P1) ===
export type FuncionarioTipo = 'clt' | 'pj' | 'estagio'
export type FuncionarioStatus = 'ativo' | 'demitido' | 'ferias' | 'afastado'

export type GrauInstrucaoEsocial =
  | 'fundamental_incompleto'
  | 'fundamental_completo'
  | 'medio_incompleto'
  | 'medio_completo'
  | 'superior_incompleto'
  | 'superior_completo'
  | 'pos_graduacao'
  | 'mestrado'
  | 'doutorado'

export type RacaCorEsocial = 'branca' | 'preta' | 'parda' | 'amarela' | 'indigena' | 'nao_informado'

export type EstadoCivilEsocial =
  | 'solteiro'
  | 'casado'
  | 'divorciado'
  | 'viuvo'
  | 'uniao_estavel'
  | 'outro'

export interface Funcionario extends RecordModel {
  tenant_id: string
  empresa: string
  nome_completo: string
  cpf: string
  cargo: string
  data_admissao: string
  data_demissao?: string
  salario: number
  tipo: FuncionarioTipo
  status: FuncionarioStatus
  centro_custo?: string
  // Campos e-Social
  nis_pis?: string
  ctps_numero?: string
  ctps_serie?: string
  ctps_uf?: string
  cbo?: string
  grau_instrucao?: GrauInstrucaoEsocial
  raca_cor?: RacaCorEsocial
  estado_civil?: EstadoCivilEsocial
  sexo?: 'M' | 'F'
  data_nascimento?: string
  nome_mae?: string
  pcd?: boolean
  tipo_deficiencia?: string
  dependentes_irrf?: number
  regime_tributario_trabalhador?: string
  categoria_trabalhador?: string
  matricula_esocial?: string
  token_acesso_publico?: string
  primeiro_acesso_realizado?: boolean
  ultimo_acesso_portal?: string
  expand?: {
    empresa?: Empresa
  }
}

// === Módulo Portal do Empregado ===
export interface PortalEmpregadoAcessoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  funcionario_id: string
  cpf: string
  nome_colaborador: string
  telefone_whatsapp?: string
  token_acesso: string
  codigo_temporario?: string
  senha_hash?: string
  primeiro_acesso_realizado?: boolean
  ativo?: boolean
  ultimo_acesso?: string
  expira_em?: string
  expand?: {
    empresa?: Empresa
    funcionario_id?: Funcionario
  }
}

// === e-Social Tipos & Entidades ===
export type EsocialEventoTipo =
  | 'S-1200'
  | 'S-1210'
  | 'S-1298'
  | 'S-1299'
  | 'S-2200'
  | 'S-2205'
  | 'S-2230'
  | 'S-2299'

export type EsocialEventoStatus =
  | 'pendente'
  | 'pronto'
  | 'validado'
  | 'transmitido'
  | 'rejeitado'
  | 'fechado'

export type EsocialAmbiente = 'producao' | 'producao_restrita' | 'homologacao'
export type EsocialLayoutVersao = 'v_s1_0' | 'v_s1_1' | 'v_s1_2'

export interface EsocialErroValidacao {
  campo: string
  mensagem: string
  acao: string
}

export interface EsocialDiagnosticoCredenciais {
  certificado_ok: boolean
  certificado_emissor?: string
  certificado_validade?: string
  certificado_dias_restantes?: number
  senha_ok: boolean
  ambiente_comunicacao: EsocialAmbiente
  transmissor_valido: boolean
  transmissor_cnpj_cpf?: string
  modo_operacao: 'supervisao' | 'producao'
  status_geral: string
  detalhes: {
    item: string
    sucesso: boolean
    mensagem: string
  }[]
}

export interface EsocialConfigRecord extends RecordModel {
  tenant_id: string
  empresa: string
  ambiente: EsocialAmbiente
  certificado_a1?: string
  senha_certificado?: string
  transmissor_cnpj?: string
  transmissor_cpf?: string
  tipo_inscricao?: 'cnpj' | 'cpf'
  versao_layout?: EsocialLayoutVersao
  modo_operacao?: 'supervisao' | 'producao'
  status_conexao?: 'apto' | 'pendente' | 'erro_credenciais'
  auto_gerar_eventos?: boolean
  ultimo_diagnostico_json?: EsocialDiagnosticoCredenciais | Record<string, unknown>
  ultima_verificacao_em?: string
  expand?: {
    empresa?: Empresa
    certificado_a1?: CertificadoDigitalRecord
  }
}

export interface EsocialEventoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  funcionario?: string
  tipo_evento: EsocialEventoTipo
  competencia?: string
  status: EsocialEventoStatus
  identificador_evento?: string
  prazo_legal?: string
  xml_gerado?: string
  erros_validacao?: EsocialErroValidacao[]
  protocolo_envio?: string
  recibo_entrega?: string
  data_transmissao?: string
  duracao_transmissao_ms?: number
  modo_envio?: 'supervisao' | 'producao'
  resposta_governo_json?: Record<string, unknown>
  motivo_reabertura?: string
  justificativa?: string
  expand?: {
    empresa?: Empresa
    funcionario?: Funcionario
  }
}

export interface ItemRubrica {
  descricao: string
  valor: number
  codigo?: string
  rubrica_esocial?: string
  tipo?: 'provento' | 'desconto' | 'informativo'
  quantidade?: number
  unidade?: string
  aliquota_percentual?: number
  referencia?: string
}

export type VerbaTipo = 'provento' | 'desconto'
export type VerbaUnidade = 'horas' | 'dias' | 'valor_fixo' | 'percentual'

export interface VerbaCatalogoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  codigo: string
  descricao: string
  tipo: VerbaTipo
  rubrica_esocial: string
  unidade: VerbaUnidade
  valor_padrao?: number
  incide_inss: boolean
  incide_irrf: boolean
  incide_fgts: boolean
  integra_salario_contrib: boolean
  reflexo_dsr: boolean
  reflexo_ferias_13: boolean
  ativo: boolean
  observacoes?: string
  expand?: {
    empresa?: Empresa
  }
}

export interface AlertaConformidadeClt {
  tipo: 'aviso' | 'infracao' | 'informativo'
  regra: string
  mensagem: string
  sugestao?: string
}

export interface VerbaLancamentoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  funcionario: string
  verba: string
  competencia: string
  quantidade?: number
  aliquota_percentual?: number
  valor_calculado: number
  referencia_detalhe?: string
  alertas_clt?: AlertaConformidadeClt[]
  expand?: {
    empresa?: Empresa
    funcionario?: Funcionario
    verba?: VerbaCatalogoRecord
  }
}

export type FolhaPagamentoStatus = 'rascunho' | 'processada' | 'paga'

export interface FolhaPagamento extends RecordModel {
  tenant_id: string
  empresa: string
  funcionario: string
  competencia: string
  salario_base: number
  proventos?: ItemRubrica[] | string
  descontos?: ItemRubrica[] | string
  inss: number
  irrf: number
  fgts: number
  total_liquido: number
  status: FolhaPagamentoStatus
  pago_em?: string
  expand?: {
    empresa?: Empresa
    funcionario?: Funcionario
  }
}

export type EventoDpTipo = 'admissao' | 'demissao' | 'ferias' | 'afastado' | 'alteracao_salarial'

// === Módulo DP: Sócios, Pró-Labore & Distribuição de Lucros (Fator R) ===
export type SocioStatus = 'ativo' | 'afastado' | 'desligado'
export type ProLaboreLancamentoStatus =
  | 'rascunho'
  | 'calculado'
  | 'em_conferencia'
  | 'aprovado'
  | 'pago'
export type DistribuicaoLucroStatus =
  | 'aguardando_fechamento'
  | 'calculado'
  | 'pago'
  | 'isento_sem_saldo'
export type FatorRAlertaTipo =
  | 'cruzamento_fator_r_28'
  | 'limite_teto_inss'
  | 'faixa_irrf_alterada'
  | 'faturamento_insuficiente'
  | 'otimizacao_recomendada'
  | 'informativo'
export type FatorRAlertaSeveridade = 'baixa' | 'media' | 'alta' | 'critica'

export interface SocioRecord extends RecordModel {
  tenant_id: string
  empresa: string
  nome_completo: string
  cpf: string
  email?: string
  telefone?: string
  cargo_funcao: string
  percentual_participacao: number
  quantidade_quotas?: number
  valor_participacao?: number
  pro_labore_definido?: number
  data_inicio: string
  data_saida?: string
  is_contribuinte_individual?: boolean
  optante_distribuicao_lucros?: boolean
  dependentes_irrf?: number
  banco?: string
  agencia?: string
  conta?: string
  chave_pix?: string
  status: SocioStatus
  funcionario_vinculado?: string
  observacoes?: string
  // Campos Ficha Cadastral Completa
  data_nascimento?: string
  rg?: string
  data_expedicao_rg?: string
  orgao_expedicao_rg?: string
  uf_expedicao_rg?: string
  naturalidade?: string
  uf_nascimento?: string
  estado_civil?: string
  regime_bens?: string
  titulo_eleitor?: string
  recibo_irpf?: string
  registro_spc?: string
  nacionalidade?: string
  cep_endereco?: string
  logradouro_endereco?: string
  numero_endereco?: string
  complemento_endereco?: string
  bairro_endereco?: string
  cidade_endereco?: string
  uf_endereco?: string
  serie_gv_scr?: string
  serie_gvr_scr?: string
  senha_govbr?: string
  documentos_socios_json?: Array<{
    id?: string
    nome: string
    tipo?: string
    data_upload?: string
    url?: string
  }>
  expand?: {
    empresa?: Empresa
    funcionario_vinculado?: Funcionario
  }
}

export interface ProLaboreLancamentoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  socio: string
  competencia: string
  valor_bruto: number
  base_inss: number
  aliquota_inss: number
  inss_retido: number
  atingiu_teto_inss: boolean
  base_irrf: number
  aliquota_irrf: number
  parcela_deduzir_irrf: number
  irrf_retido: number
  deducao_simplificada_usada: boolean
  valor_liquido: number
  distribuicao_lucro_valor?: number
  distribuicao_status: DistribuicaoLucroStatus
  distribuicao_base_legal?: string
  status: ProLaboreLancamentoStatus
  pago_em?: string
  guia_darf_gerada?: boolean
  numero_recibo?: string
  hash_evidencia?: string
  observacoes?: string
  expand?: {
    empresa?: Empresa
    socio?: SocioRecord
  }
}

export interface ProLaboreFatorRAlertaRecord extends RecordModel {
  tenant_id: string
  empresa: string
  competencia: string
  tipo_alerta: FatorRAlertaTipo
  titulo: string
  mensagem: string
  rbt12?: number
  folha12?: number
  fator_r_atual?: number
  fator_r_projetado?: number
  enquadramento_anterior?: string
  enquadramento_novo?: string
  severidade: FatorRAlertaSeveridade
  resolvido?: boolean
  resolvido_em?: string
  resolvido_por?: string
  processo_id?: string
  acao_recomendada?: string
  expand?: {
    empresa?: Empresa
  }
}

export interface EventoDp extends RecordModel {
  tenant_id: string
  empresa: string
  funcionario: string
  tipo: EventoDpTipo
  data_evento: string
  descricao: string
  anexo?: string
  expand?: {
    empresa?: Empresa
    funcionario?: Funcionario
    anexo?: Documento
  }
}

// === Módulo Portal do Cliente ===
export interface PortalAcesso extends RecordModel {
  tenant_id: string
  empresa: string
  email: string
  nome_contato: string
  user?: string
  ativo: boolean
  expand?: {
    empresa?: Empresa
    user?: User
  }
}

// === Envio Ativo por WhatsApp & Preferências ===
export type WhatsAppEnvioTipo =
  | 'aviso'
  | 'guia'
  | 'demonstrativo'
  | 'previa'
  | 'documento'
  | 'cobranca'
  | 'teste'
export type WhatsAppEnvioStatus =
  | 'fila'
  | 'aguardando_credenciais'
  | 'enviado'
  | 'falhou'
  | 'cancelado'
export type WhatsAppEnvioOrigem = 'manual' | 'elliza' | 'agendador'

export interface WhatsAppNotificacoesAutorizadasRecord extends RecordModel {
  tenant_id: string
  empresa: string
  telefone_destinatario?: string
  permitir_avisos?: boolean
  permitir_guias?: boolean
  permitir_previas?: boolean
  permitir_demonstrativos?: boolean
  permitir_documentos?: boolean
  permitir_cobrancas?: boolean
  ativo?: boolean
  observacoes?: string
  expand?: {
    empresa?: Empresa
  }
}

// === Cobranças por Boleto / PIX ===
export type CobrancaTipo = 'pix' | 'boleto'
export type CobrancaStatus = 'pendente' | 'pago' | 'cancelado' | 'vencido'

export interface CobrancaRecord extends RecordModel {
  tenant_id: string
  empresa: string
  tipo: CobrancaTipo
  descricao: string
  competencia?: string
  valor: number
  vencimento: string
  status: CobrancaStatus
  chave_pix?: string
  beneficiario_nome?: string
  codigo_barras?: string
  payload_pix?: string
  link_boleto?: string
  whatsapp_envio_id?: string
  recorrencia_id?: string
  lembretes_enviados?: string[]
  pago_em?: string
  pago_valor?: number
  observacoes?: string
  expand?: {
    empresa?: Empresa
    whatsapp_envio_id?: WhatsAppEnvioRecord
    recorrencia_id?: CobrancaRecorrenteRecord
  }
}

// === Cobranças Recorrentes (Mensalidades Automáticas) ===
export interface CobrancaRecorrenteRecord extends RecordModel {
  tenant_id: string
  empresa: string
  descricao: string
  valor: number
  dia_do_mes: number
  dia_vencimento: number
  meio: CobrancaTipo
  chave_pix?: string
  beneficiario_nome?: string
  autorizar_envio_whatsapp?: boolean
  ativo: boolean
  ultima_competencia_gerada?: string
  proxima_geracao?: string
  observacoes?: string
  expand?: {
    empresa?: Empresa
  }
}

// === Diretivas Operacionais & Autonomia ELLIZA ===
export type EllizaAtividade =
  | 'folha_dp'
  | 'fiscal_apuracao'
  | 'contabil_lancamentos'
  | 'obrigacoes_transmissao'
  | 'whatsapp_envio'
  | 'cobranca'
  | 'atendimento'

export type EllizaNivelAutonomia = 'somente_leitura' | 'executar_com_aprovacao' | 'autonomo'

export type EllizaPerfilStatus = 'ativo' | 'pausado' | 'manutencao'
export type EllizaTipoAgente = 'hiperautomacao_247' | 'assistente_cognitivo' | 'servico_integrado'
export type EllizaModoPadrao = 'supervisao_humana' | 'autonomia_assistida' | 'autonomo_diretivas'

export interface EllizaPerfilRecord extends RecordModel {
  tenant_id: string
  nome_exibicao: string
  slug: string
  versao_motor?: string
  status: EllizaPerfilStatus
  tipo_agente: EllizaTipoAgente
  descricao?: string
  modo_operacao_padrao: EllizaModoPadrao
  configuracoes_json?: Record<string, unknown>
  ultimo_ciclo_em?: string
  expand?: {
    tenant_id?: Tenant
  }
}

export interface EllizaDiretivaRecord extends RecordModel {
  tenant_id: string
  perfil_elliza?: string
  atividade: EllizaAtividade
  nivel_autonomia: EllizaNivelAutonomia
  ativo: boolean
  janela_inicio?: string
  janela_fim?: string
  limite_diario?: number
  observacoes?: string
}

export type EllizaAprovacaoStatus = 'pendente' | 'aprovado' | 'rejeitado' | 'executado' | 'falhou'

export interface EllizaAprovacaoRecord extends RecordModel {
  tenant_id: string
  atividade: EllizaAtividade
  titulo: string
  descricao?: string
  entidade_tipo?: string
  entidade_id?: string
  payload_acao?: Record<string, unknown>
  status: EllizaAprovacaoStatus
  aprovado_por?: string
  decidido_em?: string
  justificativa?: string
  resultado_execucao?: string
  expand?: {
    aprovado_por?: User
  }
}

export interface WhatsAppEnvioRecord extends RecordModel {
  tenant_id: string
  empresa: string
  tipo: WhatsAppEnvioTipo
  referencia?: string
  destinatario: string
  mensagem: string
  status: WhatsAppEnvioStatus
  origem: WhatsAppEnvioOrigem
  erro?: string
  detalhes_json?: Record<string, unknown>
  expand?: {
    empresa?: Empresa
  }
}

// === Módulo Fecho Contábil Automático ===
export type MapeamentoOrigem = 'obrigacao' | 'documento'

export interface MapeamentoContabil extends RecordModel {
  tenant_id: string
  origem: MapeamentoOrigem
  chave: string
  descricao?: string
  conta_debito: string
  conta_credito: string
  expand?: {
    conta_debito?: ContaContabil
    conta_credito?: ContaContabil
  }
}

// === Módulo Patrimônio (P2) ===
export type AtivoCategoria =
  | 'maquinas_equipamentos'
  | 'veiculos'
  | 'moveis_utensilios'
  | 'computadores_ti'
  | 'instalacoes_imoveis'
  | 'outros'

export type AtivoStatus = 'ativo' | 'depreciado' | 'baixado'

export interface AtivoPatrimonial extends RecordModel {
  tenant_id: string
  empresa: string
  descricao: string
  categoria: AtivoCategoria
  numero_nf?: string
  fornecedor?: string
  data_aquisicao: string
  valor_aquisicao: number
  valor_residual: number
  taxa_depreciacao_anual: number
  vida_util_meses?: number
  conta_ativo: string
  conta_depreciacao_acumulada?: string
  conta_despesa_depreciacao?: string
  status: AtivoStatus
  depreciacao_acumulada_calculada?: number
  ultima_competencia_depreciada?: string
  setor_localizacao?: string
  filial_unidade?: string
  responsavel_bem?: string
  observacoes?: string
  expand?: {
    empresa?: Empresa
    conta_ativo?: ContaContabil
    conta_depreciacao_acumulada?: ContaContabil
    conta_despesa_depreciacao?: ContaContabil
  }
}

export interface PatrimonioTransferenciaRecord extends RecordModel {
  tenant_id: string
  empresa: string
  ativo: string
  data_transferencia: string
  origem_setor?: string
  origem_filial?: string
  origem_responsavel?: string
  destino_setor: string
  destino_filial?: string
  destino_responsavel: string
  motivo?: string
  observacao?: string
  usuario_id?: string
  expand?: {
    empresa?: Empresa
    ativo?: AtivoPatrimonial
    usuario_id?: User
  }
}

export type TipoBaixaAtivo = 'venda' | 'obsolescencia' | 'sucata' | 'perda'

export interface BaixaAtivoRecord extends RecordModel {
  tenant_id: string
  ativo: string
  empresa: string
  tipo_baixa: TipoBaixaAtivo
  data_baixa: string
  valor_venda?: number
  valor_contabil_residual?: number
  ganho_perda?: number
  lote_contabil_id?: string
  motivo?: string
  usuario_id?: string
  expand?: {
    ativo?: AtivoPatrimonial
    empresa?: Empresa
    usuario_id?: User
  }
}

// === Módulo Fecho Mensal ===
export type FechamentoStatus = 'aberto' | 'em_andamento' | 'fechado'

export interface FechamentoCompetenciaRecord extends RecordModel {
  tenant_id: string
  empresa: string
  competencia: string
  status: FechamentoStatus
  data_fechamento?: string
  fechado_por?: string
  observacoes?: string
  reaberto_em?: string
  reaberto_por?: string
  motivo_reabertura?: string
  expand?: {
    empresa?: Empresa
    fechado_por?: User
    reaberto_por?: User
  }
}

export interface FechamentoChecklistItemRecord extends RecordModel {
  tenant_id: string
  fechamento: string
  empresa: string
  competencia: string
  codigo_item: string
  titulo: string
  descricao?: string
  ordem: number
  obrigatorio: boolean
  concluido: boolean
  concluido_em?: string
  responsavel?: string
  status_automatico?: string
  detalhe_automatico?: string
  expand?: {
    fechamento?: FechamentoCompetenciaRecord
    empresa?: Empresa
    responsavel?: User
  }
}

// === Relatórios Contábeis (DRE e Balanço) ===
export interface DRELinha {
  id: string
  codigo: string
  descricao: string
  nivel: number
  tipo: 'grupo' | 'conta' | 'totalizador' | 'resultado'
  valor: number
  destaque?: boolean
  negativo?: boolean
}

export interface BalancoGrupo {
  titulo: string
  tipo: 'ativo' | 'passivo' | 'patrimonio'
  total: number
  subgrupos: {
    nome: string
    codigo: string
    saldo: number
    contas: {
      codigo: string
      nome: string
      saldo: number
    }[]
  }[]
}

// === Módulo Financeiro (P1/P2) ===
export interface ContaBancariaRecord extends RecordModel {
  tenant_id: string
  empresa: string
  banco: string
  agencia: string
  conta: string
  saldo_inicial: number
  saldo_atual?: number
  ativa: boolean
  conta_contabil?: string
  expand?: {
    empresa?: Empresa
    conta_contabil?: ContaContabil
  }
}

export type ContaFinanceiraTipo = 'pagar' | 'receber'
export type ContaFinanceiraStatus = 'pendente' | 'pago' | 'atrasado' | 'cancelado'

export interface ContaFinanceiraRecord extends RecordModel {
  tenant_id: string
  empresa: string
  tipo: ContaFinanceiraTipo
  pessoa: string
  descricao: string
  documento_ref?: string
  categoria?: string
  valor: number
  data_emissao: string
  data_vencimento: string
  data_pagamento?: string
  status: ContaFinanceiraStatus
  conta_bancaria?: string
  lote_contabil_id?: string
  observacoes?: string
  expand?: {
    empresa?: Empresa
    categoria?: ContaContabil
    conta_bancaria?: ContaBancariaRecord
  }
}

export type ExtratoTransacaoTipo = 'credito' | 'debito'
export type ExtratoTransacaoStatus = 'pendente' | 'conciliado' | 'ignorado'

export interface ExtratoBancarioRecord extends RecordModel {
  tenant_id: string
  conta_bancaria: string
  empresa: string
  data: string
  descricao: string
  documento_numero?: string
  valor: number
  tipo_transacao: ExtratoTransacaoTipo
  status: ExtratoTransacaoStatus
  titulo_conciliado?: string
  lote_contabil_id?: string
  conciliado_em?: string
  conciliado_por?: string
  expand?: {
    conta_bancaria?: ContaBancariaRecord
    empresa?: Empresa
    titulo_conciliado?: ContaFinanceiraRecord
    conciliado_por?: User
  }
}

// === Integrações Bancárias & Importação Automática ===
export type IntegracaoModo = 'manual' | 'automatico'
export type IntegracaoFrequencia = 'diaria' | 'semanal'
export type IntegracaoFonteTipo = 'email' | 'pasta_sftp' | 'webhook_simulado' | 'arquivo_agendado'
export type IntegracaoStatus = 'ativo' | 'pausado' | 'erro'
export type IntegracaoLogStatus = 'sucesso' | 'aviso' | 'falha'

export interface IntegracaoBancariaRecord extends RecordModel {
  tenant_id: string
  empresa: string
  conta_bancaria: string
  modo: IntegracaoModo
  frequencia: IntegracaoFrequencia
  fonte_tipo: IntegracaoFonteTipo
  fonte_identificador: string
  status: IntegracaoStatus
  ultima_execucao?: string
  proxima_execucao?: string
  total_importados?: number
  total_conciliados?: number
  observacoes?: string
  expand?: {
    empresa?: Empresa
    conta_bancaria?: ContaBancariaRecord
  }
}

export interface IntegracaoLogRecord extends RecordModel {
  tenant_id: string
  integracao: string
  conta_bancaria: string
  data_execucao: string
  status: IntegracaoLogStatus
  linhas_lidas?: number
  linhas_importadas?: number
  linhas_duplicadas?: number
  linhas_conciliadas?: number
  mensagem: string
  detalhes_json?: Record<string, unknown>
  expand?: {
    integracao?: IntegracaoBancariaRecord
    conta_bancaria?: ContaBancariaRecord
  }
}

// === Fluxo de Caixa e DFC ===
export interface FluxoCaixaItemProjecao {
  id: string
  origem: 'realizado' | 'previsto'
  tipo: 'entrada' | 'saida'
  data: string
  descricao: string
  pessoa: string
  documento?: string
  valor: number
  status: string
  empresaNome?: string
  contaBancariaNome?: string
  categoriaNome?: string
}

export interface FluxoCaixaCompetenciaResumo {
  periodoRotulo: string
  dataInicio: string
  dataFim: string
  saldoInicial: number
  entradasRealizadas: number
  entradasPrevistas: number
  totalEntradas: number
  saidasRealizadas: number
  saidasPrevistas: number
  totalSaidas: number
  resultadoPeriodo: number
  saldoFinal: number
  isNegativo: boolean
  itens: FluxoCaixaItemProjecao[]
}

export interface DFCFluxoResultado {
  saldoInicialGeral: number
  saldoFinalProjetado: number
  totalEntradasRealizadas: number
  totalEntradasPrevistas: number
  totalSaidasRealizadas: number
  totalSaidasPrevistas: number
  resultadoLiquidoOperacional: number
  competencias: FluxoCaixaCompetenciaResumo[]
  itensDetalhados: FluxoCaixaItemProjecao[]
}

// === Demonstrativos Prontos para Assinatura (Módulo 1) ===
export type DemonstrativoTipo = 'dre' | 'balanco'
export type DemonstrativoStatus = 'rascunho' | 'enviado' | 'aprovado' | 'reprovado'

export interface DemonstrativoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  competencia: string
  tipo: DemonstrativoTipo
  dados: {
    titulo?: string
    receitaBruta?: number
    deducoes?: number
    receitaLiquida?: number
    custos?: number
    lucroBruto?: number
    despesasOperacionais?: number
    resultadoLiquido?: number
    linhas?: DRELinha[]
    ativoTotal?: number
    passivoTotal?: number
    patrimonioLiquidoTotal?: number
    passivoMaisPL?: number
    equilibrado?: boolean
    diferenca?: number
    ativoCirculante?: BalancoGrupo['subgrupos'][0]
    ativoNaoCirculante?: BalancoGrupo['subgrupos'][0]
    passivoCirculante?: BalancoGrupo['subgrupos'][0]
    patrimonioLiquido?: BalancoGrupo['subgrupos'][0]
    observacoesGerais?: string
  }
  status: DemonstrativoStatus
  data_envio?: string
  data_aprovacao?: string
  observacoes_cliente?: string
  aprovado_por?: string
  gerado_por?: string
  expand?: {
    empresa?: Empresa
    aprovado_por?: User
    gerado_por?: User
  }
}

// === Gestão de Impostos Retidos (Módulo 2) ===
export type ImpostoRetidoTipo = 'darf_inss' | 'darf_irrf' | 'fgts'
export type ImpostoRetidoStatus = 'pendente' | 'pago' | 'atrasado'

export interface ImpostoRetidoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  competencia: string
  tipo: ImpostoRetidoTipo
  valor: number
  vencimento: string
  status: ImpostoRetidoStatus
  vinculo_folha?: string
  vinculo_titulo_financeiro?: string
  lote_contabil?: string
  pago_em?: string
  observacoes?: string
  expand?: {
    empresa?: Empresa
    vinculo_titulo_financeiro?: ContaFinanceiraRecord
  }
}

// === Módulo Pré-Lançamento Inteligente ===
export type PreLancamentoStatus = 'pendente' | 'aceito' | 'rejeitado' | 'convertido'

export interface PreLancamentoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  documento?: string
  competencia: string
  debito_sugerido?: string
  credito_sugerido?: string
  valor_sugerido: number
  historico_sugerido: string
  confianca: number
  status: PreLancamentoStatus
  motivo_rejeicao?: string
  lote_id?: string
  data_processamento?: string
  processado_por?: string
  expand?: {
    empresa?: Empresa
    documento?: Documento
    debito_sugerido?: ContaContabil
    credito_sugerido?: ContaContabil
    processado_por?: User
  }
}

export interface AnalisarDocumentosInput {
  tenantId: string
  empresaId?: string
  competencia?: string
}

export interface AnalisarDocumentosResultado {
  analisados: number
  novasSugestoes: number
  altaConfianca: number
  ignoradosOuExistentes: number
}

// === Módulo Assinaturas Digitais de Demonstrativos (ICP-Brasil / Eletrônica) ===
export type TipoAssinaturaDemonstrativo = 'eletronica_declarada' | 'icp_brasil'
export type TipoCertificadoIcp = 'nenhum' | 'a1' | 'a3'
export type AssinaturaDemonstrativoStatus = 'solicitada' | 'assinada' | 'expirada' | 'cancelada'
export type AssinaturaProvedor = 'interno' | 'd4sign' | 'clicksign' | 'outro'
export type TipoDocumentoAssinatura = 'demonstrativo' | 'contrato_honorarios'

export interface AssinaturaDemonstrativoRecord extends RecordModel {
  tenant_id: string
  demonstrativo?: string
  contrato?: string
  tipo_documento?: TipoDocumentoAssinatura
  empresa?: string
  competencia: string
  tipo_assinatura: TipoAssinaturaDemonstrativo
  tipo_certificado?: TipoCertificadoIcp
  assinante: string
  cargo_cpf: string
  email_assinante?: string
  hash_conteudo: string
  hash_documentacao?: string
  status: AssinaturaDemonstrativoStatus
  token_verificacao: string
  data_solicitacao?: string
  data_assinatura?: string
  dados_certificado?: {
    emissor?: string
    serial?: string
    validade?: string
    titular?: string
    autoridadeCertificadora?: string
  }
  ip_assinatura?: string
  provedor: AssinaturaProvedor
  payload_provedor?: Record<string, unknown>
  expand?: {
    demonstrativo?: DemonstrativoRecord
    contrato?: ContratoHonorarioRecord
    empresa?: Empresa
  }
}

// === Módulo Contratos & Propostas de Honorários ===
export type TipoContratoHonorario = 'proposta' | 'contrato'
export type StatusContratoHonorario = 'rascunho' | 'enviado' | 'assinado' | 'recusado' | 'cancelado'

export interface ClausulaContrato {
  titulo: string
  texto: string
}

export interface DadosCongeladosContrato {
  titulo: string
  tipo: TipoContratoHonorario
  empresa?: {
    id?: string
    razao_social?: string
    nome_fantasia?: string
    cnpj?: string
  }
  escritorio: {
    nome: string
    cnpj: string
    crc: string
  }
  modelo_mensalidade: string
  valor_mensal: number
  dia_vencimento: number
  prazo_contrato: number
  data_inicio?: string
  clausulas: ClausulaContrato[]
  gerado_em: string
}

export type FluxoVinculadoTipo = 'nenhum' | 'abertura' | 'migracao_entrada' | 'migracao_saida'
export type ResponsavelDocumentoItem = 'cliente' | 'contabilidade'

export interface ItemDocumentoTrilha {
  id: string
  titulo: string
  descricao?: string
  categoria?: string
  responsavel: ResponsavelDocumentoItem // 'cliente' ou 'contabilidade'
  obrigatorio: boolean
  status: 'pendente' | 'recebido' | 'aprovado' | 'recusado'
  recebido_em?: string
  aprovado_em?: string
  documento_ged_id?: string
  nome_arquivo?: string
  observacao?: string
}

export interface ContratoHonorarioRecord extends RecordModel {
  tenant_id: string
  empresa?: string
  titulo: string
  tipo: TipoContratoHonorario
  modelo_mensalidade: string
  valor_mensal: number
  dia_vencimento: number
  prazo_contrato: number
  data_inicio?: string
  clausulas: ClausulaContrato[]
  status: StatusContratoHonorario
  dados_congelados?: DadosCongeladosContrato | Record<string, unknown>
  observacoes_recusa?: string
  criado_por?: string
  // Vinculação ao Fluxo de Abertura ou Migração
  fluxo_tipo?: FluxoVinculadoTipo
  fluxo_abertura_id?: string
  fluxo_migracao_id?: string
  trilha_documentos_json?: ItemDocumentoTrilha[]
  pedido_documento_id?: string
  elliza_processo_id?: string
  expand?: {
    empresa?: Empresa
    criado_por?: User
    fluxo_abertura_id?: CompanyOnboardingWorkflowRecord
    fluxo_migracao_id?: EmpresaMigracaoOnboardingRecord
    pedido_documento_id?: PedidoDocumentoRecord
  }
}

// === Monitoramento Trimestral do Ranking Setorial da Reforma Tributária ===
export interface AlertaVariacaoRanking {
  cnpj: string
  razaoSocial: string
  nomeFantasia?: string
  impactoAnteriorReais: number
  impactoNovoReais: number
  diferencaReais: number
  diferencaPercentual: number
  tipoVariacao: 'aumento' | 'reducao'
  causaProvavel: string
}

export interface RankingTrimestralRecord extends RecordModel {
  tenant_id: string
  periodo: string // ex: "2026-T1"
  ano: number
  trimestre: number
  data_execucao?: string
  executado_por_tipo: 'cron_trimestral' | 'manual_usuario'
  executado_por?: string
  total_empresas: number
  total_suficientes?: number
  faturamento_total?: number
  impacto_total_acumulado?: number
  variacao_media_percentual?: number
  resultado_json?: Record<string, unknown>
  alertas_variacao_json?: AlertaVariacaoRanking[]
  versao_normativa?: string
  expand?: {
    executado_por?: User
  }
}

// WhatsApp Web Assistant Types
export type StatusCapturaLead = 'capturado' | 'empresa_criada' | 'empresa_vinculada' | 'descartado'

export interface WhatsAppLeadContatoRecord extends RecordModel {
  tenant_id: string
  empresa_associada?: string
  nome_contato: string
  telefone: string
  origem_chat_jid?: string
  status_captura: StatusCapturaLead
  observacoes?: string
  dados_extras?: Record<string, unknown>
  capturado_por?: string
  expand?: {
    empresa_associada?: Empresa
    capturado_por?: User
  }
}

export type WhatsAppTemplateCategoria =
  | 'cobranca'
  | 'boas_vindas'
  | 'obrigacao_prazo'
  | 'documentos'
  | 'geral'

export interface WhatsAppTemplateRecord extends RecordModel {
  tenant_id: string
  titulo: string
  categoria: WhatsAppTemplateCategoria
  conteudo: string
  ativo: boolean
}

// === Módulo Cadastro Assistido por Documentos ===
export type DocumentoCadastroTipo =
  | 'cartao_cnpj'
  | 'contrato_social'
  | 'ficha_cadastral'
  | 'cpf_socio'
  | 'comprovante_endereco'
  | 'declaracao_ir'
  | 'outro'

export interface SocioExtraido {
  nome: string
  cpf?: string
  qualificacao?: string
  participacao?: string
}

export interface CampoExtraidoItem {
  campo: string
  rotulo: string
  valor: string
  valorOriginal?: string
  origemDoc: string
  confianca: 'alta' | 'media' | 'baixa'
  status: 'aceito' | 'rejeitado' | 'editado'
}

export type AlertaSeveridade = 'bloqueante' | 'inconsistencia' | 'ausencia' | 'atencao'

export interface AlertaValidacao {
  id: string
  severidade: AlertaSeveridade
  categoria: 'inconsistencia' | 'ausencia' | 'atencao'
  campoRelacionado?: string
  titulo: string
  mensagem: string
  sugestao?: string
}

export interface EmpresaCadastroAssistidoRecord extends RecordModel {
  tenant_id: string
  empresa?: string
  arquivo_nome?: string
  arquivo?: string
  tipo_documento?: DocumentoCadastroTipo
  campos_extraidos?: Record<string, unknown>
  alertas?: AlertaValidacao[]
  acoes?: Record<string, unknown>
  criado_por?: string
  expand?: {
    empresa?: Empresa
    criado_por?: User
  }
}

// === Módulo Simulador da Reforma Tributária (IBS/CBS - EC 132/23 e LC 214/25) ===
export interface SimulacaoReformaRecord extends RecordModel {
  tenant_id: string
  empresa?: string
  titulo: string
  razao_social?: string
  cnpj?: string
  regime_atual: 'simples_nacional' | 'lucro_presumido' | 'lucro_real'
  setor_atividade: string
  faturamento_anual: number
  aliquota_atual_estimada: number
  percentual_creditos?: number
  reducao_setorial_60?: boolean
  vende_cesta_basica?: boolean
  inputs_json?: Record<string, unknown>
  resultado_json?: Record<string, unknown>
  compartilhado_portal?: boolean
  criado_por?: string
  expand?: {
    empresa?: Empresa
    criado_por?: User
  }
}

// === Módulo Faturamento Recorrente de Honorários ===
export type StatusFaturamentoRecorrente = 'previsto' | 'faturado' | 'pago' | 'cancelado'

export interface FaturamentoRecorrenteRecord extends RecordModel {
  tenant_id: string
  contrato: string
  empresa: string
  competencia: string // AAAA-MM
  valor: number
  data_vencimento: string
  status: StatusFaturamentoRecorrente
  titulo_financeiro?: string
  motivo_cancelamento?: string
  notas?: string
  criado_por?: string
  expand?: {
    contrato?: ContratoHonorarioRecord
    empresa?: Empresa
    titulo_financeiro?: ContaFinanceiraRecord
    criado_por?: User
  }
}

// === Módulo Parâmetros da Reforma Tributária Versionados ===
export interface ParametrosReformaConfig {
  versaoNormativa: string
  fonte: string
  aliquotaReferenciaPlena: {
    cbs: number
    ibs: number
    total: number
  }
  reducoes: {
    setoresPrioritarios60: number
    profissoesRegulamentadas30: number
    cestaBasicaNacional: number
  }
  simplesNacional: {
    sublimiteTransicional: number
    tetoMaximoSimples: number
    descontoTransicaoSimplesSublimite: number
  }
  calendarioTransicao: {
    ano: number
    descricao: string
    fase: 'teste' | 'cbs_plena' | 'graduacao' | 'pleno'
    aliquotaCBS: number
    aliquotaIBS: number
    fatorTributosAntigos: number
    fatorIBSGraduacao: number
    testeCompensavel?: boolean
  }[]
}

export interface ParametrosReformaRecord extends RecordModel {
  tenant_id: string
  ativo: boolean
  versao: number
  fonte: string
  descricao_alteracao?: string
  parametros_json: ParametrosReformaConfig
  atualizado_por?: string
  expand?: {
    atualizado_por?: User
  }
}

// === Módulo Emissão Inteligente de NFS-e via WhatsApp ===
export type StatusNfseSolicitacao =
  | 'em_analise'
  | 'aprovada'
  | 'emitida'
  | 'rejeitada'
  | 'cancelada'
  | 'erro_emissao'
export type ModoOperacaoNfse = 'simulacao' | 'producao'
export type ModoEmissaoNfse = 'simulacao' | 'nacional_gov' | 'prefeitura_ws'
export type StatusNfseNota = 'emitida' | 'cancelada' | 'substituida'

export type ProvedorFiscalTipo = 'governacional' | 'betha' | 'ginfes' | 'nfeio'
export type ProvedorAmbiente = 'producao' | 'homologacao'

export interface ProvedorEmpresaConfig {
  provedor: ProvedorFiscalTipo
  ambiente?: ProvedorAmbiente
  municipioIbge?: string
  apiUrl?: string
  clientId?: string
  clientSecret?: string
  usuario?: string
  senhaToken?: string
  senha?: string
  nfeioApiKey?: string
  nfeioCompanyId?: string
}

export interface NfseConfigRecord extends RecordModel {
  tenant_id: string
  empresa_padrao?: string
  webhook_token: string
  evolution_api_url?: string
  evolution_api_key?: string
  evolution_instance?: string
  chave_pix_padrao?: string
  beneficiario_padrao?: string
  modo_operacao: ModoOperacaoNfse
  auto_aprovar_alta_confianca: boolean
  provedor_fiscal?: ProvedorFiscalTipo
  provedor_ambiente?: ProvedorAmbiente
  govbr_client_id?: string
  govbr_client_secret?: string
  govbr_api_url?: string
  provedor_municipio_ibge?: string
  // Betha Sistemas
  betha_usuario?: string
  betha_senha_token?: string
  betha_api_url?: string
  // Ginfes
  ginfes_usuario?: string
  ginfes_senha?: string
  ginfes_api_url?: string
  // NFE.io
  nfeio_api_key?: string
  nfeio_company_id?: string
  // Configurações por Empresa
  provedores_empresas_json?: Record<string, ProvedorEmpresaConfig>
  ultimo_teste_provedor?: {
    sucesso: boolean
    data: string
    mensagem: string
    status_code?: number
    detalhe?: string
  }
  ultimo_teste_evolution?: {
    sucesso: boolean
    data: string
    mensagem: string
    detalhe?: string
  }
  msg_saudacao?: string
  msg_recebimento?: string
  msg_aprovacao?: string
  msg_rejeicao?: string
  msg_nota_emitida?: string
  telefone_suporte?: string
  prazo_dias_cancelamento?: number
  ativo: boolean
  ia_ativa?: boolean
  ia_modo_operacao?: 'supervisionado' | 'autonomo_duvidas'
  ia_mensagem_boas_vindas?: string
  ia_horario_inicio?: string
  ia_horario_fim?: string
  ia_mensagem_fora_horario?: string
  expand?: {
    empresa_padrao?: Empresa
  }
}

export type StatusWaConversa =
  | 'aberta'
  | 'em_atendimento'
  | 'escalada_humano'
  | 'resolvida_ia'
  | 'encerrada'

export type MotivoEscalonamentoWa =
  | 'ato_fiscal'
  | 'duvida_complexa'
  | 'solicitacao_cliente'
  | 'erro_ia'
  | 'outro'

export type RemetenteTipoWa = 'cliente' | 'ia' | 'humano' | 'sistema'
export type StatusEnvioWa =
  | 'sugerida_ia'
  | 'pendente'
  | 'enviada'
  | 'pendente_aprovacao'
  | 'rejeitada_contador'
  | 'falha'
  | 'recebida'

export type StatusWaCanal = 'aguardando_qr' | 'conectado' | 'desconectado' | 'desativado'
export type ModoWaCanal = 'qr' | 'api_oficial' | 'evolution'

export interface WaCanalRecord extends RecordModel {
  tenant_id: string
  nome: string
  telefone: string
  modo: ModoWaCanal
  status: StatusWaCanal
  finalidade?: string
  conector_url?: string
  numero_pareado?: string
  conectado_em?: string
  ultimo_erro?: string
  expand?: {
    tenant_id?: Tenant
  }
}

export interface WaAtendimentoConversaRecord extends RecordModel {
  tenant_id: string
  empresa?: string
  contato_nome: string
  contato_telefone: string
  origem_chat_jid?: string
  status: StatusWaConversa
  escalonamento_motivo?: MotivoEscalonamentoWa
  solicitacao_nfse?: string
  ultima_mensagem?: string
  ultima_interacao?: string
  total_mensagens: number
  total_respostas_ia: number
  total_respostas_humano: number
  skip_conversation_id?: string
  atendente_humano?: string
  expand?: {
    empresa?: Empresa
    solicitacao_nfse?: NfseSolicitacaoRecord
    atendente_humano?: User
  }
}

export interface WaAtendimentoMensagemRecord extends RecordModel {
  tenant_id: string
  conversa: string
  remetente_tipo: RemetenteTipoWa
  conteudo: string
  status_envio?: StatusEnvioWa
  aprovado_por?: string
  mensagem_id_externo?: string
  wamid?: string
  mensagem_apagada?: boolean
  canal?: string
  citacoes_json?: any[]
  tools_executadas_json?: any[]
  expand?: {
    aprovado_por?: User
    canal?: WaCanalRecord
  }
}

export interface NfseAlertaItem {
  campo?: string
  tipo: 'erro_validacao' | 'campo_ausente' | 'inconsistencia' | 'atencao'
  mensagem: string
  severidade: 'bloqueante' | 'atencao' | 'informativo'
}

export interface NfseMensagemHistorico {
  origem: 'cliente' | 'bot' | 'escritorio_bot'
  texto: string
  data: string
}

export interface NfseSolicitacaoRecord extends RecordModel {
  tenant_id: string
  empresa?: string
  contato_nome: string
  contato_telefone: string
  origem_chat_jid?: string
  mensagem_original: string
  mensagem_id_externo?: string
  status: StatusNfseSolicitacao
  score_confianca: number
  tomador_nome?: string
  tomador_documento?: string
  tomador_email?: string
  tomador_endereco?: string
  descricao_servico?: string
  valor_servico?: number
  codigo_servico?: string
  dados_extraidos_json?: Record<string, unknown>
  alertas_json?: NfseAlertaItem[]
  motivo_rejeicao?: string
  ultimo_erro_emissao?: string
  tentativas_emissao?: number
  revisado_por?: string
  data_revisao?: string
  resposta_enviada_whatsapp: boolean
  historico_mensagens_json?: NfseMensagemHistorico[]
  expand?: {
    empresa?: Empresa
    revisado_por?: User
  }
}

export interface NfseNotaEmitidaRecord extends RecordModel {
  tenant_id: string
  empresa: string
  solicitacao?: string
  numero_nota: number
  serie?: string
  codigo_verificacao: string
  chave_acesso?: string
  data_emissao: string
  competencia: string
  tomador_nome: string
  tomador_documento: string
  tomador_email?: string
  discriminacao_servicos: string
  codigo_servico_municipal?: string
  valor_servicos: number
  valor_deducoes?: number
  valor_pis?: number
  valor_cofins?: number
  valor_inss?: number
  valor_ir?: number
  valor_csll?: number
  valor_iss?: number
  aliquota_iss?: number
  valor_liquido: number
  iss_retido: boolean
  status: StatusNfseNota
  modo_emissao: ModoEmissaoNfse
  provedor_usado?: string
  url_consulta_nfse?: string
  protocolo_autorizacao?: string
  ged_documento_id?: string
  certificado_usado?: string
  xml_conteudo?: string
  pdf_html_conteudo?: string
  titulo_financeiro?: string
  whatsapp_destinatario?: string
  whatsapp_enviado_em?: string
  emitido_por?: string
  motivo_cancelamento?: string
  codigo_cancelamento?: string
  data_cancelamento?: string
  cancelado_por?: string
  protocolo_cancelamento?: string
  xml_cancelamento?: string
  ged_cancelamento_doc_id?: string
  nota_substituta_id?: string
  nota_substituida_id?: string
  expand?: {
    empresa?: Empresa
    solicitacao?: NfseSolicitacaoRecord
    certificado_usado?: CertificadoDigitalRecord
    titulo_financeiro?: ContaFinanceiraRecord
    emitido_por?: User
    cancelado_por?: User
    ged_cancelamento_doc_id?: Documento
    nota_substituta_id?: NfseNotaEmitidaRecord
    nota_substituida_id?: NfseNotaEmitidaRecord
  }
}

// ==========================================
// CONECTOR RFB (RECEITA FEDERAL / DTE / E-CAC)
// ==========================================

export type RfbAmbiente = 'producao' | 'homologacao'
export type RfbStatusConexao = 'conectado' | 'erro_credenciais' | 'modo_supervisao' | 'desconectado'
export type RfbOrigemAcionamento = 'manual' | 'cron_diario' | 'teste_credenciais'
export type RfbModoOperacao = 'conector_real' | 'modo_supervisao' | 'oficial_integra_contador'

export interface RfbDiagnosticoItem {
  item: string
  status: 'ok' | 'erro' | 'alerta'
  detalhe: string
}

export interface RfbDiagnosticoResult {
  sucesso: boolean
  ambiente: RfbAmbiente
  data_verificacao: string
  mensagem: string
  itens: RfbDiagnosticoItem[]
  modo_operacao: RfbModoOperacao
}

export interface RfbConfigRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  ativo: boolean
  ambiente: RfbAmbiente
  cnpj_contribuinte?: string
  certificado_a1?: string
  senha_certificado?: string
  contrato_dte_id?: string
  token_ambiente_rfb?: string
  sincronizacao_automatica: boolean
  sincronizar_certidoes: boolean
  sincronizar_ecac: boolean
  ultimo_diagnostico_json?: RfbDiagnosticoResult
  ultima_sincronizacao_em?: string
  status_conexao: RfbStatusConexao
  expand?: {
    empresa?: Empresa
    certificado_a1?: CertificadoDigitalRecord
  }
}

export interface RfbSyncLogRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  origem_acionamento: RfbOrigemAcionamento
  sucesso: boolean
  modo_operacao: RfbModoOperacao
  comunicacoes_novas: number
  certidoes_atualizadas: number
  duracao_ms: number
  mensagem: string
  detalhes_json?: Record<string, unknown>
  executado_por?: string
  expand?: {
    empresa?: Empresa
    executado_por?: User
  }
}

export interface RfbSincronizarResult {
  sucesso: boolean
  modo_operacao: RfbModoOperacao
  mensagem: string
  duracao_ms: number
  comunicacoes_novas: number
  certidoes_atualizadas: number
  erros?: string[]
  detalhes?: Record<string, unknown>
}

// === SERPRO Integra Contador Types ===
export type IntegraContadorAmbiente = 'trial' | 'producao'
export type IntegraContadorStatusConexao =
  | 'conectado'
  | 'erro_credenciais'
  | 'modo_supervisao'
  | 'desconectado'
export type IntegraContadorServico =
  | 'SITFIS'
  | 'CAIXAPOSTAL'
  | 'DCTFWEB'
  | 'PGDASD'
  | 'PNRCONTADOR'
  | 'TESTE_CONEXAO'
  | 'OUTRO'
export type IntegraContadorConsumoStatus =
  | 'sucesso'
  | 'erro_permissao'
  | 'erro_credenciais'
  | 'erro_comunicacao'
  | 'simulada'
export type IntegraContadorModoOperacao =
  | 'oficial_integra_contador'
  | 'demonstracao'
  | 'modo_supervisao'

export interface IntegraContadorDiagnosticoItem {
  item: string
  status: 'ok' | 'alerta' | 'erro'
  detalhe: string
}

export interface IntegraContadorDiagnosticoResult {
  sucesso: boolean
  credenciado: boolean
  modo_supervisao: boolean
  status_conexao: IntegraContadorStatusConexao
  diagnostico_tipo:
    | 'credenciado'
    | 'credenciais_invalidas'
    | 'credenciais_ausentes'
    | 'proxy_mtls_ausente'
    | 'url_inalcancavel'
  ambiente: IntegraContadorAmbiente
  duracao_ms: number
  mensagem: string
  itens: IntegraContadorDiagnosticoItem[]
  verificado_em: string
}

export interface IntegraContadorConfigRecord extends RecordModel {
  tenant_id: string
  ativo: boolean
  ambiente: IntegraContadorAmbiente
  consumer_key?: string
  consumer_secret?: string
  contratante_cnpj?: string
  autor_pedido_dados_numero?: string
  certificado_a1?: string
  senha_certificado?: string
  proxy_mtls_url?: string
  sincronizacao_automatica: boolean
  sincronizar_situacao_fiscal: boolean
  sincronizar_caixa_postal: boolean
  sincronizar_dctfweb: boolean
  sincronizar_pgdas: boolean
  status_conexao: IntegraContadorStatusConexao
  ultimo_diagnostico_json?: IntegraContadorDiagnosticoResult
  ultima_sincronizacao_em?: string
  expand?: {
    certificado_a1?: CertificadoDigitalRecord
  }
}

export interface IntegraContadorConsumoRecord extends RecordModel {
  tenant_id: string
  empresa?: string
  servico: IntegraContadorServico
  operacao: string
  status: IntegraContadorConsumoStatus
  modo_operacao: IntegraContadorModoOperacao
  custo_estimado: number
  duracao_ms: number
  http_status: number
  mensagem?: string
  detalhes_json?: Record<string, unknown>
  executado_por?: string
  expand?: {
    empresa?: Empresa
    executado_por?: User
  }
}

export interface IntegraContadorResumoConsumo {
  mes_referencia: string
  total_chamadas: number
  total_custo_estimado: number
  chamadas_oficiais: number
  chamadas_supervisao: number
  servicos: Record<
    IntegraContadorServico,
    {
      qtd: number
      custo: number
      sucessos: number
      erros: number
    }
  >
}

export interface IntegraContadorSincronizarLoteResult {
  tenant_id: string
  origem: string
  data_inicio: string
  empresas_analisadas: number
  empresas_sincronizadas: number
  empresas_com_erro_autorizacao: number
  comunicacoes_novas: number
  certidoes_atualizadas: number
  duracao_total_ms: number
  detalhes: Array<{
    empresa_id: string
    razao_social: string
    cnpj: string
    status: string
    motivo?: string
  }>
}

// === EFD-Reinf & DCTFWeb Types ===
export type ReinfEventoTipo =
  | 'R-1000'
  | 'R-1070'
  | 'R-2010'
  | 'R-2020'
  | 'R-2030'
  | 'R-2040'
  | 'R-2050'
  | 'R-2060'
  | 'R-2098'
  | 'R-2099'
  | 'R-3010'

export type ReinfEventoStatus =
  | 'pendente'
  | 'pronto'
  | 'validado'
  | 'transmitido'
  | 'rejeitado'
  | 'fechado'

export interface ReinfErroValidacao {
  campo: string
  mensagem: string
  acao: string
}

export interface ReinfEventoRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  tipo_evento: ReinfEventoTipo
  competencia: string // MM/AAAA
  status: ReinfEventoStatus
  identificador_evento?: string
  prestador_cnpj_cpf?: string
  prestador_razao_social?: string
  numero_documento?: string
  valor_bruto?: number
  base_calculo?: number
  valor_retencao?: number
  codigo_receita?: string
  prazo_legal?: string
  xml_gerado?: string
  erros_validacao?: ReinfErroValidacao[]
  protocolo_envio?: string
  recibo_entrega?: string
  data_transmissao?: string
  duracao_transmissao_ms?: number
  modo_envio?: 'supervisao' | 'producao'
  resposta_governo_json?: Record<string, unknown>
  motivo_reabertura?: string
  justificativa?: string
  titulo_financeiro?: string
  expand?: {
    empresa?: Empresa
    titulo_financeiro?: ContaFinanceiraRecord
  }
}

export type DctfwebTipoDeclaracao = 'geral' | '13_salario' | 'diaria' | 'espetaculo_desportivo'
export type DctfwebStatus = 'pendente' | 'consolidada' | 'transmitida' | 'rejeitada'

export interface DctfwebDebitoItem {
  origem: string // 'e-Social (S-1200/S-1299)' | 'EFD-Reinf (R-2010)' | etc.
  codigo_receita: string // '111-0' | '0561' | '1708' | '5952'
  descricao: string
  base_calculo: number
  aliquota: number
  valor_apurado: number
  deducoes: number
  saldo_pagar: number
}

export interface DctfwebPendenciaBloqueante {
  modulo: string // 'e-Social' | 'EFD-Reinf' | 'Credenciais'
  tipo_evento?: string // 'S-1299' | 'R-2099' | 'S-2200'
  motivo: string
  acao: string
}

export interface DctfwebDeclaracaoRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  competencia: string // MM/AAAA
  tipo_declaracao: DctfwebTipoDeclaracao
  status: DctfwebStatus
  debitos_json?: DctfwebDebitoItem[]
  total_debitos?: number
  total_deducoes?: number
  saldo_a_recolher?: number
  esocial_status_fechamento?: 'fechado' | 'pendente' | 'reaberto'
  reinf_status_fechamento?: 'fechado' | 'pendente' | 'reaberto'
  pronta_para_transmitir?: boolean
  pendencias_bloqueantes?: DctfwebPendenciaBloqueante[]
  protocolo_envio?: string
  recibo_entrega?: string
  numero_declaracao?: string
  data_transmissao?: string
  prazo_legal?: string
  modo_envio?: 'supervisao' | 'producao'
  obrigacao_vinculada?: string
  titulo_financeiro?: string
  expand?: {
    empresa?: Empresa
    obrigacao_vinculada?: ObrigacaoRecord
    titulo_financeiro?: ContaFinanceiraRecord
  }
}

// === FÉRIAS & 13º (CLT) & RESCISÕES ===

export type FeriasStatus = 'calculado' | 'aprovado' | 'pago' | 'cancelado'
export type DecimoTerceiroStatus = 'calculado' | 'aprovado' | 'pago' | 'cancelado'
export type DecimoTerceiroParcela = 'primeira_parcela' | 'segunda_parcela' | 'parcela_unica'
export type RescisaoStatus = 'simulada' | 'pendente_aprovacao' | 'concluida' | 'cancelada'
export type RescisaoMotivo =
  | 'sem_justa_causa_empregador'
  | 'justa_causa_empregador'
  | 'pedido_demissao'
  | 'acordo_consensual_art_484_a'
  | 'termino_contrato_experiencia'
  | 'rescisao_indireta'
  | 'aposentadoria'

export type AvisoPrevioTipo = 'trabalhado' | 'indenizado' | 'dispensado' | 'nao_aplicavel'

export interface ItemMapaMedia {
  competencia: string
  verba: string
  codigo?: string
  valor: number
}

export interface FeriasPeriodoRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  funcionario: string
  competencia: string
  periodo_aquisitivo_inicio: string
  periodo_aquisitivo_fim: string
  data_inicio_gozo: string
  data_fim_gozo: string
  dias_gozo: number
  vender_abono: boolean
  dias_abono?: number
  adiantar_13: boolean
  salario_base: number
  media_variaveis?: number
  remuneracao_base_ferias: number
  valor_ferias_gozo: number
  terco_constitucional_ferias: number
  valor_abono_pecuniario?: number
  terco_constitucional_abono?: number
  total_bruto: number
  base_inss?: number
  inss?: number
  base_irrf?: number
  irrf?: number
  total_descontos?: number
  total_liquido: number
  data_limite_pagamento?: string
  mapa_medias_json?: ItemMapaMedia[]
  status: FeriasStatus
  integrado_folha?: boolean
  pago_em?: string
  observacoes?: string
  expand?: {
    empresa?: Empresa
    funcionario?: Funcionario
  }
}

export interface DecimoTerceiroRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  funcionario: string
  ano: number
  competencia: string
  parcela: DecimoTerceiroParcela
  meses_trabalhados: number
  salario_base: number
  media_variaveis?: number
  salario_maternidade_abatimento?: number
  remuneracao_base_calculo: number
  valor_bruto: number
  adiantamento_pago?: number
  base_inss?: number
  inss?: number
  base_irrf?: number
  irrf?: number
  fgts?: number
  total_descontos?: number
  total_liquido: number
  mapa_medias_json?: ItemMapaMedia[]
  codigo_receita_inss?: string
  vencimento_guia_inss?: string
  status: DecimoTerceiroStatus
  integrado_folha?: boolean
  pago_em?: string
  observacoes?: string
  expand?: {
    empresa?: Empresa
    funcionario?: Funcionario
  }
}

export interface ItemVerbaRescisoria {
  rubrica?: string
  descricao: string
  tipo: 'provento' | 'desconto'
  valor: number
  referencia?: string
}

export interface RescisaoRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  funcionario: string
  motivo_desligamento: RescisaoMotivo
  codigo_afastamento_esocial: string
  data_aviso_previo?: string
  tipo_aviso_previo: AvisoPrevioTipo
  dias_aviso_previo: number
  data_desligamento: string
  data_projecao_aviso?: string
  dias_saldo_salario: number
  salario_base: number
  media_variaveis?: number
  saldo_salario_valor: number
  aviso_previo_indenizado_valor?: number
  decimo_terceiro_proporcional_valor: number
  decimo_terceiro_indenizado_aviso?: number
  ferias_vencidas_valor?: number
  terco_ferias_vencidas?: number
  ferias_proporcionais_valor: number
  terco_ferias_proporcionais: number
  ferias_indenizadas_aviso?: number
  salario_familia_proporcional?: number
  outros_proventos?: number
  total_bruto_rescisao: number
  desconto_inss?: number
  desconto_irrf?: number
  desconto_aviso_previo_nao_cumprido?: number
  desconto_adiantamento?: number
  outros_descontos?: number
  total_descontos_rescisao: number
  total_liquido_rescisao: number
  saldo_fgts_para_fins_rescisorios?: number
  aliquota_multa_fgts?: number
  valor_multa_rescisoria_fgts?: number
  saque_fgts_autorizado?: boolean
  codigo_saque_fgts?: string
  prazo_pagamento_limite: string
  alertas_conformidade_clt?: AlertaConformidadeClt[]
  mapa_medias_json?: ItemMapaMedia[]
  verbas_rescisorias_detalhadas?: ItemVerbaRescisoria[]
  status: RescisaoStatus
  evento_s2299_gerado_id?: string
  chave_conectividade_emitida?: boolean
  concluido_em?: string
  concluido_por?: string
  observacoes?: string
  expand?: {
    empresa?: Empresa
    funcionario?: Funcionario
    concluido_por?: User
  }
}

// === BENEFÍCIOS (VT / VA / VR) ===
export type BeneficioTipo = 'vale_transporte' | 'vale_alimentacao' | 'vale_refeicao'
export type BeneficioStatus = 'pendente' | 'entregue' | 'cancelado'

export interface BeneficioConcedidoRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  funcionario: string
  competencia: string // MM/AAAA
  tipo: BeneficioTipo
  dias_uteis?: number
  quantidade_dia?: number
  valor_unitario?: number
  valor_total_beneficio: number
  desconto_colaborador?: number
  custo_empresa?: number
  operadora?: string
  numero_cartao?: string
  status: BeneficioStatus
  data_entrega?: string
  observacoes?: string
  expand?: {
    empresa?: Empresa
    funcionario?: Funcionario
  }
}

// === CONVENÇÕES COLETIVAS & REAJUSTES ===
export type ConvencaoStatusVigencia =
  | 'vigente'
  | 'a_vencer_60'
  | 'a_vencer_30'
  | 'a_vencer_7'
  | 'vencida'
  | 'em_negociacao'

export interface ParametroAdicionalConvencao {
  nome: string
  valor: number
  tipo: 'valor_fixo' | 'percentual' | 'dias' | 'texto'
  unidade?: string
}

export interface ConvencaoColetivaRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  titulo: string
  sindicato_laboral: string
  sindicato_patronal?: string
  categoria_profissional: string
  numero_registro_mte?: string
  data_base: string
  vigencia_inicio: string
  vigencia_fim: string
  arquivo_pdf?: string
  piso_salarial?: number
  percentual_reajuste?: number
  data_aplicacao_reajuste?: string
  adicional_hora_extra?: number
  adicional_noturno?: number
  adicional_insalubridade_minimo?: number
  ticket_refeicao_diario?: number
  auxilio_creche?: number
  parametros_adicionais_json?: ParametroAdicionalConvencao[]
  status_vigencia: ConvencaoStatusVigencia
  alerta_dias_config?: number
  ultima_aplicacao_em?: string
  observacoes?: string
  expand?: {
    empresa?: Empresa
  }
}

export type HistoricoSalarialMotivo =
  | 'reajuste_convencao_coletiva'
  | 'promocao'
  | 'merito'
  | 'enquadramento_piso'
  | 'reversao_rollback'

export interface HistoricoSalarialRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  funcionario: string
  convencao_origem?: string
  data_alteracao: string
  competencia_vigencia: string
  motivo: HistoricoSalarialMotivo
  salario_anterior: number
  salario_novo: number
  percentual_aplicado?: number
  diferenca_mensal?: number
  retroativo_sugerido?: number
  meses_retroativos?: number
  lote_reajuste_id?: string
  revertido?: boolean
  data_reversao?: string
  detalhes_json?: Record<string, unknown>
  expand?: {
    empresa?: Empresa
    funcionario?: Funcionario
    convencao_origem?: ConvencaoColetivaRecord
  }
}

// === GUIAS & PAGAMENTOS (PAR / PER-DCOMP) ===

export type GuiaTipo = 'darf' | 'darf_previdenciario' | 'dae_par' | 'dctfweb' | 'das' | 'perdcomp'

export type GuiaSituacao = 'pendente' | 'paga' | 'vencida' | 'em_parcelamento' | 'compensada'

export type GuiaOrigem = 'manual' | 'dctfweb' | 'fiscal' | 'conector_rfb' | 'perdcomp'

export interface GuiaPagamentoRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  tipo_guia: GuiaTipo
  codigo_receita: string
  periodo_apuracao: string
  numero_referencia?: string
  descricao?: string
  valor_original?: number
  acrescimos?: number
  valor_total: number
  data_vencimento: string
  data_pagamento?: string
  situacao: GuiaSituacao
  comprovante_arquivo?: string
  origem: GuiaOrigem
  titulo_financeiro?: string
  autenticacao_bancaria?: string
  observacoes?: string
  criado_por?: string
  expand?: {
    empresa?: Empresa
    titulo_financeiro?: ContaFinanceiraRecord
    criado_por?: User
  }
}

export type ModalidadeParcelamento =
  | 'pert_sn'
  | 'pert_demais'
  | 'ordinario_rfb'
  | 'simplificado_previdenciario'
  | 'transacao_tributaria_pgfn'
  | 'perdcomp_compensacao'
  | 'outros'

export type SituacaoParcelamentoRfb =
  | 'em_dia'
  | 'parcela_a_vencer'
  | 'em_atraso'
  | 'liquidado'
  | 'rescindido'

export type ParcelaStatus = 'paga' | 'aberta' | 'atrasada'

export interface ParcelaItem {
  numero: number
  vencimento: string
  valor_principal: number
  juros_selic?: number
  valor_total: number
  status: ParcelaStatus
  data_pagamento?: string | null
  codigo_barras?: string
  observacoes?: string
}

export interface ParcelamentoFederalRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  numero_parcelamento: string
  modalidade: ModalidadeParcelamento
  descricao_modalidade?: string
  data_adesao: string
  total_parcelas: number
  parcelas_quitadas: number
  valor_total_consolidado?: number
  saldo_devedor: number
  situacao_rfb: SituacaoParcelamentoRfb
  proxima_parcela_numero?: number
  proxima_parcela_vencimento?: string
  proxima_parcela_valor?: number
  quadro_parcelas_json?: ParcelaItem[]
  origem_captura: 'manual_contador' | 'conector_rfb_dte'
  observacoes?: string
  criado_por?: string
  expand?: {
    empresa?: Empresa
    criado_por?: User
  }
}

export type SaudeParcelamentoBadge = 'adimplente' | 'vencendo_7d' | 'inadimplente'

export interface ResumoGuiasPagamentosEmpresa {
  totalAberto: number
  totalPagoAno: number
  totalVencido: number
  qtdGuiasVencidas: number
  qtdGuiasAbertas: number
  qtdGuiasPagas: number
  parcelamentosAtivos: number
  saldoDevedorParcelamentos: number
  parcelamentosComAtraso: number
  parcelamentosVencendo7d: number
  regularidadeTributaria: 'regular' | 'alerta' | 'irregular'
}

// ==========================================
// 1. MÓDULO SPED & ESCRITURAÇÃO (ECD / ECF / EFD)
// ==========================================

export type SpedTipoArquivo = 'ecd' | 'ecf' | 'efd_icms_ipi' | 'efd_contribuicoes'
export type SpedStatus = 'gerado' | 'validado' | 'transmitido_manual'
export type SpedFinalidade = 'original' | 'retificadora'

export interface SpedArquivoRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  tipo: SpedTipoArquivo
  competencia: string
  ano_calendario: number
  versao_layout: string
  finalidade: SpedFinalidade
  status: SpedStatus
  hash_md5: string
  total_linhas: number
  tamanho_bytes?: number
  conteudo_txt?: string
  arquivo_sped?: string
  resumo_blocos_json?: Record<string, number>
  recibo_transmissao_pva?: string
  data_transmissao_pva?: string
  observacoes?: string
  gerado_por?: string
  expand?: {
    empresa?: Empresa
    gerado_por?: User
  }
}

export interface ValidacaoSpedItem {
  campo: string
  mensagem: string
  bloqueante: boolean
}

export interface ValidacaoSpedResult {
  valido: boolean
  erros: ValidacaoSpedItem[]
  avisos: ValidacaoSpedItem[]
}

// ==========================================
// 2. MÓDULO ANALYTICS TRIBUTÁRIO DA CARTEIRA
// ==========================================

export type DivergenciaSeveridade = 'info' | 'alerta' | 'critico'

export interface InsightDivergencia {
  id: string
  empresaId: string
  empresaNome: string
  competencia: string
  tipo:
    | 'salto_carga'
    | 'valor_zerado'
    | 'aliquota_anomala'
    | 'credito_esquecido'
    | 'descompasso_folha'
  titulo: string
  explicacao: string
  severidade: DivergenciaSeveridade
  link: string
  impactoEstimado?: number
}

export interface MesCargaTributaria {
  competencia: string
  mesAnoLabel: string
  faturamento: number
  impostosFederais: number
  impostosEstaduaisMunicipais: number
  impostosTrabalhistasPrevidenciarios: number
  totalTributos: number
  aliquotaEfetiva: number // %
  variacaoMoM?: number // %
  variacaoYoY?: number // %
}

export interface RankingEmpresaCarga {
  empresaId: string
  razaoSocial: string
  nomeFantasia: string
  cnpj: string
  regime: string
  faturamentoTotalPeriodo: number
  tributosTotalPeriodo: number
  aliquotaEfetivaMedia: number
  tendencia: 'alta' | 'estavel' | 'baixa'
  oportunidades: string[]
  temDivergenciaCritica: boolean
}

export interface AnalyticsTributarioCarteira {
  periodoMeses: 6 | 12 | 24
  totalFaturamentoCarteira: number
  totalTributosCarteira: number
  aliquotaMediaCarteira: number
  serieMensalConsolidada: MesCargaTributaria[]
  seriesPorEmpresa: Record<string, MesCargaTributaria[]>
  rankingEmpresas: RankingEmpresaCarga[]
  insightsDivergencias: InsightDivergencia[]
}

// ==========================================
// 3. MÓDULO MONITORAMENTO LEGISLATIVO
// ==========================================

export type PublicacaoFonte = 'dou' | 'rfb' | 'comite_gestor_ibs' | 'sefaz_estadual' | 'outros'
export type PublicacaoClassificacao = 'aliquota' | 'obrigacao_acessoria' | 'prazo' | 'norma_geral'
export type PublicacaoCriticidade = 'alta' | 'media' | 'baixa'
export type PublicacaoStatus = 'nova' | 'analisada' | 'arquivada'
export type PublicacaoOrigemCaptura =
  | 'manual_supervisionado'
  | 'importacao_json'
  | 'api_dou_simulada'
  | 'conector_externo'

export interface EmpresaImpactadaCalculo {
  empresaId: string
  nome: string
  uf?: string
  regime?: string
  setor?: string
  faturamentoMedioMensal: number
  custoAnteriorMensal: number
  custoNovoMensal: number
  impactoFinanceiro: number
  impactoPercentual: number
  orientacao: string
}

export interface ImpactoCalculadoJson {
  totalEmpresasAfetadas: number
  variacaoPercentualAliquota?: number
  impactoFinanceiroMensalTotal: number
  detalhesPorEmpresa: EmpresaImpactadaCalculo[]
}

export interface PublicacaoLegislativaRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  titulo: string
  numero_norma: string
  fonte: PublicacaoFonte
  data_publicacao: string
  data_vigencia?: string
  classificacao: PublicacaoClassificacao
  criticidade: PublicacaoCriticidade
  resumo: string
  conteudo_completo?: string
  link_oficial?: string
  tributo_afetado?: string
  aliquota_anterior?: number
  aliquota_nova?: number
  regimes_afetados_json?: string[]
  setores_afetados_json?: string[]
  impacto_calculado_json?: ImpactoCalculadoJson
  status: PublicacaoStatus
  origem_captura: PublicacaoOrigemCaptura
  analisado_por?: string
  analisado_em?: string
  notas_analise?: string
  expand?: {
    analisado_por?: User
  }
}

// ==========================================
// 4. MÓDULO BUSCA AUTOMÁTICA DE NF-e (DESTINATÁRIO / SEFAZ DFe)
// ==========================================

export type NfeAmbiente = 'producao' | 'homologacao'
export type NfeStatusConexao = 'conectado' | 'modo_supervisao' | 'erro_credenciais' | 'desconectado'
export type NfeStatusSefaz = 'autorizada' | 'cancelada' | 'denegada'
export type NfeStatusManifestacao =
  | 'sem_manifestacao'
  | 'ciencia'
  | 'confirmada'
  | 'desconhecida'
  | 'nao_realizada'
export type NfeOrigemCaptura = 'busca_sefaz_auto' | 'chave_manual_publica' | 'importacao_xml'
export type NfeOrigemAcionamento =
  | 'manual'
  | 'cron_diario'
  | 'teste_credenciais'
  | 'consulta_chave_manual'
export type NfeModoOperacao = 'sefaz_distribuicao_real' | 'modo_supervisao' | 'consulta_publica'

export interface NfeDiagnosticoItens {
  empresa_cnpj?: string
  certificado_detectado: boolean
  certificado_tipo_a1?: boolean
  certificado_arquivo_pfx?: boolean
  certificado_valido?: boolean
  dias_restantes?: number
  titular?: string
  emissor?: string
  senha_presente: boolean
  ambiente: NfeAmbiente
  comunicacao_sefaz_dist_dfe?: boolean
  suporte_consulta_publica_chave?: boolean
}

export interface NfeDiagnosticoResult {
  status: NfeStatusConexao
  mensagem: string
  data_verificacao: string
  itens_checados: NfeDiagnosticoItens
}

export interface NfeConfigRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  busca_automatica_ativa: boolean
  ambiente: NfeAmbiente
  certificado_a1?: string
  senha_certificado?: string
  ultimo_nsu?: string
  max_nsu?: string
  auto_importar_ged: boolean
  auto_ciencia_operacao: boolean
  status_conexao: NfeStatusConexao
  ultimo_diagnostico_json?: NfeDiagnosticoResult
  ultima_sincronizacao_em?: string
  total_notas_recebidas?: number
  expand?: {
    empresa?: Empresa
    certificado_a1?: CertificadoDigitalRecord
  }
}

export interface NfeRecebidaRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  chave_acesso: string
  numero?: string
  serie?: string
  cnpj_emitente: string
  razao_social_emitente: string
  nome_fantasia_emitente?: string
  uf_emitente?: string
  data_emissao?: string
  data_autorizacao?: string
  valor_total: number
  valor_icms?: number
  cfop_principal?: string
  natureza_operacao?: string
  nsu?: string
  tipo_operacao?: '0_entrada' | '1_saida'
  status_sefaz: NfeStatusSefaz
  status_manifestacao: NfeStatusManifestacao
  data_manifestacao?: string
  justificativa_manifestacao?: string
  manifestado_por?: string
  documento_ged?: string
  xml_armazenado?: string
  origem_captura: NfeOrigemCaptura
  metadados_json?: Record<string, unknown>
  expand?: {
    empresa?: Empresa
    manifestado_por?: User
    documento_ged?: Documento
  }
}

export interface NfeSyncLogRecord {
  id: string
  created: string
  updated: string
  tenant_id: string
  empresa: string
  origem_acionamento: NfeOrigemAcionamento
  sucesso: boolean
  modo_operacao: NfeModoOperacao
  notas_encontradas: number
  notas_novas_importadas: number
  ultimo_nsu_consultado?: string
  duracao_ms: number
  mensagem: string
  detalhes_json?: Record<string, unknown>
  executado_por?: string
  expand?: {
    empresa?: Empresa
    executado_por?: User
  }
}

export interface NfeSincronizarResult {
  sucesso: boolean
  modo_operacao: NfeModoOperacao
  notas_encontradas: number
  notas_novas_importadas: number
  ultimo_nsu?: string
  mensagem: string
  duracao_ms: number
  error?: string
}

// ==========================================
// MÓDULO ABERTURA DE EMPRESA (CONSTITUIÇÃO)
// ==========================================

export type NaturezaJuridicaTipo =
  | 'slu'
  | 'ltda'
  | 'mei'
  | 'ei'
  | 'eireli_extinta'
  | 'sa_fechada'
  | 'sa_aberta'
  | 'sociedade_simples_pura'
  | 'sociedade_simples_ltda'
  | 'associacao'

export type StatusProcessoAbertura =
  | 'nao_iniciado'
  | 'em_andamento'
  | 'pendencia_documental'
  | 'protocolado_junta'
  | 'registrado_concluido'
  | 'cancelado'

export type StatusItemChecklist = 'pendente' | 'recebido' | 'em_andamento' | 'nao_aplicavel'
export type StatusEtapaPipeline = 'pendente' | 'em_andamento' | 'concluido' | 'com_pendencia'

export interface SocioAberturaItem {
  id: string
  tipo_pessoa: 'PF' | 'PJ'
  nome_razao: string
  cpf_cnpj: string
  percentual_cotas: number
  quantidade_cotas?: number
  valor_participacao: number
  data_entrada: string
  pais_residencia: string
  residente_exterior: boolean
  cargo_funcao: string
  representante_legal?: string
  qualificacao?: string
  pro_labore?: boolean
}

export interface CnaeItem {
  codigo: string
  descricao: string
  exigeConselho?: boolean
  orgaoRegistro?: string
  impedidoMei?: boolean
  anexoSimples?: string
}

export interface CnaesAberturaConfig {
  principal: CnaeItem
  secundarios: CnaeItem[]
}

export interface EtapaPipelineItem {
  id: string
  nome: string
  status: StatusEtapaPipeline
  data_inicio?: string
  data_conclusao?: string
  responsavel?: string
  observacao?: string
  protocolo?: string
  anexo_arquivo_nome?: string
  ged_documento_id?: string
}

export interface ChecklistDocItem {
  id: string
  categoria:
    | 'socios'
    | 'empresa'
    | 'viabilidade'
    | 'societario'
    | 'orgao_classe'
    | 'mercantil'
    | 'licencas'
    | 'outros'
  titulo: string
  obrigatorio: boolean
  status: StatusItemChecklist
  data_recebimento?: string
  detalhe?: string
  ged_documento_id?: string
  nome_arquivo?: string
}

export type StatusItemChecklistOnboarding = 'pendente' | 'enviado' | 'aprovado' | 'recusado'

export interface OnboardingChecklistItem {
  id: string
  titulo: string
  categoria:
    | 'socios'
    | 'empresa'
    | 'viabilidade'
    | 'societario'
    | 'orgao_classe'
    | 'mercantil'
    | 'licencas'
    | 'outros'
  obrigatorio: boolean
  status: StatusItemChecklistOnboarding
  detalhe?: string
  ged_documento_id?: string
  nome_arquivo?: string
  arquivo_url?: string
  enviado_em?: string
  revisado_em?: string
  motivo_recusa?: string
}

export type StatusOnboardingWorkflow =
  | 'em_andamento'
  | 'aguardando_cliente'
  | 'em_analise'
  | 'concluido'
  | 'cancelado'

export interface DadosPreliminaresOnboarding {
  razao_social_pretendida?: string
  nome_fantasia_pretendido?: string
  natureza_juridica?: NaturezaJuridicaTipo
  cnpj_pretendido?: string
  cnae_principal_codigo?: string
  cnae_principal_descricao?: string
  capital_social_pretendido?: number
  sugestao_razao_social?: string
  sugestao_cliente_nome?: string
  sugestao_cliente_telefone?: string
  sugestao_cliente_email?: string
  socios?: Array<{
    nome: string
    cpf: string
    email?: string
    telefone?: string
    percentual_cotas: number
  }>
}

export interface CompanyOnboardingWorkflowRecord extends RecordModel {
  tenant_id: string
  empresa_id?: string
  solicitante_id?: string
  titulo: string
  razao_social_pretendida?: string
  nome_fantasia_pretendido?: string
  natureza_juridica?: NaturezaJuridicaTipo
  porte_pretendido?: EmpresaPorte
  regime_pretendido?: 'simples_nacional' | 'simei' | 'lucro_presumido' | 'lucro_real'
  status: StatusOnboardingWorkflow
  pipeline_etapas_json?: EtapaPipelineItem[]
  checklist_docs_json?: OnboardingChecklistItem[]
  checklist_passos_json?: ItemCheckPassoAbertura[]
  dados_preliminares_json?: DadosPreliminaresOnboarding
  token: string
  link_ativo: boolean
  expira_em?: string
  cliente_nome?: string
  cliente_email?: string
  cliente_telefone?: string
  observacoes?: string
  contrato_honorario_id?: string
  expand?: {
    empresa_id?: Empresa
    solicitante_id?: User
    tenant_id?: Tenant
    contrato_honorario_id?: ContratoHonorarioRecord
  }
}

export interface CompanyFormationRecord extends RecordModel {
  tenant_id: string
  empresa: string
  natureza_juridica: NaturezaJuridicaTipo
  porte_pretendido?: EmpresaPorte
  regime_pretendido?: 'simples_nacional' | 'simei' | 'lucro_presumido' | 'lucro_real'
  status_processo: StatusProcessoAbertura
  capital_social_total?: number
  quotas_total?: number
  valor_nominal_quota?: number
  socios_json?: SocioAberturaItem[]
  cnaes_json?: CnaesAberturaConfig
  etapas_json?: EtapaPipelineItem[]
  documentos_checklist_json?: ChecklistDocItem[]
  checklist_passos_json?: ItemCheckPassoAbertura[]
  base_legal_versao?: string
  integracao_gerada?: boolean
  dados_fiscais_integrados_em?: string
  observacoes?: string
  responsavel?: string
  expand?: {
    empresa?: Empresa
    responsavel?: User
  }
}

export interface NfeManifestarResult {
  sucesso: boolean
  mensagem: string
  evento?: Record<string, unknown>
  error?: string
}

export interface NfeConsultarChaveResult {
  sucesso: boolean
  mensagem: string
  nfe_id?: string
  chave_acesso?: string
  numero?: string
  serie?: string
  emitente?: string
  valor_total?: number
  documento_ged_id?: string
  error?: string
}

// -----------------------------------------------------------------------------
// MIGRAÇÕES DE ESCRITÓRIO: ENTRADA & SAÍDA COM ONBOARDING / HANDOVER RASTREÁVEL
// -----------------------------------------------------------------------------
export type MigracaoTipo = 'entrada' | 'saida'
export type MigracaoStatus = 'iniciado' | 'em_andamento' | 'bloqueado' | 'concluido' | 'cancelado'

export type ItemMigracaoCategoria =
  | 'contrato_honorarios'
  | 'procuracoes'
  | 'arquivos_anteriores'
  | 'certificados_senhas'
  | 'cadastros_fiscais'
  | 'pendencias_parcelamentos'
  | 'saldos_contabeis'
  | 'regime_tributario'
  | 'data_corte'
  | 'declaracoes_fiscais'
  | 'handover_arquivos'
  | 'revogacao_acessos'
  | 'termo_responsabilidade'
  | 'outros'

export interface ItemChecklistMigracao {
  id: string
  codigo: string
  titulo: string
  descricao: string
  categoria: ItemMigracaoCategoria
  obrigatorio: boolean
  concluido: boolean
  concluido_em?: string
  responsavel_nome?: string
  responsavel_id?: string
  observacao?: string
  documento_ged_id?: string
  documento_ged_nome?: string
}

export interface HistoricoMigracaoAtividade {
  id: string
  data: string
  usuario_id?: string
  usuario_nome?: string
  acao: string
  detalhes?: string
}

export interface EmpresaMigracaoOnboardingRecord extends RecordModel {
  tenant_id: string
  empresa_id: string
  tipo: MigracaoTipo
  status: MigracaoStatus
  responsavel_id?: string
  data_inicio?: string
  data_corte?: string
  primeira_competencia?: string
  contador_anterior?: string
  novo_contador?: string
  contato_outro_contador?: string
  regime_tributario_definido?: string
  motivo_saida?: string
  checklist_itens_json: ItemChecklistMigracao[]
  historico_atividades_json?: HistoricoMigracaoAtividade[]
  observacoes?: string
  concluido_em?: string
  concluido_por_id?: string
  contrato_honorario_id?: string
  expand?: {
    empresa_id?: Empresa
    responsavel_id?: User
    concluido_por_id?: User
    tenant_id?: Tenant
    contrato_honorario_id?: ContratoHonorarioRecord
  }
}

// -----------------------------------------------------------------------------
// FASE 2: DEFIS (Declaração de Informações Socioeconômicas e Fiscais)
// -----------------------------------------------------------------------------
export type DefisStatus = 'rascunho' | 'pronto' | 'transmitido_supervisao'
export type DefisTipoDeclaracao = 'original' | 'retificadora'
export type DefisModoOperacao = 'supervisionado' | 'conector_oficial'

export interface DefisElementoFiscal {
  receita_mercado_interno: number
  receita_mercado_externo: number
  receita_locacao_bens: number
  receita_isenta_imune: number
  ganhos_capital: number
  despesas_operacionais_totais: number
  lucro_apurado: number
  rendimento_socios_isento: number
  rendimento_socios_tributado: number
  saldo_caixa_inicio: number
  saldo_caixa_fim: number
  compras_mercadorias: number
}

export interface DefisSocioParticipacao {
  nome: string
  cpf: string
  percentual_participacao: number
  pro_labore_anual: number
  rendimentos_isentos_lucros: number
  irrf_retido: number
}

export interface DefisDeclaracaoRecord extends RecordModel {
  tenant_id: string
  empresa: string
  ano_calendario: number
  exercicio: number
  tipo_declaracao: DefisTipoDeclaracao
  status: DefisStatus
  modo_operacao: DefisModoOperacao
  faturamento_anual_declarado: number
  total_das_pago: number
  total_empregados_inicio: number
  total_empregados_fim: number
  elementos_fiscais_json: DefisElementoFiscal
  dados_societarios_json: DefisSocioParticipacao[]
  recibo_numero?: string
  data_transmissao?: string
  transmitido_por?: string
  observacoes?: string
  arquivo_exportado_txt?: string
  expand?: {
    empresa?: Empresa
    transmitido_por?: User
    tenant_id?: Tenant
  }
}

// -----------------------------------------------------------------------------
// FASE 2: IMPORTAÇÃO DE XML FISCAL EM LOTE (NF-e mod 55 e NFS-e)
// -----------------------------------------------------------------------------
export type XmlTipoDocumento = 'nfe_55' | 'nfse'
export type XmlStatusPrevia = 'pronta' | 'duplicada' | 'erro'
export type XmlAcaoDuplicidade = 'atualizar' | 'pular'

export interface XmlImpostoItem {
  base_calculo?: number
  aliquota?: number
  valor?: number
}

export interface XmlParsedNota {
  arquivo_nome: string
  tipo: XmlTipoDocumento
  status_previa: XmlStatusPrevia
  motivo_status?: string
  chave_acesso: string
  numero: string
  serie?: string
  data_emissao: string
  competencia: string // MM/YYYY
  // Emitente
  emitente_cnpj_cpf: string
  emitente_razao: string
  emitente_fantasia?: string
  emitente_uf?: string
  // Destinatário / Tomador
  destinatario_cnpj_cpf: string
  destinatario_razao: string
  // Valores
  valor_total: number
  valor_servicos?: number
  valor_produtos?: number
  natureza_operacao?: string
  cfop_principal?: string
  // Impostos
  icms?: XmlImpostoItem
  ipi?: XmlImpostoItem
  pis?: XmlImpostoItem
  cofins?: XmlImpostoItem
  iss?: XmlImpostoItem & { retido?: boolean }
  ir?: XmlImpostoItem
  inss?: XmlImpostoItem
  csll?: XmlImpostoItem
  // XML original
  conteudo_xml: string
  // Duplicidade
  nota_existente_id?: string
  colecao_destino: 'nfe_recebidas' | 'nfse_notas_emitidas'
}

export interface PreviaImportacaoXmlResult {
  total_arquivos: number
  prontas: number
  duplicadas: number
  erros: number
  itens: XmlParsedNota[]
}

export interface ExecutarImportacaoXmlResult {
  sucesso: boolean
  total_processados: number
  total_criados: number
  total_atualizados: number
  total_ignorados: number
  total_erros: number
  lote_contabil_id?: string
  mensagens: string[]
}
