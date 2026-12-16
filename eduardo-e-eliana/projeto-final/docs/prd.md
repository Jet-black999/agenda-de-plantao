# PRD: Agenda de plantão para telemarketing
Product Requirements Document
> Projeto didático do laboratório do Módulo 2. Números são estimativas da equipe, não dados medidos.

## Dados do projeto

| | |
|---|---|
| Participantes | Eduardo e Eliana |
| Situação | Pronto para revisão final da dupla |
| Entrega-alvo | Aula 10 (laboratório) |
| Especificação | `spec.md` |
| Design técnico | `design.md` |
| Plano de tarefas | `plano.md` |

## Objetivos

- Gerar a escala de plantões de um mês inteiro em poucos minutos, em vez de montá-la à mão.
- Garantir que nenhuma regra de descanso seja quebrada: folgas respeitadas, no máximo 6 dias seguidos de trabalho e folga rotativa.
- Garantir a cobertura mínima de 3 funcionários em cada turno, e mostrar com antecedência onde ela não será atingida.

## Contexto e alinhamento estratégico

Uma operação de telemarketing atende o dia inteiro, em três turnos (manhã,
tarde e noite), e cada turno precisa de pelo menos 3 operadores para dar
conta das ligações. Hoje a escala é montada à mão, em planilha, pelo gestor
de cada unidade. Ele precisa cruzar as folgas pedidas, contar os dias
seguidos de cada pessoa e evitar que alguém fique sempre com a folga no
mesmo dia da semana. É fácil errar, e o erro só aparece quando um turno
fica descoberto ou alguém é escalado num dia em que pediu folga.

Uma aplicação web que gera a escala seguindo essas regras reduz o
retrabalho do gestor, deixa claro antes do mês começar onde faltará gente,
e permite que cada funcionário consulte os próprios plantões.

## Perfis de usuário

| Perfil | O que faz |
|---|---|
| Administrador | Cadastra unidades e gestores; gera e consulta a escala de qualquer unidade |
| Gestor de unidade | Cadastra os funcionários e as folgas da sua unidade, aprova ou recusa pedidos de folga, gera e consulta a escala |
| Funcionário | Consulta a escala da unidade, pede folgas e consulta os próprios dados cadastrais |

## Premissas

- A aplicação é web, com cadastro (criar, ler, editar e excluir) de unidades e
  usuários. Folgas são criadas e consultadas, mas não editadas nem excluídas:
  isso equivaleria a cancelar uma folga aprovada (ver Fora do escopo).
- Uma unidade só pode ser excluída se não tiver usuários nem escalas.
- CPF, e-mail e telefone são obrigatórios no cadastro de qualquer usuário.
- No MVP, o login é por usuário e senha, sem recuperação de senha nem
  autocadastro: o administrador e o gestor criam as contas.
- O funcionário vê a escala inteira da sua unidade, não só os próprios plantões.
- Cada dia tem 3 turnos: manhã, tarde e noite.
- Cada turno precisa de no mínimo 3 funcionários.
- Com a folga semanal, cada pessoa trabalha no máximo 6 dias por semana. Para
  cobrir 9 vagas por dia (3 turnos × 3 pessoas), uma unidade precisa de pelo
  menos 11 funcionários, e mais que isso quando há folgas pedidas.
- Quem sai da empresa não é apagado: o cadastro é desativado. A pessoa deixa
  de entrar nas próximas escalas, mas continua aparecendo nas escalas antigas.
  "Excluir" um usuário, nos cadastros, significa desativá-lo.
- O CPF identifica cada pessoa: não pode haver dois cadastros com o mesmo CPF,
  nem entre os desativados. Para recontratar alguém, o cadastro antigo é reativado.
- As folgas pedidas pelo funcionário só valem depois de aprovadas pelo gestor.
  O gestor também pode cadastrar folgas diretamente.
- Além das folgas pedidas, o sistema distribui uma folga semanal para cada funcionário.
- Depois de 6 dias seguidos de trabalho, a folga é obrigatória e inegociável:
  nem o gestor nem uma troca podem removê-la.
- A contagem de dias seguidos começa no dia 1 do mês: o mês anterior não é considerado.
- Feriados são dias normais de escala: a operação funciona com os três
  turnos e a mesma cobertura mínima.
- O pedido de folga precisa ser feito com pelo menos 7 dias de antecedência.

## Histórias e critérios de aceite

### História 1 — Gerar a escala do mês

Como gestor de unidade, quero gerar os plantões do mês a partir dos
funcionários e das folgas, para não precisar montar a escala à mão.

**Critério 1.1**
Dado que cadastrei funcionários suficientes e as folgas do mês
Quando gero a escala
Então vejo todos os dias do mês com os três turnos atribuídos, cada um com pelo menos 3 funcionários

