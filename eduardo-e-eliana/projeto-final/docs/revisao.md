# Revisão: o que foi aceito, corrigido ou rejeitado

> Registro pedido pela constituição (`.specify/memory/constitution.md`, P8, e
> `docs/constituicao.md`, princípio 10) e pelo `docs/plano.md` ("Como usar este
> plano"): ao terminar cada tarefa, anotar o que foi aceito, corrigido ou
> rejeitado do que o agente de código propôs, e por quê.

## Tarefa 2. Disponibilidade: junção das duas versões (15/12/2026)

**Situação:** proposta, aguardando a revisão do Eduardo. Está na branch
`combina-disponibilidade` e não está no `master`.

**Contexto:** a dupla fez a tarefa 2 duas vezes, em paralelo, a partir do mesmo
commit (`67acc5b`):

- Eliana: `3ea0ab9` (10/12), guardado na branch local `backup/disponibilidade-eliana`;
- Eduardo: `d3a667c` (15/12), no `master`.

As duas versões passavam nos testes que o plano pede para a tarefa 2, mas
tinham formatos de dados e de funções diferentes. O agente comparou as duas, e
a Eliana decidiu juntá-las.

**Aceito da versão do Eduardo (mantido sem mudança):**

- `diasComPlantao` como fonte única para "já está escalado no dia" (1.4). Com
  uma lista só, não há como duas informações discordarem e deixar a mesma
  pessoa em dois turnos do mesmo dia.
- `diasSeguidosAntes` e `diasSeguidosDepois` exportadas e testadas. A primeira
  serve para o desempate da RN6 na geração (tarefa 3) e no ajuste (tarefa 7).
- Aceitar qualquer lista (`Iterable`), e não só um `Set`.
- Funcionário sem o campo `ativo` fica de fora da escala.
- Todos os testes do Eduardo.

**Aceito da versão da Eliana (trazido para a versão do Eduardo):**

- `somarDias` de volta em `datas.js`, exportada, com os 4 testes de virada de
  mês, de ano e de ano bissexto. O design geral põe as regras de data em
  `datas.js`, e a tarefa 8 (antecedência) vai precisar dela.
  `disponibilidade.js` usa essa função, em vez de ter uma cópia interna.
- Limite padrão de 6 dias seguidos (`TETO_DIAS_SEGUIDOS`, RN4). Na versão do
  Eduardo, esquecer o `limite` deixava todo mundo indisponível, e as vagas
  ficariam `LIVRE` com o motivo errado.

**Corrigido:**

- O teste de limite padrão da versão da Eliana conferia só o caso "04 a 09 não
  pega o dia 10", e esse caso passa mesmo sem limite padrão, porque aí ninguém
  fica disponível. Foi acrescentado o caso "05 a 09 pega o dia 10", que só
  passa se o padrão for 6.

**Rejeitado:**

- `escaladosNoDia` e `diasTrabalhados` como duas informações separadas (versão
  da Eliana), pelo risco de turno duplo descrito acima.
- O teste "conta dias seguidos do mês anterior" (versão da Eliana). Ele não
  entrou porque o formato da função mudou. O nome dele dava a entender o
  contrário da premissa do PRD ("o mês anterior não é considerado").

**Verificação:** o TDD foi seguido. Os 7 testes novos rodaram contra a versão
do Eduardo, e 6 falharam pelo motivo esperado (o "04 a 09" passou, e é por isso
que o caso "05 a 09" foi acrescentado). Com a implementação, os 30 testes
passam (eram 23), e `npm run lint` não acusa nada. Nenhum teste do Eduardo foi
apagado ou alterado.

## Tarefa 3. Gerar a escala completa (15/12/2026)

**Situação:** concluída na branch `tarefas-3-e-10`, a partir de
`combina-disponibilidade`. Ainda não está no `master`.

**Commits:** `52b1e86` (verificador de regras), `28deecb` (ordem da RN6) e
`be95717` (duas tentativas da D6, com a mensagem do plano).

**Aceito:**

- `tests/dominio/regras.js`: `violacoes(plantoes, contexto)`, que acusa
  RN1 (3 vagas por turno), RN2, RN3 e RN4 (limite de 6 por padrão), e
  `contarLivres`. Tem testes próprios, sobre uma escala montada à mão.
- `gerarEscala` reaproveita `estaDisponivel`, `diasSeguidosAntes` e
  `diasDoMes`, sem repetir lógica.
- `gerarTentativa` e `TENTATIVAS` exportadas. O plano pede um teste que compare
  a escala com "a tentativa B sozinha", e o design já diz que o algoritmo roda
  duas vezes. Não é uma regra nova.
- A ordem da RN6 nos dias 01 e 02 foi calculada à mão (11 funcionários): manhã
  de 01/01 = 1, 2, 3; manhã de 02/01 = 10, 11, 1.

**Corrigido / observado:**

- A vaga `LIVRE` sai com `motivo: null`. O motivo é da tarefa 6 do plano e não
  foi feito aqui.
- Uma sonda fora dos testes confirmou que os testes passam pelos dois caminhos
  da escolha entre as tentativas: sem folgas vale a A (0 vagas livres nas duas);
  com 2 folgas em 20/01, a A deixaria 4 vagas livres e a B nenhuma, então vale
  a B. Isso confere com o caso de borda da spec para 11 funcionários.

**Ambiente:** o terminal usava o Node 20.16, e o projeto exige 22.12 ou mais.
Com o Node 20, o Vitest quebra ao mostrar falhas (`Map.groupBy`). Os testes
foram rodados com o Node 24 pelo `fnm`. Nada foi mudado no projeto por causa
disso.

**Verificação:** 49 testes passando e `npm run lint` sem nada.

## Tarefa 10. Permissões (15/12/2026)

**Situação:** concluída na branch `tarefas-3-e-10`. Ainda não está no `master`.

**Commits:** `ca148cb` (escala), `b8a63ef` (cadastros), `a4b09bc` (folgas) e
`9d6f18f` (dados pessoais, com a mensagem do plano).

**Aceito:**

- `pode(usuario, acao, alvo)` em `src/lib/permissoes.js`, como função pura, com
  uma regra por linha da tabela de permissões do design. Ação fora da tabela é
  recusada.
- Nomes das ações, aprovados pela Eliana (os documentos não davam nomes):
  `CADASTRAR_UNIDADES_E_GESTORES`, `CADASTRAR_FUNCIONARIOS_E_FOLGAS`,
  `GERAR_ESCALA`, `DECIDIR_FOLGA`, `CONSULTAR_ESCALA`, `PEDIR_FOLGA`,
  `VER_DADOS_PESSOAIS` e `VER_PROPRIOS_DADOS`. `PEDIR_FOLGA` e `DECIDIR_FOLGA` já
  apareciam em `specs/004-pedir-folga/plan.md`.
- Dados de entrada: `usuario` = `{ id, perfil, unidadeId }`. `alvo` =
  `{ unidadeId }` nas ações sobre uma unidade, ou a pessoa (`{ id, perfil,
  unidadeId }`) em `VER_DADOS_PESSOAIS`. `PEDIR_FOLGA`,
  `CADASTRAR_UNIDADES_E_GESTORES` e `VER_PROPRIOS_DADOS` não usam alvo.

**Leitura da tabela de permissões (sem regra nova):**

- O administrador não cadastra funcionários nem folgas, e não pede nem decide
  folgas: a linha dele está vazia nessas ações.
- O gestor vê CPF, e-mail e telefone só de **funcionários** da própria unidade.
  Outro gestor, mesmo da mesma unidade, não entra.

**Corrigido:**

- A primeira versão buscava a regra com `REGRAS[acao]`. Isso também encontra
  nomes herdados de todo objeto JavaScript: `pode(admin, "constructor")`
  devolvia um valor verdadeiro, ou seja, uma ação que não existe era
  **permitida**. Um teste mostrou a falha (Red), e a correção usa
  `Object.hasOwn` e só aceita `true` como permissão.

**Verificação:** 69 testes passando (20 de permissões) e `npm run lint` sem nada.
