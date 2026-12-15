# Plan: Pedir folga (História 4)

> Como construir a funcionalidade especificada em `spec.md`, nesta mesma pasta.
> Segue as decisões gerais de `docs/design.md` (tecnologias, modelo de dados,
> organização do código e permissões) e os princípios de
> `.specify/memory/constitution.md`. Este documento não tem código de
> implementação: só decisões de desenho, cada uma ligada ao requisito (RF) que
> atende.

## 1. Contexto técnico

### 1.1 Tecnologias (herdadas de `docs/design.md`)

| Camada | Escolha |
|---|---|
| Linguagem e ambiente | JavaScript, Node.js 24 |
| Framework | Next.js 16 (App Router): páginas e *server actions* no mesmo projeto |
| Banco de dados | SQLite com Prisma |
| Sessão | Cookie de sessão assinado (`httpOnly`) |
| Testes | Vitest 5 (`npm test`) |

Esta funcionalidade não acrescenta nenhuma tecnologia nem dependência.

### 1.2 Escopo do desenho

| Dentro | Fora (ver `spec.md`, seção 6) |
|---|---|
| Pedido de folga pelo funcionário (RF-01 a RF-04, RF-15) | Folga cadastrada diretamente pelo gestor (item d, tarefa 16) |
| Aprovação e recusa pelo gestor (RF-05 a RF-07) | Geração da escala (tarefa 3): só recebe as folgas aprovadas |
| Permissões no servidor (RF-08) | Banco e login (tarefas 11 e 12): pré-requisitos |
| Ajuste de um dia com a escala já gerada (RF-09 a RF-14) | Cancelar, editar ou excluir folgas; notificações |

### 1.3 Dependências de outras tarefas do `docs/plano.md`

`diasDoMes` e `disponibilidade.js` (tarefas 1 e 2, já feitas), `gerarEscala`
(tarefa 3), `pode(usuario, acao, alvo)` (tarefa 10), o modelo Prisma (tarefa 11)
e a sessão (tarefa 12). Este design usa essas peças, mas não as redefine.

## 2. Decisões de arquitetura

### 2.1 Estrutura de dados

Nenhuma entidade nova. A funcionalidade usa as entidades de `docs/design.md`:

```
Folga     (id, usuarioId, data, origem, status)
            origem: PEDIDA | CADASTRADA_GESTOR
            status: PENDENTE | APROVADA | RECUSADA
Escala    (id, unidadeId, ano, mes, geradaEm)
Plantao   (id, escalaId, data, turno, usuarioId, status, motivo)
Usuario   (..., perfil, unidadeId, ativo)
```

| Decisão | Justificativa | RF |
|---|---|---|
| **D-01.** O pedido é uma linha de `Folga` com `origem = PEDIDA` e `status = PENDENTE`. Aprovar ou recusar só muda o `status`. | O modelo atual já separa origem e status. Um pedido aprovado vira a própria folga aprovada, sem cópia entre tabelas. | RF-01, RF-03, RF-05, RF-06 |
| **D-02.** Uma `Folga` tem uma única `data` (`AAAA-MM-DD`, sem hora). | O PRD fala em pedir folga "para um dia", e `docs/design.md` guarda datas como texto para evitar erros de fuso. | RF-01 |
| **D-03.** `Folga` não tem campo de motivo. | O motivo da folga não é pedido nem guardado (LGPD, `docs/design.md`). | RF-15 |
| **D-04.** `Folga` **não tem** restrição única em (`usuarioId`, `data`). O pedido repetido é barrado por uma função pura (D-08). | **Decisão registrada (dúvida 2 da spec).** A RN9 proíbe o pedido só quando já há folga `APROVADA` ou pedido `PENDENTE` no dia. Uma restrição única proibiria também um novo pedido depois de uma recusa, o que seria uma regra nova. Pela letra da RN9, o novo pedido depois de uma recusa é aceito. **A dúvida 2 continua aberta.** Se a decisão mudar, muda só a função da D-08, sem alteração no banco. | RF-04 |
| **D-05.** Nenhum campo novo em `Escala` ou em `Plantao`. O ajuste reescreve só os `Plantao` da data aprovada. | O ajuste muda só aquele dia (RN11). Os outros registros do mês não são tocados. | RF-09 |

