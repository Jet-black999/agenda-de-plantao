# Design: Agenda de plantão para telemarketing

> Mini design doc do laboratório do Módulo 2. Requisitos em `prd.md`, regras
> e exemplos verificáveis em `spec.md`.

## Contexto e escopo

Aplicação web para gerar e consultar a escala mensal de plantões de uma
operação de telemarketing: 3 turnos por dia (manhã, tarde e noite), no
mínimo 3 funcionários por turno, com folgas pedidas, folga semanal
rotativa e folga obrigatória após 6 dias seguidos. Três perfis de acesso:
administrador, gestor de unidade e funcionário.

## Objetivos

- Gerar a escala de um mês respeitando todas as regras do PRD (critérios 1.1 a 1.6 e 4.4).
- Isolar a regra de negócio (montar a escala) do resto do sistema, para testá-la sem banco nem navegador.
- Mostrar os turnos incompletos com vagas faltando e motivo (critério 2.2).
- Restringir cada ação ao perfil que pode executá-la, verificando no servidor (História 3).
- Identificar cada pessoa pelo CPF validado e mostrar os dados pessoais só a quem pode vê-los (História 5).

## Não objetivos

- Encontrar a escala "ótima" (por exemplo, a mais equilibrada entre funcionários).
- Recuperação de senha, troca de plantões, banco de horas (evoluções futuras do PRD).
- Suportar muitas unidades com alto volume de acessos simultâneos.

## Design

### Tecnologias

| Camada | Escolha | Motivo |
|---|---|---|
| Linguagem | JavaScript | Linguagem principal exigida para o projeto |
| Ambiente | Node.js 24 | O Vitest 5 exige Node 22.12 ou mais; `.node-version` fixa a versão 24 |
| Framework | Next.js 16 (App Router) | Front em React e back (rotas de API / server actions) no mesmo projeto |
| Banco de dados | SQLite | Um arquivo local, sem servidor para instalar; suficiente para o laboratório. Em produção, na Vercel, o disco não guarda dados, então o banco é o Turso, um SQLite na nuvem, com o mesmo schema |
| Acesso ao banco | Prisma 7 | Define as tabelas num arquivo só (`schema.prisma`) e gera as migrações. Liga-se ao SQLite pelo adaptador `@prisma/adapter-better-sqlite3` e, em produção, ao Turso pelo `@prisma/adapter-libsql`. O `src/lib/db.js` escolhe o adaptador pela `DATABASE_URL` |
| Senhas | bcryptjs | Guarda só o hash da senha, nunca a senha em texto. A versão em JavaScript puro dispensa compilar código nativo no `npm install` |
| Sessão | Cookie de sessão assinado (httpOnly) | Login simples do MVP, sem serviço externo |
| Testes | Vitest 5 | Equivalente ao pytest no ecossistema JavaScript |

### Modelo de dados

```
Unidade   (id, nome)
Usuario   (id, nome, cpf, email, telefone, login, senhaHash, perfil, unidadeId, ativo)
            perfil: ADMIN | GESTOR | FUNCIONARIO
            cpf, email e login são únicos
Folga     (id, usuarioId, data, origem, status)
            origem: PEDIDA | CADASTRADA_GESTOR
            status: PENDENTE | APROVADA | RECUSADA
Escala    (id, unidadeId, ano, mes, geradaEm)
            (unidadeId, ano, mes) é único: uma escala por unidade e mês
Plantao   (id, escalaId, data, turno, usuarioId, status, motivo)
            turno:  MANHA | TARDE | NOITE
            status: OCUPADO | LIVRE
            motivo: FUNCIONARIOS_DE_FOLGA | FUNCIONARIOS_INSUFICIENTES (só quando LIVRE)
```

A spec usa os termos de quem usa o sistema. No código, eles são estes valores:

