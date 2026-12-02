/**
 * Manual Operacional da Plataforma — POP POC-001.
 * Conteúdo validado pelo usuário no chat: ciclo mensal completo, rotinas
 * diárias, semanais e regras transversais. Cada etapa aponta a TELA REAL do
 * app (nome + rota existente no router), QUEM EXECUTA e as EVIDÊNCIAS
 * esperadas. Consumido pela página /manual-operacional (PDF via window.print).
 */

export type Executor =
  | 'Gestor'
  | 'Operador'
  | 'Robô ELLIZA'
  | 'Gestor + Robô ELLIZA'
  | 'Operador + Robô ELLIZA'

export interface EtapaPop {
  ordem: number
  titulo: string
  tela: string
  rota: string
  executor: Executor
  evidencias: string[]
}

export interface RotinaPop {
  id: string
  titulo: string
  periodicidade: 'Ciclo mensal' | 'Diária' | 'Semanal' | 'Transversal'
  descricao: string
  etapas: EtapaPop[]
}

export const POP_CODIGO = 'POC-001'

export const ROTINAS_POP: RotinaPop[] = [
  {
    id: 'ciclo-mensal',
    titulo: 'Ciclo mensal completo',
    periodicidade: 'Ciclo mensal',
    descricao:
      'Sequência obrigatória de fechamento da competência: da abertura no Painel de Controle até o envio dos resultados ao cliente pelo Rumo Whats. Cada etapa só é iniciada quando a anterior registra evidência.',
    etapas: [
      {
        ordem: 1,
        titulo: 'Abertura da competência (visão por departamento)',
        tela: 'Painel de Controle — visão por departamento',
        rota: '/dashboard',
        executor: 'Gestor',
        evidencias: [
          'Departamentos do ciclo exibidos como módulos clicáveis, com painel de tarefas inline',
          'Competência selecionada e pendências do mês listadas',
        ],
      },
      {
        ordem: 2,
        titulo: 'Recepção de documentos (GED com leitura automática)',
        tela: 'Documentos (GED Inteligente)',
        rota: '/documentos',
        executor: 'Operador + Robô ELLIZA',
        evidencias: [
          'Documentos da competência classificados automaticamente (tipo, CNPJ, datas)',
          'Fila de sugestões de vínculo confirmada — nenhuma sugestão pendente de confirmação humana',
          'Empresa vinculada visível na lista do GED',
        ],
      },
      {
        ordem: 3,
        titulo: 'Movimentos fiscais',
        tela: 'Módulo Fiscal (Makro) — Preparar e Movimentações',
        rota: '/modulo-fiscal',
        executor: 'Operador + Robô ELLIZA',
        evidencias: [
          'XMLs de NF-e/NFS-e importados em lote da competência',
          'Entradas, saídas e serviços com ICMS/ICMS-ST/FCP-ST por documento conferidos',
        ],
      },
      {
        ordem: 4,
        titulo: 'Escrituração contábil',
        tela: 'Módulo Contábil (Makro) — Lançamentos e Fechamento',
        rota: '/modulo-contabil',
        executor: 'Operador',
        evidencias: [
          'Lotes contábeis gerados a partir da folha e do fiscal',
          'Lançamentos confirmados e balancete da competência consistente',
        ],
      },
      {
        ordem: 5,
        titulo: 'Folha / Departamento Pessoal',
        tela: 'Módulo Pessoal (Makro) — Preparar, Movimentações e Obrigações',
        rota: '/modulo-pessoal',
        executor: 'Operador',
        evidencias: [
          'Holerites processados com líquido conferido',
          'Lote contábil da folha gerado e eventos enviados',
        ],
      },
      {
        ordem: 6,
        titulo: 'Obrigações acessórias',
        tela: 'Obrigações + Fiscal (SPED & Escrituração)',
        rota: '/obrigacoes',
        executor: 'Operador + Robô ELLIZA',
        evidencias: [
          'Obrigações da competência com status "transmitida" e recibo anexado',
          'SPED (ECD/ECF/EFD) acessível pelo Fiscal: /fiscal?tab=sped',
        ],
      },
      {
        ordem: 7,
        titulo: 'Client-facing — Faturamento e Contratos',
        tela: 'Contratos & Propostas — aba Faturamento Recorrente',
        rota: '/contratos?tab=faturamento',
        executor: 'Gestor',
        evidencias: [
          'Faturas de honorários do mês geradas pela recorrência',
          'Contratos ativos e propostas em assinatura visíveis',
        ],
      },
      {
        ordem: 8,
        titulo: 'Cobranças e baixa de guias',
        tela: 'Financeiro — a Pagar / a Receber / Conciliação',
        rota: '/financeiro',
        executor: 'Operador',
        evidencias: [
          'Guias com baixa registrada (data de pagamento, valor pago, código de autenticação)',
          'Conciliação bancária da competência sem divergências abertas',
        ],
      },
      {
        ordem: 9,
        titulo: 'Envio de resultados ao cliente',
        tela: 'Rumo Whats — Painel e Transmissão',
        rota: '/extensao',
        executor: 'Robô ELLIZA',
        evidencias: [
          'Disparos de resultados enfileirados na fila do WhatsApp (wa_whats_disparos)',
          'Entregas confirmadas no painel do canal',
        ],
      },
    ],
  },
  {
    id: 'diarias',
    titulo: 'Rotinas diárias',
    periodicidade: 'Diária',
    descricao:
      'Checagens de curto prazo executadas todos os dias úteis, de manhã: posição da carteira, fila de mensagens e decisões pendentes do agente.',
    etapas: [
      {
        ordem: 1,
        titulo: 'Painel do dia',
        tela: 'Painel de Controle',
        rota: '/dashboard',
        executor: 'Operador',
        evidencias: [
          'Obrigações atrasadas ou vencendo em até 7 dias revisadas',
          'Tarefas do dia atribuídas por departamento',
        ],
      },
      {
        ordem: 2,
        titulo: 'Fila do WhatsApp (Rumo Whats)',
        tela: 'Rumo Whats — Painel do Canal',
        rota: '/extensao',
        executor: 'Robô ELLIZA',
        evidencias: [
          'Pedidos de NFS-e pelo WhatsApp roteados para a fila (nfse_solicitacoes)',
          'Disparos pendentes/falhos da fila reprocessados',
        ],
      },
      {
        ordem: 3,
        titulo: 'Aprovações propostas pela ELLIZA',
        tela: 'Aprovações do Agente',
        rota: '/aprovacoes',
        executor: 'Gestor',
        evidencias: [
          'Ações pendentes decididas (aprovadas ou rejeitadas com justificativa)',
          'Segregação respeitada: quem propôs não aprova (recusado pelo servidor)',
        ],
      },
    ],
  },
  {
    id: 'semanais',
    titulo: 'Rotinas semanais',
    periodicidade: 'Semanal',
    descricao:
      'Ritual semanal de integridade da carteira: regularidade fiscal dos clientes, qualidade dos leads e segurança da informação.',
    etapas: [
      {
        ordem: 1,
        titulo: 'Validade de certidões e regularidade',
        tela: 'Empresas — Regularidade por empresa',
        rota: '/empresas',
        executor: 'Operador',
        evidencias: [
          'Certidões vencendo em até 15 dias identificadas',
          'Renovações solicitadas e status de regularidade atualizado por empresa',
        ],
      },
      {
        ordem: 2,
        titulo: 'Leads e qualificação',
        tela: 'Elliza (Hiperautomação 24/7)',
        rota: '/elliza',
        executor: 'Robô ELLIZA',
        evidencias: [
          'Leads da semana consultados (CNPJ, certidões) e classificados',
          'Consultas autônomas registradas com limite de 50/dia respeitado',
        ],
      },
      {
        ordem: 3,
        titulo: 'Backup independente',
        tela: 'Sistema de Backup Independente',
        rota: '/backup',
        executor: 'Gestor',
        evidencias: [
          'Execuções da semana com status "sucesso"',
          'Exportação em lote do GED conferida',
        ],
      },
    ],
  },
  {
    id: 'transversais',
    titulo: 'Regras transversais',
    periodicidade: 'Transversal',
    descricao:
      'Regras que valem em qualquer rotina: como dados entram na plataforma, como a ação do robô é comprovada e como a competência fechada é protegida.',
    etapas: [
      {
        ordem: 1,
        titulo: 'Importação de empresas sem travas',
        tela: 'Empresas — Importar Empresas (Migração)',
        rota: '/empresas',
        executor: 'Gestor',
        evidencias: [
          'Linha com razão social em branco NÃO interrompe a importação — empresa identificada pelo CNPJ formatado',
          'Relatório do modal mostra importadas, avisos e rejeitadas com motivo',
        ],
      },
      {
        ordem: 2,
        titulo: 'Evidências de robô (ELISA/ELLIZA)',
        tela: 'Fila da Elliza',
        rota: '/elisa-fila',
        executor: 'Robô ELLIZA',
        evidencias: [
          'Cada job carrega evidência do passo (dados do robô) e status',
          'Jobs com aprovação (ex.: whatsapp_envio, conciliar_xml) não executam sem aprovação humana',
        ],
      },
      {
        ordem: 3,
        titulo: 'Trilha de auditoria',
        tela: 'Trilha de Auditoria',
        rota: '/auditoria',
        executor: 'Gestor',
        evidencias: [
          'Alterações sensíveis com autor, ação e data registrados',
          'Decisões de aprovação/rejeição do agente rastreáveis',
        ],
      },
      {
        ordem: 4,
        titulo: 'Competência fechada é bloqueada',
        tela: 'Fecho Mensal & Checklist',
        rota: '/fecho-mensal',
        executor: 'Gestor',
        evidencias: [
          'Competência marcada como fechada não aceita edição retroativa',
          'Reabertura exige decisão registrada (auditoria)',
        ],
      },
    ],
  },
]
