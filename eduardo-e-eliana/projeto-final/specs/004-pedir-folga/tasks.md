# Tasks: Pedir folga (História 4)

> Plano de execução da funcionalidade especificada em `spec.md` e desenhada em
> `plan.md`, nesta mesma pasta. Usa a numeração de `docs/plano.md`: as
> tarefas **7, 8 e 18**, na ordem do plano, divididas em subtarefas. Nenhuma
> tarefa nova foi criada.

## Protocolo TDD estrito

Cada par de subtarefas (teste e implementação) segue o ciclo
**Red → Green → Diff → Commit**:

1. **Red:** escrever o teste da subtarefa de teste e rodá-lo. Ele precisa
   falhar **pelo motivo descrito no "Critério Red"**. Um teste que passa de
   primeira, ou que falha por outro motivo, não conta como Red: revise o teste.
2. **Green:** fazer a subtarefa de implementação com o mínimo necessário para
   o teste passar. O par só está verde quando o "Critério Green" é atendido e
   **a suíte inteira** (`npm test`) passa.
3. **Diff:** ler o `git diff` do par antes do commit. Conferir que só mudou o
   que a subtarefa pede e que nenhum teste foi apagado ou afrouxado
   (constituição, P2).
4. **Commit:** um commit por par, com o teste e a implementação juntos, no
   padrão `tipo(escopo): descrição curta` (constituição, Q2). No último par de
   cada tarefa, use a mensagem de commit do `docs/plano.md`.

**Regras do protocolo:**

- **Não avance com a suíte vermelha.** Nenhum par novo começa, e nenhum commit
  é feito, enquanto `npm test` tiver falhas (constituição, Q7).
- **Não há commit só de teste.** Como o teste sozinho deixa a suíte vermelha,
  ele entra no mesmo commit da implementação do par.
- **Valores esperados calculados à mão**, nunca copiados da saída da função
  (constituição, P2). Quando o cenário for grande demais para conta à mão, o
  teste confere propriedades com o verificador de regras
  `tests/dominio/regras.js` (criado na tarefa 3).
- **Fechamento de cada tarefa** (como em `docs/plano.md`): `npm test` e
  `npm run lint` passando, e o registro em `docs/revisao.md` do que foi aceito,
  corrigido ou rejeitado do que o agente propôs (constituição, P8).

**Campos de cada subtarefa:** Arquivos, Ação, Critério Red, Critério Green,
Verificação e **Atende** (o RF desta spec ← o critério ou a RN de
`docs/spec.md`, e as decisões de `plan.md`, quando houver).

## Pré-requisitos (de outras tarefas do plano, fora deste recorte)

| Tarefa do plano | Usada em | Situação |
|---|---|---|
| 1. `diasDoMes` | 7 | Feita |
| 2. `disponibilidade.js`, com o modo ajuste (antes e depois da data) | 7 | Feita |
| 3. `gerarEscala` e o verificador `tests/dominio/regras.js` | 7, 18 | Pendente |
| 10. `pode(usuario, acao, alvo)` | 18 | Pendente |
| 11. Banco (Prisma) e seed | 18 | Pendente |
| 12. Login e sessão | 18 | Pendente |

A tarefa 7 só começa depois da 3. A tarefa 8 não depende de nenhuma pendente.
A tarefa 18 só começa depois da 3, da 7, da 8, da 10, da 11 e da 12.

---

## Tarefa 7. Ajustar um dia

`ajustarDia(escala, data, funcionarioId)` em `src/dominio/ajustarDia.js`. O
parâmetro `escala` é `{ ano, mes, plantoes, funcionarios, folgasAprovadas }`
(plan D-09).

**7.1 Teste: funcionário sem plantão no dia**
- **Arquivos:** `tests/dominio/ajustarDia.test.js` (novo).
- **Ação:** numa escala montada à mão, pedir o ajuste de um dia em que o
  funcionário não tem plantão. A escala devolvida é idêntica à recebida.
- **Critério Red:** o teste falha porque `ajustarDia` ainda não existe.
- **Critério Green:** — (atingido em 7.2).
- **Verificação:** `npx vitest run tests/dominio/ajustarDia.test.js`
- **Atende:** RF-10 ← RN11, caso de borda "aprovar folga de quem não tinha plantão".