| Na spec e na tela | No código |
|---|---|
| manhã, tarde, noite | `MANHA`, `TARDE`, `NOITE` |
| vaga ocupada, vaga livre | `OCUPADO`, `LIVRE` |
| "funcionários insuficientes na unidade" | `FUNCIONARIOS_INSUFICIENTES` |
| "funcionários de folga" | `FUNCIONARIOS_DE_FOLGA` |
| pedido pendente, aprovado, recusado | `PENDENTE`, `APROVADA`, `RECUSADA` |
| administrador, gestor, funcionário | `ADMIN`, `GESTOR`, `FUNCIONARIO` |
| horário de Brasília | fuso `America/Sao_Paulo` |

- **Uma linha de `Plantao` por vaga:** 3 turnos × 3 vagas = 9 linhas por dia.
  A vaga que ninguém pôde pegar fica com `status = LIVRE`, `usuarioId` vazio e
  o motivo. O turno incompleto do critério 2.2 é um turno com alguma vaga
  `LIVRE`, e as vagas faltando são a contagem dessas linhas.
- **Exclusão lógica (soft delete):** funcionário que sai da empresa não é
  apagado, recebe `ativo = false`. Ele deixa de entrar nas próximas escalas,
  mas as escalas antigas continuam mostrando o nome dele. As restrições de CPF,
  e-mail e login únicos valem também para os desativados: recontratar alguém é
  reativar o cadastro antigo (critério 5.2). Desativar não altera escalas já
  geradas: para tirar a pessoa de um mês já gerado, o gestor gera esse mês de
  novo (regra RN12 da spec).
- **Unidade não tem exclusão lógica:** só pode ser excluída se não tiver
  usuários nem escalas (RN15 da spec), e por isso não precisa do campo `ativo`.
- `Folga` não é editada nem excluída. Uma folga errada fica fora do escopo
  do MVP, assim como cancelar uma folga aprovada.
- Datas são guardadas como texto `AAAA-MM-DD`, sem hora, para evitar erros de fuso horário.
- A folga semanal e a folga obrigatória **não** são guardadas em `Folga`: elas
  são consequência da escala (dias em que o funcionário não tem plantão).
- Gerar de novo a escala (critério 1.6) apaga a `Escala` anterior do mês, com
  seus `Plantao`, e cria uma nova.
- **Uma escala por unidade e mês (decisão D7 do plano):** o banco recusa uma
  segunda `Escala` com a mesma unidade, ano e mês. Pela RN8, gerar de novo
  substitui a anterior, então duas escalas do mesmo mês seriam sempre um
  defeito, e a consulta do dia não saberia qual mostrar. A restrição única no
  banco barra esse defeito mesmo que a ação de gerar esqueça de apagar a
  anterior. Por isso, a ação da tarefa 13 apaga a escala antiga e grava a nova
  na mesma transação.

### Regra de negócio: o gerador de escala

O coração do sistema é uma **função pura**, sem banco e sem tela:

```js
gerarEscala({ ano, mes, funcionarios, folgasAprovadas })
// → { plantoes: [{ data, turno, funcionarioId, status, motivo }] }
//   9 plantões por dia; vagas não cobertas vêm com status 'LIVRE' e motivo
```

Ela recebe dados simples e devolve dados simples. Por isso cada critério do
PRD vira um teste de unidade com Vitest, sem precisar subir o Next.js.

**Algoritmo guloso, dia a dia:**

O gerador roda o mesmo algoritmo duas vezes, com dois **tetos** de dias
seguidos, e fica com uma das escalas (decisão D6):

- **Tentativa A, teto 5:** empate por **mais** dias seguidos. Quem já está
  trabalhando continua, as folgas se juntam em blocos e o 6º dia fica de
  reserva para ajustes.
- **Tentativa B, teto 6:** empate por **menos** dias seguidos, que espalha as
  folgas e cobre mais quando a unidade está no limite.
- Vale a A se ela tiver **no máximo** tantas vagas livres quanto a B. Senão,
  vale a B. A cobertura nunca piora por causa da reserva.

Cada tentativa:

1. Para cada dia do mês, e para cada turno (manhã, tarde, noite):
   1. Monta a lista de **disponíveis**: quem está ativo, não está de folga
      aprovada, ainda não está em outro turno no dia (1.4) e não chegou ao
      teto de dias seguidos (1.3 e 4.4).
   2. Ordena os disponíveis por quem tem **menos plantões no mês**, para
      distribuir o trabalho. No empate, pelos dias seguidos, como diz a
      tentativa. Se ainda houver empate, decide o `id` (ordem do cadastro), para que a
      geração não dependa da ordem em que os dados chegam.
   3. Escala os 3 primeiros (`status = OCUPADO`).
   4. Se houver menos de 3, cada vaga que sobrou vira um plantão `LIVRE`, com o motivo:
      - `FUNCIONARIOS_INSUFICIENTES` se a unidade tem menos de 11 funcionários ativos;
      - `FUNCIONARIOS_DE_FOLGA` nos outros casos.
2. O limite de dias seguidos é verificado **a cada dia**: o dia depois do
   teto vira folga obrigatória. Nos ajustes, o limite é sempre o da regra,
   6 dias, e o 7º dia nunca é escalado.

**Por que duas tentativas (decisão D6):** só com a tentativa B, uma unidade de
11 ou 12 funcionários caía no padrão "3 dias de trabalho, 1 de folga". Quem
estava de folga num dia tinha 3 dias de trabalho antes e 3 depois, e cobrir uma
folga aprovada daria 7 dias seguidos. Só 14% (11 funcionários) e 20% (12) das
folgas aprovadas depois da geração achavam substituto, e o exemplo 4.5 da spec
falhava. Só com a tentativa A, a substituição sobe para 38–43% e 56–80%, mas,
quando já há folgas aprovadas, a geração deixa vagas livres que a B cobriria
(2,4 a 5,2 por mês com 11 funcionários). Ficando com a melhor das duas, a
cobertura é igual à da B em todos os casos simulados, e a substituição com 12
funcionários fica entre 41% e 56%. Com 11 funcionários e folgas aprovadas, a B
quase sempre vence, e a substituição fica em 16–17%, como antes: com tão pouca
gente não há reserva possível. Simulação (`prototipo/qa/sim2.js`): meses de 28
a 31 dias, 11 a 15 funcionários, 0 a 8 folgas aprovadas sorteadas por mês, 30
meses por caso. Com 13 a 15 funcionários, houve substituto em 100% dos casos.

**Folga semanal rotativa, sem dia fixo (decisão D4):** o algoritmo não reserva
um dia da semana de folga para cada funcionário. A folga semanal é
consequência da escolha do passo 1.2: quem já trabalhou mais fica para trás
na fila e folga, e por isso o dia da folga muda de uma semana para a outra
(critério 1.5). Fixar a folga antes da geração foi descartado porque, ao
alternar o dia de uma semana para a outra, podia criar 7 dias seguidos na
virada da semana. Numa simulação com 11 a 15 funcionários, em meses de 28
a 31 dias, com o teto de 5 da decisão D6, a folga de cada pessoa caiu em pelo
menos 3 dias da semana diferentes, sem nenhuma vaga livre (sem folgas
aprovadas, vale sempre a tentativa A).

**Correção do rodízio depois da geração (`src/dominio/rodizio.js`):** com
folgas aprovadas, a ordem da escolha sozinha pode deixar as folgas semanais de
alguém todas no mesmo dia da semana. A revisão final (tarefa 19) achou o caso
em 6 de 3.000 meses sorteados, todos com 11 funcionários. Por isso, no fim de
cada tentativa, `corrigirRodizio` procura quem ficou fora do rodízio (X) e
troca um dia com um colega (Y). X entra no lugar de Y num dia de folga
semanal, e Y entra no lugar de X num dia de plantão que cai em outro dia da
semana. Ninguém muda de total de plantões, e cada turno continua com as
mesmas vagas.

A troca só vale se Y não tiver plantão nem folga aprovada no dia que recebe,
se nenhum dos dois passar do teto de dias seguidos da tentativa, e se os dois
ficarem no rodízio. Sem troca possível, a escala fica como está. Quando todos
já estão no rodízio, a escala sai igual à de antes da correção.

