# Spec: Pedir folga (História 4)

> Especificação de uma funcionalidade, seguindo SDD. Fontes: `docs/prd.md`
> (História 4), `docs/spec.md` (RN2 a RN7, RN9 a RN11, RN14 e critérios 4.1 a
> 4.6), `docs/design.md` (permissões e ajuste de um dia) e `docs/plano.md`
> (tarefas 7, 8 e 18). Nenhum requisito daqui existe sem origem em um desses
> arquivos ou nas decisões da dupla registradas neste documento.
>
> O desenho técnico está em `plan.md`, e o plano de execução, em `tasks.md`,
> nesta mesma pasta. Os princípios do projeto estão em
> `.specify/memory/constitution.md`.

## 1. Visão geral e objetivo

Hoje o funcionário combina a folga com o gestor fora do sistema, e o gestor
precisa lembrar disso ao montar a escala. Com esta funcionalidade, o
funcionário pede a folga pelo sistema, o gestor aprova ou recusa, e a folga
aprovada passa a valer na escala: na próxima geração, ou num ajuste do dia,
se a escala do mês já existir (PRD, História 4).

**Recorte desta funcionalidade** (decisão da dupla, Bloco 2):

| Item | Situação |
|---|---|
| a) Funcionário pede folga com 7 dias de antecedência; o pedido nasce `PENDENTE` | Dentro |
| b) Gestor aprova ou recusa o pedido | Dentro |
| c) Folga aprovada com a escala já gerada ajusta só aquele dia, sem que o substituto passe de 6 dias seguidos | Dentro |
| d) Gestor cadastra uma folga diretamente | **Fora** (tarefa 16, História 5) |

**Regras da escala 6x1 que se aplicam:** cada funcionário trabalha no máximo
6 dias seguidos, e o dia seguinte é folga obrigatória e inegociável (RN4,
critério 4.4). Nesta funcionalidade, isso pesa na escolha do substituto do
ajuste: ninguém entra na vaga se ficar com 7 dias seguidos.

## 2. Regras de negócio

### 2.1 Requisitos funcionais

Na coluna "Origem", `docs/design.md` é o design geral do projeto, e não o
`plan.md` desta pasta.

| ID | Requisito | Origem |
|---|---|---|
| RF-01 | O funcionário pede folga para si mesmo, para um dia. | ← RN9, critério 4.1, `docs/design.md` (Permissões) |
| RF-02 | O pedido só é aceito se a data da folga estiver a pelo menos 7 dias de hoje, em dias de calendário. "Hoje" é a data no fuso `America/Sao_Paulo`. Se faltar menos que isso, o pedido não é aceito, e o funcionário vê a mensagem de que a folga precisa ser pedida com 7 dias de antecedência. | ← RN9, critério 4.6, `docs/spec.md` (Definições: "Hoje" e "Antecedência") |
| RF-03 | O pedido aceito nasce com status `PENDENTE` e aparece como pendente para o funcionário e para o gestor da unidade dele. | ← RN9, critério 4.1 |
| RF-04 | Não é aceito um pedido para um dia em que o funcionário já tem folga aprovada ou pedido pendente. | ← RN9, `docs/spec.md` (Casos de borda: pedido repetido) |
| RF-05 | O gestor aprova um pedido pendente da própria unidade. O pedido passa a `APROVADA` e a folga passa a ser respeitada na geração da escala: o funcionário não ocupa vaga nesse dia. | ← RN10, RN3, critério 4.2 |
| RF-06 | O gestor recusa um pedido pendente da própria unidade. O pedido passa a `RECUSADA`, o funcionário o vê como recusado, e a folga não é considerada na escala. | ← RN10, critério 4.3 |
| RF-07 | Só pedidos `PENDENTE` podem ser aprovados ou recusados. | ← RN10 ("aprova ou recusa os pedidos pendentes") |
| RF-08 | As permissões são checadas no servidor. Só o funcionário pede folga, e só para si mesmo. Só o gestor da unidade do funcionário aprova ou recusa. Qualquer outra chamada é recusada, mesmo que feita direto, sem passar pela tela. | ← RN14, critério 3.2, `docs/design.md` (Permissões), `docs/constituicao.md` (princípio 5) |
| RF-09 | Se a escala do mês já existe quando o pedido é aprovado, muda só aquele dia: o funcionário sai da vaga, e entra outro funcionário disponível, seguindo RN2 a RN6. Os outros dias do mês ficam idênticos. | ← RN11, critério 4.5 |
| RF-10 | Se o funcionário não tinha plantão no dia aprovado, a escala não muda. | ← RN11, `docs/spec.md` (Casos de borda) |
| RF-11 | No ajuste, um funcionário só pode substituir se não ficar com mais de 6 dias seguidos de plantão, contando os dias já escalados **antes e depois** da data. | ← RN4, critério 4.4, `docs/design.md` (Ajuste de um dia) |
| RF-12 | No ajuste, entre os disponíveis entra quem tem menos plantões no mês. No empate, quem tem menos dias seguidos antes da data. Se ainda houver empate, decide a ordem do cadastro. A mesma entrada gera sempre o mesmo resultado. | ← RN6, `docs/constituicao.md` (princípio 3) |
| RF-13 | No ajuste, o substituto não pode quebrar o rodízio da folga semanal. | ← RN5, `docs/design.md` (Ajuste de um dia) |
| RF-14 | Se não houver ninguém disponível para substituir, a vaga fica `LIVRE` com o motivo da RN7 (`FUNCIONARIOS_DE_FOLGA` ou `FUNCIONARIOS_INSUFICIENTES`). Ninguém é escalado fora das regras para completar o turno. | ← RN7, RN11, critério 4.5, `docs/constituicao.md` (princípio 4) |
| RF-15 | O pedido não tem campo de motivo: o motivo da folga não é pedido nem guardado. | ← `docs/design.md` (Privacidade/LGPD) |

