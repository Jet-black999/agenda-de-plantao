# Agenda de Plantão

Aplicação web que gera a escala mensal de plantões de uma operação de
telemarketing: 3 turnos por dia (manhã, tarde e noite), com 3 funcionários por
turno, respeitando as folgas aprovadas, a folga semanal rotativa e o limite de
6 dias seguidos de trabalho.

> Projeto didático do laboratório do Módulo 2 (Ada), feito em dupla por
> Eduardo e Eliana.

> O código do projeto fica na pasta [`eduardo-e-eliana/projeto-final`](eduardo-e-eliana/projeto-final).
> Os caminhos citados abaixo (como `docs/` e `src/`) são relativos a essa pasta.

![Tela da escala vista pelo administrador](eduardo-e-eliana/projeto-final/docs/imagens/tela-admin.png)

## O problema

Hoje a escala é montada à mão, em planilha, pelo gestor de cada unidade. Ele
precisa cruzar as folgas pedidas, contar os dias seguidos de cada pessoa e
evitar que alguém fique sempre com a folga no mesmo dia da semana. É fácil
errar, e o erro só aparece quando um turno fica descoberto ou alguém é
escalado num dia em que pediu folga.

A Agenda de Plantão gera a escala seguindo essas regras, mostra antes do mês
começar onde faltará gente e permite que cada funcionário consulte a escala e
peça folga. Os requisitos completos estão em [`docs/prd.md`](eduardo-e-eliana/projeto-final/docs/prd.md), e
as regras exatas, com exemplos, em [`docs/spec.md`](eduardo-e-eliana/projeto-final/docs/spec.md).

## Situação do projeto

**Projeto concluído.** As 21 tarefas de [`docs/plano.md`](eduardo-e-eliana/projeto-final/docs/plano.md)
estão feitas: geração e consulta da escala, login com 3 perfis, cadastros
de unidades, gestores e funcionários, pedido e aprovação de folga, e a página de
meus dados. A suíte tem 332 testes passando. O registro de cada tarefa, com o que foi aceito,
corrigido ou rejeitado do agente de código, está em
[`docs/revisao.md`](eduardo-e-eliana/projeto-final/docs/revisao.md).

## Tecnologias

| Camada | Escolha |
|---|---|
| Linguagem | JavaScript |
| Ambiente | Node.js 24 |
| Framework | Next.js 16 (App Router, server actions) |
| Banco de dados | SQLite, acessado pelo Prisma 7 |
| Senhas | bcryptjs (só o hash é gravado) |
| Sessão | Cookie assinado e `httpOnly` |
| Testes | Vitest 5 |

## Comece aqui (tutorial)

Ao fim deste tutorial, a aplicação estará rodando no seu computador, com dados
de exemplo, e você terá gerado a escala de um mês.

### Pré-requisitos

- **Node.js 22.12 ou mais** (o projeto usa a versão 24). O Vitest 5 não roda
  em versões anteriores. O arquivo `.node-version` indica a versão para
  gerenciadores como o `fnm`.
- **npm**, que vem com o Node.js.
- **Git**.

Para conferir a versão instalada:

```bash
node -v
```

### Instalar e rodar pela primeira vez

1. Clone o repositório na branch da dupla e entre na pasta do projeto:

   ```bash
   git clone --branch aluno/eduardo-e-eliana https://github.com/Jet-black999/agenda-de-plantao.git
   cd agenda-de-plantao/eduardo-e-eliana/projeto-final
   ```

2. Instale as dependências. Ao final, o `npm install` também gera o cliente do
   Prisma em `src/generated/`:

   ```bash
   npm install
   ```

3. Crie o banco de desenvolvimento (`prisma/dev.db`) com as tabelas:

   ```bash
   npx prisma migrate deploy
   ```

4. Grave os dados de exemplo. O comando apaga o que já existir no banco:

   ```bash
   npm run db:seed
   ```

   Ele termina com `Seed gravado. Senha de todos os usuários: plantao123`.

5. Rode os testes para confirmar que tudo está funcionando:

   ```bash
   npm test
   ```

6. Suba a aplicação em modo de desenvolvimento:

   ```bash
   npm run dev
   ```

7. Abra http://localhost:3000. Você será levado à tela de login.

8. Entre com o usuário `admin` e a senha `plantao123`. A tela da escala abre
   na Unidade Centro, no mês atual.

9. Clique em **Gerar a escala de** *(mês)*. A grade mostra os plantões de cada
   funcionário, e o resumo do mês mostra quantos dias ficaram completos.

