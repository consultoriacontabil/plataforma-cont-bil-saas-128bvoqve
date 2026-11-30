# Contrato de Integração ELLIZA ↔ Rumo — campo a campo

> Versão 1.0 · Documento de entrega para o programador que configurará os workflows da **ELLIZA desktop**.
> Todos os nomes de campo abaixo foram conferidos contra o schema real do PocketBase (Skip Cloud) da plataforma Rumo.

---

## Visão geral: as 5 camadas que todo workflow atravessa

Toda automação registrada na plataforma atravessa exatamente 5 coleções, nesta ordem:

```
sops  →  processos_operacionais  →  elisa_jobs  →  elliza_comandos  →  elisa_evidencias
(definição)   (instância por empresa)  (unidade      (comando atômico   (prova do que
                                        executável)    com nonce)         foi feito)
```

1. **`sops`** — a _definição_ do workflow: 1 registro por workflow.
2. **`processos_operacionais`** — a _instância_ do workflow para uma empresa/competência.
3. **`elisa_jobs`** — a _unidade executável_: o que o robô busca.
4. **`elliza_comandos`** — o _comando atômico_ com nonce: o que o robô executa.
5. **`elisa_evidencias`** — a _prova_ do que foi feito: o que o robô devolve.

### Transporte

Rotas existentes em **`/backend/v1/elliza-agente/*`**, autenticadas por `api_key_hash` da coleção **`elliza_agente_externo_chaves`**:

| Passo                        | Rota / verbo                                                               |
| ---------------------------- | -------------------------------------------------------------------------- |
| 1. Validar chave / handshake | autenticação por `api_key_hash` (header `x-rumo-token` ou query `?token=`) |
| 2. Buscar trabalho           | `GET tarefas-aprovadas`                                                    |
| 3. Iniciar                   | `iniciar` (marca quem pegou o job)                                         |
| 4. Concluir + evidências     | `concluir` / registro de evidências                                        |
| 5. Upload de documento       | `upload-documento` (binário → GED / `arquivo_evidencia`)                   |

Para disparos WhatsApp (caminho próprio, hook `rumo_whats.js`):

| Passo            | Rota / verbo                                                                          |
| ---------------- | ------------------------------------------------------------------------------------- |
| 1. Consumir fila | `GET /fila-disparos`                                                                  |
| 2. Enviar        | via **ZAP da ELLIZA desktop**                                                         |
| 3. Confirmar     | `POST /fila-disparos/{id}/confirmar` com `{ sucesso, wamid? }` — **wamid é OPCIONAL** |

---

## Camada 1 — `sops` (workflow registrado)

| Campo                                  | Papel no contrato                                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `codigo`                               | Código estável, referenciado por `codigo_sop` nos processos (ex. `SOP-FIS-001`)                                                       |
| `nome` / `area` / `versao`             | Nome humano; área (`fiscal`, `contabil`, `pessoal`, `societario`, `atendimento`, `geral`); versão do documento                        |
| `agente_nome`                          | **O elo com a ELLIZA**: nome do robô no desktop (ex. `elliza-rpa-desktop`)                                                            |
| `nivel_autonomia`                      | `nivel_1_automatico` = automático, `nivel_2_supervisionado` = supervisionado, `nivel_3_aprovacao_obrigatoria` = aprovação obrigatória |
| `etapas_template_json`                 | Fonte das etapas — vira `processo_etapas` ao instanciar o processo                                                                    |
| `requer_aprovacao`                     | Define se o processo nasce com job `AGUARDANDO_APROVACAO`                                                                             |
| `criterios_sucesso` / `criterios_erro` | Validação do resultado pelo robô                                                                                                      |
| `saida` / `proximo_processo`           | Encadeamento — para onde o resultado vai                                                                                              |

Campos complementares existentes na coleção: `objetivo`, `gatilho`, `pre_condicoes`, `entradas`, `sistemas_utilizados`, `responsavel_cargo`, `regras_negocio`, `excecoes`, `ativo`, `tenant_id`.

---

## Camada 2 — `processos_operacionais` (instância)

**O robô lê** (parâmetros da instância):

| Campo         | Origem / uso                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------- |
| `empresa_id`  | Busca em `empresas`: `cnpj`, `inscricao_estadual`/`inscricao_municipal`, `autorizacao_acesso_ecac` |
| `competencia` | Competência-alvo da execução                                                                       |
| `prazo`       | Prazo (usado na ordenação da fila)                                                                 |
| `prioridade`  | `urgente`, `alta`, `media`, `baixa`                                                                |

**O robô atualiza ao progredir:**