**7.2 Implementação: localizar a vaga do funcionário**
- **Arquivos:** `src/dominio/ajustarDia.js` (novo).
- **Ação:** criar `ajustarDia`, que procura a vaga do funcionário na data e
  devolve a escala sem mudança quando não há vaga.
- **Critério Red:** 7.1 falhando.
- **Critério Green:** 7.1 passa, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/dominio/ajustarDia.test.js` e `npm test`
- **Atende:** RF-10 ← RN11. Plan: passo 1 do ajuste (seção 2.3.3).

**7.3 Teste: sai do dia, entra um substituto, os outros dias não mudam**
- **Arquivos:** `tests/dominio/ajustarDia.test.js`.
- **Ação:** exemplo 4.5 da spec. Escala de janeiro de 2026 gerada com 12
  funcionários (`gerarEscala`), em que Carla tem plantão em `2026-01-20`.
  Depois do ajuste:
  - Carla não está em nenhuma vaga de `2026-01-20`;
  - a vaga dela está `OCUPADO` por outro funcionário (decisão D6 do plano);
  - os outros 30 dias são idênticos aos de antes.
- **Critério Red:** o teste falha, porque Carla continua no dia 20.
- **Critério Green:** — (atingido em 7.4).
- **Verificação:** `npx vitest run tests/dominio/ajustarDia.test.js`
- **Atende:** RF-09 ← RN11, critério 4.5.

**7.4 Implementação: tirar o funcionário e preencher com um candidato**
- **Arquivos:** `src/dominio/ajustarDia.js`.
- **Ação:** tirar o funcionário da vaga e montar os candidatos que estão
  ativos, não têm folga aprovada na data e não têm plantão no dia. Copiar os
  outros dias sem mudança.
- **Critério Red:** 7.3 falhando.
- **Critério Green:** 7.1 e 7.3 passam, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/dominio/ajustarDia.test.js` e `npm test`
- **Atende:** RF-09 ← RN2, RN3, RN11. Plan: D-09, passos 2, 3, 5 e 7 do ajuste.

**7.5 Teste: limite de 6 dias seguidos, contando antes e depois da data**
- **Arquivos:** `tests/dominio/ajustarDia.test.js`.
- **Ação:** escalas montadas à mão (critério 4.4):
  - Bruno tem plantão de `2026-01-11` a `2026-01-15`. No ajuste de
    `2026-01-10`, sendo o único candidato, ele entra (ficaria com 6 dias seguidos).
  - Bruno tem plantão de `2026-01-11` a `2026-01-16`. No ajuste de
    `2026-01-10`, ele não entra (ficaria com 7).
  - E em 7.3: depois do ajuste, o verificador `regras.js` confirma que ninguém
    tem 7 dias seguidos no mês.
- **Critério Red:** os testes do caso 11–16 falham, porque Bruno entra.
- **Critério Green:** — (atingido em 7.6).
- **Verificação:** `npx vitest run tests/dominio/ajustarDia.test.js`
- **Atende:** RF-11 ← RN4, critério 4.4. Plan: D-10, D-22.

**7.6 Implementação: usar a disponibilidade no modo ajuste**
- **Arquivos:** `src/dominio/ajustarDia.js` (usa `src/dominio/disponibilidade.js` sem alterá-lo).
- **Ação:** filtrar os candidatos com `disponibilidade.js` (tarefa 2) no modo
  ajuste, com o limite de 6 dias.
- **Critério Red:** 7.5 falhando.
- **Critério Green:** 7.1 a 7.5 passam, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/dominio/ajustarDia.test.js` e `npm test`
- **Atende:** RF-11 ← RN4. Plan: D-10, D-22.

**7.7 Teste: ordem de escolha do substituto e determinismo**
- **Arquivos:** `tests/dominio/ajustarDia.test.js`.
- **Ação:** escalas montadas à mão, com o substituto esperado calculado à mão:
  - entre dois candidatos, entra o que tem menos plantões no mês;
  - com plantões iguais, entra o que tem menos dias seguidos antes da data;
  - com os dois empates, entra o primeiro na ordem do cadastro (`id`);
  - a mesma entrada, com `funcionarios` em outra ordem, devolve a mesma escala.
- **Critério Red:** algum desses testes falha, porque ainda não há ordenação.
- **Critério Green:** — (atingido em 7.8).
- **Verificação:** `npx vitest run tests/dominio/ajustarDia.test.js`
- **Atende:** RF-12 ← RN6. Constituição, P3.

**7.8 Implementação: ordenar os candidatos**
- **Arquivos:** `src/dominio/ajustarDia.js`.
- **Ação:** ordenar por menos plantões no mês, depois por menos dias seguidos
  antes da data, depois por `id`.
- **Critério Red:** 7.7 falhando.
- **Critério Green:** 7.1 a 7.7 passam, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/dominio/ajustarDia.test.js` e `npm test`
- **Atende:** RF-12 ← RN6. Plan: passo 4 do ajuste.

