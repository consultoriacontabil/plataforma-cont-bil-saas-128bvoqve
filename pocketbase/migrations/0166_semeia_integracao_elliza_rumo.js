/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 0166 — Semeadura da integração ELLIZA → Rumo conforme
 * docs/contrato-integracao-elliza.md (contrato campo a campo).
 *
 * Semeia (idempotente):
 *  1. Chave do agente externo (rpa_desktop) em elliza_agente_externo_chaves,
 *     com hash SHA-256 e áreas limitadas (fiscal/contabil/atendimento).
 *     O texto claro NUNCA fica no repositório: é guardado uma única vez na
 *     coleção interna 'elliza_chaves_secretas' para cópia única no painel.
 *  2. Registro do perfil operacional elliza_perfil (slug 'elliza').
 *  3. Diretivas em elliza_diretivas por atividade: consultas/certidões
 *     autônomas; whatsapp_envio e conciliar_xml com aprovação humana.
 *  4. SOPs do checklist de automações Rumo (10 automações) com
 *     etapas_template_json prontas para instanciar processos e jobs.
 *  5. mapeamento_contabil com Grupos A (débito) e B (crédito), resolvendo
 *     contas do plano de contas por código quando existirem.
 */
migrate(
  (app) => {
    // ---------------------------------------------------------------- helpers
    var ensureSelectValues = function (collectionName, fieldName, novosValores) {
      try {
        var col = app.findCollectionByNameOrId(collectionName)
        var field = col.fields.getByName(fieldName)
        if (field && field.type === 'select' && field.values) {
          var mudou = false
          for (var i = 0; i < novosValores.length; i++) {
            if (field.values.indexOf(novosValores[i]) === -1) {
              field.values.push(novosValores[i])
              mudou = true
            }
          }
          if (mudou) app.save(col)
        }
      } catch (err) {
        console.log(
          '[MIG-0166] ensureSelectValues ' + collectionName + '.' + fieldName + ': ' + err,
        )
      }
    }

    var findRec = function (collectionName, filter) {
      try {
        return app.findFirstRecordByFilter(collectionName, filter)
      } catch (_) {
        return null
      }
    }

    // ------------------------------------------------------------- 1. tenants
    var tenants = app.findRecordsByFilter('tenants', 'id != ""', '', 100, 0)
    if (tenants.length === 0) {
      console.log('[MIG-0166] Nenhum tenant — nada a semear.')
      return
    }

    // ------------------------------------------ 1a. coleção de chave em claro
    var secretaCol
    try {
      secretaCol = app.findCollectionByNameOrId('elliza_chaves_secretas')
    } catch (_) {
      secretaCol = new Collection({
        name: 'elliza_chaves_secretas',
        type: 'base',
        fields: [
          { name: 'tenant_id', type: 'text', required: true },
          { name: 'chave_id', type: 'text', required: true },
          { name: 'valor_texto_claro', type: 'text', required: true },
          { name: 'visualizada', type: 'bool', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_chaves_secretas_chave ON elliza_chaves_secretas (chave_id)',
        ],
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: null,
        updateRule: "@request.auth.id != ''",
        deleteRule: null,
      })
      app.save(secretaCol)
    }

    for (var tIdx = 0; tIdx < tenants.length; tIdx++) {
      var tenant = tenants[tIdx]
      var tenantId = tenant.id

      // ------------------------------------------------- 1b. chave rpa_desktop
      var chaveCol
      try {
        chaveCol = app.findCollectionByNameOrId('elliza_agente_externo_chaves')
      } catch (errCol) {
        console.log('[MIG-0166] Coleção elliza_agente_externo_chaves inexistente: ' + errCol)
        return
      }

      var chaveRec = findRec(
        'elliza_agente_externo_chaves',
        "identificador_agente = 'elliza-rpa-desktop' && tenant_id = '" + tenantId + "'",
      )
      if (!chaveRec) {
        var apiKey = 'elliza_rpa_' + $security.randomString(40)
        chaveRec = new Record(chaveCol)
        chaveRec.set('tenant_id', tenantId)
        chaveRec.set('nome', 'ELLIZA RPA Desktop (robô local)')
        chaveRec.set('identificador_agente', 'elliza-rpa-desktop')
        chaveRec.set('tipo_integracao', 'rpa_desktop')
        chaveRec.set('api_key_hash', $security.sha256(apiKey))
        chaveRec.set('api_key_prefixo', apiKey.slice(0, 12))
        chaveRec.set('status', 'ativo')
        chaveRec.set('permite_execucao', true)
        chaveRec.set('permite_evidencia', true)
        chaveRec.set('limitar_areas_json', ['fiscal', 'contabil', 'atendimento'])
        try {
          app.save(chaveRec)
          console.log(
            '[MIG-0166] Chave rpa_desktop criada (hash salvo, texto claro na coleção interna).',
          )
          try {
            var secreta = new Record(secretaCol)
            secreta.set('tenant_id', tenantId)
            secreta.set('chave_id', chaveRec.id)
            secreta.set('valor_texto_claro', apiKey)
            secreta.set('visualizada', false)
            app.save(secreta)
          } catch (errSec) {
            console.log('[MIG-0166] AVISO: falha ao guardar texto claro: ' + errSec)
          }
        } catch (errSave) {
          console.log('[MIG-0166] AVISO: falha ao salvar chave: ' + errSave)
        }
      }

      // --------------------------------------------------- 2. elliza_perfil
      var perfil = findRec('elliza_perfil', "tenant_id = '" + tenantId + "'")
      if (!perfil) {
        try {
          perfil = new Record(app.findCollectionByNameOrId('elliza_perfil'))
          perfil.set('tenant_id', tenantId)
          perfil.set('nome_exibicao', 'ELLIZA Contábil (IA)')
          perfil.set('slug', 'elliza')
          perfil.set('versao_motor', 'v1.5.0-ponte-rumo')
          perfil.set('status', 'ativo')
          perfil.set('tipo_agente', 'hiperautomacao_247')
          perfil.set(
            'descricao',
            'Motor de hiperautomação 24/7 integrado ao RPA desktop (elliza-rpa-desktop) conforme contrato ELLIZA↔Rumo.',
          )
          perfil.set('modo_operacao_padrao', 'autonomo_diretivas')
          perfil.set('configuracoes_json', {
            ponte_rumo_ativa: true,
            nonce_anti_duplicidade: true,
            evidencia_obrigatoria: true,
            bloqueio_humano: 'BLOQUEADO + processo_pendencias',
            credenciais_apenas_por_id: true,
          })
          app.save(perfil)
        } catch (errPerfil) {
          console.log('[MIG-0166] AVISO elliza_perfil: ' + errPerfil)
          perfil = null
        }
      }

      // ------------------------------------------------- 3. elliza_diretivas
      ensureSelectValues('elliza_diretivas', 'atividade', [
        'consultar_cnpj',
        'cnd_federal',
        'cnd_estadual',
        'cnd_municipal',
        'cndt',
        'comprovante_cnpj',
        'extrair_documento',
        'pesquisa_tributaria',
        'whatsapp_envio',
        'conciliar_xml',
      ])
      ensureSelectValues('elliza_diretivas', 'nivel_autonomia', [
        'autonomo',
        'executar_com_aprovacao',
      ])

      var diretivasCol
      try {
        diretivasCol = app.findCollectionByNameOrId('elliza_diretivas')
      } catch (errDir) {
        console.log('[MIG-0166] Coleção elliza_diretivas inexistente: ' + errDir)
        diretivasCol = null
      }

      var DIRETIVAS = [
        [
          'consultar_cnpj',
          'autonomo',
          true,
          'Consulta de CNPJ na Receita Federal (cartão CNPJ, sócios, CNAEs).',
        ],
        [
          'cnd_federal',
          'autonomo',
          true,
          'Emissão de Certidão Negativa de Débitos Federais (Receita/PGFN).',
        ],
        [
          'cnd_estadual',
          'autonomo',
          true,
          'Emissão de CND Estadual (Sefaz/FAZENDA do estado da empresa).',
        ],
        [
          'cnd_municipal',
          'autonomo',
          true,
          'Emissão de CND Municipal (prefeitura da sede da empresa).',
        ],
        [
          'cndt',
          'autonomo',
          true,
          'Emissão de CND Trabalhista (CNDT — Tribunal Superior do Trabalho).',
        ],
        [
          'comprovante_cnpj',
          'autonomo',
          true,
          'Emissão do Comprovante de Inscrição e Situação Cadastral do CNPJ.',
        ],
        [
          'extrair_documento',
          'autonomo',
          true,
          'Leitura e extração de dados de documentos fiscais/contábeis (PDF/XML).',
        ],
        [
          'pesquisa_tributaria',
          'autonomo',
          true,
          'Pesquisa tributária e legislativa em fontes oficiais.',
        ],
        [
          'whatsapp_envio',
          'executar_com_aprovacao',
          true,
          'Disparo de mensagens WhatsApp via ZAP da ELLIZA desktop — exige aprovação humana prévia.',
        ],
        [
          'conciliar_xml',
          'executar_com_aprovacao',
          true,
          'Conciliação de XML/extrato PDF→OFX gerando lançamentos contábeis — exige aprovação antes de gravar no razão.',
        ],
      ]

      if (diretivasCol) {
        for (var d = 0; d < DIRETIVAS.length; d++) {
          var atividade = DIRETIVAS[d][0]
          var nivel = DIRETIVAS[d][1]
          var ativa = DIRETIVAS[d][2]
          var obs = DIRETIVAS[d][3]
          var rec = findRec(
            'elliza_diretivas',
            "tenant_id = '" + tenantId + "' && atividade = '" + atividade + "'",
          )
          if (!rec) {
            try {
              rec = new Record(diretivasCol)
              rec.set('tenant_id', tenantId)
              rec.set('atividade', atividade)
              rec.set('nivel_autonomia', nivel)
              rec.set('ativo', ativa)
              rec.set('limite_diario', nivel === 'autonomo' ? 50 : 10)
              rec.set('observacoes', obs)
              if (perfil) rec.set('perfil_elliza', perfil.id)
              app.save(rec)
            } catch (errDirSave) {
              console.log('[MIG-0166] AVISO diretiva ' + atividade + ': ' + errDirSave)
            }
          }
        }
      }

      // --------------------------------------------------------- 4. SOPs
      var sopsCol
      try {
        sopsCol = app.findCollectionByNameOrId('sops')
      } catch (errSop) {
        console.log('[MIG-0166] Coleção sops inexistente: ' + errSop)
        sopsCol = null
      }

      function etapa(ordem, titulo, acao, tipoComando, critOk, critErro) {
        return {
          ordem: ordem,
          titulo: titulo,
          acao: acao,
          tipo_comando: tipoComando,
          criterio_sucesso: critOk,
          criterio_erro: critErro,
          evidencia_obrigatoria: true,
          nonce_requerido: true,
          credenciais: 'apenas_por_id (nunca no payload)',
        }
      }

      var SOP_LISTA = [
        {
          codigo: 'SOP-ELZ-001',
          nome: 'Consultar CNPJ',
          area: 'fiscal',
          autonomia: 'autonomo',
          aprovacao: false,
          saida: 'Cartão CNPJ e situação cadastral anexados como evidência.',
          objetivo:
            'Consultar a situação cadastral do CNPJ na Receita Federal e registrar a evidência.',
          etapas: [
            etapa(
              1,
              'Abrir portal da Receita (serviço consulta CNPJ)',
              'Navegar até consultacnpj.receita.fazenda.gov.br',
              'consultar_cnpj',
              'Página de consulta carregada',
              'Portal indisponível ou captcha não resolvido',
            ),
            etapa(
              2,
              'Informar CNPJ e consultar',
              'Digitar o CNPJ (nunca credenciais no payload) e submeter',
              'consultar_cnpj',
              'Cartão CNPJ exibido',
              'CNPJ inexistente ou erro de validação',
            ),
            etapa(
              3,
              'Capturar evidência e concluir',
              'Salvar captura/JSON do resultado com nonce da tarefa',
              'consultar_api',
              'Evidência registrada no processo',
              'Falha ao gravar evidência',
            ),
          ],
        },
        {
          codigo: 'SOP-ELZ-002',
          nome: 'CND Federal',
          area: 'fiscal',
          autonomia: 'autonomo',
          aprovacao: false,
          saida: 'PDF da certidão federal anexado ao processo (validade conferida).',
          objetivo: 'Emitir a Certidão Negativa de Débitos Federais via portal Receita/PGFN.',
          etapas: [
            etapa(
              1,
              'Abrir Consulta Certidão Federal',
              'Acessar o serviço de certidão conjunta RFB/PGFN',
              'consultar_api',
              'Portal carregado',
              'Portal indisponível',
            ),
            etapa(
              2,
              'Consultar certidão por CNPJ',
              'Informar CNPJ e emitir a certidão',
              'cnd_federal',
              'Certidão emitida (negativa, positiva com efeito ou pendente)',
              'Erro de emissão',
            ),
            etapa(
              3,
              'Baixar PDF e registrar evidência',
              'Anexar o PDF com nonce e data de validade',
              'consultar_api',
              'Evidência anexada',
              'Download falhou',
            ),
          ],
        },
        {
          codigo: 'SOP-ELZ-003',
          nome: 'CND Estadual',
          area: 'fiscal',
          autonomia: 'autonomo',
          aprovacao: false,
          saida: 'PDF da certidão estadual anexado ao processo.',
          objetivo: 'Emitir a Certidão Negativa de Débitos Estaduais no portal da Sefaz do estado.',
          etapas: [
            etapa(
              1,
              'Abrir portal da Sefaz estadual',
              'Navegar ao serviço de certidão do estado da empresa',
              'raspar_portal',
              'Portal carregado',
              'Portal indisponível',
            ),
            etapa(
              2,
              'Emitir certidão estadual',
              'Informar CNPJ/IE e emitir',
              'cnd_estadual',
              'Certidão emitida',
              'Erro de emissão',
            ),
            etapa(
              3,
              'Baixar e anexar evidência',
              'Salvar PDF com nonce',
              'consultar_api',
              'Evidência anexada',
              'Download falhou',
            ),
          ],
        },
        {
          codigo: 'SOP-ELZ-004',
          nome: 'CND Municipal',
          area: 'fiscal',
          autonomia: 'autonomo',
          aprovacao: false,
          saida: 'PDF da certidão municipal anexado ao processo.',
          objetivo: 'Emitir a Certidão Negativa de Débitos Municipais na prefeitura da sede.',
          etapas: [
            etapa(
              1,
              'Abrir portal da prefeitura',
              'Navegar ao serviço de certidão municipal',
              'raspar_portal',
              'Portal carregado',
              'Portal indisponível',
            ),
            etapa(
              2,
              'Emitir certidão municipal',
              'Informar CNPJ/inscrição municipal e emitir',
              'cnd_municipal',
              'Certidão emitida',
              'Erro de emissão',
            ),
            etapa(
              3,
              'Baixar e anexar evidência',
              'Salvar PDF com nonce',
              'consultar_api',
              'Evidência anexada',
              'Download falhou',
            ),
          ],
        },
        {
          codigo: 'SOP-ELZ-005',
          nome: 'CNDT (Certidão Trabalhista)',
          area: 'pessoal',
          autonomia: 'autonomo',
          aprovacao: false,
          saida: 'PDF da CNDT anexado ao processo.',
          objetivo: 'Emitir a Certidão Negativa de Débitos Trabalhistas no portal do TST.',
          etapas: [
            etapa(
              1,
              'Abrir portal CNDT',
              'Acessar cndt.tst.jus.br',
              'raspar_portal',
              'Portal carregado',
              'Portal indisponível',
            ),
            etapa(
              2,
              'Emitir CNDT',
              'Informar CNPJ e emitir',
              'cndt',
              'Certidão emitida',
              'Erro de emissão',
            ),
            etapa(
              3,
              'Baixar e anexar evidência',
              'Salvar PDF com nonce',
              'consultar_api',
              'Evidência anexada',
              'Download falhou',
            ),
          ],
        },
        {
          codigo: 'SOP-ELZ-006',
          nome: 'Comprovante de Inscrição CNPJ',
          area: 'fiscal',
          autonomia: 'autonomo',
          aprovacao: false,
          saida: 'PDF do comprovante de inscrição anexado ao processo.',
          objetivo: 'Emitir o Comprovante de Inscrição e Situação Cadastral do CNPJ.',
          etapas: [
            etapa(
              1,
              'Abrir serviço Comprovante CNPJ',
              'Acessar serviço da Receita Federal',
              'raspar_portal',
              'Portal carregado',
              'Portal indisponível',
            ),
            etapa(
              2,
              'Emitir comprovante',
              'Informar CNPJ e gerar o comprovante',
              'comprovante_cnpj',
              'Comprovante gerado',
              'Erro de emissão',
            ),
            etapa(
              3,
              'Baixar e anexar evidência',
              'Salvar PDF com nonce',
              'consultar_api',
              'Evidência anexada',
              'Download falhou',
            ),
          ],
        },
        {
          codigo: 'SOP-ELZ-007',
          nome: 'Conciliação bancária + Extrato PDF→OFX',
          area: 'contabil',
          autonomia: 'executar_com_aprovacao',
          aprovacao: true,
          saida:
            'Lançamentos conciliados aguardando aprovação; OFX importado; divergências listadas.',
          objetivo:
            'Converter extrato PDF em OFX, conciliar com XML/lançamentos e propor lançamentos contábeis para aprovação humana.',
          etapas: [
            etapa(
              1,
              'Converter extrato PDF em OFX',
              'Ler o PDF do extrato e gerar OFX estruturado',
              'extrair_documento',
              'OFX gerado e validado',
              'PDF ilegível ou layout desconhecido',
            ),
            etapa(
              2,
              'Conciliar com XML e lançamentos',
              'Casar débitos/créditos com documentos fiscais',
              'conciliar_xml',
              'Conciliação concluída sem duplicidades (nonce verificado)',
              'Divergência de valores ou duplicidade',
            ),
            etapa(
              3,
              'Propor lançamentos e BLOQUEAR para aprovação',
              'Marcar processo como BLOQUEADO + processo_pendencias até aprovação humana',
              'consultar_api',
              'Lançamentos propostos e aguardando aprovação',
              'Falha ao registrar proposta',
            ),
          ],
        },
        {
          codigo: 'SOP-ELZ-008',
          nome: 'Leitor de documentos fiscais/contábeis',
          area: 'contabil',
          autonomia: 'autonomo',
          aprovacao: false,
          saida: 'Dados extraídos em JSON estruturado com evidência anexada.',
          objetivo:
            'Extrair dados estruturados de documentos fiscais e contábeis (PDF/XML/imagens).',
          etapas: [
            etapa(
              1,
              'Receber documento',
              'Carregar arquivo do processo (credenciais apenas por id)',
              'sync_ged',
              'Arquivo disponível',
              'Arquivo corrompido',
            ),
            etapa(
              2,
              'Extrair dados',
              'Aplicar leitura estruturada e classificar tipo de documento',
              'extrair_documento',
              'JSON estruturado gerado',
              'Layout não reconhecido',
            ),
            etapa(
              3,
              'Registrar evidência',
              'Anexar extração com nonce',
              'consultar_api',
              'Evidência registrada',
              'Falha ao gravar',
            ),
          ],
        },
        {
          codigo: 'SOP-ELZ-009',
          nome: 'NFS-e (emissão via esteira)',
          area: 'fiscal',
          autonomia: 'autonomo',
          aprovacao: false,
          saida: 'Solicitação registrada na esteira nfse_solicitacoes com evidência.',
          objetivo:
            'Encaminhar pedido de emissão de NFS-e pela esteira nfse_solicitacoes (a emissão oficial fica na esteira com supervisão).',
          etapas: [
            etapa(
              1,
              'Ler pedido do cliente',
              'Interpretar solicitação de NFS-e (chat/whatsapp/portal)',
              'chat_objetivo',
              'Pedido compreendido com dados mínimos',
              'Dados incompletos — retornar ao cliente',
            ),
            etapa(
              2,
              'Registrar na esteira nfse_solicitacoes',
              'Criar solicitação com nonce anti-duplicidade',
              'consultar_api',
              'Solicitação criada',
              'Solicitação duplicada ou erro',
            ),
            etapa(
              3,
              'Comunicar retorno',
              'Avisar status pela esteira (envio WhatsApp passa pela diretiva whatsapp_envio com aprovação)',
              'enviar_zap',
              'Cliente avisado (com aprovação quando exigida)',
              'Falha de comunicação',
            ),
          ],
        },
        {
          codigo: 'SOP-ELZ-010',
          nome: 'Qualificação de leads',
          area: 'atendimento',
          autonomia: 'autonomo',
          aprovacao: false,
          saida: 'Lead qualificado com score e observações registradas.',
          objetivo:
            'Qualificar leads de entrada consultando CNPJ e histórico, sem envio automático de propostas.',
          etapas: [
            etapa(
              1,
              'Coletar dados do lead',
              'Capturar contato e necessidade no atendimento',
              'chat_objetivo',
              'Dados mínimos coletados',
              'Lead incompleto',
            ),
            etapa(
              2,
              'Consultar CNPJ do lead',
              'Verificar situação cadastral na Receita',
              'consultar_cnpj',
              'Consulta concluída',
              'CNPJ inexistente',
            ),
            etapa(
              3,
              'Classificar e registrar',
              'Gerar score de qualificação com evidência e nonce',
              'pesquisa_tributaria',
              'Lead classificado e registrado',
              'Falha ao registrar',
            ),
          ],
        },
      ]

      if (sopsCol) {
        for (var s = 0; s < SOP_LISTA.length; s++) {
          var sopDef = SOP_LISTA[s]
          var sopRec = findRec(
            'sops',
            "tenant_id = '" + tenantId + "' && codigo = '" + sopDef.codigo + "'",
          )
          if (!sopRec) {
            try {
              sopRec = new Record(sopsCol)
              sopRec.set('tenant_id', tenantId)
              sopRec.set('codigo', sopDef.codigo)
              sopRec.set('nome', sopDef.nome)
              sopRec.set('area', sopDef.area)
              sopRec.set('versao', '2026.4')
              sopRec.set('objetivo', sopDef.objetivo)
              sopRec.set('agente_nome', 'elliza-rpa-desktop')
              sopRec.set('nivel_autonomia', sopDef.autonomia)
              sopRec.set('etapas_template_json', sopDef.etapas)
              sopRec.set('requer_aprovacao', sopDef.aprovacao)
              sopRec.set(
                'criterios_sucesso',
                'Evidência anexada com nonce válido; critérios de cada etapa atendidos.',
              )
              sopRec.set(
                'criterios_erro',
                'Reportar via POST /elliza-agente/tarefas/:id/reportar-erro; NUNCA adivinhar dados críticos; marcar BLOQUEADO + processo_pendencias quando aplicável.',
              )
              sopRec.set('saida', sopDef.saida)
              app.save(sopRec)
            } catch (errSopSave) {
              console.log('[MIG-0166] AVISO SOP ' + sopDef.codigo + ': ' + errSopSave)
            }
          }
        }
      }

      // -------------------------------------------- 5. mapeamento_contabil
      var mapCol
      try {
        mapCol = app.findCollectionByNameOrId('mapeamento_contabil')
      } catch (errMap) {
        console.log('[MIG-0166] Coleção mapeamento_contabil inexistente: ' + errMap)
        mapCol = null
      }

      if (mapCol) {
        // Resolve contas por código quando existirem no plano de contas do tenant
        var contaPorCodigo = function (codigo) {
          try {
            return app.findFirstRecordByFilter(
              'plano_contas',
              "tenant_id = '" + tenantId + "' && codigo = '" + codigo + "'",
            ).id
          } catch (_) {
            return ''
          }
        }

        var GRUPOS = [
          // Grupo A — DÉBITO (substitui grupos do Domínio)
          {
            chave: 'GRUPO_A_FOLHA_PESSOAL',
            desc: 'Grupo A (débito): despesas de folha e pessoal',
            deb: '5.2.1',
            cred: '2.1.2',
          },
          {
            chave: 'GRUPO_A_TRIBUTOS',
            desc: 'Grupo A (débito): despesas/apuração de tributos',
            deb: '5.2.3',
            cred: '2.1.3',
          },
          {
            chave: 'GRUPO_A_FORNECEDORES',
            desc: 'Grupo A (débito): custos/despesas de fornecedores',
            deb: '5.1.1',
            cred: '2.1.1',
          },
          {
            chave: 'GRUPO_A_ENERGIA_TELEFONIA',
            desc: 'Grupo A (débito): despesas administrativas (energia, telefonia, aluguel)',
            deb: '5.2.2',
            cred: '2.1.1',
          },
          {
            chave: 'GRUPO_A_TAXAS_BANCARIAS',
            desc: 'Grupo A (débito): taxas e tarifas bancárias',
            deb: '5.2.2',
            cred: '1.1.2',
          },
          {
            chave: 'GRUPO_A_IMOBILOZADO',
            desc: 'Grupo A (débito): aquisição de imobilizado',
            deb: '1.2.1',
            cred: '1.1.2',
          },
          // Grupo B — CRÉDITO (substitui grupos do Domínio)
          {
            chave: 'GRUPO_B_RECEITA_SERVICOS',
            desc: 'Grupo B (crédito): receita de serviços prestados / NFS-e',
            deb: '1.1.2',
            cred: '4.2.1',
          },
          {
            chave: 'GRUPO_B_RECEITA_MERCADORIAS',
            desc: 'Grupo B (crédito): receita de venda de mercadorias',
            deb: '1.1.2',
            cred: '4.1.1',
          },
          {
            chave: 'GRUPO_B_RECEBIMENTO_CLIENTES',
            desc: 'Grupo B (crédito): recebimento de clientes (baixa de recebíveis)',
            deb: '1.1.2',
            cred: '1.1.3',
          },
          {
            chave: 'GRUPO_B_EMPESTIMOS',
            desc: 'Grupo B (crédito): entrada de empréstimos e financiamentos',
            deb: '1.1.2',
            cred: '2.2.1',
          },
          {
            chave: 'GRUPO_B_CAPITAL_SOCIAL',
            desc: 'Grupo B (crédito): integralização de capital social',
            deb: '1.1.2',
            cred: '3.1',
          },
          {
            chave: 'GRUPO_B_OBREGACOES_TRAB',
            desc: 'Grupo B (crédito): provisão de obrigações trabalhistas',
            deb: '5.2.1',
            cred: '2.1.2',
          },
        ]

        for (var g = 0; g < GRUPOS.length; g++) {
          var grp = GRUPOS[g]
          var mapRec = findRec(
            'mapeamento_contabil',
            "tenant_id = '" + tenantId + "' && chave = '" + grp.chave + "'",
          )
          if (!mapRec) {
            try {
              mapRec = new Record(mapCol)
              mapRec.set('tenant_id', tenantId)
              mapRec.set('chave', grp.chave)
              mapRec.set('descricao', grp.desc)
              mapRec.set('conta_debito', contaPorCodigo(grp.deb))
              mapRec.set('conta_credito', contaPorCodigo(grp.cred))
              mapRec.set('origem', 'dominio_migrado')
              mapRec.set(
                'observacao',
                'Semeadura migração 0166 — conferir contas no plano de contas da Rumo.',
              )
              app.save(mapRec)
            } catch (errMapSave) {
              // fallback: salvar com campos mínimos
              try {
                mapRec = new Record(mapCol)
                mapRec.set('tenant_id', tenantId)
                mapRec.set('chave', grp.chave)
                mapRec.set('conta_debito', contaPorCodigo(grp.deb))
                mapRec.set('conta_credito', contaPorCodigo(grp.cred))
                app.save(mapRec)
              } catch (errMapMin) {
                console.log('[MIG-0166] AVISO mapeamento ' + grp.chave + ': ' + errMapMin)
              }
            }
          }
        }
      }

      console.log('[MIG-0166] Semeadura ELLIZA→Rumo concluída para tenant ' + tenantId + '.')
    } // fim loop tenants
  },
  (app) => {
    // Down: remove apenas o que esta migração semeou (best-effort)
    try {
      var sec = app.findCollectionByNameOrId('elliza_chaves_secretas')
      app.delete(sec)
    } catch (_) {}
  },
)
