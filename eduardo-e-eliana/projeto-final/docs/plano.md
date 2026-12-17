# Plano: Agenda de plantão

> Plano de tarefas do laboratório do Módulo 2 (Aula 08). Requisitos em
> `prd.md`, decisões técnicas em `design.md`.

## Como usar este plano

- Cada tarefa é pequena e termina com **testes passando e um commit** no
  padrão Conventional Commits: `tipo(escopo): descrição curta`.
- Nas tarefas de regra de negócio, o teste vem primeiro (TDD): escrever o
  teste, ver falhar, implementar, ver passar. O commit do teste pode ir junto
  com o da implementação ou separado (`test(...)` e depois `feat(...)`).
- Os valores esperados nos testes são **calculados à mão**, nunca copiados da
  saída da própria função.
- Verificação padrão de toda tarefa: `npm test` sem falhas.
- Ao terminar cada tarefa, anotar em `revisao.md` o que foi aceito, corrigido
  ou rejeitado do que o agente propôs.
- Antes de começar uma tarefa, `git pull` para pegar o que a outra pessoa da
  dupla enviou.

## Decisões tomadas na revisão dos documentos

Pontos em que o design e o PRD se contradiziam ou tinham risco, e como a
dupla decidiu:

| # | Ponto | Decisão |
|---|---|---|
| D1 | O design desativava o funcionário que sai (`ativo = false`), mas o PRD dizia "quem saiu é excluído". | Desativar. A premissa do PRD foi ajustada: as escalas antigas continuam mostrando o nome. |
| D2 | O motivo `FUNCIONARIOS_INSUFICIENTES` usa o limite de 11 funcionários ativos. Com 9 ou 10, o dia pode ser coberto. | Manter o limite de 11, que segue o cálculo das premissas do PRD. |
| D3 | CPF, e-mail e telefone não eram usados por nenhuma história. | Manter os dados e criar a História 5 no PRD, que os usa (CPF validado e único, contato visto pelo gestor). |
| D4 | Fixar a folga semanal antes da geração pode criar 7 dias seguidos na virada da semana. Ordenar por "menos plantões no mês" já faz a folga girar. | Folga rotativa, sem dia fixo. A folga semanal sai da ordem de escolha do gerador, e o passo que fixava a folga antes da geração saiu do design. |
| D5 | A pasta era `DOCS/`, e o laboratório pede `docs/`. | Renomeada para `docs/`. |
| D6 | O QA do protótipo mostrou que, com 11 ou 12 funcionários, o gerador caía no padrão "3 dias de trabalho, 1 de folga": quem folgava num dia não podia cobrir uma folga aprovada sem passar de 6 dias seguidos, e o exemplo 4.5 da spec falhava (só 14–20% das folgas achavam substituto). | O gerador faz duas tentativas: A, com teto de 5 dias seguidos e empate por **mais** dias seguidos; B, com teto de 6 e empate por menos. Vale a A se não tiver mais vagas livres que a B (RN4 e RN6 da spec). A cobertura nunca piora, e a substituição com 12 funcionários sobe de 20–41% para 41–56%. Com 13 ou mais, 100%. Variantes descartadas e números: ver `design.md`. |
| D7 | O design não impedia duas `Escala` da mesma unidade no mesmo mês. Pela RN8, gerar de novo substitui a anterior, então duas escalas do mesmo mês seriam sempre um defeito (a consulta do dia não saberia qual mostrar). | Restrição única em (`unidadeId`, `ano`, `mes`) na tabela `Escala`, proposta na tarefa 11 e acrescentada ao modelo de dados do `design.md`. A ação de gerar (tarefa 13) apaga a escala anterior e grava a nova na mesma transação. |

## Pendências do protótipo

- [ ] **Conferir o layout da escala com 1 e com 40 funcionários** (recomendação
  do feedback da aula 04). No canvas, selecione a prancheta principal, mude a
  propriedade `equipe` para `40` e entre como Gestor. Confira que os 31 dias
  cabem ou rolam sem cortar, que a coluna dos nomes fica fixa, que a linha
  "Vagas livres" aparece e que a busca filtra ("azevedo" deixa 14 pessoas).
  Depois repita com `1`: aviso de funcionários insuficientes, uma linha só e
  8 ou 9 vagas livres por dia. Veja também numa tela estreita. A lógica já é
  coberta pelo QA (`npm run qa:prototipo`); falta só olhar a aparência.