**7.9 Teste: o substituto mantém o rodízio da folga semanal**
- **Arquivos:** `tests/dominio/ajustarDia.test.js`.
- **Ação:**
  - escala montada à mão: o candidato que seria escolhido pela RN6 ficaria, ao
    entrar, com as folgas semanais (2 ou mais) todas no mesmo dia da semana.
    Ele não entra, e entra o próximo candidato;
  - em 7.3: depois do ajuste, todo funcionário com 2 ou mais folgas semanais
    no mês as tem em pelo menos 2 dias da semana diferentes.
- **Critério Red:** o primeiro caso falha, porque o candidato entra.
- **Critério Green:** — (atingido em 7.10).
- **Verificação:** `npx vitest run tests/dominio/ajustarDia.test.js`
- **Atende:** RF-13 ← RN5, CA-12. Plan: D-23, passo 3 do ajuste.

**7.10 Implementação: filtro do rodízio**
- **Arquivos:** `src/dominio/ajustarDia.js`.
- **Ação:** tirar dos candidatos quem quebraria a RN5 ao entrar. A
  conferência vale só para o candidato (D-23).
- **Critério Red:** 7.9 falhando.
- **Critério Green:** 7.1 a 7.9 passam, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/dominio/ajustarDia.test.js` e `npm test`
- **Atende:** RF-13 ← RN5. Plan: D-23.

**7.11 Teste: sem substituto, a vaga fica livre com o motivo**
- **Arquivos:** `tests/dominio/ajustarDia.test.js`.
- **Ação:**
  - cenário CE-09 da spec: janeiro de 2026 gerado com 11 funcionários e 2
    folgas aprovadas em `2026-01-20`, com os outros 9 (Carla entre eles) de
    plantão nesse dia. No ajuste da Carla em `2026-01-20`: a vaga dela fica
    `LIVRE` com `FUNCIONARIOS_DE_FOLGA`; os outros 30 dias são idênticos; e
    nenhum funcionário foi escalado fora das regras (`regras.js`);
  - escala montada à mão, numa unidade com menos de 11 funcionários ativos e
    sem candidatos: a vaga fica `LIVRE` com `FUNCIONARIOS_INSUFICIENTES`.
- **Critério Red:** os testes falham, porque a vaga não fica `LIVRE` com o motivo.
- **Critério Green:** — (atingido em 7.12).
- **Verificação:** `npx vitest run tests/dominio/ajustarDia.test.js`
- **Atende:** RF-14 ← RN7, RN11, critério 4.5. Plan: D-24.

**7.12 Implementação: vaga livre com motivo**
- **Arquivos:** `src/dominio/ajustarDia.js`.
- **Ação:** sem candidatos, gravar a vaga como `LIVRE` com o motivo da RN7.
  Não reorganizar outros dias.
- **Critério Red:** 7.11 falhando.
- **Critério Green:** 7.1 a 7.11 passam, e `npm test` e `npm run lint` passam sem falhas.
- **Verificação:** `npm test` e `npm run lint`
- **Atende:** RF-14 ← RN7. Plan: D-24, passo 6 do ajuste.

**Fechamento da tarefa 7:** o commit do par 7.11 + 7.12 usa a mensagem do plano,
`feat(dominio): ajusta um dia da escala após folga aprovada`. Registro em
`docs/revisao.md`.

---

## Tarefa 8. Antecedência do pedido de folga

`podePedirFolga(dataFolga, hoje)` em `src/dominio/datas.js` (plan D-06).

**8.1 Teste: 7 dias de antecedência**
- **Arquivos:** `tests/dominio/datas.test.js` (existe; recebe novos testes).
- **Ação:** com valores calculados à mão:
  - hoje `2026-01-05`, folga `2026-01-12` (7 dias): aceito;
  - hoje `2026-01-28`, folga `2026-02-03` (6 dias, virada de mês): recusado;
  - hoje `2026-01-28`, folga `2026-02-04` (7 dias, virada de mês): aceito;
  - folga no próprio dia de hoje, ou numa data que já passou: recusado;
  - hoje `2026-01-05`, folga `2027-01-05`: aceito, porque não há prazo
    máximo (D-18; a dúvida 3 da spec continua aberta).
- **Critério Red:** o teste falha porque `podePedirFolga` ainda não existe.
- **Critério Green:** — (atingido em 8.2).
- **Verificação:** `npx vitest run tests/dominio/datas.test.js`
- **Atende:** RF-02 ← RN9, critério 4.6, Definições ("Antecedência"). Plan: D-06, D-18.

**8.2 Implementação: `podePedirFolga`**
- **Arquivos:** `src/dominio/datas.js` (existe; recebe a nova função).
- **Ação:** calcular a diferença em dias de calendário entre as duas datas
  `AAAA-MM-DD`, sem hora, e aceitar quando ela for de 7 ou mais.
- **Critério Red:** 8.1 falhando.
- **Critério Green:** 8.1 passa, os testes já existentes de `datas.test.js`
  continuam passando, e `npm test` e `npm run lint` passam sem falhas.
- **Verificação:** `npm test` e `npm run lint`
- **Atende:** RF-02 ← RN9, critério 4.6. Plan: D-06.

**Fechamento da tarefa 8:** o commit do par 8.1 + 8.2 usa a mensagem do plano,
`feat(dominio): exige 7 dias de antecedência no pedido de folga`. Registro em
`docs/revisao.md`.

---

## Tarefa 18. Pedido de folga

Regras puras em `src/dominio/folgas.js` (plan D-07). Ações do servidor e tela
em `src/app/folgas/`. Testes de integração em `tests/integracao/`, com um banco
SQLite de teste.

### Regras puras

**18.1 Teste: pedido repetido**
- **Arquivos:** `tests/dominio/folgas.test.js` (novo).
- **Ação:** `pedidoRepetido(folgasDoFuncionario, data)`:
  - com folga `PENDENTE` na data: sim;
  - com folga `APROVADA` na data: sim;
  - com folga só `RECUSADA` na data: não, pela letra da RN9 (D-08; a dúvida
    2 da spec continua aberta);
  - com folgas só em outras datas: não.
- **Critério Red:** o teste falha porque a função ainda não existe.
- **Critério Green:** — (atingido em 18.2).
- **Verificação:** `npx vitest run tests/dominio/folgas.test.js`
- **Atende:** RF-04 ← RN9, caso de borda "pedido repetido". Plan: D-04, D-08.

**18.2 Implementação: `pedidoRepetido`**
- **Arquivos:** `src/dominio/folgas.js` (novo).
- **Ação:** criar o arquivo com a função, que procura apenas os status
  `PENDENTE` e `APROVADA`.
- **Critério Red:** 18.1 falhando.
- **Critério Green:** 18.1 passa, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/dominio/folgas.test.js` e `npm test`
- **Atende:** RF-04 ← RN9. Plan: D-07, D-08.