| Campo                                             | Papel                                                                                                                                                                                                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `etapa_atual_numero` / `etapa_atual_nome`         | Onde o processo está                                                                                                                                                                                                                                   |
| `progresso_percentual`                            | Progresso numérico (0–100)                                                                                                                                                                                                                             |
| `ultima_acao_executada` / `resultado_ultima_acao` | Trilha do que foi feito                                                                                                                                                                                                                                |
| `status`                                          | Enums com paradas explícitas: `AGUARDANDO_DOCUMENTO`, `AGUARDANDO_CLIENTE`, `AGUARDANDO_CONFERENCIA` (além de `CRIADO`, `AGUARDANDO`, `ENFILEIRADO`, `EM_EXECUCAO`, `AGUARDANDO_APROVACAO`, `APROVADO`, `CONCLUIDO`, `ERRO`, `BLOQUEADO`, `CANCELADO`) |

**Escape humano:** `decisao_necessaria_humana` + status `BLOQUEADO` — nunca um laço infinito de retentativas.

---

## Camada 3 — `elisa_jobs` (unidade executável — coração do contrato)

| Campo                                                                                                   | Papel no contrato                                                                                        |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `payload_execucao_json`                                                                                 | Os parâmetros que a ELLIZA injeta no workflow (CNPJ alvo, credencial do cofre **por id**, URL do portal) |
| `executado_por_agente_externo` + `agente_externo_id` / `agente_externo_nome` + `data_atribuicao_agente` | Marca **quem pegou** — o robô preenche ao iniciar; evita que dois robôs peguem o mesmo job               |
| `necessita_aprovacao` / status `AGUARDANDO_APROVACAO`                                                   | **Gate** — só jobs `APROVADO`/`ENFILEIRADO` aparecem em `GET tarefas-aprovadas`                          |
| `evidencia_resumo` / `resultado` / `erro_mensagem` / `tempo_execucao_segundos`                          | Fechamento — o robô grava ao concluir                                                                    |
| `pop_relacionado`                                                                                       | Rastreio POP (ex. `POP-10`)                                                                              |

Outros campos de contexto: `processo_id`, `etapa_id`, `empresa_id`, `job_codigo`, `competencia`, `area`, `processo_nome`, `etapa_atual_nome`, `proxima_acao`, `prioridade`, `prazo`, `status` (enum: `ENFILEIRADO`, `EM_EXECUCAO`, `AGUARDANDO_APROVACAO`, `APROVADO`, `AGUARDANDO_CLIENTE`, `AGUARDANDO_CONFERENCIA`, `CONCLUIDO`, `ERRO`, `BLOQUEADO`, `CANCELADO`), `agente_responsavel`, `nivel_autonomia`, `data_inicio_execucao`, `data_fim_execucao`, `dependencias_json`.

---

## Camada 4 — `elliza_comandos` (comando atômico)

| Campo                               | Papel no contrato                                                                                                                                                                                                                                                                       |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tipo`                              | **Dispatcher do módulo ELLIZA** — enum completo: `consultar_cnpj`, `cnd_federal`, `cnd_estadual`, `cnd_municipal`, `cndt`, `comprovante_cnpj`, `extrair_documento`, `conciliar_xml`, `raspar_portal`, `enviar_zap`, `consultar_api`, `sync_ged`, `pesquisa_tributaria`, `chat_objetivo` |
| `payload`                           | Parâmetros do comando (cnpj, uf, credencial_id…)                                                                                                                                                                                                                                        |
| `nonce` (**único**) + `expira_em`   | **Anti-duplicidade** — índice único no banco (`idx_elliza_cmd_nonce`); se o robô cai e reenvia a confirmação, o nonce impede execução dupla                                                                                                                                             |
| `resultado` / `evidencias` / `erro` | Retorno estruturado (JSON)                                                                                                                                                                                                                                                              |
| `prioridade` / `status`             | Ordenação e ciclo: `pendente` → `aceito` → `em_execucao` → `concluido` / `erro` / `expirado`                                                                                                                                                                                            |

---

## Camada 5 — `elisa_evidencias` (prova)

| Campo                                                  | Papel no contrato                                                                                                                                      |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tipo`                                                 | `screenshot` (print do portal), `protocolo` (número da CND), `documento_ged` (PDF baixado), `log_operacao`, `hash_assinatura` (também existe `recibo`) |
| `protocolo_numero` / `numero_operacao` / `hash_sha256` | Rastreio auditável                                                                                                                                     |
| `arquivo_evidencia`                                    | Upload binário (via rota `upload-documento`)                                                                                                           |
| `job_id` / `etapa_id` / `processo_id`                  | **Ancoragem** — a evidência sempre pertence a uma etapa (e a um processo)                                                                              |

Campos complementares: `empresa_id` (obrigatório), `titulo` (obrigatório), `descricao`, `executado_por` (obrigatório), `dados_tecnicos_json`, `resultado_obtido`.

---

## Workflow a workflow (catálogo ELLIZA → registro na plataforma)

### 1. Consultar CNPJ (`consultar_cnpj`) — Fase 1

