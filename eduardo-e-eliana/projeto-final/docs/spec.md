# Especificação: Agenda de plantão

> Especificação do laboratório do Módulo 2 (Aulas 03 e 07). O PRD
> (`prd.md`) diz o que o produto precisa resolver. Esta especificação dá a
> definição exata de cada regra e um exemplo verificável para cada critério
> de aceite, e é a referência para escrever os testes. As decisões técnicas
> estão em `design.md`.

## O quê

Uma aplicação web que gera a escala mensal de plantões de uma unidade de
telemarketing e permite consultá-la. Cada dia tem 3 turnos (manhã, tarde e
noite), e cada turno precisa de 3 funcionários. A escala respeita as folgas
aprovadas, o limite de 6 dias seguidos de trabalho e o rodízio da folga
semanal. Quando não há gente suficiente, a vaga fica livre e mostra o
motivo. Ninguém é escalado fora das regras.

## Por quê

Hoje o gestor monta a escala à mão, em planilha, e o erro só aparece quando
um turno fica descoberto ou alguém é escalado num dia de folga. Gerar a
escala pelas regras tira esse retrabalho do gestor e mostra, antes do mês
começar, onde vai faltar gente. Detalhes em `prd.md`, seções "Objetivos" e
"Contexto".

## Definições

| Termo | Definição |
|---|---|
| Turno | `MANHA`, `TARDE` ou `NOITE`. Todo dia tem os três, inclusive fins de semana e feriados. |
| Vaga | Um dos 3 lugares de um turno. Cada dia tem 9 vagas. |
| Plantão | Uma vaga do turno de um dia. Pode estar `OCUPADO` (com um funcionário) ou `LIVRE` (sem ninguém, com motivo). |
| Turno incompleto | Turno com pelo menos uma vaga `LIVRE`. |
| Funcionário ativo | Usuário com perfil `FUNCIONARIO` e cadastro não desativado. Só funcionários ativos entram na escala. Gestores e administradores não. |
| Folga aprovada | Folga cadastrada pelo gestor, ou pedida pelo funcionário e aprovada pelo gestor. Pedidos pendentes ou recusados não são folga. |
| Folga semanal | Dia sem plantão que não é folga aprovada. É distribuída pelo próprio gerador. |
| Dias seguidos | Quantidade de dias consecutivos com plantão até a data, contada a partir do dia 1 do mês. O mês anterior não conta. |
| Hoje | A data atual no fuso de Brasília (`America/Sao_Paulo`), sem hora. |
| Antecedência | Diferença em dias de calendário entre a data da folga e hoje. Exemplo: de `2026-01-28` a `2026-02-04` são 7 dias. |

## Regras

**RN1. Cobertura.** O gerador tenta preencher as 9 vagas de cada dia do mês.

**RN2. Um turno por dia.** Um funcionário ocupa no máximo uma vaga por dia.

**RN3. Folga aprovada.** Um funcionário nunca ocupa uma vaga num dia de folga aprovada.

**RN4. Limite de dias seguidos.** Nenhum funcionário tem mais de 6 dias seguidos
com plantão em nenhum trecho do mês. Isso vale na geração e em qualquer ajuste
posterior: ao incluir alguém num dia, contam também os dias seguintes já
escalados. Na geração, o gerador tenta primeiro um limite mais curto, de
**5 dias seguidos**: o 6º dia fica de reserva, para que um colega de folga
possa cobrir um ajuste (RN11) sem passar de 6. Se essa tentativa deixar mais
vagas livres do que a geração com o limite de 6, vale a de 6: cobrir os turnos
vem antes da reserva.

**RN5. Rodízio da folga semanal.** As folgas semanais de cada funcionário caem
em pelo menos 2 dias da semana diferentes no mês. A regra vale para quem tem 2
ou mais folgas semanais no mês. Quem tem menos, porque as folgas aprovadas já
cobrem os dias sem plantão, não tem rodízio a cumprir.
Cobrir os turnos vem antes do rodízio: quando a unidade tem menos de 11
funcionários disponíveis, seja por ter menos de 11 ativos, seja porque alguém
está de folga aprovada por vários dias, o rodízio não é exigido naquele mês.
Com tão pouca gente, cada um trabalha 6 dias e folga 1, e a folga cai sempre
no mesmo dia da semana.