**18.3 Teste: só pedido pendente pode ser decidido**
- **Arquivos:** `tests/dominio/folgas.test.js`.
- **Ação:** `podeDecidirPedido(folga)`: `PENDENTE` sim; `APROVADA` e `RECUSADA` não.
- **Critério Red:** o teste falha porque a função ainda não existe.
- **Critério Green:** — (atingido em 18.4).
- **Verificação:** `npx vitest run tests/dominio/folgas.test.js`
- **Atende:** RF-07 ← RN10.

**18.4 Implementação: `podeDecidirPedido`**
- **Arquivos:** `src/dominio/folgas.js`.
- **Ação:** criar a função.
- **Critério Red:** 18.3 falhando.
- **Critério Green:** 18.1 a 18.3 passam, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/dominio/folgas.test.js` e `npm test`
- **Atende:** RF-07 ← RN10. Plan: D-07.

### Pedir folga

**18.5 Teste de integração: `pedirFolga`**
- **Arquivos:** `tests/integracao/` (novo).
- **Ação:** com o relógio do teste fixado e o usuário da sessão como
  funcionário da unidade A:
  - hoje `2026-01-05`, pedido para `2026-01-12`: grava uma `Folga` do usuário
    da sessão, com `origem = PEDIDA` e `status = PENDENTE` (CS-02);
  - hoje `2026-01-28`, pedido para `2026-02-03`: recusado com "A folga
    precisa ser pedida com 7 dias de antecedência.", e nada é gravado (CE-01);
  - fuso: com o relógio em `2026-01-29T01:30:00Z` (22h30 de 28/01 em
    Brasília), o pedido para `2026-02-04` é aceito. Assim, "hoje" é a data de
    Brasília, e não a data em UTC;
  - com pedido `PENDENTE` ou folga `APROVADA` em `2026-02-10`, um novo pedido
    para `2026-02-10` é recusado, e nada é gravado (CE-02, CE-03);
  - data vazia ou fora do formato: recusado, e nada é gravado;
  - a ação não aceita `usuarioId` nem motivo: o que for enviado nesses campos
    é ignorado, e a `Folga` gravada é do usuário da sessão, sem motivo;
  - logado como gestor ou como administrador, a chamada direta é recusada, e
    nada é gravado (CE-05).
- **Critério Red:** o teste falha porque a ação ainda não existe.
- **Critério Green:** — (atingido em 18.6).
- **Verificação:** `npx vitest run tests/integracao`
- **Atende:** RF-01, RF-02, RF-03, RF-04, RF-08, RF-15 ← RN9, RN14, critérios 4.1
  e 4.6. Plan: D-01, D-03, D-06, D-11, D-12, D-18.

**18.6 Implementação: ação `pedirFolga`**
- **Arquivos:** `src/app/folgas/` (novo).
- **Ação:** fluxo 2.3.1 do plan: permissão, cálculo de "hoje" em
  `America/Sao_Paulo`, `podePedirFolga`, `pedidoRepetido` e gravação. A
  checagem do pedido repetido e a gravação rodam na mesma transação.
- **Critério Red:** 18.5 falhando.
- **Critério Green:** 18.5 passa, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/integracao` e `npm test`
- **Atende:** RF-01 a RF-04, RF-08, RF-15 ← RN9, RN14. Plan: D-11, D-12, D-19.