**Ajuste de um dia (critério 4.5):** uma segunda função pura,
`ajustarDia(escala, data, funcionarioId)`, tira o funcionário dos turnos do
dia e tenta preencher a vaga com outro disponível. Os outros dias não mudam.
Ela é chamada quando uma folga passa a valer num mês que já tem escala: ao
aprovar um pedido e também quando o gestor cadastra a folga diretamente
(regra RN11 da spec). O substituto não pode quebrar o rodízio da folga
semanal (RN5).

Na geração, olhar os dias anteriores basta, porque os seguintes ainda não
existem. No ajuste, os dias seguintes já estão escalados. Por isso a
disponibilidade do substituto conta os dias seguidos **antes e depois** da
data: quem tem plantão de 11 a 16 não pode entrar no dia 10, senão ficaria
com 7 dias seguidos (regra RN4 da spec). Se o funcionário não tinha plantão
no dia, nada muda.

### Organização do código

```
src/
  dominio/              ← regra de negócio pura (sem Next.js, sem Prisma)
    datas.js            ← dias do mês, antecedência do pedido de folga
    gerarEscala.js      ← as duas tentativas da decisão D6
    disponibilidade.js  ← quem pode pegar uma vaga (RN2 a RN4)
    rodizio.js          ← rodízio da folga semanal (RN5) e correção depois da geração
    ajustarDia.js       ← ajuste de um dia depois de uma folga aprovada (RN11)
    vagaLivre.js        ← motivo da vaga livre (RN7)
    conferirEscala.js   ← conferência de RN1 a RN4 antes de gravar
    resumoMes.js        ← resumo do mês mostrado no topo da escala
    folgas.js           ← regras puras do pedido de folga
    cadastro.js         ← validação do formulário de pessoa
    cpf.js              ← validação dos dígitos verificadores
    mascaras.js         ← formatação de CPF e telefone
  app/                  ← telas e server actions do Next.js
    login/
    escala/             ← consultar e gerar; [data]/ é a consulta de um dia
    folgas/             ← pedir, aprovar, recusar e cadastrar folga
    unidades/           ← unidades (administrador)
    pessoas/            ← gestores (administrador) e funcionários (gestor);
                          novo/ e [id]/ são o cadastro e a edição
    meus-dados/         ← dados do próprio usuário (critério 5.5)
    componentes/        ← cabeçalho e estilos compartilhados
  lib/
    db.js               ← cliente Prisma
    sessao.js           ← login, logout, usuário atual
    permissoes.js       ← quem pode fazer o quê
    escala.js           ← gerar, gravar e consultar a escala
    folgas.js           ← folgas, pedidos e decisões no banco
    cadastros.js        ← unidades e pessoas no banco
    usuarios.js         ← dados de usuários para as telas
  generated/            ← cliente gerado pelo Prisma (fora do git)
prisma/
  schema.prisma
  migrations/
  dadosIniciais.js      ← dados de exemplo
  seed.js               ← grava os dados de exemplo (npm run db:seed)
tests/
  dominio/              ← funções puras: critérios 1.1 a 1.5, 2.2 (motivo), 4.4 a 4.6 e 5.1
  permissoes.test.js    ← História 3 e critérios 5.3 a 5.6
  sessao.test.js        ← assinatura e validade do cookie de sessão
  integracao/           ← ações do servidor com um banco SQLite de teste:
                          1.6, 2.1, 2.2 (tela), 3.x, 4.1 a 4.3, 5.2 e cadastros
```

A lógica que lê ou grava no banco fica em `src/lib/`, e não nas pastas de
`src/app/`, para ser testada com o banco de teste sem o Next. As server
actions (`acoes.js` de cada pasta de `app/`) só leem a sessão e chamam a lib.
As pastas `unidades/` e `pessoas/` substituíram as `admin/` e `funcionarios/`
previstas no início: o protótipo organiza as telas por assunto, e a mesma tela
de pessoas serve ao administrador e ao gestor.