**RN6. Escolha.** Entre os disponíveis para uma vaga, entra quem tem menos
plantões no mês até ali. No empate, na tentativa com limite de 5 (RN4), entra
quem tem **mais** dias seguidos, para manter a sequência de quem já está
trabalhando e juntar as folgas em blocos; na tentativa com limite de 6, entra
quem tem **menos** dias seguidos. Se ainda houver empate, decide a ordem do
cadastro. A mesma entrada gera sempre a
mesma escala. No ajuste de um dia (RN11), o empate continua sendo decidido por
quem tem menos dias seguidos antes da data.

**RN7. Vaga livre.** Se não há ninguém disponível para uma vaga, ela fica `LIVRE`
com um motivo:
- `FUNCIONARIOS_INSUFICIENTES` ("funcionários insuficientes na unidade"),
  quando a unidade tem menos de 11 funcionários ativos;
- `FUNCIONARIOS_DE_FOLGA` ("funcionários de folga"), nos outros casos. Aqui
  entram a folga aprovada, a folga semanal e a folga obrigatória depois de 6
  dias seguidos.

**RN8. Gerar de novo.** Gerar a escala de um mês que já tem escala pede
confirmação. Se confirmado, a escala anterior daquele mês e daquela unidade é
apagada e substituída. As escalas de outros meses não mudam.

**RN9. Pedido de folga.** Só o funcionário pede folga, para si mesmo, com
antecedência mínima de 7 dias. O pedido nasce `PENDENTE`. Não é aceito um
pedido para um dia em que ele já tem folga aprovada ou pedido pendente.

**RN10. Aprovação.** O gestor aprova ou recusa os pedidos pendentes da própria
unidade. Folga cadastrada diretamente pelo gestor já nasce aprovada e não
tem exigência de antecedência. Folgas não são editadas nem excluídas.

**RN11. Ajuste após aprovação.** Se a escala do mês já existe, uma folga que
passa a valer, seja um pedido aprovado ou uma folga cadastrada pelo gestor, muda
só aquele dia. O funcionário sai da vaga, e entra outro funcionário
disponível, seguindo RN2 a RN6. Sem ninguém disponível, a vaga fica `LIVRE`
(RN7). Se o funcionário não tinha plantão naquele dia, nada muda.

**RN12. Desativação.** Desativar um funcionário não altera escalas já geradas.
Ele só deixa de entrar nas próximas gerações. Para tirá-lo de um mês já
gerado, o gestor gera a escala desse mês de novo.

**RN13. CPF e contato.** CPF, e-mail e telefone são obrigatórios para qualquer
usuário. O CPF tem 11 dígitos e dois dígitos verificadores válidos. Sequências
de dígitos iguais (`111.111.111-11`) são inválidas. CPF e e-mail são únicos
entre todos os usuários, ativos ou desativados.

**RN15. Exclusão de unidade.** Uma unidade só pode ser excluída se não tiver
usuários nem escalas.

**RN14. Acesso.** As permissões de cada perfil são as da tabela de permissões de
`design.md` e são checadas no servidor. Esconder um botão não basta.

## Jornadas

Prioridade: P1 é a funcionalidade principal, e P3 pode ficar para depois da
linha de corte do plano.

**J1. Gestor gera a escala do mês (P1).**
O gestor entra, escolhe o mês e gera a escala. Se o mês já tem escala,
confirma a substituição. Vê o mês com os dias que têm turno incompleto
destacados.

**J2. Funcionário consulta um dia (P1).**
O funcionário entra, abre a escala da unidade e escolhe um dia. Vê os três
turnos com os nomes, e os turnos incompletos com as vagas que faltam e o
motivo.

**J3. Administrador organiza as unidades (P2).**
O administrador cadastra uma unidade e o gestor dela. Pode gerar e consultar
a escala de qualquer unidade.

**J4. Gestor cadastra a equipe (P2).**
O gestor cadastra os funcionários da unidade com CPF, e-mail e telefone, e
cadastra folgas já aprovadas. Quando alguém sai, desativa o cadastro.

**J5. Funcionário pede folga (P3).**
O funcionário pede folga para um dia com pelo menos 7 dias de antecedência e
acompanha o pedido. O gestor aprova ou recusa. Se a escala já existe, a
aprovação ajusta só aquele dia.

## Critérios de aceite

Os números seguem os critérios do PRD. Cada linha é um exemplo verificável
por um teste.

### Gerar a escala (História 1)