### Listar pedidos

**18.7 Teste de integração: listas por perfil**
- **Arquivos:** `tests/integracao/`.
- **Ação:** um pedido `PENDENTE` de um funcionário da unidade A:
  - aparece na lista do próprio funcionário, com a data e o status;
  - aparece na lista do gestor da unidade A, com o nome, a data e o status, sem
    CPF, e-mail nem telefone;
  - não aparece na lista do gestor da unidade B, nem na de outro funcionário.
- **Critério Red:** o teste falha porque a consulta das listas ainda não existe.
- **Critério Green:** — (atingido em 18.8).
- **Verificação:** `npx vitest run tests/integracao`
- **Atende:** RF-03, RF-08 ← RN9, critério 4.1, CA-02. Plan: D-14, D-16.

**18.8 Implementação: consulta das listas**
- **Arquivos:** `src/app/folgas/`.
- **Ação:** filtrar por usuário (funcionário) ou por unidade (gestor) na
  consulta ao banco.
- **Critério Red:** 18.7 falhando.
- **Critério Green:** 18.5 a 18.7 passam, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/integracao` e `npm test`
- **Atende:** RF-03 ← critério 4.1. Plan: D-14, D-16.

### Recusar

**18.9 Teste de integração: `recusarPedido`**
- **Arquivos:** `tests/integracao/`.
- **Ação:** pedido pendente para `2026-02-10`, de um funcionário da unidade A:
  - o gestor da unidade A recusa: o status passa a `RECUSADA`, o funcionário
    vê o pedido recusado, e a escala de fevereiro gerada depois é idêntica à
    gerada sem o pedido (CS-04);
  - recusar ou aprovar de novo um pedido `RECUSADA` é recusado, e o status não
    muda (CE-07);
  - o gestor da unidade B e um funcionário, chamando a ação direto, são
    recusados, e o pedido continua `PENDENTE` (CE-04, CE-06);
  - `folgaId` desconhecido: recusado.
- **Critério Red:** o teste falha porque a ação ainda não existe.
- **Critério Green:** — (atingido em 18.10).
- **Verificação:** `npx vitest run tests/integracao`
- **Atende:** RF-06, RF-07, RF-08 ← RN10, RN14, critérios 3.2 e 4.3. Plan: D-11, D-13, D-15.

**18.10 Implementação: ação `recusarPedido`**
- **Arquivos:** `src/app/folgas/`.
- **Ação:** fluxo 2.3.2 do plan: permissão com a unidade lida do banco,
  `podeDecidirPedido` e mudança de status, sem tocar na escala.
- **Critério Red:** 18.9 falhando.
- **Critério Green:** 18.5 a 18.9 passam, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/integracao` e `npm test`
- **Atende:** RF-06, RF-07, RF-08 ← RN10, RN14. Plan: D-11, D-13.