## Tarefas

### Fase 1 — Projeto

**Tarefa 0. Criar o projeto** ✅ feita
- Projeto Next.js 16 (App Router, JavaScript) na raiz do repositório.
- Vitest 5 configurado. `npm test` roda `vitest run`.
- Um teste trivial em `tests/` só para provar que a suíte roda.
- O Vitest 5 exige Node 22.12 ou mais. O `.node-version` fixa a versão 24 e o
  `package.json` declara o mínimo em `engines`.
- Pronto quando: `npm test`, `npm run build` e `npm run lint` passam.
- Commit: `chore(projeto): cria projeto Next.js com Vitest`

### Fase 2 — Regra de negócio (`src/dominio/`, sem banco e sem tela)

**Tarefa 1. Datas do mês** ✅ feita
- `diasDoMes(ano, mes)` em `datas.js` devolve as datas `AAAA-MM-DD` do mês.
- Testes: janeiro de 2026 tem 31 dias, fevereiro de 2026 tem 28, fevereiro de
  2028 tem 29, e a primeira data de março de 2026 é `2026-03-01`.
- Commit: `feat(dominio): lista os dias do mês`

**Tarefa 2. Disponibilidade** ✅ feita
- `disponibilidade.js`: diz se um funcionário pode pegar um turno num dia,
  dado o estado da geração até ali.
- Testes, um por regra:
  - com folga aprovada no dia, não está disponível (1.2);
  - já escalado em outro turno do dia, não está disponível (1.4);
  - na geração, quem chegou ao teto da tentativa (5 ou 6 dias seguidos) não está disponível (1.3, D6);
  - num ajuste, não está disponível se ficaria com 7 dias seguidos, contando os dias antes e depois (4.4);
  - funcionário desativado não está disponível.
- Commit: `feat(dominio): regra de disponibilidade do funcionário`

**Tarefa 3. Gerar escala completa** ✅ feita
- `gerarEscala({ ano, mes, funcionarios, folgasAprovadas })`, ordenando por
  menos plantões no mês, com as duas tentativas da D6 (teto 5 com empate por
  mais dias seguidos; teto 6 com empate por menos) e ficando com a A se ela não
  tiver mais vagas livres que a B.
- Teste extra (D6): 11 funcionários com 2 folgas aprovadas no mesmo dia, em que
  a escala gerada não tem mais vagas livres que a tentativa B sozinha.
- Criar em `tests/dominio/regras.js` um verificador de regras reaproveitável
  pelos testes: cobertura, um turno por dia, folgas e dias seguidos.
- Testes:
  - 11 funcionários sem folgas: todo dia tem 9 plantões `OCUPADO`, 3 por turno (1.1);
  - a mesma entrada gera sempre a mesma escala (determinismo).
- Commit: `feat(dominio): gera a escala do mês`

**Tarefa 4. Regras de descanso em meses reais** ✅ feita
- Testes com o verificador da tarefa 3, em meses de 28, 30 e 31 dias:
  - sem folgas aprovadas, ninguém trabalha mais de 5 dias seguidos (1.3, D6);
  - com folgas aprovadas, ninguém trabalha mais de 6 dias seguidos (1.3, 4.4);
  - ninguém aparece em dois turnos no mesmo dia (1.4);
  - com folgas aprovadas, o funcionário não aparece nesses dias (1.2).
- Commit: `test(dominio): regras de descanso em meses de 28 a 31 dias`

**Tarefa 5. Folga semanal rotativa** ✅ feita (ver D4)
- Teste: as folgas de cada funcionário caem em pelo menos 2 dias da semana
  diferentes ao longo do mês (1.5), com 11, 12 e 15 funcionários.
- A folga é rotativa, sem dia fixo (D4): o teste deve passar só com a
  ordenação da tarefa 3. Se falhar, ajustar a ordenação, nunca fixar a folga.
- Um teste com folgas aprovadas cobrindo todos os dias sem plantão de alguém:
  a regra não se aplica a essa pessoa (RN5 da spec).
- Commit: `test(dominio): folga semanal cai em dias da semana diferentes`