### 2.2 Componentes

#### 2.2.1 Regras puras (`src/dominio/`, sem banco e sem tela)

Seguem o princípio P3 da constituição: a mesma entrada gera sempre o mesmo
resultado, e cada regra é testada sem Next.js nem Prisma.

| Função | Arquivo | O que decide | RF | Tarefa |
|---|---|---|---|---|
| `podePedirFolga(dataFolga, hoje)` | `datas.js` (já previsto em `docs/design.md`) | A antecedência de pelo menos 7 dias de calendário. Devolve sim ou não. | RF-02 | 8 |
| `pedidoRepetido(folgasDoFuncionario, data)` | `folgas.js` (novo, ver D-07) | Se já existe folga `PENDENTE` ou `APROVADA` do funcionário na data. | RF-04 | 18 |
| `podeDecidirPedido(folga)` | `folgas.js` | Se o pedido está `PENDENTE`. | RF-07 | 18 |
| `ajustarDia(escala, data, funcionarioId)` | `ajustarDia.js` (já previsto em `docs/design.md`) | Tira o funcionário do dia e escolhe o substituto (seção 2.3.3). | RF-09 a RF-14 | 7 |

| Decisão | Justificativa | RF |
|---|---|---|
| **D-06.** `podePedirFolga` recebe `hoje` como parâmetro, em vez de ler o relógio. Quem calcula `hoje` é a ação do servidor, no fuso `America/Sao_Paulo`. | Torna a função pura e testável com datas fixas (`2026-01-28` → `2026-02-03` e `2026-02-04`). O relógio do navegador não é confiável e pode estar em outro fuso. | RF-02 |
| **D-07.** `pedidoRepetido` e `podeDecidirPedido` ficam num arquivo novo, `src/dominio/folgas.js`. | São regras de negócio (RN9 e RN10) e precisam ficar em funções puras (princípio 3). Nenhum arquivo previsto em `docs/design.md` trata do status de folgas: `datas.js` trata de datas, e `disponibilidade.js`, da escala. | RF-04, RF-07 |
| **D-08.** `pedidoRepetido` procura apenas os status `PENDENTE` e `APROVADA`. | É a letra da RN9 (ver D-04). | RF-04 |
| **D-09.** `ajustarDia` mantém a assinatura de `docs/design.md`. O parâmetro `escala` traz tudo de que o ajuste precisa: `{ ano, mes, plantoes, funcionarios, folgasAprovadas }`. Na prática, é a entrada de `gerarEscala` somada à saída dela. | O substituto precisa ser ativo (tarefa 2), não pode ter folga aprovada no dia (RN3) e precisa de todos os plantões do mês para contar os dias seguidos (RN4) e o rodízio (RN5). Manter a assinatura evita mudar o design geral. | RF-09, RF-11, RF-13 |
| **D-10.** `ajustarDia` reaproveita `disponibilidade.js` (tarefa 2) no modo ajuste, que conta os dias seguidos antes e depois da data. | Essa regra já está testada na tarefa 2 (critério 4.4). Reaproveitar evita duas versões da mesma regra. | RF-11 |

#### 2.2.2 Ações do servidor (`src/app/folgas/`)

| Ação | Quem pode | RF |
|---|---|---|
| `pedirFolga(data)` | Só `FUNCIONARIO` | RF-01 a RF-04, RF-08 |
| `aprovarPedido(folgaId)` | Só o `GESTOR` da unidade do funcionário | RF-05, RF-07, RF-08, RF-09 a RF-14 |
| `recusarPedido(folgaId)` | Só o `GESTOR` da unidade do funcionário | RF-06, RF-07, RF-08 |
| Listar pedidos | `FUNCIONARIO`: os próprios. `GESTOR`: os da própria unidade. | RF-03, RF-06 |