| # | Dado | Quando | Então |
|---|---|---|---|
| 1.1 | 11 funcionários ativos, sem folgas aprovadas, mês de janeiro de 2026 | gerar | 31 dias × 9 vagas = 279 plantões, todos `OCUPADO`, com 3 por turno |
| 1.2 | 11 funcionários; a folga de Ana em `2026-01-10` está aprovada | gerar | Ana não ocupa nenhuma vaga em `2026-01-10` |
| 1.3 | 11, 12 e 15 funcionários, sem folgas aprovadas; meses de 28, 30 e 31 dias | gerar | nenhum funcionário tem 6 dias seguidos com plantão (vale a tentativa com limite de 5, RN4) |
| 1.3 | qualquer escala gerada, com ou sem folgas aprovadas, e depois ajustada | revisar o mês | nenhum funcionário tem 7 dias seguidos com plantão |
| 1.1 | 11 funcionários; 2 folgas aprovadas em `2026-01-20` | gerar | a escala tem tantas vagas livres quanto a geração com limite de 6, nunca mais (RN4) |
| 1.4 | qualquer escala gerada | revisar cada dia | nenhum funcionário aparece em duas vagas do mesmo dia |
| 1.5 | 11, 12 e 15 funcionários, sem folgas aprovadas | gerar | as folgas semanais de cada funcionário caem em pelo menos 2 dias da semana diferentes |
| 1.6 | o mês já tem escala | gerar de novo e confirmar | a escala anterior do mês é substituída, e a de outro mês continua igual |
| 1.6 | o mês já tem escala | gerar de novo e cancelar | nada muda |

### Consultar um dia (História 2)

| # | Dado | Quando | Então |
|---|---|---|---|
| 2.1 | escala gerada com 11 funcionários | consultar `2026-01-15` | aparecem os 3 turnos, cada um com 3 nomes |
| 2.2 | unidade com 8 funcionários ativos | consultar qualquer dia | cada turno incompleto mostra as vagas que faltam e "funcionários insuficientes na unidade" |
| 2.2 | 11 funcionários; 3 deles com folga aprovada em `2026-01-20` | consultar `2026-01-20` | os turnos incompletos mostram "funcionários de folga" |

### Acesso por perfil (História 3)

| # | Dado | Quando | Então |
|---|---|---|---|
| 3.1 | logado como funcionário | abrir a escala | consegue consultar e não vê os botões de gerar e de cadastrar; a ação de gerar, chamada direto, é recusada |
| 3.2 | logado como gestor da unidade A | abrir os cadastros | lista e altera só funcionários e folgas da unidade A; alterar algo da unidade B é recusado |
| 3.3 | logado como administrador | cadastrar | cria, edita e exclui unidades (RN15) e cria, edita e desativa gestores |
| 3.4 | logado como administrador | escolher a unidade B | gera e consulta a escala da unidade B |
| 3.5 | logado como gestor da unidade A | gerar a escala da unidade B | a ação é recusada |

### Pedir folga (História 4)

| # | Dado | Quando | Então |
|---|---|---|---|
| 4.1 | hoje é `2026-01-05` | o funcionário pede folga para `2026-01-12` | o pedido aparece `PENDENTE` para ele e para o gestor da unidade |
| 4.2 | pedido pendente para `2026-02-10` | o gestor aprova e gera fevereiro | o funcionário não ocupa vaga em `2026-02-10` |
| 4.3 | pedido pendente para `2026-02-10` | o gestor recusa e gera fevereiro | o pedido aparece `RECUSADO`, e a escala de fevereiro é idêntica à gerada sem o pedido |
| 4.4 | Bruno tem plantão de `2026-01-11` a `2026-01-16` | ajustar `2026-01-10` | Bruno não pode substituir ninguém em `2026-01-10`, porque ficaria com 7 dias seguidos (RN4) |
| 4.4 | Bruno tem plantão de `2026-01-11` a `2026-01-15` | ajustar `2026-01-10` | Bruno pode substituir em `2026-01-10`: ficaria com 6 dias seguidos, o limite dos ajustes (RN4) |
| 4.5 | escala de janeiro gerada com 12 funcionários; Carla tem plantão em `2026-01-20` | o gestor aprova folga de Carla em `2026-01-20` | Carla sai do dia 20, e a vaga dela fica com o disponível que a RN6 escolhe; os outros 30 dias ficam idênticos |
| 4.5 | escala de janeiro gerada com 11 funcionários e 2 folgas aprovadas em `2026-01-20`; os outros 9, Carla entre eles, têm plantão nesse dia | o gestor cadastra folga de Carla em `2026-01-20` | ninguém pode substituí-la, porque os outros 8 já têm plantão no dia (RN2): a vaga dela fica `LIVRE` com `FUNCIONARIOS_DE_FOLGA`; os outros 30 dias ficam idênticos |
| 4.6 | hoje é `2026-01-28` | o funcionário pede folga para `2026-02-03` (6 dias) | o pedido é recusado com a mensagem de que a folga precisa ser pedida com 7 dias de antecedência |
| 4.6 | hoje é `2026-01-28` | o funcionário pede folga para `2026-02-04` (7 dias) | o pedido é aceito como `PENDENTE` |