**Tarefa 6. Vagas livres e motivo** ✅ feita (ver D2)
- Testes:
  - unidade com 8 funcionários: há vagas `LIVRE` com `FUNCIONARIOS_INSUFICIENTES` (2.2);
  - unidade com 10 funcionários: as vagas `LIVRE` têm `FUNCIONARIOS_INSUFICIENTES`,
    porque o limite é de 11 (2.2);
  - 11 funcionários e 3 folgas aprovadas no mesmo dia: vagas `LIVRE` nesse dia
    com `FUNCIONARIOS_DE_FOLGA`, e os outros dias completos (2.2);
  - nenhuma vaga `LIVRE` sem motivo, e nenhuma `OCUPADO` com motivo.
- Commit: `feat(dominio): marca vagas livres com o motivo`

**Tarefa 7. Ajustar um dia** ✅ feita
- `ajustarDia(escala, data, funcionarioId)`.
- Testes (4.5):
  - o funcionário sai dos turnos do dia e entra outro disponível;
  - sem ninguém disponível, a vaga fica `LIVRE`;
  - os outros dias da escala ficam idênticos;
  - quem entra no lugar não passa de 6 dias seguidos (4.4);
  - o exemplo 4.5 da spec com 12 funcionários: em `2026-01-20` a vaga é
    preenchida por outro funcionário (D6).
- Commit: `feat(dominio): ajusta um dia da escala após folga aprovada`

**Tarefa 8. Antecedência do pedido de folga** ✅ feita
- `podePedirFolga(dataFolga, hoje)` em `datas.js`.
- Testes (4.6): faltando 6 dias é recusado e faltando 7 é aceito. O mesmo
  vale numa virada de mês (por exemplo, hoje `2026-01-28` e folga `2026-02-04`).
- Commit: `feat(dominio): exige 7 dias de antecedência no pedido de folga`

**Tarefa 9. Validar CPF** ✅ feita
- `cpfValido(cpf)` em `cpf.js`, conferindo os dois dígitos verificadores.
- Testes (5.1):
  - um CPF válido calculado à mão, com e sem pontuação, é aceito;
  - o mesmo CPF com um dígito verificador trocado é recusado;
  - CPF com todos os dígitos iguais (`111.111.111-11`) é recusado;
  - CPF com menos de 11 dígitos é recusado.
  - todos os CPFs do seed (tarefa 11) são válidos (feito depois da tarefa 7, em `seed.test.js`).
- Commit: `feat(dominio): valida CPF pelos dígitos verificadores`

**Tarefa 10. Permissões** ✅ feita
- `permissoes.js`: `pode(usuario, acao, alvo)` como função pura, seguindo a
  tabela de permissões do design.
- Testes:
  - o funcionário consulta a escala, mas não gera nem cadastra (3.1);
  - o gestor só altera a própria unidade (3.2);
  - o admin cadastra unidades e gestores (3.3);
  - o admin gera e consulta qualquer unidade (3.4);
  - o gestor não gera a escala de outra unidade (3.5);
  - o gestor vê o contato dos funcionários da própria unidade, e não os de outra (5.3);
  - o funcionário não vê os dados pessoais de colegas (5.4), mas vê os próprios (5.5);
  - o admin vê os dados pessoais de qualquer usuário (5.6).
- Commit: `feat(permissoes): regras de acesso por perfil`

### Fase 3 — Banco e login

**Tarefa 11. Banco de dados** ✅ feita
- `prisma/schema.prisma` com o modelo do design, a primeira migração e um
  *seed* com 1 admin, 2 unidades, 1 gestor por unidade e 12 funcionários
  na primeira unidade, todos com CPF válido.
- CPF, e-mail e login únicos no banco (5.2).
- Pronto quando: `npx prisma migrate dev` e o seed rodam sem erro.
- Commit: `feat(db): cria modelo de dados e seed`

**Tarefa 12. Login e sessão** ✅ feita
- `lib/sessao.js`: login com bcrypt, cookie de sessão assinado e `httpOnly`,
  logout e uma função que devolve o usuário logado.
- Testes: senha certa entra, senha errada não, e o hash é diferente da senha.
- Tela `/login`.
- Commit: `feat(auth): login por usuário e senha`

### Fase 4 — Telas (funcionalidade principal)

**Tarefa 13. Gerar a escala pela tela** ✅ feita
- Página `/escala` com a escolha do mês e o botão de gerar. Para o admin, há
  também a escolha da unidade.
- Uma *server action* checa `pode(...)`, chama `gerarEscala` e grava `Escala`
  e `Plantao`.