### 2.2 Regras da spec atual aplicadas

As regras abaixo vêm de `docs/spec.md`. Não há regra nova.

| Regra | Resumo aplicado a esta funcionalidade | RFs |
|---|---|---|
| RN9 | Só o funcionário pede folga, para si, com 7 dias de antecedência. O pedido nasce `PENDENTE`. Não vale pedido repetido para um dia com folga aprovada ou pedido pendente. | RF-01 a RF-04 |
| RN10 | O gestor aprova ou recusa os pedidos pendentes da própria unidade. Folgas não são editadas nem excluídas. | RF-05 a RF-07 |
| RN3 | Ninguém ocupa vaga num dia de folga aprovada. | RF-05, RF-09 |
| RN11 | A aprovação com a escala já gerada muda só aquele dia. Se não havia plantão no dia, nada muda. | RF-09, RF-10, RF-14 |
| RN2 | Um funcionário ocupa no máximo uma vaga por dia: quem já tem plantão no dia não substitui. | RF-09 |
| RN4 (6x1) | Ninguém passa de 6 dias seguidos. No ajuste, contam os dias antes e depois da data. | RF-11 |
| RN5 | O rodízio da folga semanal (pelo menos 2 dias da semana diferentes no mês) se mantém. | RF-13 |
| RN6 | A ordem de escolha do substituto. | RF-12 |
| RN7 | Vaga sem substituto fica `LIVRE`, com motivo. | RF-14 |
| RN14 | As permissões são checadas no servidor. | RF-08 |

## 3. Histórias de usuário e critérios de aceite

As datas e os nomes seguem os exemplos de `docs/spec.md`. Cada cenário
(CS = sucesso, CE = erro) aparece sob a história que exercita.

### US-01 (funcionário): pedir folga

Como funcionário, quero pedir folga pelo sistema, para não depender de
combinar com o gestor fora dele. *(PRD, História 4)*

**CS-01. Pedido com exatamente 7 dias de antecedência** (RF-02, RF-03; critério 4.6)
- **Dado que** hoje é `2026-01-28` e estou logado como funcionário
- **Quando** peço folga para `2026-02-04`
- **Então** o pedido é aceito como `PENDENTE`

**CS-02. Pedido aparece para o funcionário e para o gestor** (RF-01, RF-03; critério 4.1)
- **Dado que** hoje é `2026-01-05` e estou logado como funcionário da unidade A
- **Quando** peço folga para `2026-01-12`
- **Então** o pedido aparece `PENDENTE` para mim e para o gestor da unidade A

**CE-01. Pedido com menos de 7 dias de antecedência** (RF-02; critério 4.6)
- **Dado que** hoje é `2026-01-28` e estou logado como funcionário
- **Quando** peço folga para `2026-02-03` (6 dias)
- **Então** o pedido não é aceito, e vejo a mensagem de que a folga precisa ser pedida com 7 dias de antecedência

**CE-02. Pedido repetido para um dia com pedido pendente** (RF-04; RN9)
- **Dado que** já tenho um pedido `PENDENTE` para `2026-02-10`
- **Quando** peço folga de novo para `2026-02-10`
- **Então** o pedido não é aceito

