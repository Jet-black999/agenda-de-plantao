# Convenções de trabalho: Agenda de plantão

Como a dupla e o agente de código trabalham neste projeto. Os princípios do
projeto estão em [`docs/constituicao.md`](docs/constituicao.md) e vencem estas
convenções em caso de conflito. As instruções do Next.js para agentes estão em
[`AGENTS.md`](AGENTS.md).

@AGENTS.md

## Simples antes de esperto

Sem dependência, camada ou abstração que o design não peça. Uma
funcionalidade bem feita vale mais que várias pela metade.

## Idioma

Código e documentos em português. Nomes de funções, variáveis, testes,
mensagens de commit e documentos seguem o vocabulário da spec (`gerarEscala`,
`folgasAprovadas`, `Plantao`).

## Commits

- Uma tarefa do plano por vez, com `npm test` e `npm run lint` passando.
- Commits no padrão `tipo(escopo): descrição curta`, por exemplo
  `feat(dominio): gera a escala do mês`.
- Antes de começar, `git pull`.
- O trabalho da dupla vai para a branch `aluno/eduardo-e-eliana`. Nada vai para
  a `main` sem a aprovação do professor.

## Revisão do que o agente propõe

Toda sugestão do agente é lida antes de ser aceita. O que foi aceito, corrigido
ou rejeitado, e por quê, é registrado em [`docs/revisao.md`](docs/revisao.md).