### Aprovar

**18.11 Teste de integração: aprovar sem escala gerada**
- **Arquivos:** `tests/integracao/`.
- **Ação:** pedido pendente para `2026-02-10`, e fevereiro ainda sem escala:
  - o gestor da unidade aprova: o status passa a `APROVADA`; gerando
    fevereiro depois, o funcionário não ocupa vaga em `2026-02-10` (CS-03);
  - um pedido pendente cuja data já está a menos de 7 dias de hoje pode ser
    aprovado (D-21; a dúvida 1 da spec continua aberta);
  - aprovar um pedido `APROVADA` é recusado (CE-07);
  - o gestor de outra unidade e um funcionário, chamando a ação direto, são
    recusados (CE-04, CE-06).
- **Critério Red:** o teste falha porque a ação ainda não existe.
- **Critério Green:** — (atingido em 18.12).
- **Verificação:** `npx vitest run tests/integracao`
- **Atende:** RF-05, RF-07, RF-08 ← RN3, RN10, RN14, critério 4.2. Plan: D-11, D-13, D-21.

**18.12 Implementação: ação `aprovarPedido`, sem ajuste**
- **Arquivos:** `src/app/folgas/`.
- **Ação:** fluxo 2.3.3 do plan, passos 1 e 2: permissão, `podeDecidirPedido`
  e mudança de status quando o mês não tem escala.
