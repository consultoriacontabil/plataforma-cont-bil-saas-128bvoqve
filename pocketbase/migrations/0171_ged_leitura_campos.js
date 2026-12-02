/// <reference path="../pb_data/types.d.ts" />

/**
 * Migration 0171 — GED Inteligente: campos de leitura/classificação de documentos.
 *
 * Adiciona à coleção `documentos` os campos que a leitura no upload preenche
 * (hook documentos_leitura_ged.js) e que a UI do GED consome:
 *  - leitura_status:   pendente | lido | erro_leitura
 *  - leitura_metodo:   toMarkdown | bytes | nome_arquivo | nenhum
 *  - leitura_aviso:    aviso honesto quando a leitura foi limitada (sem OCR etc.)
 *  - empresa_sugerida: relation → empresas (sugestão NÃO confirmada)
 *  - empresa_confianca: alta | media | baixa
 *  - empresa_sugerida_fonte: conteudo | nome_arquivo
 *  - leitura_cnpjs:    CNPJs encontrados no conteúdo/nome (texto)
 *  - competencia_sugerida: YYYY-MM detectado (antes da confirmação humana)
 *
 * Nota: nenhum enum de select é estendido via ensureSelectValues (gotcha jsvm).
 */
migrate(
  (app) => {
    var col = app.findCollectionByNameOrId('documentos')

    var temCampo = function (nome) {
      try {
        return col.fields.getByName(nome) !== null
      } catch (_) {
        return false
      }
    }

    var addField = function (field) {
      if (!temCampo(field.name)) {
        col.fields.add(field)
      }
    }

    addField(
      new SelectField({ name: 'leitura_status', values: ['pendente', 'lido', 'erro_leitura'] }),
    )
    addField(
      new SelectField({
        name: 'leitura_metodo',
        values: ['toMarkdown', 'bytes', 'nome_arquivo', 'nenhum'],
      }),
    )
    addField(new EditorField({ name: 'leitura_aviso' }))
    addField(new SelectField({ name: 'empresa_confianca', values: ['alta', 'media', 'baixa'] }))
    addField(
      new SelectField({ name: 'empresa_sugerida_fonte', values: ['conteudo', 'nome_arquivo'] }),
    )
    addField(
      new RelationField({
        name: 'empresa_sugerida',
        collectionId: app.findCollectionByNameOrId('empresas').id,
        maxSelect: 1,
      }),
    )
    addField(new TextField({ name: 'leitura_cnpjs' }))
    addField(new TextField({ name: 'competencia_sugerida' }))

    app.save(col)
    console.log('[M0171] campos de leitura GED adicionados a documentos.')
  },
  (app) => {
    console.log('[MIG-0171] down: nada a reverter (campos novos, sem dados).')
  },
)