| Decisão | Justificativa | RF |
|---|---|---|
| **D-11.** Toda ação chama `pode(usuario, acao, alvo)` antes de qualquer outra coisa. Sem permissão, a ação é recusada sem ler nem gravar nada. | A permissão é checada no servidor (RN14, princípio 5). Esconder o botão não basta (CE-04 a CE-06). | RF-08 |
| **D-12.** `pedirFolga` não recebe `usuarioId`: usa o usuário da sessão. | "Só o funcionário pede, para si mesmo" (RN9). Sem esse parâmetro, não há como pedir pela conta de outra pessoa. | RF-01, RF-08 |
| **D-13.** A unidade do pedido é a unidade do funcionário dono da folga, lida do banco. Ela não vem do formulário. | Um gestor só decide pedidos da própria unidade (critério 3.2). O alvo da checagem não pode vir do cliente. | RF-08 |
| **D-14.** As listas filtram por unidade (gestor) ou por usuário (funcionário) na consulta ao banco, e não na tela. | O pedido aparece para o funcionário e para o gestor da unidade dele, e não para o gestor de outra unidade (CA-02). | RF-03 |
| **D-15.** O administrador não tem nenhuma ação sobre pedidos. | A tabela de permissões de `docs/design.md` não dá ao administrador "pedir folga" nem "aprovar ou recusar". | RF-08 |

#### 2.2.3 Tela (`/folgas`)

Uma página, com conteúdo diferente por perfil, como prevê a pasta `app/folgas/`
de `docs/design.md` ("pedir, aprovar, recusar").

| Perfil | O que vê | RF |
|---|---|---|
| Funcionário | Um formulário com **só a data** e o botão de pedir. Abaixo, a lista "Meus pedidos", com a data e o status (`Pendente`, `Aprovada`, `Recusada`). | RF-01, RF-03, RF-06, RF-15 |
| Gestor | A lista de pedidos da unidade, com o nome do funcionário, a data e o status. Os botões "Aprovar" e "Recusar" aparecem só nos pedidos pendentes. | RF-03, RF-05 a RF-07 |

| Decisão | Justificativa | RF |
|---|---|---|
| **D-16.** A lista do gestor mostra só o nome do funcionário, sem CPF, e-mail nem telefone. | A tela não precisa desses dados, e o princípio 6 limita a exposição de dados pessoais. | RF-03 |
| **D-17.** Esconder "Aprovar" e "Recusar" em pedidos já decididos é só conforto. A recusa real é o servidor (D-11 e `podeDecidirPedido`). | Critério 3.1 e princípio 5. | RF-07, RF-08 |

### 2.3 Fluxos

#### 2.3.1 Pedir folga (RF-01 a RF-04, RF-08, RF-15)

1. O funcionário escolhe a data e envia.
2. O servidor pega o usuário da sessão e confere `pode(usuario, PEDIR_FOLGA)`. Se não puder, recusa (D-11, D-12).
3. O servidor calcula `hoje` no fuso `America/Sao_Paulo` e chama `podePedirFolga(data, hoje)`. Se der não, recusa com a mensagem de antecedência (D-06).
4. O servidor lê as folgas do funcionário naquela data e chama `pedidoRepetido`. Se der sim, recusa com a mensagem de pedido repetido (D-08).
5. O servidor grava a `Folga` com `origem = PEDIDA` e `status = PENDENTE` (D-01).
6. A lista "Meus pedidos" mostra o novo pedido como pendente. Ele também aparece na lista do gestor da unidade.

| Decisão | Justificativa | RF |
|---|---|---|
| **D-18.** **Não há prazo máximo** para pedir folga. A validação confere só o mínimo de 7 dias. | **Decisão registrada (dúvida 3 da spec).** A RN9 só define o mínimo. Criar um teto seria uma regra nova. **A dúvida 3 continua aberta.** | RF-02 |
| **D-19.** Os passos 4 e 5 rodam numa única transação do banco. | Sem restrição única (D-04), dois envios quase simultâneos poderiam criar dois pedidos pendentes para o mesmo dia. A transação garante que a checagem e a gravação acontecem juntas. | RF-04 |

