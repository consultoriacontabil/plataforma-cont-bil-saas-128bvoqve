/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 0169 — Correção da semeadura da integração ELLIZA → Rumo
 * (rodada corretiva da 0166, conforme relatório de validação).
 *
 * O que falhou na 0166 e é corrigido aqui (idempotente por tenant):
 *  1. sops.nivel_autonomia é select com valores nivel_1_automatico /
 *     nivel_2_supervisionado / nivel_3_aprovacao_obrigatoria — a 0166 gravou
 *     'autonomo'/'executar_com_aprovacao' e a validação rejeitou. Aqui os 10
 *     SOPs SOP-ELZ são semeados com os valores corretos do enum, mantendo as
 *     etapas_template_json coerentes com o enum de elliza_comandos.
 *  2. mapeamento_contabil.origem é select required ["obrigacao","documento"] —
 *     a 0166 gravou 'dominio_migrado'. Aqui os 12 mapeamentos A/B são gravados
 *     com origem "documento" e conta_debito/conta_credito resolvidos por
 *     código no plano_contas real do tenant (relations required).
 *  3. elliza_diretivas.atividade não tinha os códigos das consultas/certidões
 *     no enum — a 0166 só conseguiu gravar whatsapp_envio. Aqui o enum é
 *     estendido e as 10 diretivas são semeadas (nível 'autonomo' /
 *     'executar_com_aprovacao', que já existem no enum de nivel_autonomia).
 *  4. Chave rpa_desktop e elliza_perfil: garantidos idempotentes (já existem).
 */