- Se já existir escala no mês, pede confirmação e substitui a anterior (1.6).
- Testes: a substituição apaga a escala anterior do mês e mantém as de outros
  meses, e o funcionário recebe recusa ao chamar a ação (3.1).
- Commit: `feat(escala): gera e grava a escala do mês pela tela`

**Tarefa 14. Consultar um dia** ✅ feita
- Página `/escala/[data]`: os três turnos com os nomes, e o turno incompleto
  com as vagas que faltam e o motivo. Só o nome dos colegas aparece (5.4).
- Testes em `tests/integracao/`: a consulta do dia devolve os três turnos com
  os nomes (2.1) e o aviso de turno incompleto com vagas e motivo (2.2).
- Pronto quando: os testes passam e a página mostra os mesmos dados do seed no
  navegador.
- Commit: `feat(escala): consulta de um dia da escala`

> **Linha de corte.** Até aqui está a funcionalidade principal (Histórias 1 e 2
> e as permissões da História 3). Se o tempo apertar, as tarefas abaixo podem
> virar evoluções futuras, desde que o PRD seja atualizado.

### Fase 5 — Cadastros e pedido de folga

**Tarefa 15. Admin: unidades e gestores** ✅ feita
- Telas para criar, editar e excluir unidades, recusando a exclusão de unidade
  com usuários ou escalas (RN15 da spec), e para criar, editar e desativar
  gestores (3.3), com CPF validado e único (5.1, 5.2). O admin vê o CPF e o
  contato de qualquer usuário (5.6).
- Commit: `feat(admin): cadastro de unidades e gestores`

**Tarefa 16. Gestor: funcionários e folgas** ✅ feita
- Telas para criar, editar e desativar funcionários da própria unidade (3.2),
  com CPF validado e único (5.1, 5.2) e o contato visível ao gestor (5.3).
- Recontratar é reativar o cadastro antigo (D1).
- Folga cadastrada pelo gestor já entra como `APROVADA`. Se o mês já tem
  escala, chama `ajustarDia` (4.5, RN11 da spec).
- Commit: `feat(gestor): cadastro de funcionários e folgas`

**Tarefa 17. Meus dados** ✅ feita
- Página `/meus-dados`, onde cada usuário vê o próprio nome, CPF, e-mail e
  telefone (5.5).
- Commit: `feat(usuario): página de meus dados`

**Tarefa 18. Pedido de folga** ✅ feita
- O funcionário pede folga, e o pedido fica `PENDENTE` (4.1, com a regra 4.6
  da tarefa 8).
- O gestor aprova (4.2) ou recusa (4.3).
- Aprovar com a escala já gerada chama `ajustarDia` (4.5).
- Commit: `feat(folgas): pedido, aprovação e recusa de folga`

### Fase 6 — Entrega

**Tarefa 19. Revisão final independente** ✅ feita
- Revisar o código sem ser o autor, por exemplo com um subagente ou com a
  outra pessoa da dupla.
- Colar a saída do `npm test` em `revisao.md`.

**Tarefa 20. README** ✅ feita
- O README já existe, com o que está definido. Ao final, completar o que
  está marcado como "a definir": telas, rotas, variáveis de ambiente e seed.
- Commit: `docs(readme): completa guias e referência`

**Tarefa 21. Conferência final** ✅ feita
- Passar pelo checklist de entrega do laboratório (`10_Laboratorio_miniaplicacao.md`,
  material da Aula 10, que não fica neste repositório).

## Critérios de aceite × tarefas

| Critério | Tarefa |
|---|---|
| 1.1 | 3 |
| 1.2 | 2, 4 |
| 1.3 | 2, 4 |
| 1.4 | 2, 4 |
| 1.5 | 5 |
| 1.6 | 13 |
| 2.1 | 14 |
| 2.2 | 6, 14 |
| 3.1 | 10, 13 |
| 3.2 | 10, 16 |
| 3.3 | 10, 15 |
| 3.4 | 10, 13 |
| 3.5 | 10 |
| 4.1 | 18 |
| 4.2 | 18 |
| 4.3 | 18 |
| 4.4 | 2, 4, 7 |
| 4.5 | 7, 18 |
| 4.6 | 8, 18 |
| 5.1 | 9, 15, 16 |
| 5.2 | 11, 15, 16 |
| 5.3 | 10, 16 |
| 5.4 | 10, 14 |
| 5.5 | 10, 17 |
| 5.6 | 10, 15 |