#### 2.3.2 Recusar (RF-06 a RF-08)

1. O gestor clica em "Recusar" num pedido.
2. O servidor lê a folga e a unidade do funcionário dono dela, e confere `pode(usuario, DECIDIR_FOLGA, unidade)` (D-11, D-13).
3. O servidor chama `podeDecidirPedido`. Se o pedido não estiver pendente, recusa (CE-07).
4. O servidor muda o `status` para `RECUSADA`. A escala não é tocada.
5. O funcionário vê o pedido como recusado, e a folga não entra em `folgasAprovadas` nas próximas gerações (CS-04).

#### 2.3.3 Aprovar (RF-05, RF-07 a RF-14)

1. Os passos 1 a 3 são iguais aos da recusa.
2. Sem escala gerada no mês da data (para a unidade do funcionário), o servidor só muda o `status` para `APROVADA`. A folga entra em `folgasAprovadas` na próxima geração (CS-03).
3. Com escala gerada, o servidor monta o parâmetro `escala` da D-09, já com a nova folga entre as aprovadas, e chama `ajustarDia(escala, data, funcionarioId)`.
4. O servidor grava, numa única transação, o novo `status` e os `Plantao` daquele dia devolvidos pelo ajuste (D-20).

**O que `ajustarDia` faz, passo a passo:**

1. Procura a vaga do funcionário na data. Se ele não tem plantão no dia, devolve a escala sem mudança (RF-10).
2. Tira o funcionário da vaga. Ele tem no máximo uma vaga por dia (RN2), então só uma vaga precisa de substituto.
3. Monta os candidatos. Entra quem atende a todas as condições:
   - está ativo;
   - não tem folga aprovada na data (RN3);
   - não tem plantão naquele dia (RN2);
   - pela `disponibilidade.js` no modo ajuste, não ficaria com mais de 6 dias seguidos, contando os dias antes e depois da data (RN4, RF-11, D-10);
   - depois de entrar, continua cumprindo o rodízio: se ficar com 2 ou mais folgas semanais no mês, elas caem em pelo menos 2 dias da semana diferentes (RN5, RF-13). Folga semanal é um dia sem plantão que não é folga aprovada (Definições da spec).
4. Ordena os candidatos: menos plantões no mês; no empate, menos dias seguidos antes da data; depois, a ordem do cadastro (`id`) (RN6, RF-12).
5. Coloca o primeiro na vaga, com `status = OCUPADO`.
6. Sem candidatos, a vaga fica `LIVRE`, com `FUNCIONARIOS_INSUFICIENTES` se a unidade tem menos de 11 funcionários ativos, ou `FUNCIONARIOS_DE_FOLGA` nos outros casos (RN7, RF-14).
7. Devolve a escala com os outros dias idênticos aos recebidos (RF-09).

| Decisão | Justificativa | RF |
|---|---|---|
| **D-20.** A mudança de status e a gravação dos plantões do dia acontecem numa única transação. Se o ajuste falhar, a aprovação não é gravada. | A RN11 liga as duas coisas. Uma folga aprovada com o funcionário ainda escalado no dia quebraria a RN3. | RF-05, RF-09 |
| **D-21.** **A aprovação não confere a antecedência.** Um pedido pendente pode ser aprovado mesmo que a data já esteja a menos de 7 dias de hoje, ou já tenha passado. | **Decisão registrada (dúvida 1 da spec).** A RN9 exige os 7 dias só no momento do pedido, e a RN10 não põe condição de data na aprovação. Conferir de novo seria uma regra nova. **A dúvida 1 continua aberta.** | RF-05, RF-07 |
| **D-22.** O ajuste usa sempre o limite de 6 dias seguidos, e não o de 5. | O limite de 5 vale só na geração. Nos ajustes, o limite é o da regra, 6 dias (RN4 e `docs/design.md`). | RF-11 |
| **D-23.** O rodízio é conferido só para o candidato. | Só o candidato perde uma folga semanal no ajuste. Os demais funcionários não mudam. O funcionário que sai ganha uma folga aprovada, que não é folga semanal. | RF-13 |
| **D-24.** O ajuste não tenta reorganizar outros dias para abrir espaço. Sem candidatos, a vaga fica `LIVRE`. | "Os outros dias não mudam" (critério 4.5), e ninguém é escalado fora das regras (princípio 4). | RF-09, RF-14 |

