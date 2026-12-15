# Constituição: Agenda de plantão

> Constituição do projeto no formato do Spec Kit. Foi montada **somente** a
> partir dos documentos existentes (`docs/constituicao.md`, `docs/prd.md`,
> `docs/spec.md`, `docs/design.md` e `docs/plano.md`) e das decisões da dupla
> registradas na conversa de especificação da História 4. Cada item cita a
> origem. O que está implícito, mas não foi escrito como regra, fica na seção 5,
> sem valor de princípio.
>
> Siglas das origens: **CONST** = `docs/constituicao.md`; **PRD** =
> `docs/prd.md`; **SPEC** = `docs/spec.md`; **DESIGN** = `docs/design.md`;
> **PLANO** = `docs/plano.md`; **DECISÃO H4** = decisão da dupla na
> especificação da História 4 (`specs/004-pedir-folga/`).

## 1. Princípios de desenvolvimento

**P1. A especificação manda.** O que construir está no PRD e na spec. Se uma
regra mudar, o PRD e a spec são atualizados primeiro, e o código depois. Nada
fora do escopo entra no código.
← CONST, princípio 1

**P2. Teste antes do código.** Toda regra de negócio nasce de um teste que
falha. Cada critério de aceite tem pelo menos um teste. Os valores esperados
são calculados à mão, nunca copiados da saída da função. Um teste nunca é
apagado nem afrouxado só para passar.
← CONST, princípio 2; PLANO, "Como usar este plano"

**P3. Regra de negócio isolada.** A geração e o ajuste da escala, as datas, o
CPF e as permissões ficam em funções puras, sem banco e sem tela. A mesma
entrada gera sempre o mesmo resultado.
← CONST, princípio 3; DESIGN, "Regra de negócio: o gerador de escala"

**P4. Nenhuma regra quebrada em silêncio.** Se não há gente para uma vaga, ela
fica livre e mostra o motivo. Ninguém é escalado fora das regras de descanso
para completar um turno.
← CONST, princípio 4; SPEC, RN7

**P5. Permissão é checada no servidor.** Esconder um botão não protege nada.
Toda ação confere o perfil e a unidade do usuário antes de executar.
← CONST, princípio 5; SPEC, RN14; DESIGN, "Permissões"

**P6. Dado pessoal só para quem pode ver.** CPF, e-mail e telefone aparecem só
para o próprio usuário, para o gestor da unidade e para o administrador, e
nunca vão para os logs. A senha é guardada só como hash. Segredos e arquivos
`.env` não vão para o repositório.
← CONST, princípio 6; PRD, critérios 5.3 a 5.6; DESIGN, "Preocupações transversais"

**P7. Simples antes de esperto.** Nenhuma dependência, camada ou abstração que
o design não peça. Uma funcionalidade bem feita vale mais que várias pela metade.
← CONST, princípio 7

**P8. Revisão crítica do que o agente propõe.** Toda sugestão do agente é lida
antes de ser aceita. O que foi aceito, corrigido ou rejeitado, e por quê, fica
registrado em `docs/revisao.md`.
← CONST, princípio 10; PLANO, "Como usar este plano"

## 2. Regras inegociáveis do domínio (escala 6x1)

Estas regras não podem ser quebradas por nenhuma tarefa, ajuste ou ação de
usuário.

| # | Regra | Origem |
|---|---|---|
| D1 | Todo dia tem 3 turnos (`MANHA`, `TARDE` e `NOITE`), inclusive fins de semana e feriados. Feriados são dias normais de escala. | PRD, Premissas; SPEC, Definições ("Turno") |
| D2 | Cada turno precisa de 3 funcionários, ou seja, 9 vagas por dia. O gerador tenta preencher todas. | PRD, Premissas; SPEC, RN1 |
| D3 | **Ninguém trabalha mais de 6 dias seguidos**, nem na geração nem em qualquer ajuste. No ajuste, contam os dias já escalados antes e depois da data. | PRD, Premissas e critério 1.3; SPEC, RN4 |
| D4 | **Depois de 6 dias seguidos, a folga é obrigatória e inegociável:** nem o gestor nem uma troca podem removê-la. | PRD, Premissas e critério 4.4 |
| D5 | A contagem de dias seguidos começa no dia 1 do mês. O mês anterior não conta. | PRD, Premissas; SPEC, Definições ("Dias seguidos") |
| D6 | Um funcionário ocupa no máximo uma vaga por dia. | SPEC, RN2; PRD, critério 1.4 |
| D7 | Ninguém ocupa vaga num dia de folga aprovada. | SPEC, RN3; PRD, critério 1.2 |
| D8 | As folgas semanais de cada funcionário caem em pelo menos 2 dias da semana diferentes no mês (para quem tem 2 ou mais). | SPEC, RN5; PRD, critério 1.5 |
| D9 | Uma vaga sem ninguém disponível fica `LIVRE`, com o motivo `FUNCIONARIOS_INSUFICIENTES` (menos de 11 ativos) ou `FUNCIONARIOS_DE_FOLGA`. | SPEC, RN7; PLANO, decisão D2 |
| D10 | Só funcionários ativos entram na escala. Gestores e administradores não. | SPEC, Definições ("Funcionário ativo") |
| D11 | O pedido de folga exige 7 dias de antecedência em dias de calendário. "Hoje" é a data no fuso `America/Sao_Paulo`. | PRD, Premissas; SPEC, RN9 e Definições |
| D12 | A folga pedida só vale depois de aprovada pelo gestor. Folgas não são editadas nem excluídas. | PRD, Premissas; SPEC, RN10 |
| D13 | As datas são guardadas como `AAAA-MM-DD`, sem hora. | DESIGN, "Modelo de dados" |
| D14 | O CPF é validado pelos dígitos verificadores. CPF e e-mail são únicos entre todos os usuários, ativos ou desativados. | SPEC, RN13 |