### Permissões

Toda ação passa por `permissoes.js` **no servidor** antes de executar. Esconder
um botão na tela (critério 3.1) é só conforto para o usuário: a proteção real
é o servidor recusar a ação.

| Ação | ADMIN | GESTOR | FUNCIONARIO |
|---|:-:|:-:|:-:|
| Cadastrar unidades e gestores | ✓ | | |
| Cadastrar funcionários e folgas da própria unidade | | ✓ | |
| Gerar a escala | ✓ (qualquer unidade) | ✓ (só a própria unidade) | |
| Aprovar ou recusar pedidos de folga da própria unidade | | ✓ | |
| Consultar a escala | ✓ (qualquer unidade) | ✓ (só a própria unidade) | ✓ (só a própria unidade) |
| Pedir folga (com 7 dias de antecedência) | | | ✓ |
| Ver CPF, e-mail e telefone de outra pessoa | ✓ (qualquer pessoa) | ✓ (funcionários da própria unidade) | |
| Ver os próprios dados | ✓ | ✓ | ✓ |

## Alternativas consideradas

- **Express + React separados:** dá mais controle e separa bem front e back, mas
  são dois projetos, duas configurações e um contrato de API para manter.
  Descartado pelo tempo do laboratório.
- **PostgreSQL em vez de SQLite:** é o banco mais comum em produção, mas exige
  instalar e configurar um servidor. Com Prisma, trocar depois é mudar uma linha
  do `schema.prisma`.
- **Biblioteca de autenticação (Auth.js):** resolve login e sessão, mas esconde
  o funcionamento, que é o que queremos aprender. Pode substituir a sessão
  própria quando o login completo entrar (evoluções futuras).
- **Folga semanal fixada antes da geração:** reservar para cada funcionário
  um dia de folga por semana, alternando o dia da semana. Descartado (decisão
  D4): ao alternar o dia, a virada de uma semana para a outra podia deixar 7
  dias seguidos de trabalho, e a folga rotativa já sai da ordem de escolha.
- **Outras ordens de escolha (decisão D6):** colocar "mais dias seguidos" antes
  de "menos plantões no mês" levou a substituição a 68–75% com 11 e 12
  funcionários, mas deixou 152 vagas livres na geração nos casos simulados, o
  que quebra o critério 1.1. Um teto de 4 dias na geração deixou 22 vagas
  livres. Usar só a tentativa A deixava vagas livres quando já havia folgas
  aprovadas. As três foram descartadas.
- **Solver de restrições ou backtracking para a escala:** encontraria escalas
  melhores ou provaria quando não existe solução, mas é bem mais difícil de
  entender e testar. O algoritmo guloso basta para as regras do PRD e mostra o
  que não conseguiu cobrir como pendência.

## Preocupações transversais

- **Segurança:** senhas só como hash bcrypt. Cookie de sessão `httpOnly`, para
  que JavaScript da página não consiga lê-lo. Permissões checadas no servidor.
- **Privacidade (LGPD):** o sistema guarda nome, CPF, e-mail e telefone porque a
  História 5 precisa deles: o CPF evita cadastro duplicado, e o e-mail e o
  telefone servem para o gestor falar com o funcionário fora do sistema. CPF e
  contatos aparecem só para o próprio funcionário, o gestor da unidade e o
  administrador: a escala consultada pelos funcionários mostra apenas o nome.
  O CPF é validado (dígitos verificadores) no cadastro. O motivo da folga não é
  pedido nem guardado.
- **Datas:** sempre `AAAA-MM-DD` sem hora. "Hoje" é a data no fuso de Brasília
  (`America/Sao_Paulo`), mesmo que o servidor esteja em outro fuso. A
  antecedência de 7 dias é calculada em dias de calendário a partir de hoje.
- **Testes:** os critérios do PRD são testados direto nas funções de
  `src/dominio/`. A geração é determinística (mesma entrada, mesma escala), para
  que os testes não falhem aleatoriamente.