**Critério 1.2**
Dado que um funcionário está de folga em um dia
Quando gero a escala
Então ele não aparece escalado nesse dia

**Critério 1.3**
Dado que gero a escala do mês
Quando reviso o mês
Então nenhum funcionário trabalha mais de 6 dias seguidos

**Critério 1.4**
Dado que gero a escala do mês
Quando reviso o mês
Então nenhum funcionário está em dois turnos no mesmo dia

**Critério 1.5**
Dado que gero a escala do mês
Quando reviso as folgas semanais
Então a folga semanal de cada funcionário cai em pelo menos 2 dias da semana diferentes ao longo do mês

**Critério 1.6**
Dado que a escala do mês já foi gerada
Quando gero a escala de novo
Então o sistema pede confirmação e, se eu confirmar, a nova escala substitui a anterior

### História 2 — Consultar um dia da escala

Como funcionário, quero consultar um dia da escala, para saber quem está
de plantão e em qual turno.

**Critério 2.1**
Dado que a escala foi gerada
Quando consulto um dia
Então vejo os plantões daquele dia, com turno e funcionários

**Critério 2.2**
Dado que um turno ficou com menos de 3 funcionários
Quando consulto aquele dia
Então vejo o turno marcado como incompleto, com quantas vagas faltam e o motivo:
"funcionários de folga" ou "funcionários insuficientes na unidade"

### História 3 — Acesso por perfil

Como administrador, quero que cada perfil veja e altere só o que lhe cabe,
para que a escala de uma unidade não seja mudada por quem não é responsável por ela.

**Critério 3.1**
Dado que estou logado como funcionário
Quando acesso a escala
Então consigo consultá-la, mas não vejo as opções de gerar a escala nem de cadastrar

**Critério 3.2**
Dado que estou logado como gestor de uma unidade
Quando acesso os cadastros
Então vejo e altero apenas os funcionários e as folgas da minha unidade

**Critério 3.3**
Dado que estou logado como administrador
Quando acesso os cadastros
Então consigo criar, editar e excluir unidades e gestores

**Critério 3.4**
Dado que estou logado como administrador
Quando escolho qualquer unidade
Então consigo gerar e consultar a escala dessa unidade

**Critério 3.5**
Dado que estou logado como gestor de uma unidade
Quando tento gerar a escala de outra unidade
Então a ação é recusada

### História 4 — Pedir folga

Como funcionário, quero pedir folga pelo sistema, para não depender de
combinar com o gestor fora dele.

**Critério 4.1**
Dado que estou logado como funcionário
Quando peço folga para um dia
Então o pedido aparece como pendente para mim e para o gestor da minha unidade

**Critério 4.2**
Dado que há um pedido de folga pendente
Quando o gestor aprova
Então a folga passa a ser respeitada na geração da escala

**Critério 4.3**
Dado que há um pedido de folga pendente
Quando o gestor recusa
Então vejo o pedido como recusado, e a folga não é considerada na escala

**Critério 4.4**
Dado que um funcionário trabalhou 6 dias seguidos
Quando a escala é gerada ou alterada
Então o dia seguinte é folga, e nenhuma ação do gestor consegue escalá-lo nesse dia

**Critério 4.5**
Dado que a escala do mês já foi gerada
Quando o gestor aprova um pedido de folga ou cadastra uma folga diretamente
Então só o dia da folga é ajustado: o funcionário sai do turno e entra outro
disponível, respeitando as regras da escala; se não houver ninguém, o turno
fica incompleto. Os outros dias não mudam

**Critério 4.6**
Dado que estou logado como funcionário
Quando peço folga para um dia que está a menos de 7 dias de hoje
Então o pedido não é aceito, e vejo a mensagem de que a folga precisa ser pedida com 7 dias de antecedência

### História 5 — Cadastro com identificação e contato

Como gestor de unidade, quero cadastrar cada funcionário com CPF, e-mail e
telefone, para não ter a mesma pessoa cadastrada duas vezes e para ter como
falar com ela quando a escala mudar. O contato é feito pelo gestor, fora do
sistema: a aplicação não envia mensagens (ver Fora do escopo).

**Critério 5.1**
Dado que estou cadastrando um funcionário
Quando informo um CPF com dígitos verificadores inválidos
Então o cadastro não é salvo, e vejo a mensagem "CPF inválido"

**Critério 5.2**
Dado que já existe um usuário com o mesmo CPF ou e-mail, ativo ou desativado
Quando tento salvar o cadastro
Então o cadastro não é salvo, e vejo qual dado já está cadastrado