### 2.4 Validações e tratamento de erros

Toda recusa acontece antes de qualquer gravação, e o estado anterior não muda.

A coluna "Origem do texto" separa duas coisas:

- **Spec:** o conteúdo da mensagem é exigido por `spec.md` ou pelo PRD.
  Mudá-lo exige mudar a spec primeiro.
- **Interface:** texto redigido neste design. **Não é regra de negócio** e
  pode ser alterado sem mudar a spec. O que é regra é a ação ser recusada, e
  isso está na coluna "Onde é barrada".

| Situação | Onde é barrada | Resposta ao usuário | Origem do texto | RF |
|---|---|---|---|---|
| Perfil ou unidade sem permissão | `pode(...)` na ação do servidor | "Ação não permitida." Nada é lido nem gravado. | Interface | RF-08 |
| Menos de 7 dias de antecedência | `podePedirFolga` | "A folga precisa ser pedida com 7 dias de antecedência." | **Spec** (critério 4.6: "a mensagem de que a folga precisa ser pedida com 7 dias de antecedência") | RF-02 |
| Pedido para um dia com pedido pendente ou folga aprovada | `pedidoRepetido` | "Você já tem um pedido pendente ou uma folga aprovada neste dia." | Interface | RF-04 |
| Data vazia ou fora do formato `AAAA-MM-DD` | Ação do servidor, antes das regras | "Informe uma data válida." | Interface | RF-01 |
| Decidir um pedido que não está pendente | `podeDecidirPedido` | "Este pedido já foi decidido." O status não muda. | Interface | RF-07 |
| Pedido inexistente (`folgaId` desconhecido) | Ação do servidor | "Pedido não encontrado." | Interface | RF-07 |
| Falha ao gravar o ajuste | Transação da D-20 | "Não foi possível aprovar o pedido. Tente de novo." A aprovação e a escala ficam como estavam. | Interface | RF-05, RF-09 |
| Sem substituto no ajuste | Não é erro | A aprovação é gravada, e a vaga fica `LIVRE` com o motivo. O gestor vê o turno incompleto na consulta do dia (História 2). | **Spec** (os textos dos motivos vêm da RN7: "funcionários de folga" e "funcionários insuficientes na unidade") | RF-14 |

- **D-25.** Mensagens e logs de erro não incluem CPF, e-mail nem telefone
  (princípio 6 da constituição).

### 2.5 Como os testes se distribuem

O detalhe fica em `tasks.md`. A divisão segue `docs/design.md` (seção
"Organização do código"):

| Camada | O que cobre | RF |
|---|---|---|
| `tests/dominio/` | `podePedirFolga`, `pedidoRepetido`, `podeDecidirPedido` e `ajustarDia`, com valores calculados à mão | RF-02, RF-04, RF-07, RF-09 a RF-14 |
| `tests/integracao/` | Ações do servidor com um banco SQLite de teste: pedir, listar, aprovar, recusar, permissões chamadas direto e a transação da aprovação | RF-01, RF-03, RF-05, RF-06, RF-08, RF-15 |

## 3. Conformidade com a constituição

Os princípios são os de `.specify/memory/constitution.md`.

