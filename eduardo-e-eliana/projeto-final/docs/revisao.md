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