## 3. Padrões de qualidade e documentação

| # | Padrão | Origem |
|---|---|---|
| Q1 | **Idioma:** código e documentos em português. Nomes de funções, variáveis, testes e commits seguem o vocabulário da spec (`gerarEscala`, `folgasAprovadas`, `Plantao`). | CONST, princípio 8 |
| Q2 | **Commits convencionais:** padrão `tipo(escopo): descrição curta`. | CONST, princípio 9; PLANO, "Como usar este plano" |
| Q3 | **Uma tarefa do plano por vez**, com `npm test` passando. Fazer `git pull` antes de começar. Nada vai para o `master` sem a dupla saber. | CONST, princípio 9; PLANO, "Como usar este plano" |
| Q4 | **Numeração das tarefas:** os documentos de uma funcionalidade usam a numeração de `docs/plano.md` e dividem cada tarefa em subtarefas (7.1, 7.2…), sem renumerar, sem criar tarefas novas e sem mudar a ordem. | DECISÃO H4 (Bloco 2, item 3) |
| Q5 | **Rastreabilidade:** cada requisito (RF) cita a origem no PRD, na spec atual ou numa decisão da dupla, no formato "RF-03 ← RN9, critério 4.6". Cada decisão de desenho cita o RF que atende, e cada tarefa cita o RF e o critério ou a RN. | DECISÃO H4 (Bloco 2, item 4) |
| Q6 | **TDD em pares:** em cada par de subtarefas, o teste vem antes da implementação. | CONST, princípio 2; DECISÃO H4 (Bloco 2, item 3) |
| Q7 | **Commit só no verde:** nenhum commit é feito com a suíte vermelha. O teste e a implementação de um par entram juntos. | CONST, princípio 9 ("com `npm test` passando"); DECISÃO H4 (reorganização) |
| Q8 | **Verificação padrão:** `npm test` sem falhas em toda tarefa, e `npm run lint` ao fechar a tarefa. | PLANO, "Como usar este plano" e tarefa 0 |

## 4. Governança

- **Precedência:** quando uma tarefa entra em conflito com um princípio, o
  princípio vence, e a tarefa é revista. ← CONST, introdução
- **Conflito entre uma spec e esta constituição:** a spec é corrigida. Como a
  especificação manda no que construir (P1), uma regra de negócio nova ou
  alterada passa primeiro pelo PRD e pela spec atual (`docs/spec.md`), e só
  depois chega às specs das funcionalidades. ← CONST, introdução e princípio 1
- **Como alterar:** qualquer mudança precisa do acordo das duas pessoas da dupla
  (Eduardo e Eliana), num commit próprio `docs(constituicao): ...` que explica
  o motivo. ← CONST, "Como mudar esta constituição"
- **Quem aprova:** as duas pessoas da dupla. ← CONST, "Como mudar esta constituição"

## 5. Candidatos a princípio — aguardando decisão

Estes pontos aparecem na prática do projeto ou em decisões de uma única
funcionalidade, mas **não estão escritos como regra geral**. Não têm valor de
princípio até a dupla decidir, conforme a seção 4.

1. **Qual arquivo prevalece.** Esta constituição reproduz `docs/constituicao.md`
   e acrescenta itens de outros documentos. Não está definido qual dos dois é
   a fonte quando houver divergência, nem se um deles deve deixar de existir.
2. **Dúvida aberta segue a letra da regra.** Na História 4, as dúvidas 1, 2 e 3
   foram resolvidas provisoriamente pela letra da RN9 e da RN10, sem criar
   regra nova (`specs/004-pedir-folga/plan.md`: D-04, D-18 e D-21). Foi uma
   decisão caso a caso, não uma regra geral.
3. **Dúvidas registradas em vez de assumidas.** O que os documentos não
   respondem vai para uma seção "Dúvidas futuras" da spec, em vez de virar
   regra. Foi a prática da História 4.
4. **Textos de interface não são regra de negócio.** Na História 4, as mensagens
   de erro redigidas no design foram marcadas como "Interface" e podem mudar sem
   alterar a spec (`plan.md`, seção 2.4). Não há regra geral sobre isso.
5. **Um commit por par de subtarefas.** Na História 4, cada par teste e
   implementação termina num commit. O plano geral fala em um commit por tarefa.
6. **Estrutura Spec Kit.** As funcionalidades ficam em `specs/NNN-nome/`, com
   `spec.md`, `plan.md` e `tasks.md`. Até agora só a História 4 usa esse
   formato, e não há decisão de migrar as demais.