| Princípio | Como este plano respeita | Decisões |
|---|---|---|
| P1. A especificação manda | Cada decisão cita o RF que atende, e cada RF tem origem no PRD, na spec atual ou numa decisão da dupla. O item d, a geração e o banco com login ficam de fora (seção 1.2). As dúvidas abertas não viraram regra (seção 5). | Todas; D-04, D-18, D-21 |
| P2. Teste antes do código | A seção 2.5 separa testes de domínio e de integração, e `tasks.md` põe cada teste antes da implementação. | — |
| P3. Regra de negócio isolada | Antecedência, pedido repetido, decisão do pedido e ajuste ficam em funções puras. `hoje` entra como parâmetro. | D-06, D-07, D-09, D-10 |
| P4. Nenhuma regra quebrada em silêncio | Sem substituto, a vaga fica `LIVRE` com motivo. Nada é reorganizado fora das regras. | D-22, D-24 |
| P5. Permissão checada no servidor | Toda ação confere perfil e unidade no servidor antes de ler ou gravar. O usuário e a unidade vêm da sessão e do banco. | D-11 a D-15, D-17 |
| P6. Dado pessoal só para quem pode ver | Sem campo de motivo. A lista do gestor mostra só o nome. Erros e logs sem CPF, e-mail ou telefone. | D-03, D-16, D-25 |
| P7. Simples antes de esperto | Nenhuma entidade, campo ou dependência nova. A regra de dias seguidos da tarefa 2 é reaproveitada. Só um arquivo novo de domínio. | D-01, D-05, D-07, D-10 |
| P8. Revisão crítica do agente | `tasks.md` registra o que foi aceito, corrigido ou rejeitado em `docs/revisao.md` ao fechar cada tarefa. | — |
| D1 a D14. Regras do domínio | O ajuste respeita D3 e D4 (6 dias, contando antes e depois), D6 (uma vaga por dia), D7 (folga aprovada), D8 (rodízio), D9 (vaga livre com motivo) e D10 (só ativos). O pedido respeita D11 (7 dias, fuso de Brasília), D12 (só vale aprovado; sem edição nem exclusão) e D13 (data sem hora). | D-02, D-06, D-09, D-10, D-20 a D-24 |
| Q1 a Q8. Qualidade | Nomes em português, numeração do plano (7, 8 e 18), rastreabilidade RF ← origem e commits só com a suíte verde (`tasks.md`). | — |

## 4. Estrutura de arquivos afetados

```
src/
  dominio/
    datas.js              ← existe; recebe podePedirFolga (tarefa 8, D-06)
    disponibilidade.js    ← existe; só é usado, no modo ajuste (tarefa 7, D-10)
    ajustarDia.js         ← novo, já previsto em docs/design.md (tarefa 7, D-09)
    folgas.js             ← novo (tarefa 18, D-07)
  app/
    folgas/               ← novo: página /folgas e ações do servidor (tarefa 18)
tests/
  dominio/
    datas.test.js         ← existe; recebe os testes da tarefa 8
    ajustarDia.test.js    ← novo (tarefa 7)
    folgas.test.js        ← novo (tarefa 18)
  integracao/             ← novo: testes das ações com SQLite de teste (tarefa 18)
docs/
  revisao.md              ← previsto em docs/plano.md; registro ao fechar cada tarefa
```

**Não são alterados por esta funcionalidade:** `gerarEscala.js` e o
verificador `tests/dominio/regras.js` (tarefa 3), `src/lib/permissoes.js`
(tarefa 10), `prisma/schema.prisma` (tarefa 11; sem campo novo, D-05) e
`src/lib/sessao.js` (tarefa 12).

## 5. Decisões registradas sobre as dúvidas futuras

| Dúvida da spec | Decisão neste design | Situação |
|---|---|---|
| 1. Aprovar um pedido a menos de 7 dias ou com data já passada | D-21: a aprovação não confere a antecedência, pela letra da RN9 e da RN10 | Aberta |
| 2. Novo pedido depois de uma recusa | D-04 e D-08: sem restrição única no banco; a função barra só `PENDENTE` e `APROVADA`, pela letra da RN9. Se mudar, muda só a função | Aberta |
| 3. Prazo máximo para pedir | D-18: sem prazo máximo, só o mínimo de 7 dias, pela letra da RN9 | Aberta |
| 4. Pedido pendente de funcionário desativado | Fora do fluxo desta funcionalidade | Aberta |
| 5. Pedido de vários dias | D-02: um dia por pedido, como diz o PRD | Resolvida pelo PRD |