> A senha `plantao123` e os CPFs do seed são fictícios e servem só para
> desenvolvimento. Os outros usuários de exemplo estão em
> [Usuários do seed](#usuários-do-seed).

## Como fazer (guias)

### Gerar a escala do mês

Perfis: administrador (qualquer unidade) e gestor (a própria unidade).

1. Abra **Escala**. O administrador escolhe a unidade na lista **Unidade**.
2. Para outro mês, use os botões com o nome do mês anterior (←) e do seguinte
   (→), ou o endereço `/escala?mes=AAAA-MM` (por exemplo, `/escala?mes=2027-01`).
3. Clique em **Gerar a escala de** *(mês)*.
4. Se o mês já tem escala, o botão vira **Gerar de novo** e a tela pede
   confirmação em **Substituir a escala?**. **Cancelar** mantém a escala atual;
   **Substituir escala** apaga e gera de novo só aquele mês.

Antes de gravar, o servidor confere as regras RN1 a RN4 da spec. Se alguma
falhar, nada é salvo e a tela mostra o erro. Quando falta gente, a vaga fica
livre e mostra o motivo: "funcionários insuficientes na unidade" ou
"funcionários de folga".

### Consultar um dia da escala

Todos os perfis. O funcionário vê a escala da própria unidade, só com os nomes.

1. Abra **Escala** e clique num dia da grade, ou acesse `/escala/AAAA-MM-DD`.
2. A tela mostra os 3 turnos, com os nomes escalados e as vagas livres, com o
   motivo. Use os links de dia anterior e dia seguinte para navegar.

### Pedir folga

Perfil: funcionário.

1. Abra **Folgas**.
2. Em **Dia da folga**, escolha uma data a pelo menos 7 dias de hoje, no horário
   de Brasília. O campo não aceita datas mais próximas.
3. Clique em **Pedir folga**. O pedido aparece em **Meus pedidos** como
   *Pendente* e muda para *Aprovada* ou *Recusada* quando o gestor decidir.

### Aprovar ou recusar um pedido de folga

Perfil: gestor da unidade do funcionário.

1. Abra **Folgas**. Os pedidos esperando decisão estão em **Pedidos pendentes**.
2. Clique em **Aprovar** ou **Recusar**.
3. Se o mês já tem escala, aprovar tira o funcionário dos turnos daquele dia e
   põe outro disponível no lugar. Sem ninguém disponível, a vaga fica livre com
   o motivo "funcionários de folga". Os outros dias não mudam.

### Cadastrar uma folga direto, como gestor

1. Em **Folgas**, use **Cadastrar folga**: escolha o funcionário e o dia.
2. A folga já entra como aprovada e, se o mês já tem escala, o dia é ajustado
   do mesmo jeito que na aprovação.

### Cadastrar unidades

Perfil: administrador.

1. Abra **Unidades** e use **Nova unidade** para criar uma unidade.
2. Na lista, é possível renomear ou excluir. A exclusão é recusada se a unidade
   ainda tem usuários ou escalas.

### Cadastrar gestores e funcionários

O administrador cadastra gestores; o gestor cadastra funcionários da própria
unidade.

1. Abra **Pessoas** (administrador) ou **Funcionários** (gestor).
2. Clique em **Novo gestor** ou **Novo funcionário** e preencha nome, CPF,
   e-mail, telefone, usuário de acesso e senha. O CPF é validado pelos dígitos
   verificadores e não pode se repetir.
3. Para tirar alguém da escala, use **Desativar**. A escala já gerada não muda;
   a pessoa sai na próxima geração. Para recontratar, use **Reativar** no
   cadastro antigo.

### Ver os próprios dados

Todos os perfis: abra **Meus dados** para ver nome, CPF, e-mail, telefone,
usuário de acesso e unidade. Para corrigir algum dado, fale com o
administrador.

### Rodar os testes

Uma vez:

```bash
npm test
```

Em modo de observação, rodando de novo a cada arquivo salvo:

```bash
npm run test:watch
```

Os testes ficam em `tests/` e seguem o padrão `*.test.js`. Os testes de
`tests/integracao/` criam um banco SQLite temporário para cada arquivo e não
mexem no `prisma/dev.db`.

### Gerar a versão de produção

```bash
npm run build
SESSAO_SEGREDO="um-texto-aleatorio-com-pelo-menos-32-caracteres" npm start
```

Em produção, `SESSAO_SEGREDO` é obrigatória: sem ela, ou com menos de 32
caracteres, entrar no sistema dá erro (veja
[Variáveis de ambiente](#variáveis-de-ambiente)).

## Referência

### Telas e rotas

| Rota | Tela | Quem acessa |
|---|---|---|
| `/` | Leva para `/escala` (ou para `/login`, sem sessão) | Todos |
| `/login` | Entrar com usuário e senha | Qualquer pessoa |
| `/escala` | Escala do mês em grade, resumo do mês e botão de gerar. Aceita `?mes=AAAA-MM` e, para o administrador, `?unidade=<id>` | Todos (gerar: administrador e gestor) |
| `/escala/AAAA-MM-DD` | Um dia da escala: os 3 turnos, os nomes e as vagas livres com o motivo | Todos |
| `/folgas` | Funcionário: pedir folga e ver os pedidos. Gestor: pedidos pendentes, cadastrar folga e folgas da unidade | Funcionário e gestor |
| `/unidades` | Criar, renomear e excluir unidades | Administrador |
| `/pessoas` | Lista de gestores e funcionários, com busca, desativar e reativar | Administrador e gestor |
| `/pessoas/novo` | Novo gestor (administrador) ou novo funcionário (gestor) | Administrador e gestor |
| `/pessoas/<id>` | Editar um cadastro | Administrador (gestores) e gestor (funcionários da unidade) |
| `/meus-dados` | Os próprios dados | Todos |

Toda ação também é conferida no servidor: chamar uma ação direto, sem passar
pela tela, é recusado para quem não tem o perfil certo.

### Variáveis de ambiente

Nenhuma é necessária para rodar em desenvolvimento.

| Variável | Para que serve | Padrão |
|---|---|---|
| `DATABASE_URL` | Endereço do banco: um arquivo SQLite local (`file:./prisma/outro.db`) ou, em produção, o banco no Turso (`libsql://...`) | `file:./prisma/dev.db` |
| `TURSO_AUTH_TOKEN` | Token de acesso ao banco no Turso. Só é usado quando `DATABASE_URL` começa com `libsql://` | Nenhum |
| `SESSAO_SEGREDO` | Chave que assina o cookie de sessão. **Obrigatória em produção**, com pelo menos 32 caracteres | Em desenvolvimento, uma chave fixa do código |
| `SENHA_INICIAL` | Senha de todos os usuários gravados pelo seed. Em produção, troque a senha padrão por esta | `plantao123` |

### Usuários do seed

O `npm run db:seed` grava 2 unidades e 15 usuários, todos com a senha
`plantao123` (ou a de `SENHA_INICIAL`, se definida) e e-mail `<usuário>@exemplo.com`.

| Usuário | Perfil | Unidade |
|---|---|---|
| `admin` | Administrador | Todas |
| `marina.rocha` | Gestor | Unidade Centro |
| `otavio.pires` | Gestor | Unidade Norte |
| `ana.souza`, `bruno.azevedo`, `carla.mendes`, `ana.lima`, `diego.martins`, `elisa.fonseca`, `fabio.nogueira`, `gabriela.torres`, `heitor.barbosa`, `isabela.ramos`, `joao.pereira`, `larissa.cardoso` | Funcionário | Unidade Centro |

A Unidade Centro tem 12 funcionários, como no exemplo do critério 4.5 da spec.
A Unidade Norte não tem funcionários: a escala dela sai com todas as vagas
livres, com o motivo "funcionários insuficientes na unidade".

### Comandos

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências e gera o cliente do Prisma |
| `npx prisma migrate deploy` | Cria ou atualiza as tabelas do banco |
| `npm run db:seed` | Apaga os dados do banco e grava os dados de exemplo |
| `npm run db:migrar-turso` | Aplica as migrações no banco do Turso (produção). Pede `DATABASE_URL` (`libsql://...`) e `TURSO_AUTH_TOKEN` |
| `npm run dev` | Sobe a aplicação em modo de desenvolvimento, em http://localhost:3000 |
| `npm test` | Roda todos os testes uma vez (`vitest run`) |
| `npm run test:watch` | Roda os testes a cada alteração (`vitest`) |
| `npm run lint` | Confere o código com o ESLint |
| `npm run build` | Gera a versão de produção |
| `npm start` | Sobe a versão de produção (depois do `build`) |
| `npm run qa:prototipo` | Confere o protótipo em `prototipo/` |

### Perfis de acesso

| Perfil | O que pode fazer |
|---|---|
| Administrador | Cadastra unidades e gestores; gera e consulta a escala de qualquer unidade; vê CPF e contato de qualquer pessoa |
| Gestor de unidade | Cadastra funcionários e folgas da sua unidade, aprova ou recusa pedidos de folga, gera e consulta a escala da unidade; vê CPF e contato dos funcionários da unidade |
| Funcionário | Consulta a escala da unidade (só os nomes dos colegas), pede folgas e consulta os próprios dados |

As permissões detalhadas estão em [`docs/design.md`](eduardo-e-eliana/projeto-final/docs/design.md#permissões).

### Estrutura de pastas

```
.
├── docs/
│   ├── constituicao.md   ← princípios que valem para toda tarefa
│   ├── prd.md            ← requisitos: histórias e critérios de aceite
│   ├── spec.md           ← regras exatas e exemplos verificáveis
│   ├── design.md         ← decisões técnicas e alternativas consideradas
│   ├── plano.md          ← tarefas de implementação
│   ├── revisao.md        ← registro de cada tarefa e da revisão do agente
│   ├── apresentacao.md   ← roteiro da apresentação da Aula 10
│   └── imagens/          ← imagens do README
├── specs/004-pedir-folga/  ← a história 4 no formato Spec Kit (spec, plan, tasks)
├── prototipo/            ← protótipo navegável, alternativas A e B e QA (`qa/`)
├── prisma/
│   ├── schema.prisma     ← tabelas do banco
│   ├── migrations/       ← migrações do banco
│   ├── dadosIniciais.js  ← dados de exemplo
│   └── seed.js           ← grava os dados de exemplo (`npm run db:seed`)
├── src/
│   ├── dominio/          ← regra de negócio pura, sem banco e sem tela:
│   │                        gerarEscala, ajustarDia, rodizio, datas, cpf…
│   ├── lib/              ← banco, sessão, permissões e casos de uso
│   │                        (escala, folgas, cadastros, usuários)
│   ├── app/              ← telas e server actions do Next.js
│   └── generated/        ← cliente do Prisma, gerado no `npm install` (fora do git)
├── tests/
│   ├── dominio/          ← regras da escala, datas, CPF
│   ├── integracao/       ← ações do servidor com um banco SQLite de teste
│   └── *.test.js         ← permissões e sessão
├── .node-version         ← versão do Node.js usada no projeto
├── AGENTS.md             ← instruções do Next.js para agentes de código
├── CLAUDE.md             ← convenções de trabalho da dupla e do agente
├── package.json
├── prisma.config.mjs     ← configuração do Prisma (banco, migrações, seed)
└── vitest.config.mjs
```

## Por que funciona assim (explicação)

As decisões técnicas estão em [`docs/design.md`](eduardo-e-eliana/projeto-final/docs/design.md). As principais:

- **A regra da escala é uma função pura** (`gerarEscala`), sem banco e sem
  tela. Assim, cada critério de aceite da spec vira um teste de unidade.
- **Algoritmo guloso, dia a dia:** para cada turno, escala quem tem menos
  plantões no mês entre os disponíveis. O gerador roda duas tentativas, com
  limite de 5 e de 6 dias seguidos, e fica com a que cobre mais turnos. O
  design descarta um solver de restrições porque ele seria mais difícil de
  entender e testar.
- **A regra nunca é quebrada em silêncio:** quando não há gente suficiente, a
  vaga fica livre e mostra o motivo, em vez de alguém ser escalado fora das
  regras. Cobrir os turnos vem antes do rodízio da folga semanal (RN5 da spec).
- **Next.js com SQLite:** front e back no mesmo projeto e um banco em arquivo
  local, sem servidor para instalar.
- **Permissões checadas no servidor:** esconder um botão na tela não basta.
  O servidor recusa a ação de quem não tem o perfil certo.

## Como contribuir

1. Antes de começar, atualize sua cópia: `git pull`.
2. Escolha a próxima tarefa em [`docs/plano.md`](eduardo-e-eliana/projeto-final/docs/plano.md).
3. Escreva o teste primeiro (TDD), veja falhar, implemente e veja passar.
4. Confira que `npm test` e `npm run lint` passam.
5. Faça o commit no padrão [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):
   `tipo(escopo): descrição curta`. Por exemplo: `feat(dominio): gera a escala do mês`.
6. Registre em `docs/revisao.md` o que foi aceito, corrigido ou rejeitado do
   que o agente de código propôs.