- **SOP:** `nivel_1_automatico`, sem aprovação.
- **Payload do job:** `{ cnpj }` (de `empresas.cnpj`).
- **ELLIZA:** workflow de consulta web (ReceitaWS / e-CAC).
- **Retorna:** `situacao_cadastral`, natureza jurídica, CNAEs → grava em `empresas.situacao_cadastral_rfb` + `situacao_cadastral_atualizada_em` + evidência `screenshot`/`protocolo`.

### 2. Certidões (`cnd_federal`, `cnd_estadual`, `cnd_municipal`, `cndt`, `comprovante_cnpj`) — Fase 1

- **SOP-mãe** "Emissão de Certidões" que instancia 5 comandos (um por tipo).
- **Payload:** `{ cnpj, uf, municipio, credencial_id }` — a credencial (certificado e-CNPJ) vem de `credenciais_cofre`, **NUNCA no payload** (só o id).
- **ELLIZA:** RPA nos portais (RFB, SEFAZ, prefeitura, CNDT).
- **Retorna:** PDF da certidão → `elisa_evidencias` tipo `documento_ged` (vai para o GED) + `protocolo_numero` + `hash_sha256`. Registra em `certidoes`.

### 3. NFS-e (emissão via esteira) — já parcialmente vivo

- **Entrada:** `nfse_solicitacoes` (criada pelo setor "Emitir NFS-e" do chatbot Rumo Whats).
- **SOP:** atendimento/fiscal, `nivel_2_supervisionado`.
- **ELLIZA:** executa a emissão no portal da prefeitura.
- **Retorna:** número da nota → `nfse_notas_emitidas` + XML/PDF no GED; confirmação do tomador já enfileira em `wa_whats_disparos`.

### 4. Conciliação de XML (`conciliar_xml`) — "Tax Reconciliation XML"

- **SOP:** fiscal, automático.
- **Payload:** `{ empresa_id, competencia, credencial_id }`.
- **ELLIZA:** workflow pré-configurado que baixa XMLs (NFE.io/sefaz) e cruza com lançamentos.
- **Retorna:** divergências → `fiscais_movimentos`/`fiscais_itens` + evidência `log_operacao` com o resumo do cruzamento.

### 5. Extrato PDF→OFX

- **Alimenta:** `contabil_extratos`.
- **SOP:** contábil.
- **Payload:** `{ conta_id, competencia }` (de `contas_bancarias`).
- **ELLIZA:** Document Scanner + parser PDF.
- **Retorna:** arquivo OFX → `upload-documento` → GED + `contabil_extratos`; evidência `documento_ged`.

### 6. Pesquisa tributária (`pesquisa_tributaria`)

- **Payload:** `{ pergunta, area, documentos_ids[] }`.
- **Retorna:** fundamento + documentos → `pesquisas_tributarias` + evidência `log_operacao`.
- **Nível 2** (humano confere antes de responder cliente).

### 7. Triagem / Qualificação de leads (`chat_objetivo` + `raspar_portal`)

- **Entrada:** `whatsapp_leads_contatos` (existente).
- **ELLIZA:** enriquece (CNPJ do lead, porte, régua).
- **Retorna:** score/classificação no registro do lead + `comprovante_cnpj` anexado.

### 8. Disparos WhatsApp (`enviar_zap`)

- **Caminho próprio:** `wa_whats_disparos` → robô consome `GET /fila-disparos` → ZAP da ELLIZA desktop envia → `POST /fila-disparos/{id}/confirmar` com `{ sucesso, wamid? }` — **wamid OPCIONAL** (confirmado no código do hook `rumo_whats.js`).
- **Origens que já enfileiram:** chatbot, transmissão (Tela 07), NFS-e (origem `documento`), cobranças.

---

## Tabela de confirmação do wamid (para a ponte)

| Cenário do send_message | Chamar confirmar com              | Resultado                                          |
| ----------------------- | --------------------------------- | -------------------------------------------------- |
| Retorna wamid           | `{ sucesso: true, wamid: "..." }` | Enviada com id gravado                             |
| Não retorna             | `{ sucesso: true }`               | Enviada "cega" — status vai para `enviada`, sem id |
| Erro no envio           | `{ sucesso: false, erro: "..." }` | Marcada `falha`, com o erro gravado                |

---

## Regras transversais (as 5 que evitam retrabalho)

1. **Credenciais nunca viajam no payload** — só `credencial_id` referenciando `credenciais_cofre`; a ELLIZA resolve localmente.
2. **Idempotência por nonce em todo comando**; reprocessar nunca duplica (índice único `idx_elliza_cmd_nonce`).
3. **Todo fim de execução tem evidência** — concluído sem evidência é falha de contrato.
4. **Bloqueio humano explícito** — se o portal mudou ou faltou credencial: status `ERRO`/`BLOQUEADO` + `decisao_necessaria_humana` + `processo_pendencias`; **nunca retry infinito**.
5. **Áreas limitadas pela chave** — `limitar_areas_json` da `elliza_agente_externo_chaves` restringe o que aquele robô pode pegar (ex.: robô do escritório = fiscal + pessoal, sem cobrança).