migrate(
  (app) => {
    var findRec = function (collectionName, filter) {
      try {
        return app.findFirstRecordByFilter(collectionName, filter)
      } catch (_) {
        return null
      }
    }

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
          if (mudou) {
            app.save(col)
            console.log('[MIG-0169] enum ' + collectionName + '.' + fieldName + ' estendido.')
          }
        }
      } catch (err) {
        console.log(
          '[MIG-0169] ensureSelectValues ' + collectionName + '.' + fieldName + ': ' + err,
        )
      }
    }

    // ------- 0. enum de elliza_diretivas.atividade ganha as atividades da ponte
    ensureSelectValues('elliza_diretivas', 'atividade', [
      'consultar_cnpj',
      'cnd_federal',
      'cnd_estadual',
      'cnd_municipal',
      'cndt',
      'comprovante_cnpj',
      'extrair_documento',
      'pesquisa_tributaria',
      'conciliar_xml',
    ])

    var tenants = app.findRecordsByFilter('tenants', 'id != ""', '', 100, 0)
    if (tenants.length === 0) {
      console.log('[MIG-0169] Nenhum tenant — nada a semear.')
      return
    }

    // coleção interna p/ texto claro da chave (caso não exista ainda)
    try {
      app.findCollectionByNameOrId('elliza_chaves_secretas')
    } catch (_) {
      var secretaCol = new Collection({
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
      var tenantId = tenants[tIdx].id

      // --------------------------------- 1. chave rpa_desktop (idempotente)
      var chaveCol
      try {
        chaveCol = app.findCollectionByNameOrId('elliza_agente_externo_chaves')
      } catch (errCol) {
        console.log('[MIG-0169] Coleção elliza_agente_externo_chaves inexistente: ' + errCol)
        continue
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
          try {
            var secreta = new Record(app.findCollectionByNameOrId('elliza_chaves_secretas'))
            secreta.set('tenant_id', tenantId)
            secreta.set('chave_id', chaveRec.id)
            secreta.set('valor_texto_claro', apiKey)
            secreta.set('visualizada', false)
            app.save(secreta)
          } catch (errSec) {
            console.log('[MIG-0169] AVISO texto claro da chave: ' + errSec)
          }
        } catch (errChave) {
          console.log('[MIG-0169] AVISO chave: ' + errChave)
        }
      }

      // ------------------------------------ 2. elliza_perfil (idempotente)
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
          console.log('[MIG-0169] AVISO elliza_perfil: ' + errPerfil)
          perfil = null
        }
      }

      // ---------------------------------------- 3. elliza_diretivas (10)
      var DIRETIVAS = [
        [
          'consultar_cnpj',
          'autonomo',
          'Consulta de CNPJ na Receita Federal (cartão CNPJ, sócios, CNAEs).',
        ],
        [
          'cnd_federal',
          'autonomo',
          'Emissão de Certidão Negativa de Débitos Federais (Receita/PGFN).',
        ],
        [
          'cnd_estadual',
          'autonomo',
          'Emissão de CND Estadual (Sefaz/FAZENDA do estado da empresa).',
        ],
        ['cnd_municipal', 'autonomo', 'Emissão de CND Municipal (prefeitura da sede da empresa).'],
        ['cndt', 'autonomo', 'Emissão de CND Trabalhista (CNDT — Tribunal Superior do Trabalho).'],
        [
          'comprovante_cnpj',
          'autonomo',
          'Emissão do Comprovante de Inscrição e Situação Cadastral do CNPJ.',
        ],
        [
          'extrair_documento',
          'autonomo',
          'Leitura e extração de dados de documentos fiscais/contábeis (PDF/XML).',
        ],
        [
          'pesquisa_tributaria',
          'autonomo',
          'Pesquisa tributária e legislativa em fontes oficiais.',
        ],
        [
          'whatsapp_envio',
          'executar_com_aprovacao',
          'Disparo de mensagens WhatsApp via ZAP da ELLIZA desktop — exige aprovação humana prévia.',
        ],
        [
          'conciliar_xml',
          'executar_com_aprovacao',
          'Conciliação de XML/extrato PDF→OFX gerando lançamentos contábeis — exige aprovação antes de gravar no razão.',
        ],
      ]
      for (var d = 0; d < DIRETIVAS.length; d++) {
        var atividade = DIRETIVAS[d][0]
        var nivelDir = DIRETIVAS[d][1]
        var obsDir = DIRETIVAS[d][2]
        var recDir = findRec(
          'elliza_diretivas',
          "tenant_id = '" + tenantId + "' && atividade = '" + atividade + "'",
        )
        if (!recDir) {
          try {
            recDir = new Record(app.findCollectionByNameOrId('elliza_diretivas'))
            recDir.set('tenant_id', tenantId)
            recDir.set('atividade', atividade)
            recDir.set('nivel_autonomia', nivelDir)
            recDir.set('ativo', true)
            recDir.set('limite_diario', nivelDir === 'autonomo' ? 50 : 10)
            recDir.set('observacoes', obsDir)
            if (perfil) recDir.set('perfil_elliza', perfil.id)
            app.save(recDir)
          } catch (errDirSave) {
            console.log('[MIG-0169] AVISO diretiva ' + atividade + ': ' + errDirSave)
          }
        }
      }

      // ------------------------------------------------- 4. SOPs (10) — enum correto
      // nivel_1_automatico = consultas/certidões/extrator/leads;
      // nivel_3_aprovacao_obrigatoria = conciliação e NFS-e.
      function etapa(o, t, a, tc, ok, er) {
        return {
          ordem: o,
          titulo: t,
          acao: a,
          tipo_comando: tc,
          criterio_sucesso: ok,
          criterio_erro: er,
          evidencia_obrigatoria: true,
          nonce_requerido: true,
          credenciais: 'apenas_por_id (nunca no payload)',
        }
      }
      var N1 = 'nivel_1_automatico'
      var N3 = 'nivel_3_aprovacao_obrigatoria'
      var SOP_LISTA = [
        {
          codigo: 'SOP-ELZ-001',
          nome: 'Consultar CNPJ',
          area: 'fiscal',
          nivel: N1,
          objetivo:
            'Consultar a situação cadastral do CNPJ na Receita Federal e registrar a evidência.',
          saida: 'Cartão CNPJ e situação cadastral anexados como evidência.',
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
          nivel: N1,
          objetivo: 'Emitir a Certidão Negativa de Débitos Federais via portal Receita/PGFN.',
          saida: 'PDF da certidão federal anexado ao processo (validade conferida).',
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
          nivel: N1,
          objetivo: 'Emitir a Certidão Negativa de Débitos Estaduais no portal da Sefaz do estado.',
          saida: 'PDF da certidão estadual anexado ao processo.',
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
          nivel: N1,
          objetivo: 'Emitir a Certidão Negativa de Débitos Municipais na prefeitura da sede.',
          saida: 'PDF da certidão municipal anexado ao processo.',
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
          nivel: N1,
          objetivo: 'Emitir a Certidão Negativa de Débitos Trabalhistas no portal do TST.',
          saida: 'PDF da CNDT anexado ao processo.',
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
          nivel: N1,
          objetivo: 'Emitir o Comprovante de Inscrição e Situação Cadastral do CNPJ.',
          saida: 'PDF do comprovante de inscrição anexado ao processo.',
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
          nivel: N3,
          objetivo:
            'Converter extrato PDF em OFX, conciliar com XML/lançamentos e propor lançamentos contábeis para aprovação humana.',
          saida:
            'Lançamentos conciliados aguardando aprovação; OFX importado; divergências listadas.',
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
          nivel: N1,
          objetivo:
            'Extrair dados estruturados de documentos fiscais e contábeis (PDF/XML/imagens).',
          saida: 'Dados extraídos em JSON estruturado com evidência anexada.',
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
          nivel: N3,
          objetivo:
            'Encaminhar pedido de emissão de NFS-e pela esteira nfse_solicitacoes (a emissão oficial fica na esteira com supervisão).',
          saida: 'Solicitação registrada na esteira nfse_solicitacoes com evidência.',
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
          nivel: N1,
          objetivo:
            'Qualificar leads de entrada consultando CNPJ e histórico, sem envio automático de propostas.',
          saida: 'Lead qualificado com score e observações registradas.',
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

      for (var s = 0; s < SOP_LISTA.length; s++) {
        var sopDef = SOP_LISTA[s]
        var sopRec = findRec(
          'sops',
          "tenant_id = '" + tenantId + "' && codigo = '" + sopDef.codigo + "'",
        )
        try {
          if (!sopRec) {
            sopRec = new Record(app.findCollectionByNameOrId('sops'))
            sopRec.set('tenant_id', tenantId)
            sopRec.set('codigo', sopDef.codigo)
            sopRec.set('nome', sopDef.nome)
            sopRec.set('area', sopDef.area)
            sopRec.set('versao', '2026.4')
            sopRec.set('objetivo', sopDef.objetivo)
            sopRec.set('agente_nome', 'elliza-rpa-desktop')
            sopRec.set('nivel_autonomia', sopDef.nivel)
            sopRec.set('etapas_template_json', sopDef.etapas)
            sopRec.set('requer_aprovacao', sopDef.nivel === N3)
            sopRec.set(
              'criterios_sucesso',
              'Evidência anexada com nonce válido; critérios de cada etapa atendidos.',
            )
            sopRec.set(
              'criterios_erro',
              'Reportar via POST /elliza-agente/tarefas/:id/reportar-erro; NUNCA adivinhar dados críticos; marcar BLOQUEADO + processo_pendencias quando aplicável.',
            )
            sopRec.set('saida', sopDef.saida)
            sopRec.set('ativo', true)
            app.save(sopRec)
          } else if (sopRec.get('nivel_autonomia') !== sopDef.nivel) {
            // corrige registro legado gravado com valor fora do enum atual
            sopRec.set('nivel_autonomia', sopDef.nivel)
            sopRec.set('requer_aprovacao', sopDef.nivel === N3)
            app.save(sopRec)
          }
        } catch (errSopSave) {
          console.log('[MIG-0169] AVISO SOP ' + sopDef.codigo + ': ' + errSopSave)
        }
      }

      // ------------------------ 5. mapeamento_contabil (12) — origem válida
      var mapCol
      try {
        mapCol = app.findCollectionByNameOrId('mapeamento_contabil')
      } catch (errMap) {
        console.log('[MIG-0169] Coleção mapeamento_contabil inexistente: ' + errMap)
        mapCol = null
      }

      if (mapCol) {
        // resolve contas por código no plano_contas REAL do tenant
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
          // Grupo A — DÉBITOS da conciliação bancária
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
            chave: 'GRUPO_A_IMOBILIZADO',
            desc: 'Grupo A (débito): aquisição de imobilizado',
            deb: '1.2.1',
            cred: '1.1.2',
          },
          // Grupo B — CRÉDITOS da conciliação bancária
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
            var idDeb = contaPorCodigo(grp.deb)
            var idCred = contaPorCodigo(grp.cred)
            if (!idDeb || !idCred) {
              console.log(
                '[MIG-0169] AVISO mapeamento ' +
                  grp.chave +
                  ': conta ' +
                  grp.deb +
                  ' ou ' +
                  grp.cred +
                  ' ausente no plano_contas do tenant ' +
                  tenantId +
                  ' — mapeamento não gravado.',
              )
              continue
            }
            try {
              mapRec = new Record(mapCol)
              mapRec.set('tenant_id', tenantId)
              mapRec.set('chave', grp.chave)
              mapRec.set('descricao', grp.desc)
              mapRec.set('conta_debito', idDeb)
              mapRec.set('conta_credito', idCred)
              mapRec.set('origem', 'documento')
              app.save(mapRec)
            } catch (errMapSave) {
              console.log('[MIG-0169] AVISO mapeamento ' + grp.chave + ': ' + errMapSave)
            }
          }
        }
      }

      console.log(
        '[MIG-0169] Correção da semeadura ELLIZA→Rumo concluída para tenant ' + tenantId + '.',
      )
    }
  },
  (app) => {
    // Down: best-effort — nenhum efeito estrutural permanente desta migração
    console.log('[MIG-0169] down: nada a reverter (semeadura idempotente).')
  },
)