**CE-03. Pedido para um dia que já tem folga aprovada** (RF-04; RN9)
- **Dado que** já tenho folga aprovada em `2026-02-10`
- **Quando** peço folga para `2026-02-10`
- **Então** o pedido não é aceito

**CE-05. Quem não é funcionário tenta pedir folga** (RF-08; RN9, RN14)
- **Dado que** estou logado como gestor ou como administrador
- **Quando** tento pedir folga, inclusive chamando a ação direto
- **Então** a ação é recusada

### US-02 (gestor de unidade): aprovar ou recusar

Como gestor de unidade, quero aprovar ou recusar os pedidos de folga da minha
unidade, para decidir quais folgas entram na escala. *(PRD, perfis de
usuário; spec, RN10)*

**CS-03. Aprovação antes da geração** (RF-05; critério 4.2)
- **Dado que** há um pedido pendente para `2026-02-10`, e fevereiro ainda não tem escala
- **Quando** o gestor aprova e gera fevereiro
- **Então** o funcionário não ocupa vaga em `2026-02-10`

**CS-04. Recusa** (RF-06; critério 4.3)
- **Dado que** há um pedido pendente para `2026-02-10`
- **Quando** o gestor recusa e gera fevereiro
- **Então** o pedido aparece `RECUSADA` para o funcionário, e a escala de fevereiro é idêntica à gerada sem o pedido

**CE-04. Gestor de outra unidade tenta decidir o pedido** (RF-08; critério 3.2, RN14)
- **Dado que** há um pedido pendente de um funcionário da unidade A
- **Quando** o gestor da unidade B tenta aprová-lo ou recusá-lo, inclusive chamando a ação direto
- **Então** a ação é recusada, e o pedido continua `PENDENTE`

**CE-06. Funcionário tenta aprovar ou recusar um pedido** (RF-08; RN10, RN14)
- **Dado que** estou logado como funcionário
- **Quando** tento aprovar ou recusar um pedido, inclusive chamando a ação direto
- **Então** a ação é recusada

**CE-07. Decidir um pedido que não está pendente** (RF-07; RN10)
- **Dado que** um pedido já está `APROVADA` ou `RECUSADA`
- **Quando** o gestor tenta aprová-lo ou recusá-lo de novo
- **Então** a ação é recusada, e o status não muda

### US-03 (gestor de unidade): ajuste de um dia só

Como gestor de unidade, quero que a aprovação de uma folga num mês já gerado
mude só aquele dia, para não perder o resto da escala. *(PRD, critério 4.5;
spec, RN11)*

**CS-05. Aprovação com escala já gerada e substituto disponível** (RF-09, RF-12; critério 4.5)
- **Dado que** a escala de janeiro foi gerada com 12 funcionários, Carla tem plantão em `2026-01-20` e há um pedido pendente dela para esse dia
- **Quando** o gestor aprova o pedido
- **Então** Carla sai do dia 20, a vaga dela fica com o disponível que a RN6 escolhe, e os outros 30 dias ficam idênticos

**CS-06. Aprovação para quem não tinha plantão no dia** (RF-10; RN11)
- **Dado que** a escala do mês foi gerada e o funcionário não tem plantão no dia pedido
- **Quando** o gestor aprova o pedido
- **Então** a escala não muda

**CS-07. Substituto que fica com 6 dias seguidos** (RF-11; critério 4.4)
- **Dado que** Bruno tem plantão de `2026-01-11` a `2026-01-15` e está livre em `2026-01-10`
- **Quando** um pedido para `2026-01-10` é aprovado e o dia é ajustado
- **Então** Bruno pode substituir, porque ficaria com 6 dias seguidos, o limite

**CE-08. Substituto que ficaria com 7 dias seguidos** (RF-11; critério 4.4)
- **Dado que** Bruno tem plantão de `2026-01-11` a `2026-01-16` e está livre em `2026-01-10`
- **Quando** um pedido para `2026-01-10` é aprovado e o dia é ajustado
- **Então** Bruno não pode substituir, porque ficaria com 7 dias seguidos

**CE-09. Sem substituto disponível** (RF-14; critério 4.5, RN7)
- **Dado que** a escala de janeiro foi gerada com 11 funcionários e 2 folgas aprovadas em `2026-01-20`, os outros 9 (Carla entre eles) têm plantão nesse dia, e há um pedido pendente de Carla para `2026-01-20`
- **Quando** o gestor aprova o pedido
- **Então** ninguém pode substituí-la, porque os outros 8 já têm plantão no dia (RN2), a vaga dela fica `LIVRE` com `FUNCIONARIOS_DE_FOLGA`, e os outros 30 dias ficam idênticos

