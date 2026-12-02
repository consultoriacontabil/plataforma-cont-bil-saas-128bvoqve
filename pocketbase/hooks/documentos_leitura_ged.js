// Hook: documentos_leitura_ged.js
// Leitura Inteligente do GED: recebe o arquivo ANTES do registro ser criado,
// extrai texto ($documents.toMarkdown p/ PDF/Office; bytes brutos p/ texto/XML),
// detecta CNPJ (conteúdo + nome do arquivo), tipo do documento e competência,
// e sugere a empresa do cadastro correspondente — sem nunca vincular em silêncio.
//
// PocketBase v0.23+: usuário autenticado lido com e.auth (NUNCA e.get('authRecord')).
routerAdd(
  'POST',
  '/backend/v1/documentos/leitura',
  (e) => {
    const auth = e.auth
    if (!auth) {
      throw new UnauthorizedError('Sessão expirada. Faça login novamente.')
    }

    // ---- Tenant do usuário (via tenant_members) ----
    let tenantId = ''
    try {
      const memberships = $app.findRecordsByFilter(
        'tenant_members',
        'user_id = {:uid}',
        '-created',
        1,
        0,
        { uid: auth.id },
      )
      if (memberships.length > 0) {
        tenantId = memberships[0].getString('tenant_id')
      }
    } catch (errMembers) {
      console.log('leitura ged: falha ao resolver tenant_member:', errMembers)
    }
    if (!tenantId) {
      return e.json(403, {
        success: false,
        erro: 'sem_tenant',
        mensagem: 'Usuário sem vínculo com um escritório (tenant).',
      })
    }

    const files = e.findUploadedFiles('arquivo')
    if (!files || files.length === 0) {
      throw new BadRequestError('Nenhum arquivo enviado para leitura.')
    }
    const file = files[0]
    const nomeArquivo = file.originalName || file.name || 'documento'

    // ---- Leitura do texto ----
    let texto = ''
    let metodo = 'nenhum'
    let avisoOcr = ''

    try {
      const docRes = $documents.toMarkdown({ file: file })
      texto = (docRes && docRes.markdown) || ''
      if (texto.trim()) metodo = 'toMarkdown'
    } catch (docErr) {
      if (docErr && docErr.status === 422) {
        avisoOcr =
          'Arquivo parece digitalizado (imagem sem camada de texto). Leitura limitada ao nome do arquivo — sem OCR completo.'
      } else if (docErr && docErr.status === 413) {
        avisoOcr =
          'Arquivo muito grande para conversão de texto. Leitura limitada ao nome do arquivo.'
      } else {
        console.log('leitura ged: toMarkdown falhou para', nomeArquivo, docErr)
      }
    }

    if (!texto.trim()) {
      // Fallback honesto: bytes brutos para texto estruturado (XML/JSON/CSV/OFX/txt)
      try {
        const bytes = file.bytes()
        if (bytes) {
          const bruto = String(bytes)
          if (/[\x00-\x08\x0E-\x1F]/.test(bruto.slice(0, 500))) {
            // binário de verdade: não usar
          } else {
            texto = bruto
            metodo = 'bytes'
          }
        }
      } catch (bytesErr) {
        // método indisponível nesta versão: segue sem texto bruto
      }
    }

    // ---- CNPJs: conteúdo + nome do arquivo ----
    const soDigitos = (s) => String(s || '').replace(/\D+/g, '')
    const cnpjValido = (dig14) => {
      if (!/^\d{14}$/.test(dig14) || /^(\d)\1+$/.test(dig14)) return false
      const calc = (base) => {
        let peso = base.length - 7
        let soma = 0
        for (let i = 0; i < base.length; i++) {
          soma += Number(base[i]) * peso--
          if (peso < 2) peso = 9
        }
        const r = soma % 11
        return r < 2 ? 0 : 11 - r
      }
      const d1 = calc(dig14.slice(0, 12))
      const d2 = calc(dig14.slice(0, 12) + String(d1))
      return String(d1) + String(d2) === dig14.slice(12)
    }
    const extrairCnpjs = (raw) => {
      const achados = []
      const re = /\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}|\d{14}/g
      let m
      const textoUpper = String(raw || '')
      while ((m = re.exec(textoUpper)) !== null) {
        const dig = soDigitos(m[0])
        if (cnpjValido(dig) && achados.indexOf(dig) === -1) achados.push(dig)
      }
      return achados
    }
    const formatarCnpj = (dig) =>
      dig.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5')

    const cnpjsConteudo = extrairCnpjs(texto)
    const cnpjsNome = extrairCnpjs(nomeArquivo)

    // ---- Empresas do tenant ----
    let empresas = []
    try {
      empresas = $app.findRecordsByFilter('empresas', 'tenant_id = {:tid}', '-created', 500, 0, {
        tid: tenantId,
      })
    } catch (errEmp) {
      console.log('leitura ged: falha ao listar empresas:', errEmp)
    }

    let empresaSugerida = null
    const matchEmpresa = (cnpjs, fonte) => {
      for (let i = 0; i < cnpjs.length; i++) {
        for (let j = 0; j < empresas.length; j++) {
          if (soDigitos(empresas[j].getString('cnpj')) === cnpjs[i]) {
            return {
              id: empresas[j].id,
              nome: empresas[j].getString('nome_fantasia') || empresas[j].getString('razao_social'),
              cnpj: formatarCnpj(cnpjs[i]),
              fonte: fonte, // 'conteudo' | 'nome_arquivo'
            }
          }
        }
      }
      return null
    }
    empresaSugerida =
      matchEmpresa(cnpjsConteudo, 'conteudo') || matchEmpresa(cnpjsNome, 'nome_arquivo')

    // confiança: alta = CNPJ no conteúdo; media = só no nome do arquivo; baixa = sem CNPJ/ambíguo
    let confianca = 'baixa'
    if (empresaSugerida && empresaSugerida.fonte === 'conteudo') confianca = 'alta'
    else if (empresaSugerida && empresaSugerida.fonte === 'nome_arquivo') confianca = 'media'

    // ---- Tipo do documento ----
    const haystack = (nomeArquivo + ' ' + texto.slice(0, 20000)).toLowerCase()
    const REGRAS_TIPO = [
      ['nota_fiscal', ['nota fiscal', 'nota_fiscal', 'nfe', 'nf-e', '<infnfe', 'nfse', 'nf-s-e']],
      [
        'contrato_social',
        ['contrato social', 'contrato_de_social', 'estatuto social', 'ato constitutivo'],
      ],
      [
        'alteracao_contratual',
        ['alteração contratual', 'alteracao contratual', 'alteração do contrato'],
      ],
      ['procuracoes', ['procuração', 'procuracao', 'outorga de poderes']],
      ['extrato_bancario', ['extrato bancário', 'extrato bancario', 'extrato', '.ofx', '<ofx>']],
      [
        'fatura_cartao',
        ['fatura de cartão', 'fatura de cartao', 'cartão de crédito', 'cartao de credito'],
      ],
      ['maquininha', ['maquininha', 'adquirência', 'adquirencia', 'taxa de cartão']],
      [
        'credito',
        ['contrato de crédito', 'contrato de credito', 'ccd', 'empréstimo', 'emprestimo'],
      ],
      ['fatura', ['fatura']],
      ['relatorios', ['balancete', 'relatório', 'relatorio', 'demonstrativo']],
    ]
    let tipoSugerido = 'outros'
    for (let r = 0; r < REGRAS_TIPO.length; r++) {
      const chaves = REGRAS_TIPO[r][1]
      for (let c = 0; c < chaves.length; c++) {
        if (haystack.indexOf(chaves[c]) !== -1) {
          tipoSugerido = REGRAS_TIPO[r][0]
          break
        }
      }
      if (tipoSugerido !== 'outros') break
    }
    if (/\.(xml)$/i.test(nomeArquivo)) tipoSugerido = 'nota_fiscal'
    if (/\.(ofx|qif)$/i.test(nomeArquivo)) tipoSugerido = 'extrato_bancario'

    // ---- Competência (retorna YYYY-MM ou vazio — nunca inventa) ----
    let competencia = ''
    const reComp1 = /compet[eê]ncia\s*[:\s]*([0-9]{2})\/([0-9]{4})/i.exec(texto)
    const reComp2 = /compet[eê]ncia\s*[:\s]*([0-9]{4})-([0-9]{2})/i.exec(texto)
    const reXml =
      /<dhEmi>([0-9]{4})-([0-9]{2})/i.exec(texto) || /<perApur>([0-9]{4})-([0-9]{2})/i.exec(texto)
    const reNome = /(0?[1-9]|1[0-2])[\/\-](20[0-9]{2})/.exec(nomeArquivo)
    try {
      if (reXml) competencia = reXml[1] + '-' + reXml[2]
      else if (reComp2) competencia = reComp2[1] + '-' + reComp2[2]
      else if (reComp1) competencia = reComp1[2] + '-' + reComp1[1]
      else if (reNome) competencia = reNome[2] + '-' + String(reNome[1]).padStart(2, '0')
    } catch (compErr) {
      competencia = ''
    }

    return e.json(200, {
      success: true,
      nome_arquivo: nomeArquivo,
      lido: metodo !== 'nenhum',
      metodo_leitura: metodo,
      aviso_ocr: avisoOcr,
      cnpjs_conteudo: cnpjsConteudo.map((d) => formatarCnpj(d)),
      cnpjs_nome_arquivo: cnpjsNome.map((d) => formatarCnpj(d)),
      empresa_sugerida: empresaSugerida,
      confianca: confianca,
      tipo_sugerido: tipoSugerido,
      competencia_sugerida: competencia,
    })
  },
  $apis.requireAuth(),
)