- **Critério Red:** 18.11 falhando.
- **Critério Green:** 18.5 a 18.11 passam, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/integracao` e `npm test`
- **Atende:** RF-05, RF-07, RF-08 ← RN10. Plan: D-11, D-21.

**18.13 Teste de integração: aprovar com escala já gerada**
- **Arquivos:** `tests/integracao/`.
- **Ação:** escala de janeiro de 2026 gravada no banco:
  - exemplo CS-05 (12 funcionários, Carla com plantão em `2026-01-20`):
    depois da aprovação, Carla não está no dia 20, a vaga tem substituto, e os
    `Plantao` dos outros 30 dias continuam iguais no banco;
  - exemplo CE-09 (11 funcionários, 2 folgas aprovadas em `2026-01-20`):
    depois da aprovação, a vaga de Carla está `LIVRE` com `FUNCIONARIOS_DE_FOLGA`;
  - exemplo CS-06 (funcionário sem plantão no dia): a aprovação é gravada, e
    nenhum `Plantao` muda;
  - transação: se a gravação dos plantões falhar, o pedido continua
    `PENDENTE` e a escala fica como estava.
- **Critério Red:** o teste falha, porque a aprovação ainda não ajusta a escala.
- **Critério Green:** — (atingido em 18.14).
- **Verificação:** `npx vitest run tests/integracao`
- **Atende:** RF-05, RF-09, RF-10, RF-14 ← RN11, RN7, critério 4.5. Plan: D-05, D-09, D-20.

**18.14 Implementação: `aprovarPedido` com ajuste**
- **Arquivos:** `src/app/folgas/` (usa `src/dominio/ajustarDia.js` da tarefa 7).
- **Ação:** fluxo 2.3.3 do plan, passos 3 e 4: montar o parâmetro `escala`
  (D-09), já com a nova folga entre as aprovadas, chamar `ajustarDia` e gravar,
  numa única transação, o status e os `Plantao` do dia.
- **Critério Red:** 18.13 falhando.
- **Critério Green:** 18.5 a 18.13 passam, e `npm test` passa inteiro.
- **Verificação:** `npx vitest run tests/integracao` e `npm test`
- **Atende:** RF-05, RF-09 a RF-14 ← RN11. Plan: D-05, D-09, D-20.

### Tela

O projeto não tem teste automatizado de interface. Neste par, o "teste" é um
roteiro de verificação escrito antes da tela e conferido no navegador.

**18.15 Roteiro de verificação da tela (escrito antes da tela)**
- **Arquivos:** `docs/revisao.md`.
- **Ação:** escrever, antes de construir a tela, o roteiro que será conferido
  no navegador com os dados do seed:
  - funcionário: o formulário tem só o campo da data, sem motivo; depois de
    pedir, o pedido aparece em "Meus pedidos" como pendente; um pedido a 6 dias
    mostra a mensagem de antecedência;
  - gestor: a lista mostra o nome, a data e o status, sem CPF, e-mail nem
    telefone; "Aprovar" e "Recusar" aparecem só nos pendentes;
  - administrador: não vê ações de pedido.
- **Critério Red:** o roteiro está escrito e cita os RFs de cada item, e
  nenhum item pode ser conferido, porque a página `/folgas` ainda não existe.
- **Critério Green:** — (atingido em 18.16).
- **Verificação:** leitura do roteiro em `docs/revisao.md`.
- **Atende:** RF-01, RF-03, RF-07, RF-15 ← critérios 4.1, 4.6 e 3.1. Plan: seção 2.2.3, D-15 a D-17.

**18.16 Implementação: página `/folgas`**
- **Arquivos:** `src/app/folgas/`.
- **Ação:** uma página com o conteúdo por perfil da seção 2.2.3 do plan,
  chamando as ações de 18.6, 18.10, 18.12 e 18.14, e mostrando as mensagens da
  seção 2.4.
- **Critério Red:** o roteiro 18.15 não pode ser conferido.
- **Critério Green:** todos os itens do roteiro 18.15 passam no navegador, e
  `npm test` e `npm run lint` passam sem falhas.
- **Verificação:** `npm run dev`, conferir o roteiro em http://localhost:3000/folgas,
  e depois `npm test` e `npm run lint`.
- **Atende:** RF-01, RF-03, RF-05, RF-06, RF-07, RF-15 ← critérios 4.1 a 4.3 e 4.6.
  Plan: seções 2.2.3 e 2.4.

**Fechamento da tarefa 18:** o commit do par 18.15 + 18.16 usa a mensagem do
plano, `feat(folgas): pedido, aprovação e recusa de folga`. Registro em
`docs/revisao.md`.

---

## Rastreabilidade

### Requisitos × subtarefas

| RF | Origem (`docs/spec.md`) | Teste | Implementação |
|---|---|---|---|
| RF-01 | RN9, critério 4.1 | 18.5, 18.15 | 18.6, 18.16 |
| RF-02 | RN9, critério 4.6 | 8.1, 18.5 | 8.2, 18.6 |
| RF-03 | RN9, critério 4.1 | 18.5, 18.7, 18.15 | 18.6, 18.8, 18.16 |
| RF-04 | RN9 | 18.1, 18.5 | 18.2, 18.6 |
| RF-05 | RN10, RN3, critério 4.2 | 18.11, 18.13 | 18.12, 18.14 |
| RF-06 | RN10, critério 4.3 | 18.9 | 18.10 |
| RF-07 | RN10 | 18.3, 18.9, 18.11, 18.15 | 18.4, 18.10, 18.12, 18.16 |
| RF-08 | RN14, critério 3.2 | 18.5, 18.7, 18.9, 18.11 | 18.6, 18.10, 18.12 |
| RF-09 | RN11, critério 4.5 | 7.3, 18.13 | 7.4, 18.14 |
| RF-10 | RN11 | 7.1, 18.13 | 7.2, 18.14 |
| RF-11 | RN4, critério 4.4 | 7.5 | 7.6 |
| RF-12 | RN6 | 7.7 | 7.8 |
| RF-13 | RN5 | 7.9 | 7.10 |
| RF-14 | RN7, RN11, critério 4.5 | 7.11, 18.13 | 7.12, 18.14 |
| RF-15 | `docs/design.md` (LGPD) | 18.5, 18.15 | 18.6, 18.16 |

### Critérios de aceitação × subtarefas de teste

| CA | Subtarefas |
|---|---|
| CA-01 | 8.1, 18.5 |
| CA-02 | 18.5, 18.7 |
| CA-03 | 18.1, 18.5 |
| CA-04 | 18.11 |
| CA-05 | 18.9 |
| CA-06 | 18.3, 18.9, 18.11 |
| CA-07 | 18.5, 18.9, 18.11 |
| CA-08 | 7.3, 18.13 |
| CA-09 | 7.1, 18.13 |
| CA-10 | 7.5 |
| CA-11 | 7.7 |
| CA-12 | 7.9 |
| CA-13 | 7.11, 18.13 |
| CA-14 | 18.5, 18.15 |