**Critério 5.3**
Dado que estou logado como gestor de uma unidade
Quando abro o cadastro de um funcionário da minha unidade
Então vejo o e-mail e o telefone dele para entrar em contato

**Critério 5.4**
Dado que estou logado como funcionário
Quando consulto a escala
Então vejo só o nome dos colegas, nunca o CPF, o e-mail ou o telefone

**Critério 5.5**
Dado que estou logado como funcionário
Quando abro os meus dados
Então vejo o meu nome, CPF, e-mail e telefone

**Critério 5.6**
Dado que estou logado como administrador
Quando abro o cadastro de qualquer usuário
Então vejo o CPF, o e-mail e o telefone dele

## Interação e design

Protótipo navegável em `prototipo/` (abre no canvas de design do Claude),
cobrindo os três perfis: login, geração da escala pelo gestor, consulta de um
dia, turno incompleto, pedido e aprovação de folga, cadastros e "meus dados".
O roteiro de QA do protótipo (`prototipo/qa/`) confere os critérios da spec.

A geração da escala tem dois estados próprios:

- **Carregamento:** enquanto a escala é gerada, o calendário dá lugar a um
  aviso ("Gerando a escala de…") e o botão de gerar fica bloqueado.
- **Erro:** se nenhuma das duas tentativas da RN4 (limite de 5 e de 6 dias
  seguidos) produzir uma escala que respeite as regras, nada é salvo, a escala
  anterior continua valendo e o gestor pode tentar de novo. No protótipo, esse
  estado aparece com a propriedade `geracao` em `falha`.

Para ver a escala com poucos e com muitos dados, a propriedade `equipe` do
protótipo troca a Central Paulista por uma equipe de 1 ou de 40 funcionários.

O canvas também tem duas alternativas lado a lado para a visualização da
escala do mês. A escolhida foi a lista por funcionário (veja
"Decisão: visualização da escala do mês").

## Perguntas em aberto

Nenhuma no momento. As dúvidas levantadas na revisão viraram premissas,
critérios ou decisões (veja "Decisão: visualização da escala do mês").

### Decisão: visualização da escala do mês

Foram testadas duas alternativas no canvas, com os mesmos dados:

- **A, grade mensal** (`prototipo/AlternativaA-grade.dc.html`): cada dia do
  calendário mostra quem está em cada turno.
- **B, lista por funcionário** (`prototipo/AlternativaB-lista.dc.html`): uma
  linha por pessoa, com os dias de plantão.

**Escolha (teste de clique, 14/12/2026): alternativa B.** Numa tela só, ela
mostra os nomes, os dias do mês e da semana, o turno de cada plantão por cor,
o total de plantões de cada pessoa e as vagas livres de cada dia. A grade fica
poluída quando há muitos nomes por dia.

A lista já substituiu o calendário na tela de escala do protótipo principal
(`prototipo/Main.dc.html`), com estes ajustes que saíram do teste:

- **Busca no lugar dos botões "Destacar".** Um botão por pessoa não cabe numa
  unidade grande, e o rótulo com só o primeiro nome confunde homônimos ("Ana
  Souza" e "Ana Lima" viram dois "Ana"). A busca usa o nome completo e tem a
  opção "Todos". Gestor e administrador também buscam pelo e-mail (critérios
  5.3 e 5.6). O funcionário busca só pelo nome, porque não vê o e-mail dos
  colegas (critério 5.4).
- **Sem edição pela lista.** O detalhe de um dia continua no painel do dia
  (História 2). Editar plantões à mão está fora do escopo.

Filtros avaliados e descartados:

- **"Quem não está em nenhuma escala":** todo funcionário ativo entra na
  geração da escala da sua unidade, então o filtro ficaria sempre vazio.
- **"Muitos plantões sem folga":** a RN4 já impede mais de 6 dias seguidos
  (critério 4.4), e dividir os plantões igualmente está fora do escopo.

## Fora do escopo

- Dividir os plantões igualmente entre os funcionários.
- Regras diferentes para fim de semana.
- Considerar os dias trabalhados no fim do mês anterior.
- Notificar funcionários por e-mail ou mensagem.
- Escala de uma pessoa em mais de uma unidade.
- Cancelar uma folga já aprovada, ou o funcionário cancelar o próprio pedido.
- Editar plantões à mão: a escala só muda ao ser gerada de novo ou quando
  uma folga é aprovada ou cadastrada.

## Evoluções futuras (depois do MVP)

- Login completo: recuperação de senha e troca de senha pelo próprio usuário.
- Negociar e trocar folgas e plantões entre funcionários, respeitando as mesmas
  regras da escala (no máximo 6 dias seguidos, cobertura mínima por turno e
  folga obrigatória inegociável).
- Banco de horas: usar horas acumuladas para tirar folga.