### Cadastro com identificação e contato (História 5)

| # | Dado | Quando | Então |
|---|---|---|---|
| 5.1 | cadastro de funcionário | informar um CPF com dígito verificador errado, ou `111.111.111-11` | não salva, e mostra "CPF inválido" |
| 5.2 | já existe um usuário desativado com o CPF informado | salvar | não salva, e mostra que o CPF já está cadastrado |
| 5.2 | já existe um usuário ativo com o e-mail informado | salvar | não salva, e mostra que o e-mail já está cadastrado |
| 5.3 | logado como gestor da unidade A | abrir um funcionário da unidade A | vê o e-mail e o telefone; para um funcionário da unidade B, a ação é recusada |
| 5.4 | logado como funcionário | consultar a escala | vê só os nomes, sem CPF, e-mail ou telefone |
| 5.5 | logado como funcionário | abrir "meus dados" | vê o próprio nome, CPF, e-mail e telefone |
| 5.6 | logado como administrador | abrir o cadastro de um funcionário de qualquer unidade | vê o CPF, o e-mail e o telefone dele |

### Casos de borda

| Situação | Comportamento esperado |
|---|---|
| Unidade sem nenhum funcionário ativo | A escala é gerada com todas as vagas `LIVRE` e motivo `FUNCIONARIOS_INSUFICIENTES`. |
| Fevereiro de ano bissexto (2028) | A escala tem 29 dias. |
| Pedido de folga repetido para o mesmo dia | É recusado (RN9). |
| Aprovar folga de quem não tinha plantão no dia | A escala não muda (RN11). |
| Desativar um funcionário com escala já gerada | A escala gerada não muda. Ele sai na próxima geração (RN12). |
| Folgas aprovadas cobrem todos os dias sem plantão de alguém | A RN5 não se aplica a essa pessoa no mês. |
| Unidade com menos de 11 funcionários disponíveis (menos de 11 ativos, ou alguém de folga aprovada por várias semanas) | A escala cobre o máximo de turnos possível, e a RN5 não é exigida no mês: a folga semanal pode cair sempre no mesmo dia da semana. |
| Excluir unidade que ainda tem usuários ou escalas | A exclusão é recusada (RN15). |
| Folga aprovada depois da geração, numa unidade com 11 ou 12 funcionários | Nem sempre há substituto: quem está de folga pode já ter dias seguidos demais em volta da data. A vaga fica `LIVRE` com `FUNCIONARIOS_DE_FOLGA` (RN7). Na simulação da decisão D6 do plano, com 13 a 15 funcionários houve substituto em todos os casos. |
| Unidade no limite (11 funcionários) com folgas aprovadas antes da geração | A tentativa com limite de 5 costuma deixar vagas livres, então vale a geração com limite de 6, e a reserva para ajustes some nesse mês (RN4). |
| A escala gerada não passa na conferência das regras (RN1 a RN4) | Nada é salvo: a escala anterior do mês continua valendo, ou o mês segue sem escala. O gestor vê o erro e pode gerar de novo. Com as regras atuais o gerador sempre passa; a conferência protege contra defeitos futuros nele. |

## Fora do escopo

Tudo o que o PRD lista em "Fora do escopo" e "Evoluções futuras", e também:

- Cancelar uma folga já aprovada, ou o funcionário cancelar o próprio pedido.
- Editar plantões à mão. A escala só muda ao gerar de novo ou ao aprovar uma folga.
- Enviar mensagens pelo e-mail ou pelo telefone cadastrados.