> CE-09 adapta o segundo exemplo do critério 4.5 de `docs/spec.md`, que usa
> uma folga cadastrada pelo gestor (item d, fora do escopo). Aqui a folga
> vem de um pedido aprovado. A RN11 trata os dois casos do mesmo jeito.

### Critérios de aceitação

Cada critério é verificável por um teste automatizado.

| ID | Critério | RFs | Cenários |
|---|---|---|---|
| CA-01 | Faltando 7 dias ou mais, o pedido é aceito. Faltando 6 ou menos, é recusado com a mensagem de antecedência, inclusive na virada do mês (`2026-01-28` → `2026-02-03` e `2026-02-04`). | RF-02 | CS-01, CE-01 |
| CA-02 | O pedido aceito tem status `PENDENTE` e aparece na lista do funcionário e na do gestor da unidade dele, mas não na do gestor de outra unidade. | RF-01, RF-03 | CS-02 |
| CA-03 | Um pedido para um dia com pedido `PENDENTE` ou folga `APROVADA` do mesmo funcionário não é aceito. | RF-04 | CE-02, CE-03 |
| CA-04 | Depois da aprovação, o pedido tem status `APROVADA`, e a escala gerada não tem o funcionário em nenhuma vaga daquele dia. | RF-05 | CS-03 |
| CA-05 | Depois da recusa, o pedido tem status `RECUSADA` para o funcionário, e a escala gerada é idêntica à gerada sem o pedido. | RF-06 | CS-04 |
| CA-06 | Aprovar ou recusar um pedido que não está `PENDENTE` é recusado, e o status não muda. | RF-07 | CE-07 |
| CA-07 | Pedir folga como gestor ou administrador, e aprovar ou recusar como funcionário ou como gestor de outra unidade, é recusado pelo servidor quando a ação é chamada direto. | RF-08 | CE-04, CE-05, CE-06 |
| CA-08 | Na aprovação com a escala já gerada, o funcionário sai de todas as vagas do dia, e os outros dias do mês são idênticos aos de antes. | RF-09 | CS-05, CE-09 |
| CA-09 | Se o funcionário não tinha plantão no dia, a escala depois da aprovação é idêntica à de antes. | RF-10 | CS-06 |
| CA-10 | Depois de qualquer ajuste, nenhum funcionário tem 7 dias seguidos de plantão no mês. Com plantão de 11 a 15, Bruno pode entrar no dia 10; com plantão de 11 a 16, não pode. | RF-11 | CS-07, CE-08 |
| CA-11 | O substituto é o que a RN6 indica (menos plantões no mês; no empate, menos dias seguidos antes da data; depois, a ordem do cadastro), e a mesma entrada gera sempre o mesmo resultado. | RF-12 | CS-05 |
| CA-12 | Depois do ajuste, as folgas semanais de cada funcionário com 2 ou mais folgas semanais no mês continuam em pelo menos 2 dias da semana diferentes. | RF-13 | CS-05 |
| CA-13 | Sem substituto, a vaga fica `LIVRE` com motivo, e nenhum funcionário é escalado fora das regras. No exemplo CE-09, o motivo é `FUNCIONARIOS_DE_FOLGA`. | RF-14 | CE-09 |
| CA-14 | O pedido de folga não tem campo de motivo, nem na tela nem no dado guardado. | RF-15 | — |

## 4. Invariantes de domínio

Condições que valem **sempre**, antes e depois de qualquer ação desta
funcionalidade. Elas só reúnem, em forma de invariante, regras que já
estão na seção 2. Não há regra nova.

| ID | Invariante | Vem de |
|---|---|---|
| INV-01 | Nenhum funcionário ocupa vaga num dia em que tem folga `APROVADA`. | RN3, RF-05, RF-09 |
| INV-02 | Nenhum funcionário tem mais de 6 dias seguidos de plantão no mês, nem depois de um ajuste. | RN4, RF-11, CA-10 |
| INV-03 | Nenhum funcionário ocupa mais de uma vaga no mesmo dia. | RN2, RF-09 |
| INV-04 | Um funcionário tem no máximo uma folga `PENDENTE` ou `APROVADA` em cada dia. | RN9, RF-04 |
| INV-05 | O status de uma folga só muda a partir de `PENDENTE`. `APROVADA` e `RECUSADA` são finais. | RN10, RF-07 |
| INV-06 | Folgas não são editadas nem excluídas. | RN10 |
| INV-07 | Um ajuste altera só os plantões da data aprovada. | RN11, RF-09 |
| INV-08 | Toda vaga `LIVRE` tem motivo da RN7, e ninguém é escalado fora das regras para completar um turno. | RN7, RF-14 |
| INV-09 | Quem tem 2 ou mais folgas semanais no mês as tem em pelo menos 2 dias da semana diferentes, também depois de um ajuste. | RN5, RF-13, CA-12 |
| INV-10 | Nenhuma folga guarda motivo. | RF-15 |

