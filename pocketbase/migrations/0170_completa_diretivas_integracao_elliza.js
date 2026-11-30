/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 0170 — Complementa a semeadura da integração ELLIZA → Rumo.
 *
 * Diagnóstico: a migration 0169 chamou ensureSelectValues() para estender o enum
 * de elliza_diretivas.atividade, mas a alteração não persistiu (o pocketbase-jsvm
 * devolve os valores do campo select como um wrapper imutável de slice em alguns
 * casos — o push não chega ao save). Resultado: apenas whatsapp_envio existia.
 *
 * Aqui o enum é substituído de forma explícita (array novo gravado no campo), as
 * 10 diretivas são semeadas de forma idempotente (a 0169 já criou whatsapp_envio
 * — não recria nada) e a mapeamento_contabil recebe os 12 mapeamentos do Grupo
 * A/B caso a 0169 não tenha conseguido gravá-los.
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

    // ------------------ 0. enum de elliza_diretivas.atividade (substituição explícita)
    try {
      var colDir = app.findCollectionByNameOrId('elliza_diretivas')
      var fAtiv = colDir.fields.getByName('atividade')
      var VALORES_ATIVIDADE = [
        'folha_dp',
        'fiscal_apuracao',
        'contabil_lancamentos',
        'obrigacoes_transmissao',
        'whatsapp_envio',
        'cobranca',
        'atendimento',
        'consultar_cnpj',
        'cnd_federal',
        'cnd_estadual',
        'cnd_municipal',
        'cndt',
        'comprovante_cnpj',
        'extrair_documento',
        'pesquisa_tributaria',
        'conciliar_xml',
      ]
      var precisaSubstituir = false
      var existentes = {}
      for (var v = 0; v < fAtiv.values.length; v++) {
        existentes[fAtiv.values[v]] = true
      }
      for (var n = 0; n < VALORES_ATIVIDADE.length; n++) {
        if (!existentes[VALORES_ATIVIDADE[n]]) {
          precisaSubstituir = true
          break
        }
      }
      if (precisaSubstituir) {
        fAtiv.values = VALORES_ATIVIDADE
        app.save(colDir)
        console.log('[MIG-0170] enum elliza_diretivas.atividade substituído (16 valores).')
      } else {
        console.log('[MIG-0170] enum elliza_diretivas.atividade já completo.')
      }
    } catch (errEnum) {
      console.log('[MIG-0170] AVISO enum atividade: ' + errEnum)
      return
    }

    // -------------------------------------------------- 1. diretivas (10, idempotente)
    var tenants = app.findRecordsByFilter('tenants', 'id != ""', '', 100, 0)
    var DIRETIVAS = [
      [
        'consultar_cnpj',
        'autonomo',
        50,
        'Consulta de CNPJ na Receita Federal (cartão CNPJ, sócios, CNAEs).',
      ],
      [
        'cnd_federal',
        'autonomo',
        50,
        'Emissão de Certidão Negativa de Débitos Federais (Receita/PGFN).',
      ],
      [
        'cnd_estadual',
        'autonomo',
        50,
        'Emissão de CND Estadual (Sefaz/FAZENDA do estado da empresa).',
      ],
      [
        'cnd_municipal',
        'autonomo',
        50,
        'Emissão de CND Municipal (prefeitura da sede da empresa).',
      ],
      [
        'cndt',
        'autonomo',
        50,
        'Emissão de CND Trabalhista (CNDT — Tribunal Superior do Trabalho).',
      ],
      [
        'comprovante_cnpj',
        'autonomo',
        50,
        'Emissão do Comprovante de Inscrição e Situação Cadastral do CNPJ.',
      ],
      [
        'extrair_documento',
        'autonomo',
        50,
        'Leitura e extração de dados de documentos fiscais/contábeis (PDF/XML).',
      ],
      [
        'pesquisa_tributaria',
        'autonomo',
        50,
        'Pesquisa tributária e legislativa em fontes oficiais.',
      ],
      [
        'whatsapp_envio',
        'executar_com_aprovacao',
        10,
        'Disparo de mensagens WhatsApp via ZAP da ELLIZA desktop — exige aprovação humana prévia.',
      ],
      [
        'conciliar_xml',
        'executar_com_aprovacao',
        10,
        'Conciliação de XML/extrato PDF→OFX gerando lançamentos contábeis — exige aprovação antes de gravar no razão.',
      ],
    ]

    for (var t = 0; t < tenants.length; t++) {
      var tenantId = tenants[t].id

      // perfil de referência (criado pela 0169 — id 43hrgn509iq80vk no preview)
      var perfil = findRec('elliza_perfil', "tenant_id = '" + tenantId + "'")

      for (var d = 0; d < DIRETIVAS.length; d++) {
        var atividade = DIRETIVAS[d][0]
        var nivel = DIRETIVAS[d][1]
        var limite = DIRETIVAS[d][2]
        var obs = DIRETIVAS[d][3]
        var recDir = findRec(
          'elliza_diretivas',
          "tenant_id = '" + tenantId + "' && atividade = '" + atividade + "'",
        )
        if (recDir) {
          // confere que o registro legado está ativo e vinculado ao perfil
          if (!recDir.get('ativo')) {
            recDir.set('ativo', true)
            if (perfil) recDir.set('perfil_elliza', perfil.id)
            app.save(recDir)
          }
          continue
        }
        try {
          var nova = new Record(app.findCollectionByNameOrId('elliza_diretivas'))
          nova.set('tenant_id', tenantId)
          nova.set('atividade', atividade)
          nova.set('nivel_autonomia', nivel)
          nova.set('ativo', true)
          nova.set('limite_diario', limite)
          nova.set('observacoes', obs)
          if (perfil) nova.set('perfil_elliza', perfil.id)
          app.save(nova)
        } catch (errDir) {
          console.log('[MIG-0170] AVISO diretiva ' + atividade + ': ' + errDir)
        }
      }

      // ------------------------- 2. mapeamento_contabil (12) — se a 0169 não gravou
      var mapCol = null
      try {
        mapCol = app.findCollectionByNameOrId('mapeamento_contabil')
      } catch (errMap) {
        console.log('[MIG-0170] Coleção mapeamento_contabil inexistente: ' + errMap)
      }
      if (mapCol) {
        var GRUPOS = [
          [
            'GRUPO_A_FOLHA_PESSOAL',
            'Grupo A (débito): despesas de folha e pessoal',
            '5.2.1',
            '2.1.2',
          ],
          ['GRUPO_A_TRIBUTOS', 'Grupo A (débito): despesas/apuração de tributos', '5.2.3', '2.1.3'],
          [
            'GRUPO_A_FORNECEDORES',
            'Grupo A (débito): custos/despesas de fornecedores',
            '5.1.1',
            '2.1.1',
          ],
          [
            'GRUPO_A_ENERGIA_TELEFONIA',
            'Grupo A (débito): despesas administrativas (energia, telefonia, aluguel)',
            '5.2.2',
            '2.1.1',
          ],
          [
            'GRUPO_A_TAXAS_BANCARIAS',
            'Grupo A (débito): taxas e tarifas bancárias',
            '5.2.2',
            '1.1.2',
          ],
          ['GRUPO_A_IMOBILIZADO', 'Grupo A (débito): aquisição de imobilizado', '1.2.1', '1.1.2'],
          [
            'GRUPO_B_RECEITA_SERVICOS',
            'Grupo B (crédito): receita de serviços prestados / NFS-e',
            '1.1.2',
            '4.2.1',
          ],
          [
            'GRUPO_B_RECEITA_MERCADORIAS',
            'Grupo B (crédito): receita de venda de mercadorias',
            '1.1.2',
            '4.1.1',
          ],
          [
            'GRUPO_B_RECEBIMENTO_CLIENTES',
            'Grupo B (crédito): recebimento de clientes (baixa de recebíveis)',
            '1.1.2',
            '1.1.3',
          ],
          [
            'GRUPO_B_EMPESTIMOS',
            'Grupo B (crédito): entrada de empréstimos e financiamentos',
            '1.1.2',
            '2.2.1',
          ],
          [
            'GRUPO_B_CAPITAL_SOCIAL',
            'Grupo B (crédito): integralização de capital social',
            '1.1.2',
            '3.1',
          ],
          [
            'GRUPO_B_OBREGACOES_TRAB',
            'Grupo B (crédito): provisão de obrigações trabalhistas',
            '5.2.1',
            '2.1.2',
          ],
        ]
        var faltamMapeamentos = false
        for (var chk = 0; chk < GRUPOS.length; chk++) {
          if (
            !findRec(
              'mapeamento_contabil',
              "tenant_id = '" + tenantId + "' && chave = '" + GRUPOS[chk][0] + "'",
            )
          ) {
            faltamMapeamentos = true
            break
          }
        }
        if (faltamMapeamentos) {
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
          for (var g = 0; g < GRUPOS.length; g++) {
            var grp = GRUPOS[g]
            if (
              findRec(
                'mapeamento_contabil',
                "tenant_id = '" + tenantId + "' && chave = '" + grp[0] + "'",
              )
            ) {
              continue
            }
            var idDeb = contaPorCodigo(grp[2])
            var idCred = contaPorCodigo(grp[3])
            if (!idDeb || !idCred) {
              console.log(
                '[MIG-0170] AVISO mapeamento ' +
                  grp[0] +
                  ': conta ' +
                  grp[2] +
                  '/' +
                  grp[3] +
                  ' ausente no plano_contas.',
              )
              continue
            }
            try {
              var mapRec = new Record(mapCol)
              mapRec.set('tenant_id', tenantId)
              mapRec.set('chave', grp[0])
              mapRec.set('descricao', grp[1])
              mapRec.set('conta_debito', idDeb)
              mapRec.set('conta_credito', idCred)
              mapRec.set('origem', 'documento')
              app.save(mapRec)
            } catch (errMapSave) {
              console.log('[MIG-0170] AVISO mapeamento ' + grp[0] + ': ' + errMapSave)
            }
          }
        }
      }
    }

    console.log('[M0170] Semeadura complementar concluída.')
  },
  (app) => {
    console.log('[MIG-0170] down: nada a reverter (semeadura idempotente).')
  },
)