## 5. Pré-condições e tratamento de erros

### 5.1 Pré-condições por ação

| Ação | Pré-condições | RFs |
|---|---|---|
| Pedir folga | Usuário logado com perfil `FUNCIONARIO`; pedido para si mesmo; uma data; pelo menos 7 dias de antecedência; sem folga `PENDENTE` ou `APROVADA` dele nessa data. | RF-01, RF-02, RF-04, RF-08 |
| Aprovar ou recusar | Usuário logado como `GESTOR` da unidade do funcionário dono do pedido; pedido com status `PENDENTE`. | RF-05, RF-06, RF-07, RF-08 |
| Ajustar o dia | O pedido foi aprovado, e a escala do mês da data já existe para a unidade. | RF-09 |

### 5.2 Tratamento de erros

O que a spec exige em cada falha. Os textos das mensagens de interface, e a
indicação de quais vêm da spec, estão em `plan.md` (seção 2.4).

| Situação | Comportamento exigido | RF | Cenários |
|---|---|---|---|
| Menos de 7 dias de antecedência | O pedido não é aceito, e o funcionário vê a mensagem de que a folga precisa ser pedida com 7 dias de antecedência. | RF-02 | CE-01 |
| Pedido para um dia com pedido pendente ou folga aprovada | O pedido não é aceito. | RF-04 | CE-02, CE-03 |
| Perfil ou unidade sem permissão, inclusive com a ação chamada direto | A ação é recusada pelo servidor, e nada muda. | RF-08 | CE-04, CE-05, CE-06 |
| Decidir um pedido que não está pendente | A ação é recusada, e o status não muda. | RF-07 | CE-07 |
| Substituto que ficaria com 7 dias seguidos | Ele não entra na vaga. | RF-11 | CE-08 |
| Ninguém disponível para substituir | Não é erro: a vaga fica `LIVRE` com o motivo da RN7. | RF-14 | CE-09 |

## 6. Fora do escopo (restrições negativas)

Esta funcionalidade **não**:

- **trata o cadastro de folga feito diretamente pelo gestor** (item d; critério
  4.5 e RN10). Ele pertence à tarefa 16 do `docs/plano.md`, junto com a
  História 5. A função de ajuste (RF-09 a RF-14) será a mesma, mas o fluxo de
  cadastro não é tratado aqui;
- **gera a escala** (tarefa 3 do plano). Esta funcionalidade só garante que a
  folga aprovada entre como `folgasAprovadas` na geração (RF-05);
- **cria o banco de dados nem o login** (tarefas 11 e 12 do plano). Eles são
  pré-requisitos da tarefa 18, não parte dela;
- permite cancelar uma folga já aprovada, nem que o funcionário cancele o
  próprio pedido (PRD, Fora do escopo);
- permite editar ou excluir folgas (RN10);
- notifica o funcionário ou o gestor por e-mail ou mensagem (PRD, Fora do escopo);
- permite trocar folgas e plantões entre funcionários (PRD, Evoluções futuras).

## 7. Dúvidas futuras

Pontos não respondidos pelos documentos atuais.

1. **Aprovar um pedido cuja data já está a menos de 7 dias, ou já passou.** A
   RN9 exige antecedência só no momento do pedido. Não está definido se o
   gestor pode aprovar depois disso.
2. **Novo pedido para um dia que teve pedido recusado.** A RN9 proíbe repetir
   o pedido só quando há folga aprovada ou pedido pendente. Pela letra da
   regra, um novo pedido depois de uma recusa seria aceito, mas isso não está
   dito de forma explícita.
3. **Prazo máximo para pedir folga.** Não há limite de quanto tempo à frente o
   funcionário pode pedir (por exemplo, um mês que ainda nem tem escala).
4. **Pedido pendente de funcionário desativado.** Não está definido o que
   acontece com os pedidos pendentes de quem é desativado (RN12).
5. **Pedido de vários dias de uma vez.** O PRD fala em pedir folga "para um
   dia". Pedir um período exigiria uma regra nova.
